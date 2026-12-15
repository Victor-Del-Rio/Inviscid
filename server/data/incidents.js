import { ObjectId } from "mongodb";
import { incident } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getAllIncidents = async () => {
  const incidentCollection = await incident();
  const incidents = await incidentCollection.find({}).toArray();

  return helpers.dataResult(incidents, "Could not retrieve incidents", 500, [
    "_id",
    "monitorId",
    "orgId",
  ]);
};

export const getIncidentById = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "Incident ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = id.trim();
  const incidentCollection = await incident();
  const foundIncident = await incidentCollection.findOne({
    _id: new ObjectId(trimmedId),
  });

  return helpers.dataResult(
    foundIncident,
    `Incident not found with id: ${trimmedId}`,
    404,
    ["_id", "monitorId", "orgId"],
  );
};

export const getIncidentsByOrg = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const incidentCollection = await incident();
  const incidents = await incidentCollection
    .find({ orgId: new ObjectId(trimmedOrgId) })
    .toArray();

  return helpers.dataResult(
    incidents,
    `Could not retrieve incidents for organization: ${trimmedOrgId}`,
    500,
    ["_id", "monitorId", "orgId"],
  );
};

export const getIncidentsByCauseCode = async (causeCode) => {
  if (typeof causeCode !== "number" || !Number.isInteger(causeCode)) {
    return { error: "causeCode must be an integer number", status: 400 };
  }
  if (causeCode !== 0 && (causeCode < 100 || causeCode > 599)) {
    return {
      error:
        "causeCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
      status: 400,
    };
  }

  const incidentCollection = await incident();
  const incidents = await incidentCollection.find({ causeCode }).toArray();

  return helpers.dataResult(
    incidents,
    `Could not retrieve incidents for causeCode: ${causeCode}`,
    500,
    ["_id", "monitorId", "orgId"],
  );
};

export const getOpenIncidents = async () => {
  const incidentCollection = await incident();
  const incidents = await incidentCollection.find({ status: "open" }).toArray();

  return helpers.dataResult(
    incidents,
    "Could not retrieve open incidents",
    500,
    ["_id", "monitorId", "orgId"],
  );
};

export const createIncident = async (
  monitorId,
  orgId,
  status,
  openedAt = new Date(),
  resolvedAt = null,
  durationOpen = 0,
  regions = [],
  causeCode,
  notes = null,
) => {
  if (!validations.isValidId(monitorId)) {
    return { error: "monitorId must be a valid ObjectId", status: 400 };
  }
  if (!validations.isValidId(orgId)) {
    return { error: "orgId must be a valid ObjectId", status: 400 };
  }

  if (
    !validations.isValidString(status, { minLength: 1 }) ||
    status.trim().length === 0
  ) {
    return { error: "status must be a non-empty string", status: 400 };
  }
  const nStatus = status.trim().toLowerCase();
  if (nStatus !== "open" && nStatus !== "resolved") {
    return { error: 'status must be either "open" or "resolved"', status: 400 };
  }

  if (openedAt === undefined || openedAt === null) {
    return { error: "openedAt must be provided", status: 400 };
  }
  const parsedOpenedAt =
    openedAt instanceof Date ? openedAt : new Date(openedAt);
  if (Number.isNaN(parsedOpenedAt.getTime())) {
    return { error: "openedAt must be a valid date", status: 400 };
  }

  let parsedResolvedAt = null;
  if (resolvedAt !== null && resolvedAt !== undefined) {
    const tempDate =
      resolvedAt instanceof Date ? resolvedAt : new Date(resolvedAt);
    if (Number.isNaN(tempDate.getTime())) {
      return { error: "resolvedAt must be a valid date or null", status: 400 };
    }
    parsedResolvedAt = tempDate;
  }

  if (
    typeof durationOpen !== "number" ||
    !Number.isFinite(durationOpen) ||
    durationOpen < 0
  ) {
    return {
      error: "durationOpen must be a non-negative finite number",
      status: 400,
    };
  }

  if (!Array.isArray(regions)) {
    return { error: "regions must be an array", status: 400 };
  }
  const formattedRegions = [];
  for (let i = 0; i < regions.length; i++) {
    if (
      !validations.isValidString(regions[i], { minLength: 1 }) ||
      regions[i].trim().length === 0
    ) {
      return {
        error: `regions[${i}] must be a non-empty string`,
        status: 400,
      };
    }
    formattedRegions.push(regions[i].trim());
  }

  if (typeof causeCode !== "number" || !Number.isInteger(causeCode)) {
    return { error: "causeCode must be an integer number", status: 400 };
  }
  if (causeCode !== 0 && (causeCode < 100 || causeCode > 599)) {
    return {
      error:
        "causeCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
      status: 400,
    };
  }

  let formattedNotes = null;
  if (notes !== null && notes !== undefined) {
    if (typeof notes !== "object" || Array.isArray(notes)) {
      return { error: "notes must be a valid object or null", status: 400 };
    }
    if (
      !validations.isValidString(notes.userID, { minLength: 1 }) ||
      notes.userID.trim().length === 0
    ) {
      return {
        error: "notes.userID must be a non-empty Firebase UID string",
        status: 400,
      };
    }
    if (
      !validations.isValidString(notes.note, { minLength: 1 }) ||
      notes.note.trim().length === 0
    ) {
      return { error: "notes.note must be a non-empty string", status: 400 };
    }

    let noteCreatedAt = new Date();
    if (notes.createdAt !== undefined) {
      if (notes.createdAt === null) {
        return { error: "notes.createdAt must be a valid date", status: 400 };
      }
      const parsedNoteDate =
        notes.createdAt instanceof Date
          ? notes.createdAt
          : new Date(notes.createdAt);
      if (Number.isNaN(parsedNoteDate.getTime())) {
        return { error: "notes.createdAt must be a valid date", status: 400 };
      }
      noteCreatedAt = parsedNoteDate;
    }

    formattedNotes = {
      userID: notes.userID.trim(),
      note: notes.note.trim(),
      createdAt: noteCreatedAt,
    };
  }

  const newIncident = {
    monitorId: new ObjectId(monitorId.trim()),
    orgId: new ObjectId(orgId.trim()),
    status: nStatus,
    openedAt: parsedOpenedAt,
    resolvedAt: parsedResolvedAt,
    durationOpen,
    regions: formattedRegions,
    causeCode,
    notes: formattedNotes,
  };

  const incidentCollection = await incident();
  const insertInfo = await incidentCollection.insertOne(newIncident);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create incident", status: 500 };
  }

  return helpers.dataResult(newIncident, "Could not create incident", 500, [
    "_id",
    "monitorId",
    "orgId",
  ]);
};

