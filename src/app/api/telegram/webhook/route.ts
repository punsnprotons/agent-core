import { getEnv } from "@/server/env";
import { enqueueTelegramUpdate } from "@/server/queue/telegram";
import {
  extractTelegramText,
  isAllowedTelegramChat,
  verifyTelegramSecret,
  type TelegramUpdate
} from "@/server/channels/telegram";
import { audit } from "@/server/db/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const env = getEnv();
  if (!verifyTelegramSecret(req.headers, env.TELEGRAM_WEBHOOK_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (env.TELEGRAM_WEBHOOK_PATH_SECRET) {
    const url = new URL(req.url);
    if (url.searchParams.get("secret") !== env.TELEGRAM_WEBHOOK_PATH_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const update = (await req.json()) as TelegramUpdate;
  const extracted = extractTelegramText(update);
  if (!extracted) return Response.json({ ok: true, ignored: "no-text-message" });

  if (!isAllowedTelegramChat(extracted.chatId, env.TELEGRAM_ALLOWED_CHAT_IDS)) {
    await audit("telegram.rejected_chat", { chatId: extracted.chatId, updateId: update.update_id });
    return Response.json({ ok: true, ignored: "chat-not-allowed" });
  }

  const queueMessageId = await enqueueTelegramUpdate(update);
  await audit("telegram.enqueued", { updateId: update.update_id, queueMessageId });
  return Response.json({ ok: true });
}
