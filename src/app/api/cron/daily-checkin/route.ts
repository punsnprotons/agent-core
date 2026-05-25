import { getEnv } from "@/server/env";
import { audit } from "@/server/db/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const expected = getEnv().CRON_SECRET;
  if (!expected || req.headers.get("authorization") !== `Bearer ${expected}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await audit("cron.daily_checkin", { timezone: getEnv().DEFAULT_TIMEZONE });
  return Response.json({
    ok: true,
    message: "Daily check-in cron received. Approved schedules are processed by the task runner.",
    timezone: getEnv().DEFAULT_TIMEZONE
  });
}
