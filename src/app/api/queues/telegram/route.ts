import { QueueClient, type VercelRegion } from "@vercel/queue";
import { extractTelegramText, sendTelegramMessage } from "@/server/channels/telegram";
import { requireEnv } from "@/server/env";
import { audit, markWebhookUpdate, recordAgentResult, recordMessage } from "@/server/db/repository";
import { createIdempotencyKey } from "@/server/idempotency";
import { runLifeCoach } from "@/server/graph/life-coach";
import { getModelProvider } from "@/server/model/provider";
import type { TelegramQueueMessage } from "@/server/queue/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const queue = new QueueClient({
  region: (process.env.VERCEL_REGION as VercelRegion | undefined) ?? "iad1"
});

const telegramQueueHandler = queue.handleCallback<TelegramQueueMessage>(
  async (message, metadata) => {
    const extracted = extractTelegramText(message.update);
    if (!extracted) return;

    const claimed = await markWebhookUpdate(extracted.updateId);
    if (!claimed) {
      await audit("telegram.duplicate_ignored", { updateId: extracted.updateId, queueMessageId: metadata.messageId });
      return;
    }

    const conversationId = createIdempotencyKey("telegram-conversation", String(extracted.chatId));
    await recordMessage({
      conversationId,
      channel: "telegram",
      role: "user",
      content: extracted.text,
      metadata: { updateId: extracted.updateId, queueMessageId: metadata.messageId }
    });

    const result = await runLifeCoach(
      { message: extracted.text, channel: "telegram", conversationId, userId: String(extracted.userId ?? extracted.chatId) },
      getModelProvider()
    );

    await recordAgentResult(conversationId, result, "telegram");
    await sendTelegramMessage({
      botToken: requireEnv("TELEGRAM_BOT_TOKEN"),
      chatId: extracted.chatId,
      text: result.reply
    });
    await audit("telegram.replied", { updateId: extracted.updateId, queueMessageId: metadata.messageId });
  },
  {
    visibilityTimeoutSeconds: 300,
    retry: (_error, metadata) => {
      if (metadata.deliveryCount > 5) return { acknowledge: true };
      return { afterSeconds: Math.min(300, 2 ** metadata.deliveryCount * 5) };
    }
  }
);

export async function POST(req: Request): Promise<Response> {
  return telegramQueueHandler(req);
}
