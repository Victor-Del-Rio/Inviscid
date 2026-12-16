import PDFDocument from "pdfkit";

const formatTime = (date) => date.toISOString().replace("T", " ").slice(0, 16) + " UTC";

export const renderWeeklyReport = ({ orgName, start, end, monitors, incidents }) => {
  const document = new PDFDocument({ margin: 48, info: { Title: "Inviscid weekly report" } });
  const chunks = [];
  const completed = new Promise((resolve, reject) => {
    document.on("data", (chunk) => chunks.push(chunk));
    document.once("end", () => resolve(Buffer.concat(chunks)));
    document.once("error", reject);
  });

  document.fontSize(24).text("Inviscid weekly report");
  document.moveDown(0.5).fontSize(14).text(orgName);
  document.fontSize(10).text(`${formatTime(start)} to ${formatTime(end)}`);
  document.moveDown().fontSize(16).text("Monitors");
  document.fontSize(10).text("Uptime is the share of recorded probes that succeeded. Gaps between samples may occur.");
  document.moveDown(0.5);
  if (monitors.length === 0) document.text("No monitors in this organization.");

  for (const monitor of monitors) {
    const uptime = monitor.uptime === null ? "No data" : `${monitor.uptime.toFixed(2)}%`;
    const mean = monitor.meanMs === null ? "No data" : `${monitor.meanMs.toFixed(1)} ms`;
    document.fontSize(12).text(monitor.name);
    document.fontSize(10).text(`Uptime: ${uptime}   Mean probe time: ${mean}   Samples: ${monitor.samples}`);
    if (monitor.firstSample) {
      document.text(`First sample: ${formatTime(monitor.firstSample)}`);
      document.text(`Last sample: ${formatTime(monitor.lastSample)}`);
    }
    document.moveDown(0.5);
  }

  document.moveDown().fontSize(16).text("Incidents").fontSize(10);
  if (incidents.length === 0) document.text("No recorded incidents overlap this period.");

  for (const incident of incidents) {
    const recovery = incident.recoveredAt ? formatTime(incident.recoveredAt) : "Ongoing at period end";
    document.fontSize(12).text(incident.monitorName);
    document.fontSize(10).text(`Started: ${formatTime(incident.startedAt)}`);
    document.text(`Recovery: ${recovery}`);
    document.text(`Downtime in period: ${(incident.downtimeMs / 60000).toFixed(1)} min`);
    document.moveDown(0.5);
  }

  document.end();
  return completed;
};
