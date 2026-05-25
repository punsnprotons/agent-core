import "dotenv/config";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { PostgresStore } from "@langchain/langgraph-checkpoint-postgres/store";
import { requireEnv } from "../src/server/env";

async function main() {
  const connectionString = requireEnv("DATABASE_MIGRATION_URL");
  const saver = PostgresSaver.fromConnString(connectionString, { schema: "public" });
  const store = PostgresStore.fromConnString(connectionString);
  await saver.setup();
  await store.setup();
  await saver.end();
  await store.stop();
  console.log("LangGraph Postgres setup completed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
