# Local monitoring

## Start

Requires Node.js 24 and Docker Desktop with its engine running.

From the repository root:

```bash
npm install
docker compose up -d
npm run seed:monitoring
npm run monitoring:sync
```

Allow MongoDB a few seconds to initialize before seeding.
Leave the sync command running. It synchronizes immediately and then
approximately every 30 seconds.

- Prometheus: http://127.0.0.1:9090
- Blackbox Exporter: http://127.0.0.1:9115
- Development MongoDB: mongodb://127.0.0.1:27018
- Database: inviscid_monitoring_dev

The seed inserts one enabled monitor and one paused monitor.
Rerunning it preserves existing records and edits.

The enabled seed monitor ID is 000000000000000000000001.
Currently, enabled monitors must use regions:["local"] and
intervalSeconds:30.

Targets are generated in monitoring/prometheus/targets/websites.json.
This file is ignored by Git. Prometheus discovers changes automatically;
no restart is required. Metrics are retained for seven days.

## Backend integration

Import into the shared Express backend; no separate API server is needed.
Adjust the relative import path for your route file:

```js
import { getMonitorRegions } from "./server/services/monitoring/monitoringService.js";

const result = await getMonitorRegions("000000000000000000000001", {
  expectedRegions: ["local"],
  freshnessSeconds: 90,
});
```

Example result:

```json
{
  "monitorId": "000000000000000000000001",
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

## Target synchronization

Routes can import this function, adjusting the path as needed:

```js
import { syncMonitorTargets } from "./server/services/monitoring/monitorTargetSync.js";

await syncMonitorTargets();
```

Call it after a successful monitor create, edit, pause, resume, or delete.
It reads the complete monitors collection; it does not accept a monitor ID.

The development monitor schema is:

```js
{
  _id: ObjectId,
  name: String,
  url: String,
  enabled: Boolean,
  regions: ["local"],
  intervalSeconds: 30
}
```

monitorId in monitoring responses is MongoDB \_id converted to a string.
This temporary schema/database will be adapted to the team's data layer.

A synchronization error does not undo an already successful database write.
Routes must distinguish a saved record with failed monitoring sync from
a failed database operation. Periodic reconciliation retries synchronization.

The future Express server can start reconciliation once during startup:

```js
import { startMonitoringReconciliation } from "./server/services/monitoring/reconciliation.js";

const stopMonitoring = startMonitoringReconciliation();
```

Await stopMonitoring() during shutdown. When Express owns this loop,
do not also run the standalone monitoring:sync command.
Run only one target-writing process for this development setup.

## Current scope and limitations

Implemented: MongoDB target generation, atomic file replacement,
pause/resume handling, periodic reconciliation, and regional results.

Sync failures preserve the last successfully written target file.
One invalid enabled record prevents the entire target update; it is
logged and retried rather than silently skipped.

Enabled URLs undergo protocol, credential, port, and DNS/IP checks.
Automatic probe redirects are disabled; provide the final destination URL.
DNS validation alone does not prevent DNS rebinding. Probe-side network
restrictions are still required before accepting arbitrary public users.

Express routes and authorization, quick checks, history, incidents,
notifications, additional regions, and configurable intervals remain pending.

getMonitorRegions() does not verify database existence or paused state.
It reports available probe observations for the requested ID and regions.

## Manual verification completed

- Healthy website returns operational.
- HTTP 503 returns down.
- Changing the test website to HTTP 200 returns operational.
- Missing region returns unknown.
- Stopping Blackbox returns unknown; recovery was exercised separately.
- Dynamic target addition/removal without restarting Prometheus.
- Active monitors included; paused monitors excluded.
- Invalid input leaves the target file unchanged.
- MongoDB pause/resume picked up by periodic reconciliation.
- MongoDB outage detected; last working targets preserved.
- Internal URL rejected through the database synchronization path.

## Stop

```bash
docker compose stop
```

This preserves stored measurements.
