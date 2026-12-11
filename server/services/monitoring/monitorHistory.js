import { queryPrometheusRange } from "./prometheus.js";

export const getMonitorHistory = async (
  monitorId,
  {
    region = "local",
    endSeconds = Math.floor(Date.now() / 1000),
    startSeconds = endSeconds - 3600,
    stepSeconds = 30,
  } = {},
) => {
  if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
    throw new Error("Invalid monitor ID");
  }

  if (typeof region !== "string" || !/^[a-zA-Z0-9_-]+$/.test(region)) {
    throw new Error("Invalid region");
  }

  const labels = `job="website",monitor_id="${monitorId}",region="${region}"`;

  const query =
    `{${labels},` +
    `__name__=~"probe_success|probe_http_status_code|probe_duration_seconds|up"}` +
    ` or on (__name__, instance, job, monitor_id, region) ` +
    `label_replace(timestamp(probe_success{${labels}}),` +
    ` "__name__", "probe_checked_at_seconds", "", "")`;

  const series = await queryPrometheusRange(query, {
    startSeconds,
    endSeconds,
    stepSeconds,
  });

  const snapshots = new Map();

  for (const { metric, values } of series) {
    for (const [evaluatedAt, rawValue] of values) {
      const value = Number(rawValue);

      if (!Number.isFinite(value)) continue;

      if (!snapshots.has(evaluatedAt)) {
        snapshots.set(evaluatedAt, new Map());
      }

      const targets = snapshots.get(evaluatedAt);
      const instance = metric.instance;

      if (!targets.has(instance)) {
        targets.set(instance, {});
      }

      targets.get(instance)[metric.__name__] = value;
    }
  }

  const points = [];
  const pointCount = Math.floor((endSeconds - startSeconds) / stepSeconds) + 1;

  for (let index = 0; index < pointCount; index++) {
    const evaluatedAt = startSeconds + index * stepSeconds;
    const targets = snapshots.get(evaluatedAt);

    const candidates = targets ? [...targets.values()] : [];

    candidates.sort(
      (a, b) =>
        (b.probe_checked_at_seconds ?? -Infinity) -
        (a.probe_checked_at_seconds ?? -Infinity),
    );

    const values = candidates[0] || {};
    const sampleTime = values.probe_checked_at_seconds;
    const hasTimestamp = Number.isFinite(sampleTime);
    const age = evaluatedAt - sampleTime;

    const usable =
      values.up === 1 &&
      hasTimestamp &&
      age >= 0 &&
      age <= 90 &&
      (values.probe_success === 0 || values.probe_success === 1);

    const hasHttpResponse =
      Number.isFinite(values.probe_http_status_code) &&
      values.probe_http_status_code > 0;

    points.push({
      evaluatedAt: new Date(evaluatedAt * 1000).toISOString(),
      checkedAt: hasTimestamp
        ? new Date(sampleTime * 1000).toISOString()
        : null,
      success: usable ? values.probe_success === 1 : null,
      httpStatus:
        usable && hasHttpResponse ? values.probe_http_status_code : null,
      responseTimeMs:
        usable &&
        hasHttpResponse &&
        Number.isFinite(values.probe_duration_seconds)
          ? Math.round(values.probe_duration_seconds * 1000)
          : null,
    });
  }

  return {
    monitorId,
    region,
    start: new Date(startSeconds * 1000).toISOString(),
    end: new Date(endSeconds * 1000).toISOString(),
    stepSeconds,
    points,
  };
};
