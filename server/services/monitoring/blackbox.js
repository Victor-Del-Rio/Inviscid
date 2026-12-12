const BLACKBOX_URL = process.env.BLACKBOX_URL || "http://127.0.0.1:9115";

export const probeWebsite = async (validatedUrl) => {
  const url = new URL("/probe", BLACKBOX_URL);
  url.searchParams.set("target", validatedUrl);
  url.searchParams.set("module", "http_2xx");

  const response = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
    redirect: "error",
    headers: {
      Accept: "text/plain",
    },
  });

  if (!response.ok) {
    throw new Error(`Blackbox returned HTTP ${response.status}`);
  }

  const text = await response.text();

  const wanted = new Set([
    "probe_success",
    "probe_http_status_code",
    "probe_duration_seconds",
  ]);

  const metrics = new Map();

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) continue;

    const [name, rawValue] = trimmed.split(/\s+/);

    if (!wanted.has(name)) continue;

    const value = Number(rawValue);

    if (!Number.isFinite(value) || metrics.has(name)) {
      throw new Error(`Invalid Blackbox measurement: ${name}`);
    }

    metrics.set(name, value);
  }

  for (const name of wanted) {
    if (!metrics.has(name)) {
      throw new Error(`Missing Blackbox measurement: ${name}`);
    }
  }

  const success = metrics.get("probe_success");
  const httpStatus = metrics.get("probe_http_status_code");
  const durationSeconds = metrics.get("probe_duration_seconds");

  if (
    ![0, 1].includes(success) ||
    !Number.isInteger(httpStatus) ||
    !(httpStatus === 0 || (httpStatus >= 100 && httpStatus <= 599)) ||
    durationSeconds < 0
  ) {
    throw new Error("Invalid Blackbox probe result");
  }

  const hasHttpResponse = httpStatus > 0;

  return {
    success: success === 1,
    httpStatus: hasHttpResponse ? httpStatus : null,
    responseTimeMs: hasHttpResponse ? Math.round(durationSeconds * 1000) : null,
  };
};
