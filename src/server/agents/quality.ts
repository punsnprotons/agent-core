export function qualityCheck(reply: string): { passed: boolean; notes: string[] } {
  const notes: string[] = [];
  if (reply.trim().length === 0) notes.push("Reply is empty.");
  if (!/next|plan|today|step|check/i.test(reply)) notes.push("Reply may not be execution-oriented.");
  return { passed: notes.length === 0, notes };
}
