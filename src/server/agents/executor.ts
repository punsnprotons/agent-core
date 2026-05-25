import type { ExecutorAction } from "./types";

export function planExecutorActions(input: string): ExecutorAction[] {
  const normalized = input.toLowerCase();
  const actions: ExecutorAction[] = [];

  if (/\b(send|message|dm|email|post|publish)\b/.test(normalized)) {
    actions.push({
      type: "outbound_message",
      title: "Draft outbound message",
      description: "Prepare the outbound message as a draft and wait for approval before sending.",
      requiresApproval: true
    });
  }

  if (/\b(schedule|remind|check-in|check in|daily)\b/.test(normalized)) {
    actions.push({
      type: "schedule_change",
      title: "Propose schedule change",
      description: "Create a schedule proposal and wait for approval before enabling it.",
      requiresApproval: true
    });
  }

  if (/\b(task|todo|to-do|plan)\b/.test(normalized) && actions.length === 0) {
    actions.push({
      type: "task_create",
      title: "Create coaching task",
      description: "Create an internal task for follow-up inside Agent Core.",
      requiresApproval: false
    });
  }

  return actions;
}
