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
