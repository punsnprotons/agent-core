import { setTimeout as delay } from "node:timers/promises";

export const TELEGRAM_MESSAGE_LIMIT = 4096;

export type TelegramUpdate = {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    chat: { id: number; type?: string };
    from?: { id: number; username?: string; first_name?: string };
  };
};

export function verifyTelegramSecret(headers: Headers, expectedSecret?: string): boolean {
  if (!expectedSecret) return false;
  return headers.get("x-telegram-bot-api-secret-token") === expectedSecret;
}

export function isAllowedTelegramChat(chatId: number | string, allowedChatIds: string): boolean {
  const chat = String(chatId);
  return allowedChatIds
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(chat);
}

export function splitTelegramMessage(message: string, limit = TELEGRAM_MESSAGE_LIMIT): string[] {
  if (message.length <= limit) return [message];

  const chunks: string[] = [];
  let remaining = message;
  while (remaining.length > limit) {
    chunks.push(remaining.slice(0, limit));
    remaining = remaining.slice(limit);
  }
  if (remaining.length > 0) chunks.push(remaining);
  return chunks;
}

export function extractTelegramText(update: TelegramUpdate): {
  chatId: number;
  userId?: number;
  text: string;
  updateId: number;
} | null {
  const text = update.message?.text?.trim();
  const chatId = update.message?.chat.id;
  if (!text || chatId === undefined) return null;
  return {
    chatId,
    userId: update.message?.from?.id,
    text,
    updateId: update.update_id
  };
}

export async function sendTelegramMessage(params: {
  botToken: string;
  chatId: number | string;
  text: string;
  fetchImpl?: typeof fetch;
}): Promise<void> {
  const fetcher = params.fetchImpl ?? fetch;
  const chunks = splitTelegramMessage(params.text);

  for (const chunk of chunks) {
    const response = await fetcher(`https://api.telegram.org/bot${params.botToken}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: params.chatId,
        text: chunk
      })
    });

    if (response.status === 429) {
      const payload = (await response.json().catch(() => ({}))) as { parameters?: { retry_after?: number } };
      const retryAfterSeconds = payload.parameters?.retry_after ?? 1;
      await delay(retryAfterSeconds * 1000);
      const retry = await fetcher(`https://api.telegram.org/bot${params.botToken}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: params.chatId, text: chunk })
      });
      if (!retry.ok) throw new Error(`Telegram send failed after retry: ${retry.status}`);
      continue;
    }

    if (!response.ok) {
      throw new Error(`Telegram send failed: ${response.status}`);
    }
  }
}
