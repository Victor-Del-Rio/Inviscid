import { ObjectId } from "mongodb";
import { report } from "../config/mongoCollections.js";
import * as validations from "../utils/validations.js";
import * as helpers from "../utils/helpers.js";

export const getAllReports = async () => {
  const reportCollection = await report();
  const reports = await reportCollection.find({}).toArray();

  return helpers.dataResult(reports, "Could not retrieve reports", 500, [
    "_id",
    "orgId",
  ]);
};

export const getReportById = async (id) => {
  if (!validations.isValidId(id)) {
    return { error: "Report ID must be a valid ObjectId", status: 400 };
  }

  const trimmedId = id.trim();
  const reportCollection = await report();
  const foundReport = await reportCollection.findOne({ _id: new ObjectId(trimmedId) });

  return helpers.dataResult(
    foundReport,
    `Report not found with id: ${trimmedId}`,
    404,
    ["_id", "orgId"],
  );
};

export const getReportByOrg = async (orgId) => {
  if (!validations.isValidId(orgId)) {
    return { error: "Organization ID must be a valid ObjectId", status: 400 };
  }

  const trimmedOrgId = orgId.trim();
  const reportCollection = await report();
  const reports = await reportCollection
    .find({ orgId: new ObjectId(trimmedOrgId) })
    .toArray();

  return helpers.dataResult(
    reports,
    `Could not retrieve reports for organization: ${trimmedOrgId}`,
    500,
    ["_id", "orgId"],
  );
};

export const createReport = async (
  orgId,
  reportPeriod,
  s3Url,
  generatedAt = new Date(),
) => {
  if (!validations.isValidId(orgId)) {
    return { error: "orgId must be a valid ObjectId", status: 400 };
  }

  if (
    !reportPeriod ||
    typeof reportPeriod !== "object" ||
    Array.isArray(reportPeriod)
  ) {
    return { error: "reportPeriod must be a valid object", status: 400 };
  }

  if (
    !validations.isValidString(reportPeriod.frequency, { minLength: 1 }) ||
    reportPeriod.frequency.trim().length === 0
  ) {
    return {
      error: "reportPeriod.frequency must be a non-empty string",
      status: 400,
    };
  }

  if (reportPeriod.startDate === undefined || reportPeriod.startDate === null) {
    return { error: "reportPeriod.startDate must be provided", status: 400 };
  }
  const parsedStartDate =
    reportPeriod.startDate instanceof Date
      ? reportPeriod.startDate
      : new Date(reportPeriod.startDate);
  if (Number.isNaN(parsedStartDate.getTime())) {
    return {
      error: "reportPeriod.startDate must be a valid date",
      status: 400,
    };
  }

  if (reportPeriod.endDate === undefined || reportPeriod.endDate === null) {
    return { error: "reportPeriod.endDate must be provided", status: 400 };
  }
  const parsedEndDate =
    reportPeriod.endDate instanceof Date
      ? reportPeriod.endDate
      : new Date(reportPeriod.endDate);
  if (Number.isNaN(parsedEndDate.getTime())) {
    return { error: "reportPeriod.endDate must be a valid date", status: 400 };
  }
  if (parsedEndDate < parsedStartDate) {
    return {
      error:
        "reportPeriod.endDate cannot be earlier than reportPeriod.startDate",
      status: 400,
    };
  }

  if (typeof s3Url !== "string" || !validations.isValidUrl(s3Url.trim())) {
    return { error: "s3Url must be a valid URL string", status: 400 };
  }

  if (generatedAt === undefined || generatedAt === null) {
    return { error: "generatedAt must be provided", status: 400 };
  }
  const parsedGeneratedAt =
    generatedAt instanceof Date ? generatedAt : new Date(generatedAt);
  if (Number.isNaN(parsedGeneratedAt.getTime())) {
    return { error: "generatedAt must be a valid date", status: 400 };
  }

  const newReport = {
    orgId: new ObjectId(orgId.trim()),
    reportPeriod: {
      frequency: reportPeriod.frequency.trim(),
      startDate: parsedStartDate,
      endDate: parsedEndDate,
    },
    s3Url: s3Url.trim(),
    generatedAt: parsedGeneratedAt,
  };

  const reportCollection = await report();
  const insertInfo = await reportCollection.insertOne(newReport);
  if (!insertInfo?.acknowledged || !insertInfo.insertedId) {
    return { error: "Could not create report", status: 500 };
  }

  return helpers.dataResult(newReport, "Could not create report", 500, [
    "_id",
    "orgId",
  ]);
};
