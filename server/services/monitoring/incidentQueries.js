import { withIncidentDatabase } from "./incidentStore.js";
import { createIncidentState } from "./incidentPolicy.js";

const serializeIncident = (document) => ({
  incidentId: document._id,
  monitorId: document.monitorId,
  region: document.region,
  target: document.target ?? null,
  status: document.status,
  startedAt: document.startedAt.toISOString(),
  confirmedAt: document.confirmedAt.toISOString(),
  recoveredAt: document.recoveredAt?.toISOString() ?? null,
  resolvedAt: document.resolvedAt?.toISOString() ?? null,
  durationMs: document.durationMs ?? null,
});

const validateIncidentId = (id) => {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    throw new Error("Invalid incident ID");
  }
};

export const listMonitorIncidents = async (
  monitorId,
  { status, limit = 20, cursor } = {},
) => {
  createIncidentState(monitorId);

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Incident limit must be between 1 and 100");
  }

  if (status !== undefined && !["open", "resolved"].includes(status)) {
    throw new Error("Incident status must be open or resolved");
  }

  const filter = { monitorId };
  if (status !== undefined) filter.status = status;

  if (cursor !== undefined) {
    let decoded;
    try {
      if (typeof cursor !== "string" || cursor.length > 1024) throw new Error();
      decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
      validateIncidentId(decoded.incidentId);
      if (
        typeof decoded.startedAt !== "string" ||
        !Number.isFinite(Date.parse(decoded.startedAt))
      ) {
        throw new Error();
      }
    } catch {
      throw new Error("Invalid incident cursor");
    }

    const startedAt = new Date(decoded.startedAt);
    filter.$or = [
      { startedAt: { $lt: startedAt } },
      { startedAt, _id: { $lt: decoded.incidentId } },
    ];
  }

  return withIncidentDatabase(async (db) => {
    const documents = await db
      .collection("incidents")
      .find(filter)
      .sort({ startedAt: -1, _id: -1 })
      .limit(limit + 1)
      .toArray();

    const hasMore = documents.length > limit;
    const page = documents.slice(0, limit);
    const last = page.at(-1);
    const nextCursor = hasMore
      ? Buffer.from(
          JSON.stringify({
            startedAt: last.startedAt.toISOString(),
            incidentId: last._id,
          }),
        ).toString("base64url")
      : null;

    return { monitorId, incidents: page.map(serializeIncident), nextCursor };
  });
};

export const getAllOrgIncidents = async (
  orgId,
  monitorIds,
  { status, limit = 20 } = {},
) => {
  if (typeof orgId !== "string" || orgId.trim() === "") {
    throw new Error("Invalid org ID");
  }

  if (!Array.isArray(monitorIds)) {
    throw new Error("Monitor IDs must be an array");
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Incident limit must be between 1 and 100");
  }

  if (status !== undefined && !["open", "resolved"].includes(status)) {
    throw new Error("Incident status must be open or resolved");
  }

  const uniqueMonitorIds = [...new Set(monitorIds)];
  for (const monitorId of uniqueMonitorIds) {
    createIncidentState(monitorId);
  }

  if (uniqueMonitorIds.length === 0) {
    return { orgId, incidents: [] };
  }

  const filter = { monitorId: { $in: uniqueMonitorIds } };
  if (status !== undefined) filter.status = status;

  return withIncidentDatabase(async (db) => {
    const documents = await db
      .collection("incidents")
      .find(filter)
      .sort({ startedAt: -1, _id: -1 })
      .limit(limit)
      .toArray();

    return { orgId, incidents: documents.map(serializeIncident) };
  });
};

export const getMonitorIncident = async (monitorId, incidentId) => {
  createIncidentState(monitorId);
  validateIncidentId(incidentId);

  return withIncidentDatabase(async (db) => {
    const document = await db.collection("incidents").findOne({
      _id: incidentId,
      monitorId,
    });

    return document ? serializeIncident(document) : null;
  });
};
