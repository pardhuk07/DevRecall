import OpenAI from "openai";
import { diagnosisSchema } from "@/lib/validation";
import { buildDebugUserPrompt, DEBUGGING_SYSTEM_PROMPT } from "@/lib/prompts";
import type { DiagnosisResult, MemoryEvidencePayload } from "@/types/devrecall";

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

function extractJsonPayload(rawText: string): unknown {
  // Strip optional reasoning blocks (e.g., <think>...</think>) or markdown code fences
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
  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 2400,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: DEBUGGING_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });

    rawContent = completion.choices?.[0]?.message?.content || "";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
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
    throw new GroqDiagnosisError(
      `Groq API request failed: ${msg}`,
      502
    );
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
