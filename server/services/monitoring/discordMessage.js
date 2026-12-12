export const formatDiscordNotification = ({ event, monitorId, payload }) => {
  const recovered = event === "incident.resolved";

  if (!recovered && event !== "incident.opened") {
    throw new Error("Unsupported notification event");
  }

  const lines = [
    recovered ? "Website recovered" : "Website outage confirmed",
    `Monitor: ${monitorId}`,
    `Region: ${payload.region}`,
    `First failed check: ${payload.startedAt}`,
  ];

  if (recovered) {
    lines.push(`First successful check: ${payload.recoveredAt}`);
    lines.push(`Recovery confirmed: ${payload.resolvedAt}`);
    lines.push(`Outage duration: ${Math.round(payload.durationMs / 1000)}s`);
  } else {
    lines.push(`Outage confirmed: ${payload.confirmedAt}`);
  }

  if (payload.target) {
    lines.push(`Site: ${new URL(payload.target).origin}`);
  }

  return {
    content: lines.join("\n").slice(0, 2000),
    allowed_mentions: { parse: [] },
  };
};
