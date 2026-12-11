export const buildTargetGroups = (monitors) => {
  if (!Array.isArray(monitors)) {
    throw new Error("Monitors must be an array");
  }

  const ids = new Set();
  const groups = [];

  for (const monitor of monitors) {
    if (!monitor || typeof monitor !== "object") {
      throw new Error("Each monitor must be an object");
    }

    const { monitorId, url, enabled } = monitor;

    if (typeof monitorId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(monitorId)) {
      throw new Error("Invalid monitor ID");
    }

    if (ids.has(monitorId)) {
      throw new Error(`Duplicate monitor ID: ${monitorId}`);
    }

    ids.add(monitorId);

    if (typeof enabled !== "boolean") {
      throw new Error(`Monitor ${monitorId} needs an enabled boolean`);
    }

    if (!enabled) continue;

    if (typeof url !== "string") {
      throw new Error(`Monitor ${monitorId} needs a URL string`);
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(url);
    } catch {
      throw new Error(`Invalid URL for monitor ${monitorId}`);
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are supported");
    }

    if (parsedUrl.username || parsedUrl.password) {
      throw new Error("URLs must not contain credentials");
    }

    parsedUrl.hash = "";

    groups.push({
      targets: [parsedUrl.href],
      labels: {
        monitor_id: monitorId,
        region: "local",
      },
    });
  }

  return groups;
};
