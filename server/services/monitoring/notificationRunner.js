import { ensureNotificationStorage } from "./notificationStore.js";
import { processNextNotification } from "./notificationWorker.js";

export const startNotificationDelivery = async ({
  intervalMs = 5000,
  initialize = ensureNotificationStorage,
  processNext = processNextNotification,
} = {}) => {
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 100) {
    throw new Error("Notification polling interval must be at least 100 ms");
  }

  await initialize();

  let stopped = false;
  let timer;
  let inFlight;

  const run = async () => {
    try {
      await processNext();
    } catch (error) {
      console.error("[notifications] Worker error:", error.message);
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
