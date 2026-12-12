import { queryPrometheusSamples } from "./prometheus.js";

export const getIncidentObservations = async (
  monitorId,
  { lookbackSeconds = 600, target } = {},
) => {
  if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
    throw new Error("Invalid monitor ID");
  }

  if (!Number.isSafeInteger(lookbackSeconds) || lookbackSeconds < 60 || lookbackSeconds > 3600) {
    throw new Error("Lookback must be between 60 and 3600 whole seconds");
  }

  if (target !== undefined && (typeof target !== "string" || !target)) {
    throw new Error("Target must be a nonempty string");
  }

  const query =
    `{job="website",monitor_id="${monitorId}",region="local",` +
    `__name__=~"probe_success|up"}[${lookbackSeconds}s]`;

  const series = await queryPrometheusSamples(query);
  const samples = new Map();

  for (const { metric, values } of series) {
    if (target !== undefined && metric.instance !== target) continue;

    if (!['probe_success', 'up'].includes(metric.__name__) || typeof metric.instance !== 'string') {
      throw new Error("Unexpected incident observation series");
    }

    for (const [timestamp, rawValue] of values) {
      const value = Number(rawValue);

      if (!Number.isFinite(timestamp) || timestamp < 0 || ![0, 1].includes(value)) {
        throw new Error("Invalid incident observation measurement");
      }

      if (!samples.has(timestamp)) samples.set(timestamp, new Map());
      const targets = samples.get(timestamp);
      if (!targets.has(metric.instance)) targets.set(metric.instance, {});
      const measurements = targets.get(metric.instance);

      if (Object.hasOwn(measurements, metric.__name__)) {
        throw new Error("Duplicate incident observation measurement");
      }

      measurements[metric.__name__] = value;
    }
  }

  return [...samples.entries()]
    .sort(([first], [second]) => first - second)
    .map(([timestamp, targets]) => {
      if (targets.size !== 1) {
        throw new Error("Multiple targets reported for the same monitor timestamp");
      }

      const [sampleTarget, measurements] = [...targets.entries()][0];
      const usable = measurements.up === 1 && typeof measurements.probe_success === "number";

      return {
        checkedAt: new Date(timestamp * 1000).toISOString(),
        success: usable ? measurements.probe_success === 1 : null,
        target: sampleTarget,
      };
    });
};
