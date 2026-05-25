import { z } from "zod";
import { runLifeCoach } from "@/server/graph/life-coach";
import { getModelProvider } from "@/server/model/provider";
import { createIdempotencyKey, normalizeIdempotencyKey } from "@/server/idempotency";
import { audit, recordAgentResult, recordMessage } from "@/server/db/repository";
import { verifyIntegrationToken } from "@/server/security/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const executionSchema = z.object({
  message: z.string().min(1).max(8000),
  channel: z.enum(["api", "web", "telegram", "slack"]).default("api"),
  conversationId: z.string().optional(),
  idempotencyKey: z.string().optional()
});

export async function POST(req: Request) {
  if (!verifyIntegrationToken(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = executionSchema.parse(await req.json());
  const headerKey = normalizeIdempotencyKey(req.headers.get("idempotency-key"));
  const idempotencyKey = normalizeIdempotencyKey(body.idempotencyKey) ?? headerKey ?? createIdempotencyKey("execution", body.message);
  const conversationId = body.conversationId ?? idempotencyKey;

  await audit("execution.requested", { channel: body.channel, idempotencyKey });
  await recordMessage({ conversationId, channel: body.channel, role: "user", content: body.message });
  const result = await runLifeCoach(
    { message: body.message, channel: body.channel, conversationId },
    getModelProvider()
  );
  await recordAgentResult(conversationId, result, body.channel);

  return Response.json({ idempotencyKey, conversationId, ...result });
}
