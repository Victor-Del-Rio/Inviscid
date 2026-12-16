import { MongoClient, ObjectId } from "mongodb";
import { syncMonitorRecords } from "./targetSync.js";
import { validateMonitorUrl } from "./validateMonitorUrl.js";

import { mongoUri, mongoDatabaseName } from "../../config/mongoSettings.js";

let pendingSync = Promise.resolve();

export const syncMonitorTargets = () => {
  const operation = pendingSync.then(async () => {
    const client = new MongoClient(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });

    try {
      await client.connect();

      const documents = await client
        .db(mongoDatabaseName)
        .collection("monitors")
        .find({})
        .sort({ _id: 1 })
        .toArray();

      const monitors = [];

      for (const document of documents) {
        if (!(document._id instanceof ObjectId)) {
          throw new Error("Monitor _id must be a MongoDB ObjectId");
        }

        if (document.enabled === true) {
          const supportedRegion =
            Array.isArray(document.regions) &&
            document.regions.length === 1 &&
            document.regions[0] === "local";

          if (!supportedRegion || document.intervalSeconds !== 30) {
            throw new Error(
              `Monitor ${document._id} requires local region and a 30-second interval`,
            );
          }
        }

        const url =
          document.enabled === true
            ? await validateMonitorUrl(document.url)
            : document.url;

        monitors.push({
          monitorId: document._id.toHexString(),
          url,
          enabled: document.enabled,
        });
      }

      return await syncMonitorRecords(monitors);
    } finally {
      await client.close();
    }
  });

  pendingSync = operation.catch(() => {});

  return operation;
};
