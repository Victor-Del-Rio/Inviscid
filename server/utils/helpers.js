import { syncMonitorTargets } from "../services/monitoring/monitorTargetSync.js";
import { getMonitorSummary } from "../services/monitoring/monitorSummary.js";
import { getMonitorHistory } from "../services/monitoring/monitorHistory.js";
import { ObjectId } from "mongodb";
import validator from "validator";
import { client } from "../config/redisConnection.js";

export const timeOptions = ["1h", "24h", "7d"];

export const sendResult = (res, returnObject, goodStatus) => {
  if (returnObject.error) {
    return res
      .status(returnObject.status ?? 500)
      .json({ error: returnObject.error });
  }
  return res.status(goodStatus).json(returnObject.data);
};

export const syncTargetsHelper = async (errorObj) => {
  if (!errorObj) {
    try {
      await syncMonitorTargets();
    } catch (e) {
      console.error(e);
    }
  }
};

export const monitorSummaryHelper = async (req, res) => {
  const window = req.query.window ?? "24h";
  if (!timeOptions.includes(window)) {
    return res.status(400).json({ error: "Window must be 1h, 24h, or 7d." });
  }
  const key = `monitor:summary:${req.params.monitorId}:${window}`;
  try {
    const cachedData = await client.get(key);
    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }
  } catch (e) {
    console.error(e);
  }
  let ttl = 300;
  if (window === "1h") ttl = 20;
  if (window === "24h") ttl = 60;
  try {
    const summary = await getMonitorSummary(req.params.monitorId, { window });
    try {
      await client.set(key, JSON.stringify(summary), { EX: ttl });
    } catch (e) {
      console.error(e);
    }
    return res.status(200).json(summary);
  } catch (e) {
    console.error(e);
    return res
      .status(502)
      .json({ error: "Monitoring data is unavailable right now." });
  }
};

export const monitorHistoryHelper = async (req, res) => {
  const range = req.query.range ?? "1h";
  if (!timeOptions.includes(range)) {
    return res.status(400).json({ error: "Range must be 1h, 24h, or 7d." });
  }
  const key = `monitor:history:${req.params.monitorId}:${range}`;
  try {
    const cachedData = await client.get(key);
    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }
  } catch (e) {
    console.error(e);
  }

  const rangeSeconds = range === "1h" ? 3600 : range === "24h" ? 86400 : 604800;
  const stepSeconds = range === "1h" ? 30 : range === "24h" ? 60 : 600;
  const endSeconds = Math.floor(Date.now() / 1000);
  let ttl = 300;
  if (range === "1h") ttl = 20;
  if (range === "24h") ttl = 60;
  try {
    const history = await getMonitorHistory(req.params.monitorId, {
      startSeconds: endSeconds - rangeSeconds,
      endSeconds,
      stepSeconds,
    });
    try {
      await client.set(key, JSON.stringify(history), { EX: ttl });
    } catch (e) {
      console.error(e);
    }
    return res.status(200).json(history);
  } catch (e) {
    console.error(e);
    return res
      .status(502)
      .json({ error: "Monitoring data is unavailable right now." });
  }
};

export const dataResult = (result, message, badStatus, idFields = []) => {
  if (!result) {
    return { error: message, status: badStatus };
  }
  const docs = Array.isArray(result) ? result : [result];
  for (let doc of docs) {
    for (let field of idFields) {
      if (doc[field] !== undefined && doc[field] !== null) {
        doc[field] = doc[field].toString();
      }
    }
  }
  return { data: result };
};

export const isInList = (list, item) => {
  return list.some((element) => element._id.toString() === item._id.toString());
};

export const validateId = (id) => {
  if (
    !id ||
    typeof id !== "string" ||
    !id.trim() ||
    !ObjectId.isValid(id.trim())
  ) {
    return false;
  }
  return true;
};

export const isValidName = (name) => {
  if (
    !name ||
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 50 ||
    !validator.isAlphanumeric(name.trim(), "en-US", { ignore: " -_'&." })
  ) {
    return false;
  }
  return true;
};

const SLACK_WEBHOOK_REGEX =
  /^\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+$/;

export const isValidSlackWebhook = (input) => {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:") return false;

    if (
      url.hostname === "hooks.slack.com" ||
      url.hostname === "hooks.gov-slack.com"
    ) {
      return SLACK_WEBHOOK_REGEX.test(url.pathname);
    }

    return false;
  } catch {
    return false;
  }
};