export const resolveIncident = async (id, resolvedAt = new Date()) => {
  if (!validations.isValidId(id)) {
    return { error: "Incident ID must be a valid ObjectId", status: 400 };
  }

  if (resolvedAt === undefined || resolvedAt === null) {
    return { error: "resolvedAt must be provided", status: 400 };
  }
  const parsedResolvedAt =
    resolvedAt instanceof Date ? resolvedAt : new Date(resolvedAt);
  if (Number.isNaN(parsedResolvedAt.getTime())) {
    return { error: "resolvedAt must be a valid date", status: 400 };
  }

  const trimmedId = id.trim();
  const objectId = new ObjectId(trimmedId);
  const incidentCollection = await incident();

  const existing = await incidentCollection.findOne({ _id: objectId });
  if (!existing) {
    return { error: `Incident not found with id: ${trimmedId}`, status: 404 };
  }
  if (existing.status === "resolved") {
    return { error: "Incident is already resolved", status: 400 };
  }

  const openedTime = new Date(existing.openedAt).getTime();
  if (parsedResolvedAt.getTime() < openedTime) {
    return {
      error: "resolvedAt cannot be earlier than openedAt",
      status: 400,
    };
  }

  const durationOpen = Math.floor(
    (parsedResolvedAt.getTime() - openedTime) / 1000,
  );

  const updatedIncident = await incidentCollection.findOneAndUpdate(
    { _id: objectId },
    {
      $set: {
        status: "resolved",
        resolvedAt: parsedResolvedAt,
        durationOpen,
      },
    },
    { returnDocument: "after" },
  );

  return helpers.dataResult(
    updatedIncident,
    `Incident not found with id: ${trimmedId}`,
    404,
    ["_id", "monitorId", "orgId"],
  );
};

export const addIncidentNote = async (id, userID, note) => {
  if (!validations.isValidId(id)) {
    return { error: "Incident ID must be a valid ObjectId", status: 400 };
  }
  if (
    !validations.isValidString(userID, { minLength: 1 }) ||
    userID.trim().length === 0
  ) {
    return {
      error: "userID must be a non-empty Firebase UID string",
      status: 400,
    };
  }
  if (
    !validations.isValidString(note, { minLength: 1 }) ||
    note.trim().length === 0
  ) {
    return { error: "note must be a non-empty string", status: 400 };
  }

  const trimmedId = id.trim();
  const noteObj = {
    userID: userID.trim(),
    note: note.trim(),
    createdAt: new Date(),
  };

  const incidentCollection = await incident();
  const updatedIncident = await incidentCollection.findOneAndUpdate(
    { _id: new ObjectId(trimmedId) },
    { $set: { notes: noteObj } },
    { returnDocument: "after" },
  );

  return helpers.dataResult(
    updatedIncident,
    `Incident not found with id: ${trimmedId}`,
    404,
    ["_id", "monitorId", "orgId"],
  );
};

export const getIncidentsByMonitor = async (monitorId) => {
  if (!validations.isValidId(monitorId)) {
    return { error: "Monitor ID must be a valid ObjectId", status: 400 };
  }

  const trimmedMonitorId = monitorId.trim();
  const incidentCollection = await incident();
  const incidents = await incidentCollection
    .find({ monitorId: new ObjectId(trimmedMonitorId) })
    .sort({ openedAt: -1 })
    .toArray();

  return helpers.dataResult(
    incidents,
    `Could not retrieve incidents for monitor: ${trimmedMonitorId}`,
    500,
    ["_id", "monitorId", "orgId"],
  );
};

export const getOpenIncidentsByOrg = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const incidentCollection = await incident();
  const incidents = await incidentCollection
    .find({ orgId: new ObjectId(trimmedOrgId), status: "open" })
    .sort({ openedAt: -1 })
    .toArray();

  return helpers.dataResult(
    incidents,
    `Could not retrieve open incidents for organization: ${trimmedOrgId}`,
    500,
    ["_id", "monitorId", "orgId"],
  );
};
