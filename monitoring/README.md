# Local monitoring

Requires Node.js 24 and Docker Compose. Run from the repo root:

```bash
npm ci
docker compose up -d
npm run seed:monitoring
npm run monitoring:sync
```

The enabled seed monitor is `000000000000000000000001`. Prometheus scrapes the vetted probe every 30 seconds for enabled monitors from the `local` region and retains seven days of metrics. Target sync updates the generated list without restarting Prometheus.

## Local environment files

- `client/.env` holds the browser Firebase configuration.
- `server/.env` holds server credentials and MongoDB settings. The default `MONGODB_URI` is `mongodb://127.0.0.1:27018` and the default `MONGODB_DB_NAME` is `inviscid_monitoring_dev`. Root monitoring commands load this file too.
- The root `.env` holds monitoring settings such as `PROMETHEUS_URL` (defaults to `http://127.0.0.1:9090`) and `DISCORD_WEBHOOK_URL`.


## Incidents and Discord

Run `npm run monitoring:incidents` in a separate terminal. One evaluator opens an incident after three distinct consecutive failed probes and confirms recovery after two successes. Missing data breaks the streak and leaves open incidents open.

Set `DISCORD_WEBHOOK_URL` in the root `.env` and run `npm run monitoring:notifications` in another terminal. All queued alerts, including backlog, go to the configured channel. Use a test channel during development. Temporary failures retry up to five total attempts. An interrupted send can result in a duplicate Discord message.

Stop the running commands with Ctrl+C, then run `docker compose stop` to preserve data.

## Atlas monitoring smoke test

For the shared Inviscid test setup, use `inviscid_monitoring_dev`. Set `MONGODB_URI` and `MONGODB_DB_NAME` in the ignored `server/.env`. The API and root monitoring commands load this file. Clear any inherited MongoDB settings that point to a different database, including a `MONITORING_DB_NAME` override.

First, verify the Atlas connection and data from the repo root. This check only reads MongoDB:

```bash
node.exe --env-file=server/.env --input-type=module -e '
import { dbConnection, closeConnection } from "./server/config/mongoConnection.js";
import { mongoUri, mongoDatabaseName } from "./server/config/mongoSettings.js";

try {
  if (!mongoUri.startsWith("mongodb+srv://")) throw new Error("Expected the Atlas URI");
  if (mongoDatabaseName !== "inviscid_monitoring_dev") throw new Error("Unexpected database name");
  const db = await dbConnection();
  await db.command({ ping: 1 });
  const organizations = await db.collection("organizations").estimatedDocumentCount();
  const monitors = await db.collection("monitors").estimatedDocumentCount();
  console.log({ database: db.databaseName, organizations, monitors });
  if (organizations === 0 || monitors === 0) throw new Error("Expected existing org and monitor data");
} catch (error) {
  console.error(error.name, error.codeName ?? error.code ?? "", error.name === "Error" ? error.message : "");
  process.exitCode = 1;
} finally {
  await closeConnection();
}
'
```


After the read-only check passes, start the local probe stack and target sync from the repo root:

```bash
docker compose up -d prometheus vetted-probe
npm run monitoring:sync
```

After a scrape interval, open the Prometheus Targets page at `http://127.0.0.1:9090/targets` and confirm the enabled Atlas monitors appear under `website`. Query `probe_success{job="website",monitor_id="670000000000000000000001"}` for the seeded example.com monitor. A fresh value of `1` confirms the probe succeeded.

Avoid running either seed against the shared database. Live incident delivery over Socket.IO is a separate smoke test.


## Weekly PDF report

Run this from the repo root with Node 24. The app seed and target sync use the MongoDB settings from the same server environment file.

```bash
npm ci
npm ci --prefix server
docker compose up -d --build
npm --prefix server run seed
npm run monitoring:sync
```

Wait for target sync and a successful scrape of the seeded `example.com` monitor (ID `670000000000000000000001`). Then generate Org1's report from a second terminal at the repo root:

