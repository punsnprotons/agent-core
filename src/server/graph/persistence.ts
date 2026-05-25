import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { PostgresStore } from "@langchain/langgraph-checkpoint-postgres/store";
import { getEnv } from "../env";

let saver: PostgresSaver | null = null;
let store: PostgresStore | null = null;

export function getLangGraphPersistence(): { checkpointer?: PostgresSaver; store?: PostgresStore } {
  const databaseUrl = getEnv().DATABASE_URL;
  if (!databaseUrl) return {};

  saver ??= PostgresSaver.fromConnString(databaseUrl, { schema: "public" });
  store ??= PostgresStore.fromConnString(databaseUrl);
  return { checkpointer: saver, store };
}
