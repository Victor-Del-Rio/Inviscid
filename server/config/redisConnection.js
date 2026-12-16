import { createClient } from "redis";
const client = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
  disableOfflineQueue: true
});

client.on("error", (err) => console.log("Redis Client Error", err.message));

client.connect().catch((err) => console.error("Could not connect to Redis", err.message));

const closeRedisConnection = async () => {
  if (client.isOpen) {
    await client.close();
  }
};

export { client, closeRedisConnection };
