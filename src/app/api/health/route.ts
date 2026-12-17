import { NextResponse } from "next/server";
import { checkGroqDiagnostic } from "@/lib/groq";
import { checkHindsightHealth } from "@/lib/hindsight";
import type { HealthCheckResponse } from "@/types/devrecall";

export const dynamic = "force-dynamic";

export async function GET() {
  const [groqDiag, hindsightHealth] = await Promise.all([
    checkGroqDiagnostic(),
    checkHindsightHealth(),
  ]);

  const healthy =
    groqDiag.diagnosticStatus === "connected" &&
    hindsightHealth.status === "connected";

  const payload: HealthCheckResponse = {
    status: healthy ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    groq: groqDiag,
    hindsight: hindsightHealth,
  };

  return NextResponse.json(payload, { status: 200 });
}
