import { queryPrometheus } from "./prometheus.js";

export const getMonitorMeasurements = async (monitorId) => {
  if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
    throw new Error("Invalid monitor ID");
  }

  const selector = `{job="website",monitor_id="${monitorId}"}`;

  const query =
    `{job="website",monitor_id="${monitorId}",` +
    `__name__=~"probe_success|probe_http_status_code|probe_duration_seconds|up"}` +
    ` or on (__name__, instance, job, monitor_id, region) ` +
    `label_replace(timestamp(probe_success${selector}),` +
    ` "__name__", "probe_checked_at_seconds", "", "")`;

  const measurements = await queryPrometheus(query);

  return measurements.map(({ metric, value }) => ({
    monitorId: metric.monitor_id,
    region: metric.region,
    metric: metric.__name__,
    value: Number(value[1]),
  }));
};

export const getMonitorRegions = async (
  monitorId,
  { expectedRegions = ["local"], freshnessSeconds = 90 } = {},
) => {
  const measurements = await getMonitorMeasurements(monitorId);
  const nowSeconds = Date.now() / 1000;

  const regions = expectedRegions.map((region) => {
    const values = Object.fromEntries(
      measurements
        .filter((measurement) => measurement.region === region)
        .map((measurement) => [measurement.metric, measurement.value]),
    );

    const checkedAtSeconds = values.probe_checked_at_seconds;
    const hasTimestamp = Number.isFinite(checkedAtSeconds);

    const ageSeconds = hasTimestamp ? nowSeconds - checkedAtSeconds : Infinity;

    const isFresh =
      hasTimestamp && ageSeconds >= -5 && ageSeconds <= freshnessSeconds;

    const hasProbeResult =
      values.probe_success === 0 || values.probe_success === 1;

    const hasUsableResult = values.up === 1 && isFresh && hasProbeResult;

    let status = "unknown";

    if (hasUsableResult) {
      status = values.probe_success === 1 ? "operational" : "down";
    }

    const hasHttpResponse = values.probe_http_status_code > 0;

    const responseTimeMs =
      hasUsableResult &&
      hasHttpResponse &&
      Number.isFinite(values.probe_duration_seconds)
        ? Math.round(values.probe_duration_seconds * 1000)
        : null;

    return {
      region,
      status,
      lastCheckedAt: hasTimestamp
        ? new Date(checkedAtSeconds * 1000).toISOString()
        : null,
      responseTimeMs,
    };
  });

  return { monitorId, regions };
};
