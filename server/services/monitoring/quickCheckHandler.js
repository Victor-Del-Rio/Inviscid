import { quickCheckWebsite } from "./quickCheck.js";

export const handleQuickCheck = async (req, res) => {
  const input = req.body?.url;

  if (
    typeof input !== "string" ||
    !["https://example.com", "https://example.com/"].includes(input.trim())
  ) {
    return res.status(400).json({
      error: {
        code: "INVALID_URL",
        message: "The local demo accepts https://example.com only.",
      },
    });
  }

  let result;

  try {
    result = await quickCheckWebsite(input.trim());
  } catch {
    return res.status(502).json({
      error: {
        code: "QUICK_CHECK_UNAVAILABLE",
        message: "Unable to run the website check right now.",
      },
    });
  }

  return res.status(200).json(result);
};
