import process from "node:process";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";

process.env.MONITORING_DB_NAME = "inviscid_incident_tests";

const { ensureIncidentStorage, withIncidentDatabase } = await import("../../server/services/monitoring/incidentStore.js");
const { processIncidentObservation, recoverPendingIncidents } = await import("../../server/services/monitoring/incidentProcessor.js");
const { createIncidentState } = await import("../../server/services/monitoring/incidentPolicy.js");
const { listMonitorIncidents, getMonitorIncident } = await import("../../server/services/monitoring/incidentQueries.js");
const { startIncidentEvaluation } = await import("../../server/services/monitoring/incidentRunner.js");
const { evaluateMonitorIncidents, evaluateAllMonitorIncidents } = await import("../../server/services/monitoring/incidentService.js");

test("MongoDB incident lifecycle, recovery, queries, and real-sample orchestration", async (suite) => {
  await ensureIncidentStorage();
  const ids = [];
  const monitorObjectIds = [];
  const freshId = () => { const id = `test-${randomUUID()}`; ids.push(id); return id; };
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  const base = Date.UTC(2026, 11, 12);
  const sample = (success, seconds) => ({ success, checkedAt: new Date(base + seconds * 1000).toISOString(), target: "https://example.com/" });

  try {
    await suite.test("persisted counters survive replay; lifecycle writes one incident", async () => {
      const id = freshId();
      await processIncidentObservation(id, sample(false, 0));
      const replay = await processIncidentObservation(id, sample(false, 0));
      assert.equal(replay.state.consecutiveFailures, 1);
      await processIncidentObservation(id, sample(false, 30));
      const opened = await processIncidentObservation(id, sample(false, 60));
      assert.equal(opened.transition.type, "open");
      const incidentId = opened.state.activeIncidentId;
      const incident = await getMonitorIncident(id, incidentId);
      assert.equal(incident.target, "https://example.com/");
      await assert.rejects(() => withIncidentDatabase((db) => db.collection("incidents").insertOne({ _id: randomUUID(), monitorId: id, status: "open" })), (error) => error.code === 11000);
      await processIncidentObservation(id, sample(true, 90));
      const resolved = await processIncidentObservation(id, sample(true, 120));
      assert.equal(resolved.transition.type, "resolve");
      const saved = await getMonitorIncident(id, incidentId);
      assert.equal(saved.status, "resolved");
      assert.equal(saved.durationMs, 90_000);
      assert.equal(saved.recoveredAt, sample(true, 90).checkedAt);
      await processIncidentObservation(id, sample(true, 120));
      assert.equal((await listMonitorIncidents(id)).incidents.length, 1);
      assert.equal(await getMonitorIncident("other-monitor", incidentId), null);
    });

    await suite.test("pending open and resolve transitions replay before and after projection", async () => {
      const id = freshId();
      const incidentId = randomUUID();
      const opening = { type: "open", incidentId, startedAt: sample(false, 0).checkedAt, confirmedAt: sample(false, 60).checkedAt };
      const document = { _id: id, ...createIncidentState(id), lastTarget: "https://example.com/", activeIncidentId: incidentId, lastProcessedAt: opening.confirmedAt, failureStartedAt: opening.startedAt, consecutiveFailures: 3, pendingTransition: opening };
      await withIncidentDatabase((db) => db.collection("incidentStates").insertOne(document));
      await recoverPendingIncidents();
      assert.equal((await getMonitorIncident(id, incidentId)).status, "open");
      await withIncidentDatabase((db) => db.collection("incidentStates").updateOne({ _id: id }, { $set: { pendingTransition: opening } }));
      await recoverPendingIncidents();
      assert.equal((await listMonitorIncidents(id)).incidents.length, 1);
      const resolving = { type: "resolve", incidentId, recoveredAt: sample(true, 90).checkedAt, confirmedAt: sample(true, 120).checkedAt };
      await withIncidentDatabase((db) => db.collection("incidentStates").updateOne({ _id: id }, { $set: { activeIncidentId: null, lastProcessedAt: resolving.confirmedAt, pendingTransition: resolving } }));
      await recoverPendingIncidents();
      await withIncidentDatabase((db) => db.collection("incidentStates").updateOne({ _id: id }, { $set: { pendingTransition: resolving } }));
      await recoverPendingIncidents();
      assert.equal((await getMonitorIncident(id, incidentId)).durationMs, 90_000);
      const saved = await withIncidentDatabase((db) => db.collection("incidentStates").findOne({ _id: id }));
      assert.equal(saved.pendingTransition, null);
    });

    await suite.test("pagination is stable for incidents sharing a start time", async () => {
      const id = freshId();
      await withIncidentDatabase((db) => db.collection("incidents").insertMany(["a", "b", "c"].map((suffix) => ({
        _id: `page-${suffix}`, monitorId: id, region: "local", status: "resolved", startedAt: new Date(base), confirmedAt: new Date(base + 60_000), recoveredAt: new Date(base + 90_000), resolvedAt: new Date(base + 120_000), durationMs: 90_000,
      }))));
      const first = await listMonitorIncidents(id, { limit: 2 });
      const second = await listMonitorIncidents(id, { limit: 2, cursor: first.nextCursor });
      assert.deepEqual([...first.incidents, ...second.incidents].map((item) => item.incidentId), ["page-c", "page-b", "page-a"]);
      assert.equal(second.nextCursor, null);
      assert.equal((await listMonitorIncidents(id, { status: "open" })).incidents.length, 0);
      await assert.rejects(() => listMonitorIncidents(id, { limit: 101 }));
      await assert.rejects(() => listMonitorIncidents(id, { cursor: "bad" }));
    });

    await suite.test("a failed pending projection retains its journal for retry", async () => {
      const id = freshId();
      const incidentId = randomUUID();
      const transition = { type: "resolve", incidentId, recoveredAt: sample(true, 90).checkedAt, confirmedAt: sample(true, 120).checkedAt };
      await withIncidentDatabase((db) => db.collection("incidentStates").insertOne({ _id: id, ...createIncidentState(id), pendingTransition: transition }));
      await assert.rejects(() => processIncidentObservation(id, sample(true, 150)), /missing incident/);
      const saved = await withIncidentDatabase((db) => db.collection("incidentStates").findOne({ _id: id }));
      assert.deepEqual(saved.pendingTransition, transition);
      await withIncidentDatabase((db) => db.collection("incidents").insertOne({ _id: incidentId, monitorId: id, region: "local", status: "open", startedAt: new Date(base), confirmedAt: new Date(base + 60_000) }));
      await recoverPendingIncidents();
      assert.equal((await getMonitorIncident(id, incidentId)).status, "resolved");
    });

    await suite.test("actual raw-sample pipeline catches up, deduplicates, pauses, and handles deletion", async () => {
      const objectId = new ObjectId();
      monitorObjectIds.push(objectId);
      const id = objectId.toHexString();
      ids.push(id);
      const now = Math.floor(originalNow() / 1000) * 1000;
      let samples = [[(now - 120_000) / 1000, "0"], [(now - 90_000) / 1000, "0"], [(now - 60_000) / 1000, "0"]];
      globalThis.fetch = async () => ({ ok: true, json: async () => ({ status: "success", data: { resultType: "matrix", result: [
        { metric: { __name__: "probe_success", instance: "https://example.com/" }, values: samples },
        { metric: { __name__: "up", instance: "https://example.com/" }, values: samples.map(([timestamp]) => [timestamp, "1"]) },
        { metric: { __name__: "probe_success", instance: "https://old.example/" }, values: samples },
      ] } }) });
      await withIncidentDatabase((db) => db.collection("monitors").insertOne({ _id: objectId, url: "https://example.com", enabled: true, regions: ["local"], intervalSeconds: 30 }));
      const first = await evaluateMonitorIncidents(id);
      assert.equal(first.transitions[0].type, "open");
      assert.equal((await evaluateMonitorIncidents(id)).processedSamples, 0);
      const incidentId = first.transitions[0].incidentId;
      samples = [...samples, [(now - 30_000) / 1000, "1"], [(now - 1000) / 1000, "1"]];
      const recovered = await evaluateMonitorIncidents(id);
      assert.equal(recovered.transitions[0].type, "resolve");
      assert.equal((await getMonitorIncident(id, incidentId)).status, "resolved");
      await withIncidentDatabase((db) => db.collection("monitors").updateOne({ _id: objectId }, { $set: { enabled: false } }));
      assert.equal((await evaluateMonitorIncidents(id)).skipped, "paused");
      await withIncidentDatabase((db) => db.collection("monitors").deleteOne({ _id: objectId }));
      assert.equal((await evaluateMonitorIncidents(id)).skipped, "deleted");
    });

    await suite.test("stale or absent measurements cannot resolve an open incident", async () => {
      const objectId = new ObjectId();
      monitorObjectIds.push(objectId);
      const id = objectId.toHexString();
      ids.push(id);
      const now = Math.floor(originalNow() / 1000) * 1000;
      await withIncidentDatabase((db) => db.collection("monitors").insertOne({ _id: objectId, url: "https://example.com/", enabled: true, regions: ["local"], intervalSeconds: 30 }));
      const failure = (age) => ({ success: false, target: "https://example.com/", checkedAt: new Date(now - age).toISOString() });
      await processIncidentObservation(id, failure(120_000));
      await processIncidentObservation(id, failure(90_000));
      const opened = await processIncidentObservation(id, failure(60_000));
      globalThis.fetch = async () => ({ ok: true, json: async () => ({ status: "success", data: { resultType: "matrix", result: [] } }) });
      assert.equal((await evaluateMonitorIncidents(id)).unknown, true);
      assert.equal((await getMonitorIncident(id, opened.state.activeIncidentId)).status, "open");
      const result = await evaluateAllMonitorIncidents();
      assert.deepEqual(result.errors, []);
      assert.equal((await getMonitorIncident(id, opened.state.activeIncidentId)).status, "open");
    });
    await suite.test("runner starts, enforces one instance, stops, and restarts", async () => {
      const stop = await startIncidentEvaluation({ intervalMs: 1000 });
      try {
        await assert.rejects(() => startIncidentEvaluation(), /already running/);
      } finally {
        await stop();
      }
      const stopAgain = await startIncidentEvaluation({ intervalMs: 1000 });
      await stopAgain();
      await assert.rejects(() => startIncidentEvaluation({ intervalMs: 0 }));
    });
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
    await withIncidentDatabase(async (db) => {
      await db.collection("incidents").deleteMany({ monitorId: { $in: ids } });
      await db.collection("incidentStates").deleteMany({ _id: { $in: ids } });
      await db.collection("monitors").deleteMany({ _id: { $in: monitorObjectIds } });
    });
  }
});
