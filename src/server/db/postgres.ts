import pg from "pg";
import { requireEnv } from "../env";

let runtimePool: pg.Pool | null = null;
let migrationPool: pg.Pool | null = null;

function createPool(connectionString: string): pg.Pool {
  return new pg.Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000
  });
}

export function getRuntimePool(): pg.Pool {
  if (!runtimePool) runtimePool = createPool(requireEnv("DATABASE_URL"));
  return runtimePool;
}

export function getMigrationPool(): pg.Pool {
  if (!migrationPool) migrationPool = createPool(requireEnv("DATABASE_MIGRATION_URL"));
  return migrationPool;
}

export async function closePools(): Promise<void> {
  await Promise.all([runtimePool?.end(), migrationPool?.end()]);
  runtimePool = null;
  migrationPool = null;
}
