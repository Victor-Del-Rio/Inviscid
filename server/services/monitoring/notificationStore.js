import { withIncidentDatabase } from "./incidentStore.js";

export const ensureNotificationStorage = async () =>
  withIncidentDatabase(async (db) => {
    const notifications = db.collection("notifications");

    await notifications.createIndex(
      { incidentId: 1, event: 1, destinationId: 1 },
      {
        name: "one_notification_per_event_destination",
        unique: true,
      },
    );

    await notifications.createIndex(
      { status: 1, nextAttemptAt: 1, createdAt: 1 },
      { name: "pending_notification_delivery" },
    );

    await notifications.createIndex(
      { monitorId: 1, createdAt: -1 },
      { name: "monitor_notification_history" },
    );

    return {
      notifications: await notifications.indexes(),
    };
  });
