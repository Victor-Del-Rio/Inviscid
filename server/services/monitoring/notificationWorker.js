import { randomUUID } from "node:crypto";
import { deliverDiscordNotification } from "./discordDelivery.js";
import { withIncidentDatabase } from "./incidentStore.js";

const MAX_ATTEMPTS = 5;
const LEASE_MS = 60_000;

export const processNextNotification = async ({
  deliver = deliverDiscordNotification,
} = {}) =>
  withIncidentDatabase(async (db) => {
    const notifications = db.collection("notifications");
    const now = new Date();
    const claimId = randomUUID();

    await notifications.updateMany(
      {
        channel: "discord",
        destinationId: "default-discord",
        attempts: { $gte: MAX_ATTEMPTS },
        $or: [
          { status: "pending" },
          { status: "processing", leaseUntil: { $lte: now } },
        ],
      },
      {
        $set: {
          status: "failed",
          nextAttemptAt: null,
          lastError: "Delivery attempt limit reached without confirmation",
        },
        $unset: { claimId: "", leaseUntil: "" },
      },
    );

    const notification = await notifications.findOneAndUpdate(
      {
        channel: "discord",
        destinationId: "default-discord",
        attempts: { $lt: MAX_ATTEMPTS },
        $or: [
          { status: "pending", nextAttemptAt: { $lte: now } },
          { status: "processing", leaseUntil: { $lte: now } },
        ],
      },
      {
        $inc: { attempts: 1 },
        $set: {
          status: "processing",
          claimId,
          leaseUntil: new Date(now.getTime() + LEASE_MS),
        },
      },
      {
        sort: { nextAttemptAt: 1, createdAt: 1, _id: 1 },
        returnDocument: "after",
      },
    );

    if (!notification) return null;

    const attempts = notification.attempts;
    let result;

    try {
      result = await deliver(notification);
    } catch {
      result = {
        delivered: false,
        retryable: false,
        error: "Discord delivery configuration or payload is invalid",
      };
    }

    const finishedAt = new Date();
    const shouldRetry =
      !result.delivered && result.retryable && attempts < MAX_ATTEMPTS;

    const status = result.delivered
      ? "sent"
      : shouldRetry
        ? "pending"
        : "failed";

    const retryDelayMs = shouldRetry
      ? Math.max(30_000 * 2 ** (attempts - 1), result.retryAfterMs ?? 0)
      : 0;

    const update = await notifications.updateOne(
      { _id: notification._id, status: "processing", claimId },
      {
        $set: {
          status,
          attempts,
          sentAt: result.delivered ? finishedAt : null,
          nextAttemptAt: shouldRetry
            ? new Date(finishedAt.getTime() + retryDelayMs)
            : null,
          lastError: result.delivered ? null : result.error,
        },
        $unset: { claimId: "", leaseUntil: "" },
      },
    );

    if (update.matchedCount !== 1) {
      throw new Error(
        "Notification claim expired before delivery was recorded",
      );
    }

    return { notificationId: notification._id, status, attempts };
  });
