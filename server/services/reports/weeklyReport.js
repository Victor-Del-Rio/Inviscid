import { getOrgById } from "../../data/organizations.js";
import { getOrgMonitors } from "../../data/monitorData.js";
import { withIncidentDatabase } from "../monitoring/incidentStore.js";
import { queryPrometheusSamples } from "../monitoring/prometheus.js";
import { renderWeeklyReport } from "./renderWeeklyReport.js";

const weekSeconds = 7 * 24 * 60 * 60;

export const collectWeeklyReport = async (orgId) => {
  const org = await getOrgById(orgId);
  if (org.error) throw new Error(org.error);

  const result = await getOrgMonitors(orgId);
  if (result.error) throw new Error(result.error);

  const endSeconds = Math.floor(Date.now() / 1000);
  const end = new Date(endSeconds * 1000);
  const start = new Date((endSeconds - weekSeconds) * 1000);
  const monitors = result.data;
  if (monitors.length === 0) return { orgName: org.data.name, start, end, monitors, incidents: [] };

  const monitorIds = monitors.map(({ _id }) => _id);
  if (monitorIds.some((id) => !/^[a-f0-9]{24}$/i.test(id))) {
    throw new Error("Invalid monitor ID in report");
  }

  const selector = `{job="website",region="local",monitor_id=~"${monitorIds.join("|")}"}[7d]`;
  const queryOptions = { timeSeconds: endSeconds };
  const [successSeries, durationSeries, incidentRecords] = await Promise.all([
    queryPrometheusSamples(`probe_success${selector}`, queryOptions),
    queryPrometheusSamples(`probe_duration_seconds${selector}`, queryOptions),
    withIncidentDatabase((db) =>
      db.collection("incidents").find({
        monitorId: { $in: monitorIds },
        startedAt: { $lt: end },
        $or: [{ recoveredAt: null }, { recoveredAt: { $gt: start } }],
      }).sort({ startedAt: -1, _id: -1 }).toArray(),
    ),
  ]);

  const byId = new Map(monitors.map(({ _id, name }) => [
    _id, { name, samples: 0, successes: 0, first: Infinity, last: -Infinity, duration: 0, timings: 0 },
  ]));

  for (const { metric, values } of successSeries) {
    const monitor = byId.get(metric.monitor_id);
    if (!monitor) continue;
    for (const [timestamp, value] of values) {
      if ((value !== "0" && value !== "1") || !Number.isFinite(timestamp)) continue;
      monitor.samples += 1;
      monitor.successes += Number(value);
      monitor.first = Math.min(monitor.first, timestamp);
      monitor.last = Math.max(monitor.last, timestamp);
    }
  }

  for (const { metric, values } of durationSeries) {
    const monitor = byId.get(metric.monitor_id);
    if (!monitor) continue;
    for (const [, value] of values) {
      const seconds = Number(value);
      if (!Number.isFinite(seconds) || seconds < 0) continue;
      monitor.duration += seconds;
      monitor.timings += 1;
    }
  }

  return {
    orgName: org.data.name,
    start,
    end,
    monitors: [...byId.values()].map((monitor) => ({
      name: monitor.name,
      samples: monitor.samples,
      uptime: monitor.samples ? 100 * monitor.successes / monitor.samples : null,
      meanMs: monitor.timings ? 1000 * monitor.duration / monitor.timings : null,
      firstSample: monitor.samples ? new Date(monitor.first * 1000) : null,
      lastSample: monitor.samples ? new Date(monitor.last * 1000) : null,
    })),
    incidents: incidentRecords.map(({ monitorId, startedAt, recoveredAt }) => ({
      monitorName: byId.get(monitorId).name,
      startedAt,
      recoveredAt: recoveredAt && recoveredAt <= end ? recoveredAt : null,
      downtimeMs: Math.max(0, Math.min(end, recoveredAt ?? end) - Math.max(start, startedAt)),
    })),
  };
};

export const generateWeeklyReport = async (orgId) =>
  renderWeeklyReport(await collectWeeklyReport(orgId));
