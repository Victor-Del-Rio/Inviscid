import { formatDiscordNotification } from "./discordMessage.js";

export const parseDiscordWebhookUrl = (webhookUrl) => {
  let url;

  try {
    url = new URL(webhookUrl);
  } catch {
    throw new Error("Configure a valid DISCORD_WEBHOOK_URL");
  }

  if (
    url.origin !== "https://discord.com" ||
    url.username ||
    url.password ||
    !/^\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/.test(url.pathname)
  ) {
    throw new Error("Configure a valid Discord HTTPS webhook URL");
  }

  return url;
};

export const deliverDiscordNotification = async (
  notification,
  { webhookUrl = process.env.DISCORD_WEBHOOK_URL, fetchImpl = fetch } = {},
) => {
  const url = parseDiscordWebhookUrl(webhookUrl);
  url.searchParams.set("wait", "true");

  const body = JSON.stringify(formatDiscordNotification(notification));

  let response;

  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return {
      delivered: false,
      retryable: true,
      error: "Discord webhook request failed",
    };
  }

  if (response.ok) {
    return { delivered: true };
  }

  const result = {
    delivered: false,
    retryable: response.status === 429 || response.status >= 500,
    error: `Discord returned HTTP ${response.status}`,
  };

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");
    const seconds = Number(retryAfter);

    if (retryAfter && Number.isFinite(seconds) && seconds > 0) {
      result.retryAfterMs = Math.ceil(seconds * 1000);
    }
  }

  return result;
};
