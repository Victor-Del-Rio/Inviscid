import { ObjectId } from "mongodb";
import { log } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getAllLogs = async () => {
  const logCollection = await log();
  const logs = await logCollection.find({}).toArray();

  return helpers.dataResult(logs, "Could not retrieve logs", 500, [
    "_id",
    "monitorId",
  ]);
};

export const getLogById = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "Log ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = id.trim();
  const logCollection = await log();
  const foundLog = await logCollection.findOne({ _id: new ObjectId(trimmedId) });

  return helpers.dataResult(
    foundLog,
    `Log not found with id: ${trimmedId}`,
    404,
    ["_id", "monitorId"],
  );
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
  if (!validations.isValidId(monitorId)) {
    return { error: "monitorId must be a valid ObjectId", status: 400 };
  }

  if (
    !validations.isValidString(region, { minLength: 1 }) ||
    region.trim().length === 0
  ) {
    return { error: "region must be a non-empty string", status: 400 };
  }

  if (typeof isDown !== "boolean") {
    return { error: "isDown must be a boolean", status: 400 };
  }

  if (typeof statusCode !== "number" || !Number.isInteger(statusCode)) {
    return { error: "statusCode must be an integer number", status: 400 };
  }
  if (statusCode !== 0 && (statusCode < 100 || statusCode > 599)) {
    return {
      error:
        "statusCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
      status: 400,
    };
  }

  if (
    typeof responseTime !== "number" ||
    !Number.isFinite(responseTime) ||
    responseTime < 0
  ) {
    return {
      error: "responseTime must be a non-negative finite number",
      status: 400,
    };
  }

  if (typeof errorMsg !== "string") {
    return { error: "errorMsg must be a string", status: 400 };
  }

  if (lastChecked === undefined || lastChecked === null) {
    return { error: "lastChecked must be provided", status: 400 };
  }
  const parsedLastChecked =
    lastChecked instanceof Date ? lastChecked : new Date(lastChecked);
  if (Number.isNaN(parsedLastChecked.getTime())) {
    return { error: "lastChecked must be a valid date", status: 400 };
  }

  const newLog = {
    monitorId: new ObjectId(monitorId.trim()),
    region: region.trim(),
    isDown,
    statusCode,
    responseTime,
    errorMsg: errorMsg.trim(),
    lastChecked: parsedLastChecked,
  };

  const logCollection = await log();
  const insertInfo = await logCollection.insertOne(newLog);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create log", status: 500 };
  }

  return helpers.dataResult(newLog, "Could not create log", 500, [
    "_id",
    "monitorId",
  ]);
};

export const deleteLog = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "Log ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = id.trim();
  const logCollection = await log();
  const deletedLog = await logCollection.findOneAndDelete({
    _id: new ObjectId(trimmedId),
  });

  return helpers.dataResult(
    deletedLog,
    `Log not found with id: ${trimmedId}`,
    404,
    ["_id", "monitorId"],
  );
};

export const getLogsByRegion = async (region) => {
  if (
    !validations.isValidString(region, { minLength: 1 }) ||
    region.trim().length === 0
  ) {
    return { error: "region must be a non-empty string", status: 400 };
  }

  const trimmedRegion = region.trim();
  const logCollection = await log();
  const logs = await logCollection.find({ region: trimmedRegion }).toArray();

  return helpers.dataResult(
    logs,
    `Could not retrieve logs for region: ${trimmedRegion}`,
    500,
    ["_id", "monitorId"],
  );
};

export const getLogsByStatusCode = async (statusCode) => {
  if (typeof statusCode !== "number" || !Number.isInteger(statusCode)) {
    return { error: "statusCode must be an integer number", status: 400 };
  }
  if (statusCode !== 0 && (statusCode < 100 || statusCode > 599)) {
    return {
      error:
        "statusCode must be 0 (network/timeout error) or a valid HTTP status code (100-599)",
      status: 400,
    };
  }

  const logCollection = await log();
  const logs = await logCollection.find({ statusCode }).toArray();

  return helpers.dataResult(
    logs,
    `Could not retrieve logs for statusCode: ${statusCode}`,
    500,
    ["_id", "monitorId"],
  );
};
