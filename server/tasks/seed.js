import { ObjectId } from "mongodb";
import {
  user,
  organization,
  monitor,
  log,
  incident,
  report,
  invite,
} from "../config/mongoCollections.js";
import { closeConnection } from "../config/mongoConnection.js";

const ids = {
  users: ["650000000000000000000001", "650000000000000000000002"],
  orgs: ["660000000000000000000001", "660000000000000000000002"],
  monitors: ["670000000000000000000001", "670000000000000000000002"],
  incidents: ["680000000000000000000001", "680000000000000000000002"],
  reports: ["690000000000000000000001", "690000000000000000000002"],
  invites: ["6b0000000000000000000001", "6b0000000000000000000002"],
};

const now = new Date();
const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

const seedCollection = async (getCollection, documents) => {
  const collection = await getCollection();
  for (const document of documents) {
    await collection.replaceOne({ _id: document._id }, document, {
      upsert: true,
    });
  }
};

const seed = async () => {
  const userIds = ids.users;
  const orgIds = ids.orgs;
  const monitorIds = ids.monitors;
  const firebaseUids = ["seed-user-1", "seed-user-2"];

  // Users
  await seedCollection(user, [
    {
      _id: new ObjectId(userIds[0]),
      firebaseUid: firebaseUids[0],
      email: "user1@example.com",
      name: "User1",
      createdAt: daysAgo(30),
    },
    {
      _id: new ObjectId(userIds[1]),
      firebaseUid: firebaseUids[1],
      email: "user2@example.com",
      name: "User2",
      createdAt: daysAgo(24),
    },
  ]);

  // Organizations
  await seedCollection(organization, [
    {
      _id: new ObjectId(orgIds[0]),
      name: "Org1",
      personal: false,
      isPublic: true,
      members: [
        { uid: firebaseUids[0], email: "user1@example.com", role: "owner" },
        { uid: firebaseUids[1], email: "user2@example.com", role: "member" },
      ],
      notificationConfig: {
        email: true,
        emailAddresses: ["user1@example.com"],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
      createdAt: daysAgo(28),
    },
    {
      _id: new ObjectId(orgIds[1]),
      name: "Org2",
      personal: false,
      isPublic: true,
      members: [
        { uid: firebaseUids[1], email: "user2@example.com", role: "owner" },
      ],
      notificationConfig: {
        email: false,
        emailAddresses: [],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
      createdAt: daysAgo(18),
    },
  ]);

  // Monitors
  await seedCollection(monitor, [
    {
      _id: new ObjectId(monitorIds[0]),
      orgId: new ObjectId(orgIds[0]),
      name: "www.example.com",
      url: "https://example.com",
      intervalSeconds: 30,
      regions: ["local"],
      enabled: true,
      createdBy: firebaseUids[0],
      createdAt: daysAgo(20),
    },
    {
      _id: new ObjectId(monitorIds[1]),
      orgId: new ObjectId(orgIds[1]),
      name: "api.example.com",
      url: "https://httpbin.org/status/200",
      intervalSeconds: 30,
      regions: ["local"],
      enabled: true,
      createdBy: firebaseUids[1],
      createdAt: daysAgo(12),
    },
  ]);

  // Logs
  await seedCollection(log, [
    {
      _id: new ObjectId("6a0000000000000000000001"),
      monitorId: new ObjectId(monitorIds[0]),
      region: "local",
      isDown: false,
      statusCode: 200,
      responseTime: 142,
      errorMsg: "",
      lastChecked: daysAgo(1),
    },
    {
      _id: new ObjectId("6a0000000000000000000002"),
      monitorId: new ObjectId(monitorIds[1]),
      region: "local",
      isDown: true,
      statusCode: 503,
      responseTime: 850,
      errorMsg: "HTTP 503",
      lastChecked: daysAgo(0.5),
    },
  ]);

  // Incidents
  await seedCollection(incident, [
    {
      _id: new ObjectId(ids.incidents[0]),
      monitorId: new ObjectId(monitorIds[1]),
      orgId: new ObjectId(orgIds[1]),
      status: "open",
      openedAt: daysAgo(0.5),
      resolvedAt: null,
      durationOpen: 0,
      regions: ["local"],
      causeCode: 503,
      notes: {
        userID: firebaseUids[1],
        note: "Incident1",
        createdAt: daysAgo(0.4),
      },
    },
    {
      _id: new ObjectId(ids.incidents[1]),
      monitorId: new ObjectId(monitorIds[0]),
      orgId: new ObjectId(orgIds[0]),
      status: "resolved",
      openedAt: daysAgo(4),
      resolvedAt: new Date(daysAgo(4).getTime() + 12 * 60 * 1000),
      durationOpen: 720,
      regions: ["local"],
      causeCode: 500,
      notes: null,
    },
  ]);

  // Invites
  await seedCollection(invite, [
    {
      _id: new ObjectId(ids.invites[0]),
      orgId: new ObjectId(orgIds[0]),
      orgName: "Org1",
      email: "invite1@example.com",
      role: "member",
      invitedBy: firebaseUids[0],
      createdAt: daysAgo(2),
    },
    {
      _id: new ObjectId(ids.invites[1]),
      orgId: new ObjectId(orgIds[1]),
      orgName: "Org2",
      email: "invite2@example.com",
      role: "admin",
      invitedBy: firebaseUids[1],
      createdAt: daysAgo(1),
    },
  ]);

  // Reports
  await seedCollection(report, [
    {
      _id: new ObjectId(ids.reports[0]),
      orgId: new ObjectId(orgIds[0]),
      reportPeriod: {
        frequency: "weekly",
        startDate: daysAgo(14),
        endDate: daysAgo(7),
      },
      s3Url: "https://example.com/report1.pdf",
      generatedAt: daysAgo(6),
    },
    {
      _id: new ObjectId(ids.reports[1]),
      orgId: new ObjectId(orgIds[1]),
      reportPeriod: {
        frequency: "monthly",
        startDate: daysAgo(60),
        endDate: daysAgo(30),
      },
      s3Url: "https://example.com/report2.pdf",
      generatedAt: daysAgo(29),
    },
  ]);

  console.log("Seed data inserted or updated successfully.");
};

seed()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeConnection();
  });
