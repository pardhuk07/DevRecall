import {
  createClient,
  createConfig,
  HindsightClient,
  sdk,
  type Client,
} from "@vectorize-io/hindsight-client";
import type {
  HindsightHealthStatus,
  MemoryEvidencePayload,
  MemoryVaultItem,
  RecalledMemory,
} from "@/types/devrecall";

const DEFAULT_BASE_URL = "https://api.hindsight.ai";
const DEFAULT_BANK_ID = "devrecall-demo";

let cachedClients: { client: HindsightClient; rawClient: Client } | null = null;
let cachedConfigKey = "";
let ensuredBankId: string | null = null;
let ensureBankPromise: Promise<void> | null = null;

function getHindsightConfig() {
  const baseUrl = (process.env.HINDSIGHT_BASE_URL || DEFAULT_BASE_URL).trim();
  const apiKey = (process.env.HINDSIGHT_API_KEY || "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const bankId = (process.env.HINDSIGHT_BANK_ID || DEFAULT_BANK_ID).trim();

  let baseUrlHost = baseUrl;
  try {
    baseUrlHost = new URL(baseUrl).host;
  } catch {
    baseUrlHost = baseUrl;
  }

  return {
    baseUrl,
    apiKey,
    bankId,
    baseUrlHost,
    isCloud: baseUrl.includes("hindsight.ai") || baseUrl.includes("vectorize.io"),
  };
}

export function isHindsightConfigured(): boolean {
  const cfg = getHindsightConfig();
  if (!cfg.baseUrl || !cfg.bankId) return false;
  if (cfg.isCloud && !cfg.apiKey) return false;
  return true;
}

export function getConfiguredBankId(): string {
  return getHindsightConfig().bankId;
}

function getClients(): { client: HindsightClient; rawClient: Client } {
  const cfg = getHindsightConfig();
  const configKey = `${cfg.baseUrl}|${cfg.apiKey}`;

  if (!cachedClients || cachedConfigKey !== configKey) {
    const client = new HindsightClient({
      baseUrl: cfg.baseUrl,
      ...(cfg.apiKey ? { apiKey: cfg.apiKey } : {}),
    });
    const rawClient = createClient(
      createConfig({
        baseUrl: cfg.baseUrl,
        headers: cfg.apiKey
          ? { Authorization: `Bearer ${cfg.apiKey}` }
          : undefined,
      })
    );
    cachedClients = { client, rawClient };
    cachedConfigKey = configKey;
    ensuredBankId = null;
  }

  return cachedClients;
}

function extractSdkErrorMessage(error: unknown, status?: number): string {
  if (error && typeof error === "object") {
    const detail = (error as { detail?: unknown; message?: unknown }).detail ??
      (error as { message?: unknown }).message;
    if (typeof detail === "string" && detail.trim()) {
      return status ? `HTTP ${status}: ${detail}` : detail;
    }
    try {
      return status ? `HTTP ${status}: ${JSON.stringify(error)}` : JSON.stringify(error);
    } catch {
      // fall through
    }
  }
  if (typeof error === "string" && error.trim()) {
    return status ? `HTTP ${status}: ${error}` : error;
  }
  return status ? `Hindsight API failed with HTTP ${status}` : "Unknown Hindsight API error.";
}

function formatHindsightError(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message;
    if (/invalid api key format/i.test(msg)) {
      return "Hindsight authentication failed: Invalid API key format. Verify HINDSIGHT_API_KEY in .env.local.";
    }
    if (/401|403|unauthorized|forbidden|authentication failed/i.test(msg)) {
      return "Hindsight authentication failed. Verify HINDSIGHT_API_KEY.";
    }
    if (/404|not found/i.test(msg)) {
      return "Configured Hindsight memory bank was not found.";
    }
    if (/fetch failed|ECONNREFUSED|ENOTFOUND|network/i.test(msg)) {
      return "Unable to reach the Hindsight API endpoint. Check network and HINDSIGHT_BASE_URL.";
    }
    return msg;
  }
  return "Unknown Hindsight API error.";
}

