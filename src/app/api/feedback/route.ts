import { NextRequest, NextResponse } from "next/server";
import { retainDebuggingExperience } from "@/lib/hindsight";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { redactSensitiveText } from "@/lib/redaction";
import { feedbackRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const inFlightSubmissions = new Set<string>();
const completedSubmissions = new Map<
  string,
  { retained: boolean; documentId: string; submittedAt: string }
>();

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request.headers);
  const rate = checkRateLimit(`feedback:${clientIp}`, {
    maxRequests: 30,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = feedbackRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid feedback payload.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const dedupeKey = `${data.incidentId}:${data.outcome}`;
  const documentId = `devrecall-${data.incidentId.toLowerCase()}-${data.outcome}`;

  if (inFlightSubmissions.has(dedupeKey)) {
    return NextResponse.json(
      { error: "Feedback submission for this incident is already in progress." },
      { status: 409 }
    );
  }

  const prior = completedSubmissions.get(dedupeKey);
  if (prior && prior.retained) {
    return NextResponse.json(
      {
        ok: true,
        duplicate: true,
        retainedToHindsight: true,
        documentId: prior.documentId,
        submittedAt: prior.submittedAt,
        message: "This debugging outcome was already retained in Hindsight.",
      },
      { status: 200 }
    );
  }

  inFlightSubmissions.add(dedupeKey);
  try {
    const cleanError = redactSensitiveText(data.errorMessage).text;
    const cleanNotes = data.developerNotes
      ? redactSensitiveText(data.developerNotes).text
      : undefined;
    const cleanAdditionalErr = data.additionalError
      ? redactSensitiveText(data.additionalError).text
      : undefined;

    const retention = await retainDebuggingExperience({
      incidentId: data.incidentId,
      documentId,
      outcome: data.outcome,
      title: data.title,
      errorMessage: cleanError,
      language: data.language,
      framework: data.framework,
      environment: data.environment,
      severity: data.severity,
      rootCause: data.rootCause,
      suggestedSolution: data.suggestedSolution,
      chosenSolution: data.chosenSolution,
      developerNotes: cleanNotes,
      additionalError: cleanAdditionalErr,
      isDemo: data.isDemo,
      timestamp: new Date(),
    });

    const submittedAt = new Date().toISOString();

    if (retention.retained) {
      completedSubmissions.set(dedupeKey, {
        retained: true,
        documentId: retention.documentId,
        submittedAt,
      });
    }

    return NextResponse.json(
      {
        ok: retention.retained,
        duplicate: false,
        retainedToHindsight: retention.retained,
        documentId: retention.documentId,
        errorMessage: retention.errorMessage,
        submittedAt,
        message: retention.retained
          ? data.outcome === "resolved"
            ? "Confirmed resolution retained in Hindsight memory."
            : "Unresolved attempt retained in Hindsight memory to prevent repeating failed paths."
          : `Incident saved locally, but Hindsight retention failed: ${
              retention.errorMessage || "Unknown error"
            }`,
      },
      { status: retention.retained ? 200 : 207 }
    );
  } finally {
    inFlightSubmissions.delete(dedupeKey);
  }
}
