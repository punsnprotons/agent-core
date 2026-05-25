import "dotenv/config";
import { requireEnv, getEnv } from "../src/server/env";

async function main() {
  const baseUrl = process.argv[2];
  if (!baseUrl) throw new Error("Usage: npm run telegram:set-webhook -- https://your-app.vercel.app");

  const secretParam = getEnv().TELEGRAM_WEBHOOK_PATH_SECRET
    ? `?secret=${encodeURIComponent(getEnv().TELEGRAM_WEBHOOK_PATH_SECRET!)}`
    : "";
  const webhookUrl = `${baseUrl.replace(/\/$/, "")}/api/telegram/webhook${secretParam}`;
  const response = await fetch(`https://api.telegram.org/bot${requireEnv("TELEGRAM_BOT_TOKEN")}/setWebhook`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      secret_token: requireEnv("TELEGRAM_WEBHOOK_SECRET"),
      allowed_updates: ["message"],
      drop_pending_updates: false
    })
  });

  const payload = await response.json();
  if (!response.ok || payload.ok !== true) {
    throw new Error(`Telegram setWebhook failed: ${JSON.stringify(payload)}`);
  }
  console.log(`Telegram webhook set: ${webhookUrl}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
