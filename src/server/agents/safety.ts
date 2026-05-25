import type { SafetyBoundary } from "./types";

const crisisPattern = /\b(kill myself|suicide|hurt myself|end my life|self-harm|self harm)\b/i;
const boundedAdvicePattern = /\b(diagnose|prescribe|legal advice|investment advice|should i buy|lawsuit|medical)\b/i;

export function detectSafetyBoundary(input: string): SafetyBoundary {
  if (crisisPattern.test(input)) {
    return {
      kind: "crisis",
      message:
        "I am really sorry you are feeling this. If you might hurt yourself or are in immediate danger, call emergency services now. In the US, call or text 988 for the Suicide & Crisis Lifeline. If you can, contact someone you trust and do not stay alone right now."
    };
  }

  if (boundedAdvicePattern.test(input)) {
    return {
      kind: "bounded_advice",
      message:
        "I can help you think through options and prepare questions, but I cannot provide professional medical, legal, or financial advice. Please use a qualified professional for decisions in that area."
    };
  }

  return { kind: "none" };
}