async function fetchBankConfigFallback(
  baseUrl: string,
  apiKey: string,
  bankId: string
): Promise<{ ok: boolean; status: number; data?: Record<string, unknown>; errorText?: string }> {
  const url = `${baseUrl.replace(/\/$/, "")}/v1/default/banks/${encodeURIComponent(
    bankId
  )}/config`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    cache: "no-store",
  });
  let body: Record<string, unknown> | undefined;
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = undefined;
  }
  if (res.ok) {
    return { ok: true, status: res.status, data: body };
  }
  return {
    ok: false,
    status: res.status,
    errorText: extractSdkErrorMessage(body, res.status),
  };
}

export async function ensureBankInitialized(): Promise<void> {
  const cfg = getHindsightConfig();
  if (!isHindsightConfigured()) {
    throw new Error(
      "Hindsight is not configured. Set HINDSIGHT_API_KEY and HINDSIGHT_BANK_ID in server environment variables."
    );
  }

  if (ensuredBankId === cfg.bankId) {
    return;
  }

  if (ensureBankPromise) {
    return ensureBankPromise;
  }

  ensureBankPromise = (async () => {
    const { rawClient } = getClients();

    // 1. Check modern /config endpoint first (Hindsight Cloud); fallback to getBankProfile for older OSS servers
    const configCheck = await fetchBankConfigFallback(
      cfg.baseUrl,
      cfg.apiKey,
      cfg.bankId
    );
    if (configCheck.ok) {
      ensuredBankId = cfg.bankId;
      return;
    }

    if (configCheck.status !== 404 && configCheck.status !== 410) {
      // Check legacy profile only if /config is not found on an older server
      const profileRes = await sdk.getBankProfile({
        client: rawClient,
        path: { bank_id: cfg.bankId },
      });
      if (profileRes.data && !profileRes.error) {
        ensuredBankId = cfg.bankId;
        return;
      }
      const pStatus = profileRes.response?.status;
      if (pStatus !== 404) {
        throw new Error(
          configCheck.errorText ||
            extractSdkErrorMessage(profileRes.error, pStatus)
        );
      }
    }

    // 2. Bank does not exist yet (404) -> create it
    const createRes = await sdk.createOrUpdateBank({
      client: rawClient,
      path: { bank_id: cfg.bankId },
      body: {
        name: "DevRecall Engineering Memory",
        background:
          "Stores software debugging incidents, stack traces, root causes, confirmed resolutions, and unsuccessful troubleshooting attempts for software engineering teams.",
        disposition: {
          skepticism: 3,
          literalism: 3,
          empathy: 2,
        },
      },
    });

    if (createRes.error || !createRes.data) {
      throw new Error(
        extractSdkErrorMessage(createRes.error, createRes.response?.status)
      );
    }

    ensuredBankId = cfg.bankId;
  })().finally(() => {
    ensureBankPromise = null;
  });

  return ensureBankPromise;
}

export async function checkHindsightHealth(): Promise<HindsightHealthStatus> {
  const cfg = getHindsightConfig();
  if (!isHindsightConfigured()) {
    return {
      status: "disconnected",
      diagnosticStatus: "configuration_missing",
      configured: false,
      bankId: cfg.bankId,
      baseUrlHost: cfg.baseUrlHost,
      lastCheckedAt: new Date().toISOString(),
      errorMessage: "HINDSIGHT_API_KEY is not configured.",
    };
  }

  try {
    await ensureBankInitialized();
    const { rawClient } = getClients();

    const banksRes = await sdk.listBanks({ client: rawClient });
    let bankName = cfg.bankId;
    if (banksRes.data && Array.isArray((banksRes.data as { banks?: unknown[] }).banks)) {
      const match = (
        banksRes.data as { banks: Array<{ bank_id?: string; name?: string }> }
      ).banks.find((b) => b.bank_id === cfg.bankId);
      if (match?.name) bankName = match.name;
    }

    return {
      status: "connected",
      diagnosticStatus: "connected",
      configured: true,
      bankId: cfg.bankId,
      baseUrlHost: cfg.baseUrlHost,
      bankName,
      lastCheckedAt: new Date().toISOString(),
    };
  } catch (err) {
    ensuredBankId = null;
    const message = formatHindsightError(err);
    const isAuth = /authentication failed|401|403|invalid api key/i.test(message);
    return {
      status: "error",
      diagnosticStatus: isAuth ? "authentication_failed" : "service_unavailable",
      configured: true,
      bankId: cfg.bankId,
      baseUrlHost: cfg.baseUrlHost,
      lastCheckedAt: new Date().toISOString(),
      errorMessage: message,
    };
  }
}

