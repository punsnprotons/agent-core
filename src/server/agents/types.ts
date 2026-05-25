export type Channel = "web" | "telegram" | "api" | "slack";

export type ExecutorActionType = "outbound_message" | "schedule_change" | "task_create";

export type ExecutorAction = {
  type: ExecutorActionType;
  title: string;
  description: string;
  requiresApproval: boolean;
};

export type SafetyBoundary =
  | { kind: "none"; message?: undefined }
  | { kind: "crisis"; message: string }
  | { kind: "bounded_advice"; message: string };

export type AgentRunInput = {
  message: string;
  channel: Channel;
  conversationId?: string;
  userId?: string;
};

export type AgentRunResult = {
  reply: string;
  actions: ExecutorAction[];
  memory: {
    saved?: string;
    proposal?: string;
  };
  safety: SafetyBoundary;
  trace: string[];
};
