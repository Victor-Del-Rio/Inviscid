import validator from "validator";
import { ObjectId } from "mongodb";

export const isValidEmail = (email) => {
  if (typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(email);
};

export const isValidString = (str, options = {}) => {
  if (typeof str !== "string") return false;

  const {
    minLength,
    maxLength,
    enforceCase,
    matchValue,
    caseSensitive = true,
  } = options;

  if (minLength !== undefined && str.length < minLength) return false;
  if (maxLength !== undefined && str.length > maxLength) return false;

  if (enforceCase === "upper" && str !== str.toUpperCase()) return false;
  if (enforceCase === "lower" && str !== str.toLowerCase()) return false;

  if (matchValue !== undefined) {
    if (caseSensitive) {
      if (str !== matchValue) return false;
    } else if (str.toLowerCase() !== matchValue.toLowerCase()) {
      return false;
    }
  }

  return true;
};

export const isValidUrl = (url, allowedProtocols = ["http:", "https:"]) => {
  if (typeof url !== "string") return false;
  try {
    const newUrl = new URL(url);
    return (
      allowedProtocols.includes(newUrl.protocol) &&
      newUrl.hostname.includes(".")
    );
  } catch {
    return false;
  }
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

export const isValidSlackWebhook = (input) => {
  const SLACK_WEBHOOK_REGEX =
    /^\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+$/;

  if (typeof input !== "string") return false;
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

export const isValidId = (id) => {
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