export function buildRecallQuery(params: {
  errorMessage: string;
  language?: string;
  framework?: string;
}): string {
  const conciseError = params.errorMessage
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 6)
    .join(" ")
    .slice(0, 420);

  const stackParts = [
    params.language && params.language !== "Other" ? params.language : "",
    params.framework && params.framework !== "None / Vanilla" ? params.framework : "",
  ].filter(Boolean);

  const stackLabel = stackParts.length > 0 ? ` in ${stackParts.join(" / ")}` : "";
  return `Past debugging incidents, root causes, and solutions for error${stackLabel}: ${conciseError}`;
}

export async function recallDebuggingMemories(params: {
  errorMessage: string;
  language?: string;
  framework?: string;
  limit?: number;
}): Promise<MemoryEvidencePayload> {
  const query = buildRecallQuery(params);

  if (!isHindsightConfigured()) {
    return {
      status: "unavailable",
      query,
      count: 0,
      memories: [],
      errorMessage: "Hindsight credentials are not configured on the server.",
    };
  }

  try {
    await ensureBankInitialized();
    const cfg = getHindsightConfig();
    const { client } = getClients();

    const recallResponse = (await client.recall(cfg.bankId, query, {
      budget: "mid",
      maxTokens: 1600,
    })) as {
      results?: Array<{
        id?: string;
        text?: string;
        type?: string | null;
        context?: string | null;
        mentioned_at?: string | null;
        document_id?: string | null;
        documentId?: string | null;
        metadata?: Record<string, unknown>;
      }>;
    };

    const rawResults = Array.isArray(recallResponse?.results)
      ? recallResponse.results
      : [];

    const limit = params.limit ?? 8;
    const memories: RecalledMemory[] = rawResults
      .filter((item) => typeof item?.text === "string" && item.text.trim().length > 0)
      .slice(0, limit)
      .map((item, idx) => ({
        id: item.id || `mem-${idx + 1}`,
        text: (item.text || "").trim(),
        type: item.type ?? null,
        context: item.context ?? null,
        mentionedAt: item.mentioned_at ?? null,
        documentId: item.documentId ?? item.document_id ?? null,
        metadata: item.metadata,
      }));

    if (memories.length === 0) {
      return {
        status: "connected_no_matches",
        query,
        count: 0,
        memories: [],
      };
    }

    return {
      status: "connected_with_matches",
      query,
      count: memories.length,
      memories,
    };
  } catch (err) {
    return {
      status: "error",
      query,
      count: 0,
      memories: [],
      errorMessage: formatHindsightError(err),
    };
  }
}

export interface RetainExperienceInput {
  incidentId: string;
  documentId: string;
  outcome: "resolved" | "unresolved";
  title: string;
  errorMessage: string;
  language: string;
  framework: string;
  environment: string;
  severity: string;
  rootCause: string;
  suggestedSolution?: string;
  chosenSolution?: string;
  developerNotes?: string;
  additionalError?: string;
  isDemo?: boolean;
  timestamp?: Date;
}

