import { ObjectId } from "mongodb";
import { INCIDENT_POLICY } from "./incidentPolicy.js";
import { withIncidentDatabase } from "./incidentStore.js";
import { getIncidentObservations } from "./incidentObservations.js";
import { processIncidentObservation, recoverPendingIncidents } from "./incidentProcessor.js";

let pendingCycle = Promise.resolve();

export const evaluateMonitorIncidents = async (monitorId) => {
  if (typeof monitorId !== "string" || !/^[a-fA-F0-9]{24}$/.test(monitorId)) {
    throw new Error("Monitor ID must be a MongoDB ObjectId string");
  }

  const { monitor, state } = await withIncidentDatabase(async (db) => ({
    monitor: await db.collection("monitors").findOne({ _id: new ObjectId(monitorId) }),
    state: await db.collection("incidentStates").findOne({ _id: monitorId }),
  }));

  const transitions = [];
  const now = Date.now();

  if (!monitor || monitor.enabled === false) {
    await processIncidentObservation(monitorId, {
      checkedAt: new Date(now).toISOString(),
      success: null,
    });

    return { monitorId, processedSamples: 0, transitions, skipped: monitor ? "paused" : "deleted" };
  }

  if (monitor.enabled !== true || monitor.intervalSeconds !== 30 ||
      !Array.isArray(monitor.regions) || monitor.regions.length !== 1 || monitor.regions[0] !== "local") {
    throw new Error("Incident evaluation requires an enabled local monitor with a 30-second interval");
  }

  const targetUrl = new URL(monitor.url);
  if (!["http:", "https:"].includes(targetUrl.protocol)) throw new Error("Invalid monitor URL");
  targetUrl.hash = "";
  const target = targetUrl.href;

  const lastProcessed = state?.lastProcessedAt ? Date.parse(state.lastProcessedAt) : null;
  const lookbackSeconds = lastProcessed === null
    ? 600
    : Math.min(3600, Math.max(600, Math.ceil((now - lastProcessed) / 1000) + 60));

  const observations = await getIncidentObservations(monitorId, { lookbackSeconds, target });
  const newObservations = observations.filter((observation) =>
    lastProcessed === null || Date.parse(observation.checkedAt) > lastProcessed,
  );

  for (const observation of newObservations) {
    const result = await processIncidentObservation(monitorId, observation);
    if (result.transition) transitions.push(result.transition);
  }

  const latest = observations.at(-1);
  const stale = !latest || now - Date.parse(latest.checkedAt) > INCIDENT_POLICY.maxGapSeconds * 1000;

  if (stale) {
    await processIncidentObservation(monitorId, {
      checkedAt: new Date(now).toISOString(),
      success: null,
      target,
    });
  }

  return {
    monitorId,
    processedSamples: newObservations.length,
    transitions,
    unknown: stale || latest.success === null,
    historyTruncated: lastProcessed !== null && now - lastProcessed > 3600_000,
  };
};

export const evaluateAllMonitorIncidents = () => {
  const operation = pendingCycle.then(async () => {
    const recovery = await recoverPendingIncidents();

    const ids = await withIncidentDatabase(async (db) => {
      const monitors = await db.collection("monitors").find({}, { projection: { _id: 1 } }).toArray();
      const states = await db.collection("incidentStates").find({}, { projection: { monitorId: 1 } }).toArray();

      return [...new Set([
        ...monitors.map((monitor) => monitor._id.toString()),
        ...states.map((state) => state.monitorId),
      ])].filter((id) => typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id));
    });

    const results = [];
    const errors = [...recovery.errors];
    const blocked = new Set(recovery.errors.map((error) => error.monitorId));

    for (const monitorId of ids) {
      if (blocked.has(monitorId)) continue;

      try {
        results.push(await evaluateMonitorIncidents(monitorId));
      } catch (error) {
        errors.push({ monitorId, message: error.message });
      }
    }

    return { results, errors };
  });

  pendingCycle = operation.catch(() => {});
  return operation;
};
