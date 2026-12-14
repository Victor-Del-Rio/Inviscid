import validator from 'validator';
import { syncMonitorTargets } from './services/monitoring/monitorTargetSync.js';

export const sendResult = (
    res,
    returnObject,
    goodStatus
) => {
    if (returnObject.error) {
        return res.status(returnObject.status ?? 500).json({ error: returnObject.error });
    }
    return res.status(goodStatus).json(returnObject.data);
};

export const isValidName = (
    name
) => {
    if (!name || typeof name !== "string" || !name.trim() || name.trim().length > 50 || !validator.isAlphanumeric(name.trim(), 'en-US', { ignore: " -_'&." })) {
        return false;
    }
    return true;
}

export const syncTargetsHelper = async (
    errorObj
) => {
    if (!errorObj) {
        try {
            await syncMonitorTargets();
        } catch (e) {
            console.error(e);
        }
    }
}

const SLACK_WEBHOOK_REGEX = /^\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+$/;

export const isValidSlackWebhook = (
    input
) => {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:") return false;

    if (url.hostname === "hooks.slack.com" || url.hostname === "hooks.gov-slack.com") {
      return SLACK_WEBHOOK_REGEX.test(url.pathname);
    }

    return false;
  } catch {
    return false;
  }
}