import { ObjectId } from "mongodb";
import { monitor } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const createMonitor = async (
  orgId,
  name,
  url,
  intervalSeconds,
  regions,
  enabled,
  createdBy,
) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Org ID must be a valid Object ID.", status: 400 };
  }
  orgId = orgId.trim();

  if (!validations.isValidName(name)) {
    return {
      error:
        "Name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
      status: 400,
    };
  }
  name = name.trim();

  if (
    !intervalSeconds ||
    typeof intervalSeconds !== "number" ||
    !Number.isSafeInteger(intervalSeconds) ||
    intervalSeconds !== 30
  ) {
    return { error: "Interval seconds must be 30.", status: 400 };
  }

  if (typeof url !== "string" || !validations.isValidUrl(url.trim())) {
    return { error: "URL must be a valid URL string.", status: 400 };
  }
  url = url.trim();

  if (
    !regions ||
    !Array.isArray(regions) ||
    regions.length !== 1 ||
    regions[0] !== "local"
  ) {
    return { error: "Regions must be exactly ['local'].", status: 400 };
  }

  if (typeof enabled !== "boolean") {
    return { error: "Enabled status must be true or false.", status: 400 };
  }

  if (!createdBy || typeof createdBy !== "string" || !createdBy.trim()) {
    return { error: "CreatedBy must be a Firebase ID string.", status: 400 };
  }
  createdBy = createdBy.trim();

  const monitorObj = {
    _id: new ObjectId(),
    orgId: new ObjectId(orgId),
    name,
    url,
    intervalSeconds,
    regions,
    enabled,
    createdBy,
    createdAt: new Date(),
  };

  const monitorsCollection = await monitor();
  const insertInfo = await monitorsCollection.insertOne(monitorObj);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create monitor.", status: 500 };
  }

  return helpers.dataResult(monitorObj, "Could not create monitor.", 500, [
    "_id",
    "orgId",
  ]);
};

export const getMonitorById = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "ID supplied must be a valid ObjectId.", status: 400 };
  }
  const monitorId = id.trim();

  const monitorsCollection = await monitor();
  const foundMonitor = await monitorsCollection.findOne({
    _id: new ObjectId(monitorId),
  });
  return helpers.dataResult(foundMonitor, "Monitor not found.", 404, [
    "_id",
    "orgId",
  ]);
};

export const getOrgMonitors = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "Org ID must be a valid Object ID string.", status: 400 };
  }
  const orgId = id.trim();

  const monitorsCollection = await monitor();
  const orgMonitors = await monitorsCollection
    .find({ orgId: new ObjectId(orgId) })
    .toArray();

  return helpers.dataResult(
    orgMonitors,
    "Could not fetch the org's monitors.",
    500,
    ["_id", "orgId"],
  );
};

export const patchMonitor = async (monitorId, updateObj) => {
  if (!validations.isValidId(monitorId)) {
    return { error: "Monitor ID must be a valid Object ID.", status: 400 };
  }
  monitorId = monitorId.trim();

  if (!updateObj || typeof updateObj !== "object" || Array.isArray(updateObj)) {
    return { error: "updateObj must be a valid object.", status: 400 };
  }

  const patchObj = {};

  if (updateObj.name !== undefined) {
    if (!validations.isValidName(updateObj.name)) {
      return {
        error:
          "Name supplied must be 1-50 characters in length and can only contain letters, numbers, spaces, and the following special character symbols: -_'&.",
        status: 400,
      };
    }
    patchObj.name = updateObj.name.trim();
  }

  if (updateObj.url !== undefined) {
    if (
      typeof updateObj.url !== "string" ||
      !validations.isValidUrl(updateObj.url.trim())
    ) {
      return { error: "URL supplied must be a valid URL string.", status: 400 };
    }
    patchObj.url = updateObj.url.trim();
  }

  if (updateObj.enabled !== undefined) {
    if (typeof updateObj.enabled !== "boolean") {
      return { error: "Enabled status must be true or false.", status: 400 };
    }
    patchObj.enabled = updateObj.enabled;
  }

  if (Object.keys(patchObj).length === 0) {
    return {
      error:
        "At least one updated field must be specified to complete an update.",
      status: 400,
    };
  }

  const monitorsCollection = await monitor();
  const updatedMonitor = await monitorsCollection.findOneAndUpdate(
    { _id: new ObjectId(monitorId) },
    { $set: patchObj },
    { returnDocument: "after" },
  );

  return helpers.dataResult(updatedMonitor, "Monitor not found.", 404, [
    "_id",
    "orgId",
  ]);
};

export const deleteMonitor = async (monitorId) => {
  if (!validations.isValidId(monitorId)) {
    return {
      error: "Monitor ID must be a valid Object ID string.",
      status: 400,
    };
  }
  monitorId = monitorId.trim();

  const monitorsCollection = await monitor();
  const deletedMonitor = await monitorsCollection.findOneAndDelete({
    _id: new ObjectId(monitorId),
  });

  return helpers.dataResult(deletedMonitor, "Monitor not found.", 404, [
    "_id",
    "orgId",
  ]);
};
