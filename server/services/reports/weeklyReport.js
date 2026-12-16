import PDFDocument from "pdfkit";
import { getOrgById } from "../../data/organizations.js";
import { getOrgMonitors } from "../../data/monitorData.js";
import { withIncidentDatabase } from "../monitoring/incidentStore.js";
import { queryPrometheus } from "../monitoring/prometheus.js";

const weekSeconds = 7 * 24 * 60 * 60;
const formatTime = (date) => date.toISOString().replace("T", " ").slice(0, 16) + " UTC";

export const generateWeeklyReport = async (orgId) => {
  const orgResult = await getOrgById(orgId);
  if (orgResult.error) throw new Error(orgResult.error);

  const monitorResult = await getOrgMonitors(orgId);
  if (monitorResult.error) throw new Error(monitorResult.error);

  const monitors = monitorResult.data;
  const monitorIds = monitors.map(({ _id }) => _id);
  const endSeconds = Math.floor(Date.now() / 1000);
  const end = new Date(endSeconds * 1000);
  const start = new Date((endSeconds - weekSeconds) * 1000);
  const names = new Map(monitors.map(({ _id, name }) => [_id, name]));
  const rows = new Map();
  let incidents = [];

  if (monitorIds.length > 0) {
    if (monitorIds.some((id) => !/^[a-f0-9]{24}$/i.test(id))) {
      throw new Error("Invalid monitor ID in report");
    }

    const labels = `{job="website",region="local",monitor_id=~"${monitorIds.join("|")}"}`;
    const successes = `probe_success${labels}[7d] @ ${endSeconds}`;
    const durations = `probe_duration_seconds${labels}[7d] @ ${endSeconds}`;

    const [counts, passed, latency, overlappingIncidents] = await Promise.all([
      queryPrometheus(`sum by (monitor_id) (count_over_time(${successes}))`),
      queryPrometheus(`sum by (monitor_id) (sum_over_time(${successes}))`),
      queryPrometheus(
        `1000 * sum by (monitor_id) (sum_over_time(${durations})) / sum by (monitor_id) (count_over_time(${durations}))`,
      ),
      withIncidentDatabase((db) =>
        db.collection("incidents").find({
          monitorId: { $in: monitorIds },
          startedAt: { $lt: end },
          $or: [{ recoveredAt: null }, { recoveredAt: { $gt: start } }],
        }).sort({ startedAt: -1, _id: -1 }).toArray(),
      ),
    ]);

    const valuesById = (series) => new Map(
      series.map(({ metric, value }) => [metric.monitor_id, Number(value[1])]),
    );

    const sampleCounts = valuesById(counts);
    const successfulCounts = valuesById(passed);
    const averages = valuesById(latency);
    for (const id of monitorIds) {
      rows.set(id, {
        samples: sampleCounts.get(id) ?? 0,
        successes: successfulCounts.get(id) ?? 0,
        averageMs: averages.get(id),
      });
    }

    incidents = overlappingIncidents;
  }

  const document = new PDFDocument({ margin: 48, info: { Title: "Inviscid weekly report" } });
  const chunks = [];
  const completed = new Promise((resolve, reject) => {
    document.on("data", (chunk) => chunks.push(chunk));
    document.once("end", () => resolve(Buffer.concat(chunks)));
    document.once("error", reject);
  });

  document.fontSize(24).text("Inviscid weekly report");
  document.moveDown(0.5).fontSize(14).text(orgResult.data.name);
  document.fontSize(10).text(`${formatTime(start)} to ${formatTime(end)}`);
  document.moveDown().fontSize(16).text("Monitors");
  document.fontSize(10).text("Uptime is the share of recorded probes that succeeded.");
  document.moveDown(0.5);
  if (monitors.length === 0) document.text("No monitors in this organization.");

  for (const monitor of monitors) {
    const { samples, successes, averageMs } = rows.get(monitor._id);
    const uptime = samples > 0 ? `${(100 * successes / samples).toFixed(2)}%` : "No data";
    const average = Number.isFinite(averageMs) ? `${averageMs.toFixed(1)} ms` : "No data";
    document.fontSize(12).text(monitor.name);
    document.fontSize(10).text(`Uptime: ${uptime}   Mean probe time: ${average}   Samples: ${samples}`);
    document.moveDown(0.5);
  }

  document.moveDown().fontSize(16).text("Incidents").fontSize(10);
  if (incidents.length === 0) document.text("No recorded incidents overlap this period.");

  for (const incident of incidents) {
    const recovery = incident.recoveredAt && incident.recoveredAt < end
      ? formatTime(incident.recoveredAt)
      : "Ongoing at period end";
    document.text(`${names.get(incident.monitorId)} | Started ${formatTime(incident.startedAt)} | Recovery: ${recovery}`);
    document.moveDown(0.5);
  }

  document.end();
  return completed;
};
