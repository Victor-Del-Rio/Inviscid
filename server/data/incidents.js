import { ObjectId } from "mongodb";
import { incident } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getAllIncidents = async () => {
  try {
    const incidentCollection = await incident();
    const incidents = await incidentCollection.find({}).toArray();

    if (!incidents) {
      return { error: "Could not retrieve incidents from database" };
    }

    for (let i = 0; i < incidents.length; i++) {
      incidents[i]._id = incidents[i]._id.toString();
      if (incidents[i].monitorId) {
        incidents[i].monitorId = incidents[i].monitorId.toString();
      }
      if (incidents[i].orgId) {
        incidents[i].orgId = incidents[i].orgId.toString();
      }
      if (incidents[i].notes && incidents[i].notes.userID) {
        incidents[i].notes.userID = incidents[i].notes.userID.toString();
      }
    }

    return incidents;
  } catch (e) {
    return { error: e.message || "Failed to get all incidents" };
  }
};

export const getIncidentById = async (id) => {
  if (id === undefined || id === null) {
    return { error: "Incident ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Incident ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Incident ID is not a valid ObjectId" };
  }

  try {
    const incidentCollection = await incident();
    const foundIncident = await incidentCollection.findOne({
      _id: new ObjectId(trimmedId),
    });

    if (!foundIncident) {
      return { error: `Incident not found with id: ${trimmedId}` };
    }

    foundIncident._id = foundIncident._id.toString();
    if (foundIncident.monitorId) {
      foundIncident.monitorId = foundIncident.monitorId.toString();
    }
    if (foundIncident.orgId) {
      foundIncident.orgId = foundIncident.orgId.toString();
    }
    if (foundIncident.notes && foundIncident.notes.userID) {
      foundIncident.notes.userID = foundIncident.notes.userID.toString();
    }

    return foundIncident;
  } catch (e) {
    return { error: e.message || "Failed to get incident by ID" };
  }
};

export const getIncidentsByOrg = async (orgId) => {
  if (orgId === undefined || orgId === null) {
    return { error: "Organization ID must be provided" };
  }
  if (
    !validations.isValidString(orgId, { minLength: 1 }) ||
    orgId.trim().length === 0
  ) {
    return { error: "Organization ID must be a non-empty string" };
  }

  const trimmedOrgId = orgId.trim();
  if (!ObjectId.isValid(trimmedOrgId)) {
    return { error: "Organization ID is not a valid ObjectId" };
  }

  try {
    const incidentCollection = await incident();
    const incidents = await incidentCollection
      .find({ orgId: new ObjectId(trimmedOrgId) })
      .toArray();

    if (!incidents) {
      return {
        error: `Could not retrieve incidents for organization: ${trimmedOrgId}`,
      };
    }

    for (let i = 0; i < incidents.length; i++) {
      incidents[i]._id = incidents[i]._id.toString();
      if (incidents[i].monitorId) {
        incidents[i].monitorId = incidents[i].monitorId.toString();
      }
      if (incidents[i].orgId) {
        incidents[i].orgId = incidents[i].orgId.toString();
      }
      if (incidents[i].notes && incidents[i].notes.userID) {
        incidents[i].notes.userID = incidents[i].notes.userID.toString();
      }
    }

    return incidents;
  } catch (e) {
    return { error: e.message || "Failed to get incidents by organization" };
  }
};

export const getIncidentsByCauseCode = async (causeCode) => {
  if (
    causeCode === undefined ||
    causeCode === null ||
    typeof causeCode !== "number" ||
    !Number.isInteger(causeCode)
  ) {
    return { error: "causeCode must be an integer number" };
  }
  if (causeCode !== 0 && (causeCode < 100 || causeCode > 599)) {
    return {
      error:
        "causeCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
    };
  }

  try {
    const incidentCollection = await incident();
    const incidents = await incidentCollection.find({ causeCode }).toArray();

    if (!incidents) {
      return {
        error: `Could not retrieve incidents for causeCode: ${causeCode}`,
      };
    }

    for (let i = 0; i < incidents.length; i++) {
      incidents[i]._id = incidents[i]._id.toString();
      if (incidents[i].monitorId) {
        incidents[i].monitorId = incidents[i].monitorId.toString();
      }
      if (incidents[i].orgId) {
        incidents[i].orgId = incidents[i].orgId.toString();
      }
      if (incidents[i].notes && incidents[i].notes.userID) {
        incidents[i].notes.userID = incidents[i].notes.userID.toString();
      }
    }

    return incidents;
  } catch (e) {
    return { error: e.message || "Failed to get incidents by causeCode" };
  }
};

