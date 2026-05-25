import { deleteMemory, listMemories } from "@/server/db/repository";
import { verifyAdminRequest } from "@/server/security/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!verifyAdminRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ memories: await listMemories() });
}

export async function DELETE(req: Request) {
  if (!verifyAdminRequest(req, { requireCsrf: true })) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = (await req.json()) as { id?: string };
  if (!id) return Response.json({ error: "Missing memory id" }, { status: 400 });
  await deleteMemory(id);
  return Response.json({ ok: true });
}
