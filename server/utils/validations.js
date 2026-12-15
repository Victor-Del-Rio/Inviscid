function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(email);
}

function isValidString(str, options = {}) {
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
}

export const validations = {
  isValidEmail,
  isValidString,
};

export default validations;
