import { quickCheckWebsite } from "./quickCheck.js";
import { validateMonitorUrl } from "./validateMonitorUrl.js";

export const handleQuickCheck = async (req, res) => {
  const input = req.body?.url;

  if (
    typeof input !== "string" || !input.trim()
  ) {
    return res.status(400).json({
      error: "URL must be supplied."
    });
  }

  try {
    await validateMonitorUrl(input.trim());
  } catch (e) {
    if (e.code !== "TARGET_DNS_FAILURE") {
      return res.status(400).json({ error: e.message });
    }
  }

  let result;

  try {
    result = await quickCheckWebsite(input.trim());
  } catch {
    return res.status(502).json({
      error: "Unable to check that website right now."
    });
  }

  return res.status(200).json(result);
};