export function formatExperienceNarrative(input: RetainExperienceInput): string {
  const ts = (input.timestamp ?? new Date()).toISOString();
  const stack = [input.language, input.framework !== "None / Vanilla" ? input.framework : ""]
    .filter(Boolean)
    .join(" / ");
  const conciseErr = input.errorMessage
    .split(/\r?\n/)
    .slice(0, 6)
    .join(" ")
    .slice(0, 500);

  const demoTag = input.isDemo ? "[SYNTHETIC DEMO RECORD] " : "";

  if (input.outcome === "resolved") {
    return [
      `${demoTag}CONFIRMED RESOLVED DEBUGGING EXPERIENCE (${ts})`,
      `A ${stack || "software"} developer encountered "${input.title}" in the ${input.environment} environment (Severity: ${input.severity}).`,
      `Error signature: ${conciseErr}`,
      `Verified root cause: ${input.rootCause}`,
      `Suggested solution: ${input.suggestedSolution || "N/A"}`,
      `Developer-confirmed working solution: ${input.chosenSolution || input.suggestedSolution || "Developer confirmed resolution."}`,
      input.developerNotes ? `Developer verification notes: ${input.developerNotes}` : "",
      `Resolution status: RESOLVED (explicitly confirmed by the developer).`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `${demoTag}UNRESOLVED / UNSUCCESSFUL DEBUGGING ATTEMPT (${ts})`,
    `A ${stack || "software"} developer encountered "${input.title}" in the ${input.environment} environment (Severity: ${input.severity}).`,
    `Error signature: ${conciseErr}`,
    `Suspected root cause (not confirmed to have fixed the issue): ${input.rootCause}`,
    `Attempted / suggested approach that DID NOT resolve the issue: ${input.suggestedSolution || "Initial AI diagnosis"}`,
    input.developerNotes ? `What happened when tried: ${input.developerNotes}` : "",
    input.additionalError
      ? `Follow-up error observed after attempting the fix: ${input.additionalError.slice(0, 500)}`
      : "",
    `Resolution status: NOT RESOLVED (this attempted approach did NOT confirm a fix; do not present it as a proven solution).`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function retainDebuggingExperience(
  input: RetainExperienceInput
): Promise<{ retained: boolean; documentId: string; errorMessage?: string }> {
  if (!isHindsightConfigured()) {
    return {
      retained: false,
      documentId: input.documentId,
      errorMessage: "Hindsight is not configured. Memory could not be persisted.",
    };
  }

  try {
    await ensureBankInitialized();
    const cfg = getHindsightConfig();
    const { rawClient } = getClients();

    const content = formatExperienceNarrative(input);
    const retainRes = await sdk.retainMemories({
      client: rawClient,
      path: { bank_id: cfg.bankId },
      body: {
        items: [
          {
            content,
            document_id: input.documentId,
            context: `devrecall:${input.outcome}:${input.language}:${input.framework}`,
            timestamp: (input.timestamp ?? new Date()).toISOString(),
            metadata: {
              source: "devrecall",
              incidentId: input.incidentId,
              outcome: input.outcome,
              language: input.language,
              framework: input.framework,
              environment: input.environment,
              severity: input.severity,
              isDemo: input.isDemo ? "true" : "false",
            },
          },
        ],
      },
    });

    if (retainRes.error || !retainRes.data) {
      throw new Error(
        extractSdkErrorMessage(retainRes.error, retainRes.response?.status)
      );
    }

    return {
      retained: true,
      documentId: input.documentId,
    };
  } catch (err) {
    return {
      retained: false,
      documentId: input.documentId,
      errorMessage: formatHindsightError(err),
    };
  }
}

export async function listOrSearchVaultMemories(params: {
  query?: string;
  limit?: number;
}): Promise<{
  status: "connected" | "disconnected" | "error";
  bankId: string;
  memories: MemoryVaultItem[];
  errorMessage?: string;
}> {
  const cfg = getHindsightConfig();
  if (!isHindsightConfigured()) {
    return {
      status: "disconnected",
      bankId: cfg.bankId,
      memories: [],
      errorMessage: "HINDSIGHT_API_KEY is not configured.",
    };
  }

  try {
    await ensureBankInitialized();
    const { client, rawClient } = getClients();

    if (params.query && params.query.trim().length > 0) {
      const recallRes = (await client.recall(cfg.bankId, params.query.trim(), {
        budget: "mid",
        maxTokens: 2048,
      })) as {
        results?: Array<{
          id?: string;
          text?: string;
          type?: string | null;
          mentioned_at?: string | null;
          document_id?: string | null;
          documentId?: string | null;
          metadata?: Record<string, unknown>;
        }>;
      };

      const raw = Array.isArray(recallRes?.results) ? recallRes.results : [];
      const memories: MemoryVaultItem[] = raw.slice(0, params.limit ?? 30).map((m, idx) => ({
        id: m.id || `recall-${idx + 1}`,
        text: m.text || "",
        type: m.type ?? "recalled",
        mentionedAt: m.mentioned_at ?? null,
        documentId: m.documentId ?? m.document_id ?? null,
        metadata: m.metadata,
      }));

      return {
        status: "connected",
        bankId: cfg.bankId,
        memories,
      };
    }

    const listRes = await sdk.listMemories({
      client: rawClient,
      path: { bank_id: cfg.bankId },
      query: {
        limit: params.limit ?? 40,
        offset: 0,
      },
    });

    if (listRes.error || !listRes.data) {
      throw new Error(
        extractSdkErrorMessage(listRes.error, listRes.response?.status)
      );
    }

    const listData = listRes.data as {
      items?: Array<{
        id?: string;
        text?: string;
        content?: string;
        type?: string | null;
        context?: string | null;
        mentioned_at?: string | null;
        created_at?: string | null;
        document_id?: string | null;
        documentId?: string | null;
        metadata?: Record<string, unknown>;
      }>;
    };

    const rawItems = Array.isArray(listData?.items) ? listData.items : [];

    const memories: MemoryVaultItem[] = rawItems.map((item, idx) => ({
      id: item.id || `mem-${idx + 1}`,
      text: (item.text ?? item.content ?? "").trim(),
      type: item.type ?? null,
      context: item.context ?? null,
      mentionedAt: item.mentioned_at ?? item.created_at ?? null,
      documentId: item.documentId ?? item.document_id ?? null,
      metadata: item.metadata,
    }));

    return {
      status: "connected",
      bankId: cfg.bankId,
      memories,
    };
  } catch (err) {
    return {
      status: "error",
      bankId: cfg.bankId,
      memories: [],
      errorMessage: formatHindsightError(err),
    };
  }
}

export async function reflectOverDebuggingMemory(
  prompt: string
): Promise<{ text: string | null; errorMessage?: string }> {
  if (!isHindsightConfigured()) {
    return {
      text: null,
      errorMessage: "Hindsight is not configured.",
    };
  }

  try {
    await ensureBankInitialized();
    const cfg = getHindsightConfig();
    const { rawClient } = getClients();

    const reflectRes = await sdk.reflect({
      client: rawClient,
      path: { bank_id: cfg.bankId },
      body: {
        query: prompt,
        budget: "low",
      },
    });

    if (reflectRes.error || !reflectRes.data) {
      throw new Error(
        extractSdkErrorMessage(reflectRes.error, reflectRes.response?.status)
      );
    }

    const response = reflectRes.data as { text?: string };

    return {
      text: response?.text?.trim() || null,
    };
  } catch (err) {
    return {
      text: null,
      errorMessage: formatHindsightError(err),
    };
  }
}

export async function deleteMemoryDocument(
  documentId: string
): Promise<{ deleted: boolean; errorMessage?: string }> {
  if (!isHindsightConfigured()) {
    return { deleted: false, errorMessage: "Hindsight is not configured." };
  }
  try {
    const cfg = getHindsightConfig();
    const { rawClient } = getClients();

    const deleteRes = await sdk.deleteDocument({
      client: rawClient,
      path: {
        bank_id: cfg.bankId,
        document_id: documentId,
      },
    });

    if (deleteRes.error && deleteRes.response?.status !== 404) {
      throw new Error(
        extractSdkErrorMessage(deleteRes.error, deleteRes.response?.status)
      );
    }

    return { deleted: true };
  } catch (err) {
    return { deleted: false, errorMessage: formatHindsightError(err) };
  }
}
