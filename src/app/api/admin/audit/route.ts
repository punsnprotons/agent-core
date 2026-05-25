import { listAuditEvents } from "@/server/db/repository";
import { verifyAdminRequest } from "@/server/security/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!verifyAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ auditEvents: await listAuditEvents() });
}
