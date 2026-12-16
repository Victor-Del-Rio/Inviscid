import { MongoClient } from "mongodb";

import { mongoUri, mongoDatabaseName } from "../../config/mongoSettings.js";

const databaseName = process.env.MONITORING_DB_NAME || mongoDatabaseName;

export const withIncidentDatabase = async (operation) => {
  const client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await client.connect();
    return await operation(client.db(databaseName));
  } finally {
    await client.close();
  }
};

export const ensureIncidentStorage = async () =>
  withIncidentDatabase(async (db) => {
    const incidents = db.collection("incidents");
    const states = db.collection("incidentStates");

    await incidents.createIndex(
      { monitorId: 1 },
      {
        name: "one_open_incident_per_monitor",
        unique: true,
        partialFilterExpression: { status: "open" },
      },
    );

    await incidents.createIndex(
      { monitorId: 1, startedAt: -1 },
      { name: "monitor_incident_history" },
    );

    await incidents.createIndex(
      { monitorId: 1, startedAt: -1, _id: -1 },
      { name: "monitor_incident_pagination" },
    );

    await states.createIndex(
      { monitorId: 1 },
      {
        name: "one_state_per_monitor",
        unique: true,
      },
    );

    return {
      incidents: await incidents.indexes(),
      incidentStates: await states.indexes(),
    };
  });
