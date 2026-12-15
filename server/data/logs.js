import { ObjectId } from "mongodb";
import { log } from "../config/mongoCollections.js";
import { validations } from "../utils/validations.js";

export const getAllLogs = async () => {
  try {
    const logCollection = await log();
    const logs = await logCollection.find({}).toArray();

    if (!logs) {
      return { error: "Could not retrieve logs from database" };
    }

    for (let i = 0; i < logs.length; i++) {
      logs[i]._id = logs[i]._id.toString();
      if (logs[i].monitorId) {
        logs[i].monitorId = logs[i].monitorId.toString();
      }
    }

    return logs;
  } catch (e) {
    return { error: e.message || "Failed to get all logs" };
  }
};

export const getLogById = async (id) => {
  if (id === undefined || id === null) {
    return { error: "Log ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Log ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Log ID is not a valid ObjectId" };
  }

  try {
    const logCollection = await log();
    const foundLog = await logCollection.findOne({
      _id: new ObjectId(trimmedId),
    });

    if (!foundLog) {
      return { error: `Log not found with id: ${trimmedId}` };
    }

    foundLog._id = foundLog._id.toString();
    if (foundLog.monitorId) {
      foundLog.monitorId = foundLog.monitorId.toString();
    }

    return foundLog;
  } catch (e) {
    return { error: e.message || "Failed to get log by ID" };
  }
};

export const createLog = async (
  monitorId,
  region,
  isDown,
  statusCode,
  responseTime,
  errorMsg = "",
  lastChecked = new Date(),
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

  if (region === undefined || region === null) {
    return { error: "region must be provided" };
  }
  if (
    !validations.isValidString(region, { minLength: 1 }) ||
    region.trim().length === 0
  ) {
    return { error: "region must be a non-empty string" };
  }

  if (isDown === undefined || isDown === null || typeof isDown !== "boolean") {
    return { error: "isDown must be a boolean" };
  }

  if (
    statusCode === undefined ||
    statusCode === null ||
    typeof statusCode !== "number" ||
    !Number.isInteger(statusCode)
  ) {
    return { error: "statusCode must be an integer number" };
  }
  if (statusCode !== 0 && (statusCode < 100 || statusCode > 599)) {
    return {
      error:
        "statusCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
    };
  }

  if (
    responseTime === undefined ||
    responseTime === null ||
    typeof responseTime !== "number" ||
    !Number.isFinite(responseTime) ||
    responseTime < 0
  ) {
    return { error: "responseTime must be a non-negative finite number" };
  }

  if (
    errorMsg === undefined ||
    errorMsg === null ||
    typeof errorMsg !== "string"
  ) {
    return { error: "errorMsg must be a string" };
  }

  if (lastChecked === undefined || lastChecked === null) {
    return { error: "lastChecked must be provided" };
  }
  const parsedLastChecked =
    lastChecked instanceof Date ? lastChecked : new Date(lastChecked);
  if (Number.isNaN(parsedLastChecked.getTime())) {
    return { error: "lastChecked must be a valid date" };
  }

  try {
    const logCollection = await log();

    const newLog = {
      monitorId: new ObjectId(trimmedMonitorId),
      region: region.trim(),
      isDown,
      statusCode,
      responseTime,
      errorMsg: errorMsg.trim(),
      lastChecked: parsedLastChecked,
    };

    const insertInfo = await logCollection.insertOne(newLog);
    if (!insertInfo || !insertInfo.acknowledged || !insertInfo.insertedId) {
      return { error: "Could not create log" };
    }

    const createdLog = await logCollection.findOne({
      _id: insertInfo.insertedId,
    });
    if (!createdLog) {
      return { error: "Log was created but could not be retrieved" };
    }

    createdLog._id = createdLog._id.toString();
    if (createdLog.monitorId) {
      createdLog.monitorId = createdLog.monitorId.toString();
    }

    return createdLog;
  } catch (e) {
    return { error: e.message || "Failed to create log" };
  }
};

export const deleteLog = async (id) => {
  if (id === undefined || id === null) {
    return { error: "Log ID must be provided" };
  }
  if (
    !validations.isValidString(id, { minLength: 1 }) ||
    id.trim().length === 0
  ) {
    return { error: "Log ID must be a non-empty string" };
  }

  const trimmedId = id.trim();
  if (!ObjectId.isValid(trimmedId)) {
    return { error: "Log ID is not a valid ObjectId" };
  }

  try {
    const logCollection = await log();
    const deletedLog = await logCollection.findOneAndDelete({
      _id: new ObjectId(trimmedId),
    });

    if (!deletedLog) {
      return {
        error: `Could not delete log; no log found with id: ${trimmedId}`,
      };
    }

    deletedLog._id = deletedLog._id.toString();
    if (deletedLog.monitorId) {
      deletedLog.monitorId = deletedLog.monitorId.toString();
    }

    return deletedLog;
  } catch (e) {
    return { error: e.message || "Failed to delete log" };
  }
};

export const getLogsByRegion = async (region) => {
  if (region === undefined || region === null) {
    return { error: "region must be provided" };
  }
  if (
    !validations.isValidString(region, { minLength: 1 }) ||
    region.trim().length === 0
  ) {
    return { error: "region must be a non-empty string" };
  }

  const trimmedRegion = region.trim();

  try {
    const logCollection = await log();
    const logs = await logCollection.find({ region: trimmedRegion }).toArray();

    if (!logs) {
      return { error: `Could not retrieve logs for region: ${trimmedRegion}` };
    }

    for (let i = 0; i < logs.length; i++) {
      logs[i]._id = logs[i]._id.toString();
      if (logs[i].monitorId) {
        logs[i].monitorId = logs[i].monitorId.toString();
      }
    }

    return logs;
  } catch (e) {
    return { error: e.message || "Failed to get logs by region" };
  }
};

export const getLogsByStatusCode = async (statusCode) => {
  if (
    statusCode === undefined ||
    statusCode === null ||
    typeof statusCode !== "number" ||
    !Number.isInteger(statusCode)
  ) {
    return { error: "statusCode must be an integer number" };
  }
  if (statusCode !== 0 && (statusCode < 100 || statusCode > 599)) {
    return {
      error:
        "statusCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
    };
  }

  try {
    const logCollection = await log();
    const logs = await logCollection.find({ statusCode }).toArray();

    if (!logs) {
      return { error: `Could not retrieve logs for statusCode: ${statusCode}` };
    }

    for (let i = 0; i < logs.length; i++) {
      logs[i]._id = logs[i]._id.toString();
      if (logs[i].monitorId) {
        logs[i].monitorId = logs[i].monitorId.toString();
      }
    }

    return logs;
  } catch (e) {
    return { error: e.message || "Failed to get logs by statusCode" };
  }
};
