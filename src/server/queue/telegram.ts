import { send } from "@vercel/queue";
import { createIdempotencyKey } from "../idempotency";
import type { TelegramUpdate } from "../channels/telegram";

export const TELEGRAM_QUEUE_TOPIC = "telegram-updates";

export type TelegramQueueMessage = {
  update: TelegramUpdate;
  receivedAt: string;
};

export async function enqueueTelegramUpdate(update: TelegramUpdate): Promise<string | null> {
  const idempotencyKey = createIdempotencyKey("telegram-update", String(update.update_id));
  const result = await send<TelegramQueueMessage>(
    TELEGRAM_QUEUE_TOPIC,
    {
      update,
      receivedAt: new Date().toISOString()
    },
    {
      idempotencyKey,
      retentionSeconds: 86_400
    }
  );
  return result.messageId;
}
