export const queueIncidentNotification = async (
  db,
  { incidentId, monitorId, type },
) => {
  const events = {
    open: "incident.opened",
    resolve: "incident.resolved",
  };

  const event = events[type];

  if (!event) {
    throw new Error("Unsupported notification transition");
  }

  const incident = await db.collection("incidents").findOne({
    _id: incidentId,
    monitorId,
  });

  if (!incident) {
    throw new Error("Cannot queue notification for a missing incident");
  }

  const destinationId = "default-discord";
  const notificationId = `${incidentId}:${event}:${destinationId}`;
  const now = new Date();

  await db.collection("notifications").updateOne(
    { _id: notificationId },
    {
      $setOnInsert: {
        incidentId,
        monitorId,
        event,
        destinationId,
        channel: "discord",
        status: "pending",
        attempts: 0,
        createdAt: now,
        nextAttemptAt: now,
        sentAt: null,
        lastError: null,
        payload: {
          region: incident.region,
          target: incident.target ?? null,
          startedAt: incident.startedAt.toISOString(),
          confirmedAt: incident.confirmedAt.toISOString(),
          recoveredAt: incident.recoveredAt?.toISOString() ?? null,
          resolvedAt: incident.resolvedAt?.toISOString() ?? null,
          durationMs: incident.durationMs ?? null,
        },
      },
    },
    { upsert: true },
  );

  return { notificationId };
};
