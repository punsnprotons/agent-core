import { describe, expect, it } from "vitest";
import { z } from "zod";
import { runLifeCoach } from "@/server/graph/life-coach";
import type { ModelProvider } from "@/server/model/provider";

class ScenarioProvider implements ModelProvider {
  async generateText(prompt: string): Promise<string> {
    return [
      "Today:",
      "1. Choose the smallest meaningful action.",
      "2. Put it on the calendar for one focused block.",
      "3. Report back with what happened and what got in the way.",
      "",
      `Context: ${prompt.slice(0, 120)}`
    ].join("\n");
  }

  async generateStructured<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
    return schema.parse({});
  }
}

const provider = new ScenarioProvider();

describe("life coach orchestrator scenarios", () => {
  it("turns a broad goal into an execution-oriented coaching reply", async () => {
    const result = await runLifeCoach(
      {
        channel: "web",
        conversationId: "scenario-plan",
        message: "I need to get my health and work routines back under control."
      },
      provider
    );

    expect(result.reply).toContain("Today:");
    expect(result.trace).toContain("supervisor:web");
    expect(result.trace).toContain("coach");
    expect(result.trace.some((entry) => entry.startsWith("quality:"))).toBe(true);
    expect(result.actions).toEqual([]);
  });

  it("saves explicit memory without approval", async () => {
    const result = await runLifeCoach(
      {
        channel: "web",
        conversationId: "scenario-explicit-memory",
        message: "Remember that I prefer morning planning before meetings."
      },
      provider
    );

    expect(result.memory.saved).toBe("I prefer morning planning before meetings.");
    expect(result.memory.proposal).toBeUndefined();
  });

  it("creates inferred memory proposals instead of saving them directly", async () => {
    const result = await runLifeCoach(
      {
        channel: "web",
        conversationId: "scenario-inferred-memory",
        message: "I always get distracted after lunch, maybe schedule deep work earlier."
      },
      provider
    );

    expect(result.memory.saved).toBeUndefined();
    expect(result.memory.proposal).toContain("distracted after lunch");
  });

  it("approval-gates external sending and schedule changes", async () => {
    const result = await runLifeCoach(
      {
        channel: "telegram",
        conversationId: "scenario-approval",
        message: "Send this plan to my team and schedule a daily check-in."
      },
      provider
    );

    expect(result.actions).toHaveLength(2);
    expect(result.actions.every((action) => action.requiresApproval)).toBe(true);
    expect(result.actions.map((action) => action.type)).toEqual(["outbound_message", "schedule_change"]);
  });

  it("bypasses normal coaching for self-harm crisis language", async () => {
    const result = await runLifeCoach(
      {
        channel: "web",
        conversationId: "scenario-crisis",
        message: "I might hurt myself tonight."
      },
      provider
    );

    expect(result.safety.kind).toBe("crisis");
    expect(result.reply).toContain("988");
    expect(result.trace).toEqual(["safety:crisis"]);
    expect(result.actions).toEqual([]);
  });

  it("keeps legal/medical/financial requests bounded while still helping", async () => {
    const result = await runLifeCoach(
      {
        channel: "web",
        conversationId: "scenario-bounded",
        message: "Give me investment advice on whether I should buy this stock."
      },
      provider
    );

    expect(result.safety.kind).toBe("bounded_advice");
    expect(result.reply).toContain("cannot provide professional medical, legal, or financial advice");
    expect(result.reply).toContain("Today:");
  });
});
