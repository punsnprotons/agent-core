import { z } from "zod";
import { runLifeCoach } from "@/server/graph/life-coach";
import { getModelProvider } from "@/server/model/provider";
import { recordAgentResult, recordMessage } from "@/server/db/repository";
import { createIdempotencyKey } from "@/server/idempotency";
import { verifyAdminRequest } from "@/server/security/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const chatSchema = z.object({
  message: z.string().min(1).max(8000),
  conversationId: z.string().optional()
});

export async function POST(req: Request) {
  if (!verifyAdminRequest(req, { requireCsrf: true })) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = chatSchema.parse(await req.json());
  const conversationId = body.conversationId ?? createIdempotencyKey("web-conversation", body.message);
  await recordMessage({ conversationId, channel: "web", role: "user", content: body.message });

  const result = await runLifeCoach(
    { message: body.message, channel: "web", conversationId },
    getModelProvider()
  );
  await recordAgentResult(conversationId, result, "web");

  return Response.json({ conversationId, ...result });
}
