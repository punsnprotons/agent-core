export type MemoryIntent =
  | { kind: "none"; text: ""; requiresApproval: false }
  | { kind: "explicit"; text: string; requiresApproval: false }
  | { kind: "inferred"; text: string; requiresApproval: true };

const explicitPatterns = [
  /\bremember that\b/i,
  /\bplease remember\b/i,
  /\bkeep in mind that\b/i,
  /\bsave this\b/i
];

const inferredPatterns = [
  /\bi always\b/i,
  /\bi prefer\b/i,
  /\bi tend to\b/i,
  /\bworks best for me\b/i,
  /\bschedule .* earlier\b/i,
  /\bi get distracted\b/i
];

export function classifyMemoryIntent(input: string): MemoryIntent {
  const text = input.trim();
  if (!text) return { kind: "none", text: "", requiresApproval: false };

  if (explicitPatterns.some((pattern) => pattern.test(text))) {
    const cleaned = text
      .replace(/^remember that\s+/i, "")
      .replace(/^please remember\s+/i, "")
      .replace(/^keep in mind that\s+/i, "")
      .replace(/^save this\s*:?\s*/i, "")
      .trim();
    return { kind: "explicit", text: cleaned, requiresApproval: false };
  }

  if (inferredPatterns.some((pattern) => pattern.test(text))) {
    return { kind: "inferred", text, requiresApproval: true };
  }

  return { kind: "none", text: "", requiresApproval: false };
}
