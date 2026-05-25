import { describe, expect, it } from "vitest";
import { createIdempotencyKey, normalizeIdempotencyKey } from "@/server/idempotency";

describe("idempotency", () => {
  it("normalizes user-provided keys for stable storage", () => {
    expect(normalizeIdempotencyKey("  Client-Key-123  ")).toBe("client-key-123");
  });

  it("creates deterministic keys from a namespace and input", () => {
    const first = createIdempotencyKey("telegram", "42");
    const second = createIdempotencyKey("telegram", "42");

    expect(first).toBe(second);
    expect(first).toMatch(/^telegram:/);
  });
});
