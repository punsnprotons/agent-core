import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getMigrationPool, closePools } from "../src/server/db/postgres";

async function main() {
  const sql = await readFile(resolve("supabase/migrations/0001_initial.sql"), "utf8");
  await getMigrationPool().query(sql);
  await closePools();
  console.log("Database migration completed.");
}

main().catch(async (error) => {
  await closePools();
  console.error(error);
  process.exit(1);
});
