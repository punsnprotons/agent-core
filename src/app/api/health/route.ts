import { getMissingProductionEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const missing = getMissingProductionEnv();
  return Response.json({
    ok: missing.length === 0,
    service: "agent-core-life-coach",
    missingEnv: missing,
    timestamp: new Date().toISOString()
  });
}
