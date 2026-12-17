import OpenAI from "openai";
import { diagnosisSchema } from "@/lib/validation";
import { buildDebugUserPrompt, DEBUGGING_SYSTEM_PROMPT } from "@/lib/prompts";
import type {
  DiagnosisResult,
  IntegrationDiagnosticStatus,
  MemoryEvidencePayload,
} from "@/types/devrecall";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export function getGroqConfig() {
  const apiKey = (process.env.GROQ_API_KEY || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const model = (process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL)
    .trim()
    .replace(/^["']|["']$/g, "");
  return {
    apiKey,
    model,
    configured: apiKey.length > 0,
  };
}

function getGroqClient(): OpenAI {
  const { apiKey } = getGroqConfig();
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured. Add it to .env.local or Vercel environment variables."
    );
  }
  return new OpenAI({
    apiKey,
    baseURL: GROQ_BASE_URL,
    timeout: 45000,
  });
}

export async function checkGroqDiagnostic(): Promise<{
  configured: boolean;
  diagnosticStatus: IntegrationDiagnosticStatus;
  model: string;
  errorMessage?: string;
}> {
  const { apiKey, model, configured } = getGroqConfig();
  if (!configured) {
    return {
      configured: false,
      diagnosticStatus: "configuration_missing",
      model,
      errorMessage: "GROQ_API_KEY is not configured.",
    };
  }

  try {
    const res = await fetch(`${GROQ_BASE_URL}/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 401 || res.status === 403) {
      return {
        configured: true,
        diagnosticStatus: "authentication_failed",
        model,
        errorMessage: "Groq API key was rejected (HTTP 401/403).",
      };
    }

    if (!res.ok) {
      return {
        configured: true,
        diagnosticStatus: "service_unavailable",
        model,
        errorMessage: `Groq models check returned HTTP ${res.status}.`,
      };
    }

    return {
      configured: true,
      diagnosticStatus: "connected",
      model,
    };
  } catch (err) {
    return {
      configured: true,
      diagnosticStatus: "service_unavailable",
      model,
      errorMessage:
        err instanceof Error ? err.message : "Unable to reach Groq API.",
    };
  }
}

function extractJsonPayload(rawText: string): unknown {
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Groq returned non-JSON output that could not be parsed.");
  }
}

export class GroqDiagnosisError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "GroqDiagnosisError";
    this.statusCode = statusCode;
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateDiagnosisWithGroq(params: {
  errorMessage: string;
  language?: string;
  framework?: string;
  environment?: string;
  codeSnippet?: string;
  context?: string;
  memoryEvidence?: MemoryEvidencePayload;
  baselineOnly?: boolean;
}): Promise<{ diagnosis: DiagnosisResult; model: string }> {
  const { model, configured } = getGroqConfig();
  if (!configured) {
    throw new GroqDiagnosisError(
      "Groq API key is missing. Configure GROQ_API_KEY on the server.",
      503
    );
  }

  const client = getGroqClient();
  const userPrompt = buildDebugUserPrompt(params);

  let rawContent = "";
  let lastErr: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const completion = await client.chat.completions.create({
        model,
        temperature: 0.2,
        max_tokens: 2800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: DEBUGGING_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      });

      rawContent = completion.choices?.[0]?.message?.content || "";
      lastErr = undefined;
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|502|503|504|rate limit|timeout|ECONNRESET|fetch failed/i.test(
        msg
      );
      if (attempt === 0 && isTransient && !/401|unauthorized|invalid_api_key/i.test(msg)) {
        await sleep(650);
        continue;
      }
      break;
    }
  }

  if (lastErr) {
    const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
    if (/401|invalid_api_key|incorrect api key|unauthorized/i.test(msg)) {
      throw new GroqDiagnosisError(
        "Groq API authentication failed. Verify GROQ_API_KEY.",
        401
      );
    }
    if (/429|rate limit/i.test(msg)) {
      throw new GroqDiagnosisError(
        "Groq API rate limit reached. Please retry in a few seconds.",
        429
      );
    }
    if (/timeout|timed out|abort/i.test(msg)) {
      throw new GroqDiagnosisError(
        "Groq diagnosis request timed out. Try shortening the stack trace or retrying.",
        504
      );
    }
    throw new GroqDiagnosisError(`Groq API request failed: ${msg}`, 502);
  }

  if (!rawContent.trim()) {
    throw new GroqDiagnosisError("Groq returned an empty diagnosis response.", 502);
  }

  let parsedJson: unknown;
  try {
    parsedJson = extractJsonPayload(rawContent);
  } catch (err) {
    throw new GroqDiagnosisError(
      err instanceof Error ? err.message : "Malformed JSON response from Groq.",
      502
    );
  }

  const validated = diagnosisSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new GroqDiagnosisError(
      `LLM response failed schema validation: ${validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .slice(0, 3)
        .join("; ")}`,
      502
    );
  }

  return {
    diagnosis: validated.data,
    model,
  };
}
