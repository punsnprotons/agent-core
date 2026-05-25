import { describe, expect, it } from "vitest";
import {
  isAllowedTelegramChat,
  splitTelegramMessage,
  verifyTelegramSecret
} from "@/server/channels/telegram";

describe("telegram hardening", () => {
  it("accepts only the configured Telegram webhook secret", () => {
    const headers = new Headers({ "x-telegram-bot-api-secret-token": "known-secret" });

    expect(verifyTelegramSecret(headers, "known-secret")).toBe(true);
    expect(verifyTelegramSecret(headers, "other-secret")).toBe(false);
  });

  it("only allows configured chat ids", () => {
    expect(isAllowedTelegramChat(123, "123,456")).toBe(true);
    expect(isAllowedTelegramChat(999, "123,456")).toBe(false);
  });

  it("splits outbound messages within Telegram limits", () => {
    const chunks = splitTelegramMessage("a".repeat(4100), 4096);

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(4096);
    expect(chunks[1]).toHaveLength(4);
  });
});
