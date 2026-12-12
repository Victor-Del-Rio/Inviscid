import { startIncidentEvaluation } from "../server/services/monitoring/incidentRunner.js";

let stop;
let stopping = false;

const shutdown = async () => {
  if (stopping) return;
  stopping = true;
  if (stop) await stop();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

try {
  stop = await startIncidentEvaluation();
  if (stopping) await stop();
} catch (error) {
  console.error("[incidents] Startup failed:", error.message);
  process.exitCode = 1;
}
