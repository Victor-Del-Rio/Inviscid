import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { performance } from "node:perf_hooks";
import { resolveProbeDestination } from "./probeDestination.js";

export const probePinnedHttp = async (target) => {
  const startedAt = performance.now();
  const { url, address, hostname, port } =
    await resolveProbeDestination(target);
  const parsed = new URL(url);
  const secure = parsed.protocol === "https:";
  const request = secure ? httpsRequest : httpRequest;

  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: address,
        port,
        path: parsed.pathname + parsed.search,
        method: "GET",
        headers: { Host: parsed.host },
        ...(secure && !isIP(hostname) ? { servername: hostname } : {}),
        agent: false,
        signal: AbortSignal.timeout(8000),
      },
      (response) => {
        const httpStatus = response.statusCode;
        const responseTimeMs = Math.round(performance.now() - startedAt);

        response.destroy();
        resolve({
          success: httpStatus >= 200 && httpStatus < 300,
          httpStatus,
          responseTimeMs,
        });
      },
    );

    req.once("error", (error) => {
      if (
        error.name === "AbortError" ||
        [
          "ECONNREFUSED",
          "ECONNRESET",
          "ETIMEDOUT",
          "EHOSTUNREACH",
          "ENETUNREACH",
        ].includes(error.code)
      ) {
        resolve({
          success: false,
          httpStatus: null,
          responseTimeMs: null,
        });
        return;
      }

      reject(error);
    });
    req.end();
  });
};
