import { z } from "zod";

const envSchema = z.object({
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_MODEL: z.string().default("gpt-5.4-mini"),
  OPENAI_EMBEDDING_MODEL: z.string().default("text-embedding-3-small"),
  OPENAI_STORE_RESPONSES: z.string().default("false"),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_MIGRATION_URL: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1).optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1).optional(),
  TELEGRAM_ALLOWED_CHAT_IDS: z.string().default(""),
  TELEGRAM_WEBHOOK_PATH_SECRET: z.string().optional(),
  ADMIN_PASSWORD_HASH: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  CSRF_SECRET: z.string().min(32).optional(),
  INTEGRATION_API_TOKEN: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  DEFAULT_TIMEZONE: z.string().default("Asia/Singapore"),
  MEMORY_RETENTION_DAYS: z.string().optional(),
  VERCEL_QUEUE_API_TOKEN: z.string().optional(),
  ADMIN_BYPASS_TOKEN: z.string().optional()
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = envSchema.parse(process.env);
  }
  return cachedEnv;
}

export function requireEnv<K extends keyof AppEnv>(key: K): NonNullable<AppEnv[K]> {
  const value = getEnv()[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${String(key)}`);
  }
  return value as NonNullable<AppEnv[K]>;
}

export function getMissingProductionEnv(): string[] {
  const required: Array<keyof AppEnv> = [
    "OPENAI_API_KEY",
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "DATABASE_URL",
    "DATABASE_MIGRATION_URL",
    "TELEGRAM_BOT_TOKEN",
    "TELEGRAM_WEBHOOK_SECRET",
    "TELEGRAM_ALLOWED_CHAT_IDS",
    "ADMIN_PASSWORD_HASH",
    "SESSION_SECRET",
    "CSRF_SECRET",
    "INTEGRATION_API_TOKEN",
    "CRON_SECRET"
  ];

  return required.filter((key) => !getEnv()[key]).map(String);
}
