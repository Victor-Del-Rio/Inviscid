import { mkdir, writeFile, rename, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { buildTargetGroups } from "./targetBuilder.js";

const targetFile = fileURLToPath(
  new URL(
    "../../../monitoring/prometheus/targets/websites.json",
    import.meta.url,
  ),
);

let pendingWrite = Promise.resolve();

export const writeTargetFile = (targetGroups) => {
  if (!Array.isArray(targetGroups)) {
    throw new Error("Target groups must be an array");
  }

  const contents = JSON.stringify(targetGroups, null, 2) + "\n";

  const operation = pendingWrite.then(async () => {
    await mkdir(dirname(targetFile), { recursive: true });

    const temporaryFile = `${targetFile}.${randomUUID()}.tmp`;

    try {
      await writeFile(temporaryFile, contents, {
        encoding: "utf8",
        flag: "wx",
      });

      await rename(temporaryFile, targetFile);
    } finally {
      await rm(temporaryFile, { force: true });
    }
  });

  pendingWrite = operation.catch(() => {});

  return operation;
};

export const syncMonitorRecords = async (monitors) => {
  const targetGroups = buildTargetGroups(monitors);

  await writeTargetFile(targetGroups);

  return {
    activeMonitors: targetGroups.length,
  };
};
