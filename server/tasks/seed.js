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
  users: [
    "3b9e7a04c81f52d6a0e94c71",
    "d84c1f6b29a07e53f184b20a",
    "92f0a6d38e41c7b509a2e4f8",
  ],
  orgs: [
    "4a8f1c73e902b5d6c14a7f2e",
    "f0c379b281e4a6d508b3c29f",
    "81d6e40a5f9c2b73e418a06d",
  ],
  monitors: [
    "e7b2094f1c83a6d5904e2b17",
    "5d1a8c3e7094f2b6a83c5e09",
    "a39f6b12d40e87c51b9a3d64",
  ],
  logs: [
    "f4a92c17e830b5d691c4e702",
    "6b3d8e10a49f2c75e183b04a",
    "8c51f0e9d27a4b63c90e1f58",
  ],
  incidents: [
    "1c8e40b793f2d6a58e10c4b3",
    "c904b7e251a8f3d6207c9e8a",
    "7f2d91a63e0b84c5d712a9e0",
  ],
  reports: [
    "0b6c3e8a94d1f725c8a04b3e",
    "b47e0a5d28c91f63a0e48d2c",
    "6e19d4c0a73b85f2e1096a4d",
  ],
  invites: [
    "d2a58f31c60e49b73d82f1a6",
    "28f7c0e94b1a6d3590f8c2e1",
    "94c1a7b3e058d2f64a19e80b",
  ],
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
  const firebaseUids = ["seed-user-1", "seed-user-2", "seed-user-3"];

  // Users
  await seedCollection(user, [
    {
      _id: new ObjectId(userIds[0]),
      firebaseUid: firebaseUids[0],
      email: "hokage7@naruto.com",
      name: "Uzumaki Naruto",
      createdAt: daysAgo(15),
    },
    {
      _id: new ObjectId(userIds[1]),
      firebaseUid: firebaseUids[1],
      email: "cursed2fight@jujutech.com",
      name: "Itadori Yuji",
      createdAt: daysAgo(8),
    },
    {
      _id: new ObjectId(userIds[2]),
      firebaseUid: firebaseUids[2],
      email: "strawberrybankai@bleach.com",
      name: "Kurosaki Ichigo",
      createdAt: daysAgo(3),
    },
  ]);

  // Organizations
  await seedCollection(organization, [
    {
      _id: new ObjectId(orgIds[0]),
      name: "Hidden Leaf Village",
      personal: false,
      isPublic: true,
      members: [
        { uid: firebaseUids[0], email: "hokage7@naruto.com", role: "owner" },
        {
          uid: firebaseUids[1],
          email: "cursed2fight@jujutech.com",
          role: "member",
        },
      ],
      notificationConfig: {
        email: true,
        emailAddresses: ["hokage7@naruto.com"],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
      createdAt: daysAgo(14),
    },
    {
      _id: new ObjectId(orgIds[1]),
      name: "Tokyo Jujutsu High",
      personal: false,
      isPublic: false,
      members: [
        {
          uid: firebaseUids[1],
          email: "cursed2fight@jujutech.com",
          role: "owner",
        },
        {
          uid: firebaseUids[2],
          email: "strawberrybankai@bleach.com",
          role: "admin",
        },
      ],
      notificationConfig: {
        email: false,
        emailAddresses: [],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
      createdAt: daysAgo(7),
    },
    {
      _id: new ObjectId(orgIds[2]),
      name: "Soul Society",
      personal: false,
      isPublic: true,
      members: [
        {
          uid: firebaseUids[2],
          email: "strawberrybankai@bleach.com",
          role: "owner",
        },
        { uid: firebaseUids[0], email: "hokage7@naruto.com", role: "member" },
      ],
      notificationConfig: {
        email: true,
        emailAddresses: ["strawberrybankai@bleach.com"],
        slackWebhookUrl: null,
        discordWebhookUrl: null,
      },
      createdAt: daysAgo(3),
    },
  ]);

  // Monitors
  await seedCollection(monitor, [
    {
      _id: new ObjectId(monitorIds[0]),
      orgId: new ObjectId(orgIds[0]),
      name: "DummyJSON",
      url: "https://dummyjson.com/products",
      intervalSeconds: 30,
      regions: ["local"],
      enabled: true,
      createdBy: firebaseUids[0],
      createdAt: daysAgo(14),
    },
    {
      _id: new ObjectId(monitorIds[1]),
      orgId: new ObjectId(orgIds[1]),
      name: "MockHTTP",
      url: "https://mockhttp.org/status/200",
      intervalSeconds: 30,
      regions: ["local"],
      enabled: true,
      createdBy: firebaseUids[1],
      createdAt: daysAgo(7),
    },
    {
      _id: new ObjectId(monitorIds[2]),
      orgId: new ObjectId(orgIds[2]),
      name: "Httpbun",
      url: "https://httpbun.com/status/503",
      intervalSeconds: 30,
      regions: ["local"],
      enabled: true,
      createdBy: firebaseUids[2],
      createdAt: daysAgo(2),
    },
  ]);

  // Logs
  await seedCollection(log, [
    {
      _id: new ObjectId(ids.logs[0]),
      monitorId: new ObjectId(monitorIds[0]),
      region: "local",
      isDown: false,
      statusCode: 200,
      responseTime: 142,
      errorMsg: "",
      lastChecked: daysAgo(1),
    },
    {
      _id: new ObjectId(ids.logs[1]),
      monitorId: new ObjectId(monitorIds[1]),
      region: "local",
      isDown: false,
      statusCode: 200,
      responseTime: 96,
      errorMsg: "",
      lastChecked: daysAgo(0.5),
    },
    {
      _id: new ObjectId(ids.logs[2]),
      monitorId: new ObjectId(monitorIds[2]),
      region: "local",
      isDown: true,
      statusCode: 503,
      responseTime: 850,
      errorMsg: "HTTP 503",
      lastChecked: daysAgo(0.25),
    },
  ]);

  // Incidents
  await seedCollection(incident, [
    {
      _id: new ObjectId(ids.incidents[0]),
      monitorId: new ObjectId(monitorIds[2]),
      orgId: new ObjectId(orgIds[2]),
      status: "open",
      openedAt: daysAgo(0.25),
      resolvedAt: null,
      durationOpen: 0,
      regions: ["local"],
      causeCode: 503,
      notes: {
        userID: firebaseUids[2],
        note: "Httpbun endpoint returning 503 Service Unavailable.",
        createdAt: daysAgo(0.2),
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
    {
      _id: new ObjectId(ids.incidents[2]),
      monitorId: new ObjectId(monitorIds[1]),
      orgId: new ObjectId(orgIds[1]),
      status: "resolved",
      openedAt: daysAgo(2),
      resolvedAt: new Date(daysAgo(2).getTime() + 5 * 60 * 1000),
      durationOpen: 300,
      regions: ["local"],
      causeCode: 504,
      notes: {
        userID: firebaseUids[1],
        note: "Brief gateway timeout resolved automatically.",
        createdAt: new Date(daysAgo(2).getTime() + 10 * 60 * 1000),
      },
    },
  ]);

  // Invites
  await seedCollection(invite, [
    {
      _id: new ObjectId(ids.invites[0]),
      orgId: new ObjectId(orgIds[0]),
      orgName: "Hidden Leaf Village",
      email: "uchihasasuke@naruto.com",
      role: "member",
      invitedBy: firebaseUids[0],
      createdAt: daysAgo(2),
    },
    {
      _id: new ObjectId(ids.invites[1]),
      orgId: new ObjectId(orgIds[1]),
      orgName: "Tokyo Jujutsu High",
      email: "sixeyes@jujutech.com",
      role: "admin",
      invitedBy: firebaseUids[1],
      createdAt: daysAgo(1),
    },
    {
      _id: new ObjectId(ids.invites[2]),
      orgId: new ObjectId(orgIds[2]),
      orgName: "Soul Society",
      email: "kuchikirukia@bleach.com",
      role: "member",
      invitedBy: firebaseUids[2],
      createdAt: daysAgo(0.5),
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
      s3Url: "https://storage.inviscid.dev/reports/hidden-leaf-weekly.pdf",
      generatedAt: daysAgo(6),
    },
    {
      _id: new ObjectId(ids.reports[1]),
      orgId: new ObjectId(orgIds[1]),
      reportPeriod: {
        frequency: "weekly",
        startDate: daysAgo(7),
        endDate: daysAgo(1),
      },
      s3Url: "https://storage.inviscid.dev/reports/jujutsu-high-weekly.pdf",
      generatedAt: daysAgo(1),
    },
    {
      _id: new ObjectId(ids.reports[2]),
      orgId: new ObjectId(orgIds[2]),
      reportPeriod: {
        frequency: "weekly",
        startDate: daysAgo(3),
        endDate: daysAgo(1),
      },
      s3Url: "https://storage.inviscid.dev/reports/soul-society-weekly.pdf",
      generatedAt: daysAgo(0.5),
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
