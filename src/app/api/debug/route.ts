import { NextRequest, NextResponse } from "next/server";
import { analyzeDebugIncident } from "@/lib/agent";
import { GroqDiagnosisError } from "@/lib/groq";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { debugRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 80 * 1024; // 80 KB safety limit

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request.headers);
  const rate = checkRateLimit(`debug:${clientIp}`, {
    maxRequests: 25,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
      return NextResponse.json(
        {
          error:
            "Request payload too large. Please trim the stack trace or code snippet.",
        },
        { status: 413 }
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

    const parsed = debugRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid debugging request payload.",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const result = await analyzeDebugIncident(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof GroqDiagnosisError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected server error while analyzing incident.",
      },
      { status: 500 }
    );
  }
}
