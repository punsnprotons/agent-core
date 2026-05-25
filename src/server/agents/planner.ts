export function createExecutionPlan(input: string): string {
  const goal = input.trim();
  return [
    "Here is a practical next-step plan:",
    `1. Clarify the target: ${goal}`,
    "2. Pick the smallest useful action for today.",
    "3. Timebox it to 25-45 minutes.",
    "4. Decide what proof of progress will look like.",
    "5. Check back in with what happened so we can adjust."
  ].join("\n");
}
