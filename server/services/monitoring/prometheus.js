const PROMETHEUS_URL = process.env.PROMETHEUS_URL || "http://127.0.0.1:9090";

export const queryPrometheus = async (query) => {
  const url = new URL("/api/v1/query", PROMETHEUS_URL);
  url.searchParams.set("query", query);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Prometheus returned HTTP: ${response.status}`);
  }

  const body = await response.json();

  if (body.status !== "success") {
    throw new Error(
      `Prometheus query failed: ${body.error || "Unknown error"}`,
    );
  }

  if (body.data?.resultType !== "vector") {
    throw new Error(`Unexpected result type: ${body.data?.resultType}`);
  }

  return body.data.result;
};

export const queryPrometheusRange = async (
  query,
  { startSeconds, endSeconds, stepSeconds = 30 },
) => {
  if (
    !Number.isSafeInteger(startSeconds) ||
    !Number.isSafeInteger(endSeconds) ||
    startSeconds < 0 ||
    endSeconds <= startSeconds ||
    endSeconds > Math.floor(Date.now() / 1000)
  ) {
    throw new Error(
      "Provide a valid start and end time in whole Unix seconds, not in the future",
    );
  }

  if (!Number.isSafeInteger(stepSeconds) || stepSeconds < 30) {
    throw new Error(
      "Query step must be at least 30 seconds and a whole number",
    );
  }

  const windowSeconds = endSeconds - startSeconds;

  if (windowSeconds > 7 * 24 * 60 * 60) {
    throw new Error("History window cannot exceed seven days");
  }

  const pointsPerSeries = Math.floor(windowSeconds / stepSeconds) + 1;

  if (pointsPerSeries > 2000) {
    throw new Error("Too many chart points; increase stepSeconds");
  }

  const url = new URL("/api/v1/query_range", PROMETHEUS_URL);

  url.searchParams.set("query", query);
  url.searchParams.set("start", String(startSeconds));
  url.searchParams.set("end", String(endSeconds));
  url.searchParams.set("step", String(stepSeconds));
  url.searchParams.set("timeout", "4s");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Prometheus returned HTTP: ${response.status}`);
  }

  const body = await response.json();

  if (body.status !== "success") {
    throw new Error(
      `Prometheus query failed: ${body.error || "Unknown error"}`,
    );
  }

  if (body.data?.resultType !== "matrix") {
    throw new Error(`Unexpected result type: ${body.data?.resultType}`);
  }

  return body.data.result;
};

export const queryPrometheusSamples = async (
  query,
  { timeSeconds = Math.floor(Date.now() / 1000) } = {},
) => {
  if (
    !Number.isSafeInteger(timeSeconds) ||
    timeSeconds < 0 ||
    timeSeconds > Math.floor(Date.now() / 1000)
  ) {
    throw new Error("Provide a valid evaluation time in whole Unix seconds");
  }

  const url = new URL("/api/v1/query", PROMETHEUS_URL);

  url.searchParams.set("query", query);
  url.searchParams.set("time", String(timeSeconds));
  url.searchParams.set("timeout", "4s");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Prometheus returned HTTP: ${response.status}`);
  }

  const body = await response.json();

  if (body.status !== "success") {
    throw new Error(
      `Prometheus query failed: ${body.error || "Unknown error"}`,
    );
  }

  if (body.data?.resultType !== "matrix") {
    throw new Error(`Unexpected result type: ${body.data?.resultType}`);
  }

  return body.data.result;
};
