# Local monitoring

Prometheus stores website probe measurements. Blackbox Exporter performs HTTP checks. MongoDB holds monitor configuration, and a Node service synchronizes enabled monitors into Prometheus.

## Start

Requires Node.js 24 and Docker Desktop with its engine running. From the repository root:

```bash
npm install
docker compose up -d
npm run seed:monitoring
npm run monitoring:sync
```

Allow MongoDB a few seconds to initialize before seeding. Leave the sync command running; it synchronizes immediately and approximately every 30 seconds after each attempt finishes.

- Prometheus: http://127.0.0.1:9090
- Blackbox Exporter: http://127.0.0.1:9115
- MongoDB: mongodb://127.0.0.1:27018
- Development database: `inviscid_monitoring_dev`

The seed inserts one enabled monitor and one paused monitor without overwriting existing records. The enabled monitor ID is `000000000000000000000001`. Enabled monitors currently require `regions: ["local"]` and `intervalSeconds: 30`.

Generated targets live in `monitoring/prometheus/targets/websites.json`, which is ignored by Git. The first successful sync creates this file. Prometheus discovers target changes without restarting and retains measurements for seven days.

Scripts load an optional root `.env`. Service modules use the calling process's environment:

| Variable | Default |
| --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27018` |
| `PROMETHEUS_URL` | `http://127.0.0.1:9090` |

## Backend integration

These are importable functions for the shared Express backend, not a separate API server. Imports below assume a calling file at the repository root; adjust relative paths as needed.

Routes must verify monitor existence and organization access, parse request parameters into the documented types, and handle thrown errors. These services do not check MongoDB existence or paused state when reading measurements. Historical data can remain after a monitor is paused or deleted.

All response timestamps are UTC ISO strings. Response times are rounded total probe durations in milliseconds, not browser page-load times. Unavailable measurements are `null`, not zero.

### Regional results

```js
import { getMonitorRegions } from "./server/services/monitoring/monitoringService.js";

const result = await getMonitorRegions("000000000000000000000001", {
  expectedRegions: ["local"],
  freshnessSeconds: 90,
});
```

```json
{
  "monitorId": "000000000000000000000001",
  "regions": [
    {
      "region": "local",
      "status": "operational",
      "lastCheckedAt": "2026-12-11T23:31:18.639Z",
      "responseTimeMs": 36
    }
  ]
}
```

- `operational`: fresh, successful probe.
- `down`: fresh probe failed its success criteria; this does not open an incident.
- `unknown`: missing/stale data or unsuccessful exporter collection.
- `lastCheckedAt`: stored probe sample timestamp; may retain an older timestamp when results are unusable, or be `null`.
- `responseTimeMs`: `null` when results are unusable or no HTTP response was received.

### History for charts

```js
import { getMonitorHistory } from "./server/services/monitoring/monitorHistory.js";

const endSeconds = Math.floor(Date.now() / 1000);
const history = await getMonitorHistory("000000000000000000000001", {
  region: "local",
  startSeconds: endSeconds - 3600,
  endSeconds,
  stepSeconds: 30,
});
```

Defaults: local region, last hour, 30-second step. Input timestamps are whole Unix seconds, not milliseconds. End must be after start and not in the future. Maximum window: seven days. Step must be a whole number of at least 30 seconds. Maximum returned points: 2,000. For seven days, use a step such as 600 seconds.

Example response (points abbreviated):

```json
{
  "monitorId": "000000000000000000000001",
  "region": "local",
  "start": "2026-12-11T22:00:00.000Z",
  "end": "2026-12-11T23:00:00.000Z",
  "stepSeconds": 30,
  "points": [
    {
      "evaluatedAt": "2026-12-11T22:00:00.000Z",
      "checkedAt": "2026-12-11T21:59:47.123Z",
      "success": true,
      "httpStatus": 200,
      "responseTimeMs": 28
    }
  ]
}
```

Points are chronological chart snapshots, not a complete check log. `evaluatedAt` is the chart evaluation time; `checkedAt` is the stored probe sample time. Multiple points may reuse one check, and coarse steps can omit checks. History uses a 90-second freshness limit.