```bash
npm --prefix server run report:weekly -- 660000000000000000000001
```

The command prints the PDF path under `report-output/` and replaces the previous file for that org. The PDF covers a rolling seven-day UTC window and includes uptime over recorded probes, mean probe time, sample counts, first and last sample times, and downtime within the period for overlapping monitoring incidents. Seeded app incident examples are separate from monitoring incidents. A monitor with no recorded probes shows **No data**.

## Backend entry points

Import these functions from `server/services/monitoring/`. Saved-monitor IDs are MongoDB ObjectIds converted to strings.

| Module                 | Function                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `quickCheck.js`        | `quickCheckWebsite(url)` runs a one-time probe. A target failure returns `success: false`. Invalid input and service errors throw.                                             |
| `monitoringService.js` | `getMonitorRegions(id)` returns status, last check time, and latency.                                                                                                          |
| `monitorHistory.js`    | `getMonitorHistory(id, options)` returns chart snapshots. Use whole Unix seconds, a window of at most seven days, and a step of at least 30 seconds with at most 2,000 points. |
| `monitorSummary.js`    | `getMonitorSummary(id, { window })` returns current status and sample-based uptime for `1h`, `24h`, or `7d`.                                                                   |
| `incidentQueries.js`   | `listMonitorIncidents(id, options)` returns a cursor-paginated list. `getMonitorIncident(id, incidentId)` returns details or `null`.                                           |
| `monitorTargetSync.js` | `syncMonitorTargets()` refreshes targets after a monitor changes. A sync error leaves the last target list in place.                                                           |

Timestamps are UTC and latency is in milliseconds through receipt of the HTTP response headers. Missing observations return `null`. Plot history by `evaluatedAt` and use `checkedAt` for the probe timestamp.

Mount `handleQuickCheck` from `quickCheckHandler.js` at `POST /api/checks/quick` after `express.json()` and before the catch-all 404. Send `{ "url": "https://example.com" }`. The local demo accepts only `example.com`. Results return HTTP 200, invalid input returns 400, and probe service errors return 502.

## Example responses

### Quick check

```json
{
  "url": "https://example.com/",
  "success": true,
  "httpStatus": 200,
  "responseTimeMs": 41,
  "checkedAt": "2026-12-12T00:41:26.695Z",
  "region": "local",
  "error": null
}
```

### Regional results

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

### Chart history (points abbreviated)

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

### Monitor summary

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

### Incident details

```json
{
  "incidentId": "de305d54-75b4-431b-adb2-eb6b9e546014",
  "monitorId": "000000000000000000000001",
  "region": "local",
  "target": "http://example.com/",
  "status": "resolved",
  "startedAt": "2026-12-12T00:00:00.000Z",
  "confirmedAt": "2026-12-12T00:01:00.000Z",
  "recoveredAt": "2026-12-12T00:01:30.000Z",
  "resolvedAt": "2026-12-12T00:02:00.000Z",
  "durationMs": 90000
}
```

Incident lists use the same incident objects inside { monitorId, incidents, nextCursor }, with nextCursor set to null on the last page.

These services use the development schema and local region. Routes must enforce monitor ownership. Saved monitors accept HTTP and HTTPS URLs on default ports that resolve to allowed public IPv4 addresses. The probe validates and pins the destination for each check, stops at redirects, and shares a dedicated Compose network with Prometheus. On a shared deployment, configure outbound network filtering to block internal and reserved destinations and limit web traffic to ports 80 and 443. The one-time quick-check route is limited to example.com for the demo.

Run `npm run test:incidents` for unit tests and `npm run test:incidents:integration` with MongoDB running.

`getAllOrgIncidents(orgId, monitorIds, { status, limit })` takes monitor ID strings from the authenticated org route. It returns incidents newest first, using the same incident objects shown above. `status` optionally filters to `open` or `resolved`. `limit` defaults to 20 and applies across the org.

```json
{
  "orgId": "000000000000000000000001",
  "incidents": []
}
```