export const getOpenIncidents = async () => {
  try {
    const incidentCollection = await incident();
    const incidents = await incidentCollection
      .find({ status: "open" })
      .toArray();

    if (!incidents) {
      return { error: "Could not retrieve open incidents from database" };
    }

    for (let i = 0; i < incidents.length; i++) {
      incidents[i]._id = incidents[i]._id.toString();
      if (incidents[i].monitorId) {
        incidents[i].monitorId = incidents[i].monitorId.toString();
      }
      if (incidents[i].orgId) {
        incidents[i].orgId = incidents[i].orgId.toString();
      }
      if (incidents[i].notes && incidents[i].notes.userID) {
        incidents[i].notes.userID = incidents[i].notes.userID.toString();
      }
    }

    return incidents;
  } catch (e) {
    return { error: e.message || "Failed to get open incidents" };
  }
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
  if (monitorId === undefined || monitorId === null) {
    return { error: "monitorId must be provided" };
  }
  if (
    !validations.isValidString(monitorId, { minLength: 1 }) ||
    monitorId.trim().length === 0
  ) {
    return { error: "monitorId must be a non-empty string" };
  }
  const trimmedMonitorId = monitorId.trim();
  if (!ObjectId.isValid(trimmedMonitorId)) {
    return { error: "monitorId is not a valid ObjectId" };
  }

  if (orgId === undefined || orgId === null) {
    return { error: "orgId must be provided" };
  }
  if (
    !validations.isValidString(orgId, { minLength: 1 }) ||
    orgId.trim().length === 0
  ) {
    return { error: "orgId must be a non-empty string" };
  }
  const trimmedOrgId = orgId.trim();
  if (!ObjectId.isValid(trimmedOrgId)) {
    return { error: "orgId is not a valid ObjectId" };
  }

  if (status === undefined || status === null) {
    return { error: "status must be provided" };
  }
  if (
    !validations.isValidString(status, { minLength: 1 }) ||
    status.trim().length === 0
  ) {
    return { error: "status must be a non-empty string" };
  }
  const normalizedStatus = status.trim().toLowerCase();
  if (normalizedStatus !== "open" && normalizedStatus !== "resolved") {
    return { error: 'status must be either "open" or "resolved"' };
  }

  if (openedAt === undefined || openedAt === null) {
    return { error: "openedAt must be provided" };
  }
  const parsedOpenedAt =
    openedAt instanceof Date ? openedAt : new Date(openedAt);
  if (Number.isNaN(parsedOpenedAt.getTime())) {
    return { error: "openedAt must be a valid date" };
  }

  let parsedResolvedAt = null;
  if (resolvedAt !== null && resolvedAt !== undefined) {
    const tempDate =
      resolvedAt instanceof Date ? resolvedAt : new Date(resolvedAt);
    if (Number.isNaN(tempDate.getTime())) {
      return { error: "resolvedAt must be a valid date or null" };
    }
    parsedResolvedAt = tempDate;
  }

  if (
    durationOpen === undefined ||
    durationOpen === null ||
    typeof durationOpen !== "number" ||
    !Number.isFinite(durationOpen) ||
    durationOpen < 0
  ) {
    return { error: "durationOpen must be a non-negative finite number" };
  }

  if (regions === undefined || regions === null || !Array.isArray(regions)) {
    return { error: "regions must be an array" };
  }
  const formattedRegions = [];
  for (let i = 0; i < regions.length; i++) {
    if (
      !validations.isValidString(regions[i], { minLength: 1 }) ||
      regions[i].trim().length === 0
    ) {
      return { error: `regions[${i}] must be a non-empty string` };
    }
    formattedRegions.push(regions[i].trim());
  }

  if (
    causeCode === undefined ||
    causeCode === null ||
    typeof causeCode !== "number" ||
    !Number.isInteger(causeCode)
  ) {
    return { error: "causeCode must be an integer number" };
  }
  if (causeCode !== 0 && (causeCode < 100 || causeCode > 599)) {
    return {
      error:
        "causeCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
    };
  }

  let formattedNotes = null;
  if (notes !== null && notes !== undefined) {
    if (typeof notes !== "object" || Array.isArray(notes)) {
      return { error: "notes must be a valid object or null" };
    }
    if (
      notes.userID === undefined ||
      notes.userID === null ||
      !validations.isValidString(notes.userID, { minLength: 1 }) ||
      notes.userID.trim().length === 0
    ) {
      return { error: "notes.userID must be a non-empty string" };
    }
    if (!ObjectId.isValid(notes.userID.trim())) {
      return { error: "notes.userID is not a valid ObjectId" };
    }
    if (
      notes.note === undefined ||
      notes.note === null ||
      !validations.isValidString(notes.note, { minLength: 1 }) ||
      notes.note.trim().length === 0
    ) {
      return { error: "notes.note must be a non-empty string" };
    }

    let noteCreatedAt = new Date();
    if (notes.createdAt !== undefined) {
      if (notes.createdAt === null) {
        return { error: "notes.createdAt must be a valid date" };
      }
      const parsedNoteDate =
        notes.createdAt instanceof Date
          ? notes.createdAt
          : new Date(notes.createdAt);
      if (Number.isNaN(parsedNoteDate.getTime())) {
        return { error: "notes.createdAt must be a valid date" };
      }
      noteCreatedAt = parsedNoteDate;
    }

    formattedNotes = {
      userID: new ObjectId(notes.userID.trim()),
      note: notes.note.trim(),
      createdAt: noteCreatedAt,
    };
  }

  try {
    const incidentCollection = await incident();

    const newIncident = {
      monitorId: new ObjectId(trimmedMonitorId),
      orgId: new ObjectId(trimmedOrgId),
      status: normalizedStatus,
      openedAt: parsedOpenedAt,
      resolvedAt: parsedResolvedAt,
      durationOpen,
      regions: formattedRegions,
      causeCode,
      notes: formattedNotes,
    };

    const insertInfo = await incidentCollection.insertOne(newIncident);
    if (!insertInfo || !insertInfo.acknowledged || !insertInfo.insertedId) {
      return { error: "Could not create incident" };
    }

    const createdIncident = await incidentCollection.findOne({
      _id: insertInfo.insertedId,
    });
    if (!createdIncident) {
      return { error: "Incident was created but could not be retrieved" };
    }

    createdIncident._id = createdIncident._id.toString();
    if (createdIncident.monitorId) {
      createdIncident.monitorId = createdIncident.monitorId.toString();
    }
    if (createdIncident.orgId) {
      createdIncident.orgId = createdIncident.orgId.toString();
    }
    if (createdIncident.notes && createdIncident.notes.userID) {
      createdIncident.notes.userID = createdIncident.notes.userID.toString();
    }

    return createdIncident;
  } catch (e) {
    return { error: e.message || "Failed to create incident" };
  }
};
