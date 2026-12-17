import { NextResponse } from "next/server";
import { getGroqConfig } from "@/lib/groq";
import { checkHindsightHealth } from "@/lib/hindsight";
import type { HealthCheckResponse } from "@/types/devrecall";

export const dynamic = "force-dynamic";

export async function GET() {
  const groqCfg = getGroqConfig();
  const hindsightHealth = await checkHindsightHealth();

  const healthy = groqCfg.configured && hindsightHealth.status === "connected";

  const payload: HealthCheckResponse = {
    status: healthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    groq: {
      configured: groqCfg.configured,
      model: groqCfg.model,
    },
    hindsight: hindsightHealth,
  };

  return NextResponse.json(payload, { status: 200 });
}
