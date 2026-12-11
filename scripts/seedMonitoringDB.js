import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27018";

const databaseName = "inviscid_monitoring_dev";

const client = new MongoClient(uri, {
  serverSelectionTimeoutMS: 5000,
});

const seedMonitors = [
  {
    _id: new ObjectId("000000000000000000000001"),
    name: "Example website",
    url: "http://example.com",
    enabled: true,
    regions: ["local"],
    intervalSeconds: 30,
  },
  {
    _id: new ObjectId("000000000000000000000002"),
    name: "Paused example",
    url: "https://example.com",
    enabled: false,
    regions: ["local"],
    intervalSeconds: 30,
  },
];

try {
  await client.connect();

  const db = client.db(databaseName);
  const monitors = db.collection("monitors");

  for (const monitor of seedMonitors) {
    const { _id, ...fields } = monitor;

    await monitors.updateOne(
      { _id },
      {
        $setOnInsert: {
          ...fields,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
  }

  const records = await monitors
    .find({ _id: { $in: seedMonitors.map((monitor) => monitor._id) } })
    .toArray();

  console.log(`Seeded database: ${databaseName}`);
  console.log(JSON.stringify(records, null, 2));
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
