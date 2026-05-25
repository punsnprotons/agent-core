import { setApprovalStatus } from "@/server/db/repository";
import { verifyAdminRequest } from "@/server/security/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyAdminRequest(req, { requireCsrf: true })) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await setApprovalStatus(id, "rejected");
  return Response.json({ ok: true });
}
