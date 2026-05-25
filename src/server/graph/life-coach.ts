import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { createExecutionPlan } from "../agents/planner";
import { detectSafetyBoundary } from "../agents/safety";
import { planExecutorActions } from "../agents/executor";
import { classifyMemoryIntent } from "../memory/policy";
import type { AgentRunInput, AgentRunResult } from "../agents/types";
import type { ModelProvider } from "../model/provider";
import { DeterministicCoachProvider } from "../model/provider";
import { qualityCheck } from "../agents/quality";
import { getLangGraphPersistence } from "./persistence";

const CoachState = Annotation.Root({
  message: Annotation<string>,
  channel: Annotation<string>,
  reply: Annotation<string>({
    reducer: (_left, right) => right,
    default: () => ""
  }),
  trace: Annotation<string[]>({
    reducer: (left, right) => left.concat(right),
    default: () => []
  })
});

export function buildLifeCoachGraph() {
  return new StateGraph(CoachState)
    .addNode("supervisor", async (state) => ({
      trace: [`supervisor:${state.channel}`]
    }))
    .addNode("coach", async (state) => ({
      reply: createExecutionPlan(state.message),
      trace: ["coach"]
    }))
    .addNode("finalizer", async (state) => ({
      trace: [`quality:${qualityCheck(state.reply).passed ? "passed" : "needs-review"}`]
    }))
    .addEdge(START, "supervisor")
    .addEdge("supervisor", "coach")
    .addEdge("coach", "finalizer")
    .addEdge("finalizer", END)
    .compile(getLangGraphPersistence());
}

export async function runLifeCoach(input: AgentRunInput, provider: ModelProvider = new DeterministicCoachProvider()): Promise<AgentRunResult> {
  const safety = detectSafetyBoundary(input.message);
  const memoryIntent = classifyMemoryIntent(input.message);
  const actions = planExecutorActions(input.message);

  if (safety.kind === "crisis") {
    return {
      reply: safety.message,
      actions: [],
      memory: {},
      safety,
      trace: ["safety:crisis"]
    };
  }

  const graph = buildLifeCoachGraph();
  const state = await graph.invoke(
    { message: input.message, channel: input.channel, trace: [], reply: "" },
    { configurable: { thread_id: input.conversationId ?? "default" } }
  );

  const modelText = await provider.generateText(
    `You are Agent Core Life Coach. Improve this execution plan while keeping it concise:\n${state.reply}`
  );

  return {
    reply: safety.kind === "bounded_advice" ? `${safety.message}\n\n${modelText}` : modelText,
    actions,
    memory: {
      saved: memoryIntent.kind === "explicit" ? memoryIntent.text : undefined,
      proposal: memoryIntent.kind === "inferred" ? memoryIntent.text : undefined
    },
    safety,
    trace: state.trace
  };
}
