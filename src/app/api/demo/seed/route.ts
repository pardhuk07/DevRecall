import { NextResponse } from "next/server";
import { DEMO_FOLLOWUP_PROMPT, getDemoSeedDefinitions } from "@/lib/agent";
import {
  deleteMemoryDocument,
  isHindsightConfigured,
  retainDebuggingExperience,
} from "@/lib/hindsight";

export const dynamic = "force-dynamic";

export async function POST() {
  const definitions = getDemoSeedDefinitions();

  if (!isHindsightConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Hindsight is not configured (HINDSIGHT_API_KEY missing). Configure Hindsight before seeding demo memories.",
      },
      { status: 503 }
    );
  }

  const results: Array<{
    incidentId: string;
    documentId: string;
    retained: boolean;
    errorMessage?: string;
  }> = [];

  for (const def of definitions) {
    // Deterministic documentId makes retain idempotent (replaces instead of duplicating)
    const res = await retainDebuggingExperience(def.experience);
    results.push({
      incidentId: def.experience.incidentId,
      documentId: res.documentId,
      retained: res.retained,
      errorMessage: res.errorMessage,
    });
  }

  const allSucceeded = results.every((r) => r.retained);
  const retainedCount = results.filter((r) => r.retained).length;

  if (retainedCount === 0) {
    return NextResponse.json(
      {
        ok: false,
        error:
          results[0]?.errorMessage ||
          "Failed to store synthetic demo memories in Hindsight.",
        results,
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    {
      ok: allSucceeded,
      retainedCount,
      totalSeeded: definitions.length,
      results,
      incidents: definitions.map((d) => d.incidentRecord),
      followUpPrompt: DEMO_FOLLOWUP_PROMPT,
      message: allSucceeded
        ? `Seeded ${retainedCount} synthetic demo debugging experiences into Hindsight.`
        : `Partially seeded ${retainedCount}/${definitions.length} demo memories.`,
    },
    { status: allSucceeded ? 200 : 207 }
  );
}

export async function DELETE() {
  const definitions = getDemoSeedDefinitions();
  if (!isHindsightConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Hindsight is not configured." },
      { status: 503 }
    );
  }

  const deletions = await Promise.all(
    definitions.map(async (def) => ({
      documentId: def.experience.documentId,
      ...(await deleteMemoryDocument(def.experience.documentId)),
    }))
  );

  return NextResponse.json({
    ok: deletions.every((d) => d.deleted),
    deletions,
  });
}
