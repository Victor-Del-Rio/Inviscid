import { startMonitoringReconciliation } from "../server/services/monitoring/reconciliation.js";

const stop = startMonitoringReconciliation();

let shuttingDown = false;

const shutdown = async () => {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("\n[monitoring] Stopping reconciliation...");
  await stop();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
