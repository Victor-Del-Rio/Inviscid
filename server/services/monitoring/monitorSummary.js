import { queryPrometheus } from "./prometheus.js";
import { getMonitorRegions } from "./monitoringService.js";

export const getMonitorSummary = async (monitorId, { window = "24h" } = {}) => {
  if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
    throw new Error("Invalid monitor ID");
  }

  if (!["1h", "24h", "7d"].includes(window)) {
    throw new Error("Supported uptime windows: 1h, 24h, 7d");
  }

  // This initial summary supports our single local region.
  const selector =
    `probe_success{job="website",` +
    `monitor_id="${monitorId}",region="local"}[${window}]`;

  const query =
    `label_replace(sum(sum_over_time(${selector})),` +
    ` "__name__", "successful_samples", "", "")` +
    ` or on (__name__) ` +
    `label_replace(sum(count_over_time(${selector})),` +
    ` "__name__", "total_samples", "", "")`;

  const [regionalResult, measurements] = await Promise.all([
    getMonitorRegions(monitorId, {
      expectedRegions: ["local"],
    }),
    queryPrometheus(query),
  ]);

  const counts = Object.fromEntries(
    measurements.map(({ metric, value }) => [
      metric.__name__,
      Number(value[1]),
    ]),
  );

  const sampleCount = counts.total_samples ?? 0;
  const successfulSamples = counts.successful_samples ?? 0;

  if (
    !Number.isFinite(sampleCount) ||
    !Number.isFinite(successfulSamples) ||
    sampleCount < 0 ||
    successfulSamples < 0 ||
    successfulSamples > sampleCount
  ) {
    throw new Error("Invalid uptime measurements");
  }

  const percent =
    sampleCount > 0
      ? Math.round((successfulSamples / sampleCount) * 10000) / 100
      : null;

  const current = regionalResult.regions[0];

  return {
    monitorId,
    status: current.status,
    lastCheckedAt: current.lastCheckedAt,
    responseTimeMs: current.responseTimeMs,
    uptime: {
      percent,
      window,
      sampleCount,
    },
  };
};
