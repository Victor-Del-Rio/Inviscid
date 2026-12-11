import { syncMonitorTargets } from "./monitorTargetSync.js";

export const startMonitoringReconciliation = ({ intervalMs = 30_000 } = {}) => {
  if (!Number.isFinite(intervalMs) || intervalMs < 1000) {
    throw new Error("Reconciliation interval must be at least 1000 ms");
  }

  let stopped = false;
  let timer;
  let inFlight;

  const run = async () => {
    try {
      const result = await syncMonitorTargets();
      console.log("[monitoring] Targets synchronized:", result);
    } catch (error) {
      console.error("[monitoring] Target sync failed:", error.message);
    } finally {
      if (!stopped) {
        timer = setTimeout(() => {
          inFlight = run();
        }, intervalMs);
      }
    }
  };

  inFlight = run();

  return async () => {
    stopped = true;
    clearTimeout(timer);
    await inFlight;
  };
};
