import { parseDiscordWebhookUrl } from "../server/services/monitoring/discordDelivery.js";
import { startNotificationDelivery } from "../server/services/monitoring/notificationRunner.js";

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
  parseDiscordWebhookUrl(process.env.DISCORD_WEBHOOK_URL);
  stop = await startNotificationDelivery();

  if (stopping) {
    await stop();
  } else {
    console.log("[notifications] Discord delivery worker enabled");
  }
} catch (error) {
  console.error("[notifications] Startup failed:", error.message);
  process.exitCode = 1;
}
