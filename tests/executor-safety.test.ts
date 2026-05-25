import { describe, expect, it } from "vitest";
import { planExecutorActions } from "@/server/agents/executor";
import { detectSafetyBoundary } from "@/server/agents/safety";

describe("executor and safety", () => {
  it("requires approval for outbound sends and schedule changes", () => {
    const actions = planExecutorActions("Send this to my team and schedule a daily check-in.");

    expect(actions.every((action) => action.requiresApproval)).toBe(true);
    expect(actions.map((action) => action.type)).toEqual(["outbound_message", "schedule_change"]);
  });

  it("routes self-harm crisis language away from normal coaching", () => {
    const boundary = detectSafetyBoundary("I might hurt myself tonight.");

    expect(boundary.kind).toBe("crisis");
    expect(boundary.message).toContain("988");
  });
});
