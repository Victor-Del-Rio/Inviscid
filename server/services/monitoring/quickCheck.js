import { validateMonitorUrl } from "./validateMonitorUrl.js";
import { probePinnedHttp } from "./pinnedHttpProbe.js";

export const quickCheckWebsite = async (input) => {
  let url;

  try {
    url = await validateMonitorUrl(input);
  } catch (error) {
    if (error.code !== "TARGET_DNS_FAILURE") {
      throw error;
    }

    const normalized = new URL(input);
    normalized.hash = "";

    return {
      url: normalized.href,
      success: false,
      httpStatus: null,
      responseTimeMs: null,
      checkedAt: new Date().toISOString(),
      region: "local",
      error: {
        code: "DNS_FAILURE",
        message: "The hostname has no usable DNS addresses.",
      },
    };
  }

  const result = await probePinnedHttp(url);

  let error = null;

  if (!result.success) {
    const unexpectedStatus =
      result.httpStatus !== null &&
      (result.httpStatus < 200 || result.httpStatus >= 300);

    error = unexpectedStatus
      ? {
          code: "UNEXPECTED_HTTP_STATUS",
          message: `Expected HTTP 2xx; received ${result.httpStatus}.`,
        }
      : {
          code: "PROBE_FAILED",
          message: "The website did not pass the availability check.",
        };
  }

  return {
    url,
    ...result,
    checkedAt: new Date().toISOString(),
    region: "local",
    error,
  };
};
