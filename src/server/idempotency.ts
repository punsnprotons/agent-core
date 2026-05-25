import { createHash } from "node:crypto";

export function normalizeIdempotencyKey(key: string | null | undefined): string | null {
  if (!key) return null;
  const normalized = key.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

export function createIdempotencyKey(namespace: string, input: string): string {
  const digest = createHash("sha256").update(input).digest("hex").slice(0, 32);
  return `${namespace}:${digest}`;
}
