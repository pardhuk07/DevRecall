import { classifyHindsightMemory } from "@/lib/memory-utils";
import type {
  MemoryRelevanceLevel,
  RecalledMemory,
  RememberedSummary,
} from "@/types/devrecall";

const STOP_WORDS = new Set([
  "error",
  "failed",
  "exception",
  "could",
  "cannot",
  "make",
  "sure",
  "please",
  "running",
  "server",
  "client",
  "line",
  "file",
  "async",
  "await",
  "const",
  "return",
  "this",
  "that",
  "with",
  "from",
  "into",
  "your",
  "their",
  "when",
  "where",
  "what",
  "which",
  "happens",
  "developer",
  "encountered",
  "incident",
  "local",
  "development",
  "staging",
  "production",
]);

function extractTechnicalTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9_.:-]{3,}/g) ?? [];
  const tokens: string[] = [];
  for (const tok of matches) {
    if (!STOP_WORDS.has(tok) && !/^\d+$/.test(tok)) {
      tokens.push(tok);
    }
  }
  return Array.from(new Set(tokens));
}

function deduplicateMemories(memories: RecalledMemory[]): RecalledMemory[] {
  const seen = new Set<string>();
  const unique: RecalledMemory[] = [];
  for (const mem of memories) {
    const normalized = mem.text
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 140);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    unique.push(mem);
  }
  return unique;
}

export function evaluateMemoriesRelevance(
  rawMemories: RecalledMemory[],
  params: {
    errorMessage: string;
    language?: string;
    framework?: string;
    context?: string;
  }
): {
  relevant: RecalledMemory[];
  filteredOut: RecalledMemory[];
  rememberedSummary: RememberedSummary;
} {
  const deduped = deduplicateMemories(rawMemories);
  const queryTokens = extractTechnicalTokens(
    `${params.errorMessage} ${params.context || ""}`
  );
  const queryTokenSet = new Set(queryTokens);

  const langLower =
    params.language && params.language !== "Other"
      ? params.language.toLowerCase()
      : "";
  const fwLower =
    params.framework && params.framework !== "None / Vanilla"
      ? params.framework.toLowerCase()
      : "";
  const fwParts = fwLower
    .split(/[/\s]+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 3);

  const evaluated: RecalledMemory[] = deduped.map((mem) => {
    const lowerText = mem.text.toLowerCase();
    const metaLang =
      typeof mem.metadata?.language === "string"
        ? mem.metadata.language.toLowerCase()
        : "";
    const metaFw =
      typeof mem.metadata?.framework === "string"
        ? mem.metadata.framework.toLowerCase()
        : "";

    const reasons: string[] = [];
    let signals = 0;

    // 1. Token / error-signature overlap
    const memTokens = extractTechnicalTokens(mem.text);
    const sharedTokens = memTokens.filter((t) => queryTokenSet.has(t));
    if (sharedTokens.length >= 3) {
      signals += 2;
      reasons.push(
        `Shares error/root-cause terms (${sharedTokens.slice(0, 4).join(", ")})`
      );
    } else if (sharedTokens.length >= 1) {
      signals += 1;
      reasons.push(`Shares technical term (${sharedTokens.slice(0, 2).join(", ")})`);
    }

    // 2. Language match
    if (
      langLower &&
      (metaLang === langLower || lowerText.includes(langLower))
    ) {
      signals += 1;
      reasons.push(`Matches language (${params.language})`);
    }

    // 3. Framework match
    if (
      fwParts.length > 0 &&
      (fwParts.some((fp) => metaFw.includes(fp)) ||
        fwParts.some((fp) => lowerText.includes(fp)))
    ) {
      signals += 1;
      reasons.push(`Matches framework (${params.framework})`);
    }

    // 4. Outcome clarity
    const classification = classifyHindsightMemory(mem);
    const outcomeStatus: RecalledMemory["outcomeStatus"] =
      classification.isResolved
        ? "resolved"
        : classification.isUnresolved
          ? "unresolved"
          : "unknown";

    if (outcomeStatus === "resolved") {
      reasons.push("Contains developer-confirmed resolution");
    } else if (outcomeStatus === "unresolved") {
      reasons.push("Documents an unsuccessful troubleshooting attempt");
    }

    let relevance: MemoryRelevanceLevel;
    if (signals >= 3 || (sharedTokens.length >= 2 && signals >= 2)) {
      relevance = "highly_relevant";
    } else if (signals >= 2 || sharedTokens.length >= 2) {
      relevance = "related";
    } else {
      relevance = "weakly_related";
      if (reasons.length === 0) {
        reasons.push("Low technical overlap with the submitted stack trace");
      }
    }

    return {
      ...mem,
      relevance,
      relevanceReasons: reasons,
      outcomeStatus,
      filteredOut: relevance === "weakly_related",
    };
  });

  const relevant = evaluated.filter((m) => m.relevance !== "weakly_related");
  const filteredOut = evaluated.filter((m) => m.relevance === "weakly_related");

  const rememberedSummary = buildRememberedSummary(relevant);

  return {
    relevant,
    filteredOut,
    rememberedSummary,
  };
}

function buildRememberedSummary(memories: RecalledMemory[]): RememberedSummary {
  const previousRootCauses: string[] = [];
  const successfulApproaches: string[] = [];
  const unsuccessfulApproaches: string[] = [];

  for (const mem of memories) {
    const snippet = mem.text.replace(/\s+/g, " ").trim();
    const rootCauseMatch = snippet.match(
      /(?:Verified root cause|Root cause|Suspected root cause[^:]*):\s*([^.\n]+(?:\.[^.\n]+)?)/i
    );
    if (rootCauseMatch?.[1]) {
      previousRootCauses.push(rootCauseMatch[1].trim());
    }

    if (mem.outcomeStatus === "resolved") {
      const fixMatch = snippet.match(
        /(?:Developer-confirmed working solution|Suggested solution|resolved by|fixed by):\s*([^.\n]+(?:\.[^.\n]+)?)/i
      );
      successfulApproaches.push(
        fixMatch?.[1]?.trim() || snippet.slice(0, 180)
      );
    } else if (mem.outcomeStatus === "unresolved") {
      const failMatch = snippet.match(
        /(?:Attempted \/ suggested approach that DID NOT resolve the issue|What happened when tried):\s*([^.\n]+(?:\.[^.\n]+)?)/i
      );
      unsuccessfulApproaches.push(
        failMatch?.[1]?.trim() || snippet.slice(0, 180)
      );
    }
  }

  return {
    matchCount: memories.length,
    previousRootCauses: Array.from(new Set(previousRootCauses)).slice(0, 3),
    successfulApproaches: Array.from(new Set(successfulApproaches)).slice(0, 3),
    unsuccessfulApproaches: Array.from(new Set(unsuccessfulApproaches)).slice(0, 3),
  };
}
