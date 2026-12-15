import { createServer } from "node:http";
import { probePinnedHttp } from "../server/services/monitoring/pinnedHttpProbe.js";
import { formatProbeMetrics } from "../server/services/monitoring/probeMetrics.js";

const demoTargets = new Set(["http://example.com/", "https://example.com/"]);

const server = createServer(async (req, res) => {
  const requestUrl = new URL(req.url, "http://127.0.0.1");

  if (req.method !== "GET" || requestUrl.pathname !== "/probe") {
    res.writeHead(404).end();
    return;
  }

  let target;

  try {
    target = new URL(requestUrl.searchParams.get("target")).href;
  } catch {
    res.writeHead(400).end("Invalid probe target\n");
    return;
  }

  if (!demoTargets.has(target)) {
    res.writeHead(400).end("Only example.com is enabled for this demo\n");
    return;
  }

  try {
    const result = await probePinnedHttp(target);
    res
      .writeHead(200, {
        "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      })
      .end(formatProbeMetrics(result));
  } catch {
    res.writeHead(502).end("Probe could not be completed\n");
  }
});

const listenHost = process.env.PROBE_LISTEN_HOST || "127.0.0.1";

server.listen(9116, listenHost, () => {
  console.log(`Vetted probe listening on ${listenHost}:9116`);
});
