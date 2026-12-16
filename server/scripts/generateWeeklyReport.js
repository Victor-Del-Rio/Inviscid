import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { closeConnection } from "../config/mongoConnection.js";
import { generateWeeklyReport } from "../services/reports/weeklyReport.js";

const [orgId] = process.argv.slice(2);

try {
  if (!orgId || !/^[a-f0-9]{24}$/i.test(orgId)) {
    throw new Error("Usage: npm --prefix server run report:weekly -- <orgId>");
  }

  const report = await generateWeeklyReport(orgId.toLowerCase());
  const outputDirectory = new URL("../../report-output/", import.meta.url);
  const destination = new URL(`weekly-${orgId.toLowerCase()}.pdf`, outputDirectory);
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(destination, report);
  console.log(fileURLToPath(destination));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await closeConnection();
}
