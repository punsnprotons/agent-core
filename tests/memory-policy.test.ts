import { describe, expect, it } from "vitest";
import { classifyMemoryIntent } from "@/server/memory/policy";

describe("memory policy", () => {
  it("saves explicit remember requests directly", () => {
    const result = classifyMemoryIntent("Remember that I prefer morning planning.");

    expect(result.kind).toBe("explicit");
    expect(result.text).toContain("I prefer morning planning");
  });

  it("turns inferred preferences into approval proposals", () => {
    const result = classifyMemoryIntent("I always get distracted after lunch, maybe schedule deep work earlier.");

    expect(result.kind).toBe("inferred");
    expect(result.requiresApproval).toBe(true);
  });
});
