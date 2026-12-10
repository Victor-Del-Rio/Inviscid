# Local monitoring

## Start

Requires Docker Desktop with its engine running, and Node.js 22.

From the repository root:

```bash
docker compose up -d
```

Allow about 30 seconds for the first check.

- Prometheus: http://127.0.0.1:9090
- Blackbox Exporter: http://127.0.0.1:9115

The demo monitor `demo-example` checks http://example.com every
30 seconds from the `local` region. Metrics are retained for seven days.

## Backend integration

Import into the shared Express backend; no separate API server is needed.
Adjust the relative import path for your route file:

```js
import { getMonitorRegions } from "./server/services/monitoring/monitoringService.js";

const result = await getMonitorRegions("demo-example", {
  expectedRegions: ["local"],
  freshnessSeconds: 90,
});
```

Example result:

```json
{
  "monitorId": "demo-example",
  "regions": [
    {
      "region": "local",
      "status": "operational",
      "lastCheckedAt": "2026-12-10T22:14:46.703Z",
      "responseTimeMs": 18
    }
  ]
}
```

- operational: fresh, successful regional probe.
- down: fresh regional probe failed its success criteria.
- unknown: missing/stale results or unsuccessful exporter collection.
- lastCheckedAt: stored probe sample timestamp in UTC; may be null.
- responseTimeMs: rounded total probe duration in milliseconds;
  null when results are unusable or no HTTP response was received.

Prometheus connection/query failures throw errors. Calling routes must
handle them and enforce organization authorization.

PROMETHEUS_URL defaults to http://127.0.0.1:9090.
Override it in the backend environment when deploying elsewhere.

## Current scope

This PR provides local monitoring and the getMonitorRegions function.
It does not implement Express routes, MongoDB target synchronization,
quick checks, historical APIs, incidents, or notifications.

Monitor IDs currently come from static Prometheus configuration.
MongoDB integration will use the monitor's \_id converted to a string.
An unknown ID returns unknown regional results; this function does not
verify whether a monitor exists in MongoDB.

The caller supplies expected regions. This prototype assumes one target
per monitor and region. Regional down status is not incident confirmation.

## Manual verification completed

- Healthy website returns operational.
- HTTP 503 returns down.
- Changing the test website to HTTP 200 returns operational.
- Missing region returns unknown.
- Stopping Blackbox returns unknown; recovery was exercised separately.

## Stop

```bash
docker compose stop
```

This preserves stored measurements.
