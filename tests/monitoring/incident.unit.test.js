import test from "node:test";
import assert from "node:assert/strict";
import { createIncidentState } from "../../server/services/monitoring/incidentPolicy.js";
import { evaluateIncidentObservation } from "../../server/services/monitoring/incidentEvaluator.js";
import { getIncidentObservations } from "../../server/services/monitoring/incidentObservations.js";
import { queryPrometheusSamples } from "../../server/services/monitoring/prometheus.js";

const base = Date.UTC(2026, 11, 12);
const observation = (success, seconds, target = "https://example.com/") => ({
  success,
  checkedAt: new Date(base + seconds * 1000).toISOString(),
  target,
});

test("three failures open; two successes resolve with correct times", () => {
  let state = createIncidentState("unit-monitor");
  const apply = (success, seconds) => {
    const result = evaluateIncidentObservation(state, observation(success, seconds));
    state = result.state;
    return result.transition;
  };
  assert.equal(apply(false, 0), null);
  assert.equal(apply(false, 30), null);
  const opened = apply(false, 60);
  assert.equal(opened.type, "open");
  assert.equal(opened.startedAt, observation(false, 0).checkedAt);
  assert.equal(opened.confirmedAt, observation(false, 60).checkedAt);
  state.activeIncidentId = "unit-incident";
  assert.equal(apply(false, 90), null);
  assert.equal(apply(true, 120), null);
  const resolved = apply(true, 150);
  assert.equal(resolved.type, "resolve");
  assert.equal(resolved.incidentId, "unit-incident");
  assert.equal(resolved.recoveredAt, observation(true, 120).checkedAt);
  assert.equal(resolved.confirmedAt, observation(true, 150).checkedAt);
  assert.equal(state.activeIncidentId, null);
});

test("unknown observations, duplicates, and out-of-order samples preserve ordering", () => {
  let state = createIncidentState("unit-monitor");
  state = evaluateIncidentObservation(state, observation(false, 0)).state;
  state = evaluateIncidentObservation(state, observation(null, 30)).state;
  assert.equal(state.consecutiveFailures, 0);
  assert.equal(state.lastProcessedAt, observation(null, 30).checkedAt);
  state = evaluateIncidentObservation(state, observation(false, 60)).state;
  const original = structuredClone(state);
  for (const sample of [observation(null, 30), observation(false, 0), observation(false, 60)]) {
    assert.deepEqual(evaluateIncidentObservation(state, sample).state, original);
  }
  assert.equal(state.consecutiveFailures, 1);
});

test("unknown and long gaps interrupt recovery but never close an incident", () => {
  const state = {
    ...createIncidentState("unit-monitor"),
    activeIncidentId: "open-incident",
    failureStartedAt: observation(false, 0).checkedAt,
    lastTarget: "https://example.com/",
  };
  let next = evaluateIncidentObservation(state, observation(true, 30)).state;
  next = evaluateIncidentObservation(next, observation(null, 60)).state;
  assert.equal(next.activeIncidentId, "open-incident");
  assert.equal(next.consecutiveSuccesses, 0);
  next = evaluateIncidentObservation(next, observation(true, 90)).state;
  const result = evaluateIncidentObservation(next, observation(true, 210));
  assert.equal(result.transition, null);
  assert.equal(result.state.consecutiveSuccesses, 1);
  assert.equal(result.state.activeIncidentId, "open-incident");
});

test("a URL edit or long gap starts a new failure streak without mutating input", () => {
  let state = createIncidentState("unit-monitor");
  state = evaluateIncidentObservation(state, observation(false, 0)).state;
  state = evaluateIncidentObservation(state, observation(false, 30)).state;
  const before = structuredClone(state);
  const changed = evaluateIncidentObservation(state, observation(false, 60, "https://example.com/new"));
  assert.deepEqual(state, before);
  assert.equal(changed.transition, null);
  assert.equal(changed.state.consecutiveFailures, 1);
  const gap = evaluateIncidentObservation(state, observation(false, 150));
  assert.equal(gap.transition, null);
  assert.equal(gap.state.consecutiveFailures, 1);
});

test("invalid success and timestamps are rejected", () => {
  const state = createIncidentState("unit-monitor");
  assert.throws(() => evaluateIncidentObservation(state, { success: "false", checkedAt: null }));
  assert.throws(() => evaluateIncidentObservation(state, { success: false, checkedAt: "bad" }));
  assert.throws(() => evaluateIncidentObservation(state, observation(false, 0, "")));
  assert.throws(() => createIncidentState("bad\"id"));
});

test("raw samples are joined by timestamp; exporter errors become unknown", async () => {
  const original = globalThis.fetch;
  let request;
  globalThis.fetch = async (url) => {
    request = new URL(url);
    return {
      ok: true,
      json: async () => ({ status: "success", data: { resultType: "matrix", result: [
        { metric: { __name__: "probe_success", instance: "https://old.example/" }, values: [[1000, "0"]] },
        { metric: { __name__: "probe_success", instance: "https://example.com/" }, values: [[1000, "1"], [1030, "0"]] },
        { metric: { __name__: "up", instance: "https://example.com/" }, values: [[1000, "1"], [1030, "1"], [1060, "0"]] },
      ] } }),
    };
  };
  try {
    const results = await getIncidentObservations("unit-monitor", { target: "https://example.com/" });
    assert.deepEqual(results.map((item) => item.success), [true, false, null]);
    assert.equal(results[0].checkedAt, new Date(1000_000).toISOString());
    assert.ok(results.every((item) => item.target === "https://example.com/"));
    assert.equal(request.pathname, "/api/v1/query");
    assert.match(request.searchParams.get("query"), /\[600s\]$/);
  } finally {
    globalThis.fetch = original;
  }
});

test("sample reader rejects malformed values and duplicate measurements", async () => {
  const original = globalThis.fetch;
  let series = [{ metric: { __name__: "up", instance: "https://example.com/" }, values: [[1000, "NaN"]] }];
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ status: "success", data: { resultType: "matrix", result: series } }) });
  try {
    await assert.rejects(() => getIncidentObservations("unit-monitor"), /Invalid incident/);
    series = [{ metric: { __name__: "up", instance: "https://example.com/" }, values: [[1000, "1"], [1000, "1"]] }];
    await assert.rejects(() => getIncidentObservations("unit-monitor"), /Duplicate/);
    await assert.rejects(() => getIncidentObservations("unit-monitor", { lookbackSeconds: 3601 }));
  } finally {
    globalThis.fetch = original;
  }
});

test("sample query rejects errors and unexpected result types", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: false, status: 503 });
    await assert.rejects(() => queryPrometheusSamples("up[1m]"), /503/);
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ status: "success", data: { resultType: "vector", result: [] } }) });
    await assert.rejects(() => queryPrometheusSamples("up[1m]"), /Unexpected result/);
    await assert.rejects(() => queryPrometheusSamples("up[1m]", { timeSeconds: -1 }));
  } finally {
    globalThis.fetch = original;
  }
});
