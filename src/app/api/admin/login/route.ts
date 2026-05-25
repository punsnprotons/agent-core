import { createCsrfCookie, createSessionCookie, verifyPassword } from "@/server/security/auth";
import { consumeRateLimit } from "@/server/db/repository";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const subject = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const allowed = await consumeRateLimit({ subject, bucket: "admin-login", limit: 10, windowSeconds: 60 });
  if (!allowed) return Response.json({ error: "Too many attempts" }, { status: 429 });

  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (!body.password || !(await verifyPassword(body.password))) {
    return Response.json({ error: "Invalid password" }, { status: 401 });
  }

  const csrf = createCsrfCookie();
  const headers = new Headers();
  headers.append("set-cookie", createSessionCookie());
  headers.append("set-cookie", csrf.cookie);
  return Response.json({ ok: true, csrfToken: csrf.token }, { headers });
}