Missing, stale, or unusable observations have `success: null`, `httpStatus: null`, and `responseTimeMs: null`. `checkedAt` may retain an older timestamp when available. A failed website probe has `success: false`; if no HTTP response was received, HTTP status and response time are `null`.

Frontend: plot by `evaluatedAt`, use `checkedAt` in tooltips, and render null measurements as gaps.

### Dashboard summary

```js
import { getMonitorSummary } from "./server/services/monitoring/monitorSummary.js";

const summary = await getMonitorSummary("000000000000000000000001", {
  window: "1h",
});
```

```json
{
  "monitorId": "000000000000000000000001",
  "status": "operational",
  "lastCheckedAt": "2026-12-11T23:31:18.639Z",
  "responseTimeMs": 36,
  "uptime": {
    "percent": 99.17,
    "window": "1h",
    "sampleCount": 120
  }
}
```

Supported windows: `1h`, `24h`, `7d`; default: `24h`. Summary currently uses only the local region. It reuses regional status and freshness behavior.

Uptime is successful recorded probe samples divided by all recorded probe samples, rounded to two decimal places. It uses stored samples, not chart points, and includes historical target URLs for the same monitor ID. Missing checks are excluded; the percentage does not establish continuous coverage. `sampleCount` indicates how many observations support it.

No samples returns `percent: null` and `sampleCount: 0`. Current status can be unknown while historical uptime is available.

## Target synchronization

```js
import { syncMonitorTargets } from "./server/services/monitoring/monitorTargetSync.js";

await syncMonitorTargets();
```

Call after a successful monitor create, edit, pause, resume, or delete. It reads the complete development `monitors` collection; it does not accept a monitor ID. `monitorId` in responses is the MongoDB `_id` converted to a string.

Development document shape (to be adapted to the team's data layer):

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

A successful sync returns `{ activeMonitors: 1 }` with the actual count. This confirms file generation, not completion of a probe. Paused/deleted monitors are excluded from subsequent target lists.

A failed sync does not undo a successful database write. Routes must distinguish a saved record with failed monitoring sync from a failed database operation. Failures preserve the previous target file; one invalid record can prevent the entire update, leaving previous targets active until synchronization succeeds.

The Express server can start reconciliation once during startup:

```js
import { startMonitoringReconciliation } from "./server/services/monitoring/reconciliation.js";

const stopMonitoring = startMonitoringReconciliation();
// During application shutdown:
await stopMonitoring();
```

The loop retries failures without overlapping its own scheduled attempts. When Express starts it, do not also run the standalone command. Use only one target-writing process in this development setup.

## Scope and limitations

Implemented: local checks, MongoDB target generation, atomic file replacement, periodic reconciliation, regional results, chart history, and sample-based uptime summaries.

Enabled URLs undergo protocol, credential, port, and DNS/IP validation. Automatic probe redirects are disabled; supply the final destination URL. DNS validation does not prevent DNS rebinding. Probe-side network restrictions are still required before accepting arbitrary public users.

Pending: Express routes and authorization, integration with the team's final schema, quick checks, incidents, notifications, live updates, additional geographic regions, and configurable intervals. The frontend and HTTP routes for history/summary are not implemented by these service functions.

## Verification performed during development

- Healthy, failed HTTP 503, and recovered HTTP 200 probe results.
- Missing regional data and exporter unavailability return unknown.
- Dynamic target addition/removal without restarting Prometheus.
- Paused monitors excluded; resumed monitors restored.
- Invalid input preserves the target file.
- Database changes picked up by reconciliation.
- Database outage preserves targets; synchronization retries.
- Internal URLs rejected through the database sync path.
- History returns timestamps and nulls for missing observations.
- Invalid ranges, fractional inputs, excessive resolution, window size, and point counts rejected.
- Summary returns sample-based uptime; no-data summary returns unknown and null uptime.

## Stop

Stop the reconciliation command with Ctrl+C, then stop the containers:

```bash
docker compose stop
```

This preserves database and metric volumes.
