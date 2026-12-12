import { ensureIncidentStorage } from "./incidentStore.js";
import { evaluateAllMonitorIncidents } from "./incidentService.js";

let running = false;

export const startIncidentEvaluation = async ({ intervalMs = 30_000 } = {}) => {
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000) {
    throw new Error("Incident evaluation interval must be at least 1000 whole milliseconds");
  }

  if (running) throw new Error("Incident evaluation is already running in this process");
  running = true;

  try {
    await ensureIncidentStorage();
  } catch (error) {
    running = false;
    throw error;
  }

  let stopped = false;
  let timer;
  let inFlight;

  const run = async () => {
    try {
      const result = await evaluateAllMonitorIncidents();
      console.log("[incidents] Evaluation complete:", {
        monitors: result.results.length,
        transitions: result.results.reduce((count, item) => count + item.transitions.length, 0),
        errors: result.errors.length,
      });
      for (const error of result.errors) console.error("[incidents] Monitor failed:", error);
    } catch (error) {
      console.error("[incidents] Evaluation failed:", error.message);
    } finally {
      if (!stopped) timer = setTimeout(() => { inFlight = run(); }, intervalMs);
    }
  };

  inFlight = run();

  return async () => {
    stopped = true;
    clearTimeout(timer);
    await inFlight;
    running = false;
  };
};
