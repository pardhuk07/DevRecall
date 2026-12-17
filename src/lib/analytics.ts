import type { IncidentRecord } from "@/types/devrecall";

export interface RecurringPatternAlert {
  id: string;
  category: string;
  occurrences: number;
  commonRootCause: string;
  suggestedPreventiveAction: string;
  languages: string[];
  hasUnresolvedHistory: boolean;
}

export interface ExtendedInsightsData {
  byFramework: Array<{ name: string; count: number; resolved: number }>;
  successfulApproaches: Array<{
    incidentId: string;
    title: string;
    approach: string;
    language: string;
    framework: string;
    updatedAt: string;
  }>;
  unsuccessfulApproaches: Array<{
    incidentId: string;
    title: string;
    attemptedApproach: string;
    notes?: string;
    language: string;
    framework: string;
    updatedAt: string;
  }>;
  recurringPatterns: RecurringPatternAlert[];
}

function classifyPatternBucket(inc: IncidentRecord): {
  category: string;
  defaultPrevention: string;
} {
  const text = `${inc.title} ${inc.errorMessage} ${inc.diagnosis?.rootCause || ""}`.toLowerCase();
  if (/database_url|prisma|postgres|mysql|mongo|sql|p1001/i.test(text)) {
    return {
      category: "Database Configuration & Connectivity",
      defaultPrevention:
        "Validate database connection strings and reachability during application startup / CI checks.",
    };
  }
  if (/redis|tls|ssl|etimedout|econnrefused|port|socket/i.test(text)) {
    return {
      category: "Network / TLS / Socket Timeouts",
      defaultPrevention:
        "Verify TLS schemes (e.g., rediss:// vs redis://) and healthcheck target ports before deploy.",
    };
  }
  if (/\b(hydration|ssr|window|localstorage)\b/i.test(text)) {
    return {
      category: "SSR / Client Hydration Mismatch",
      defaultPrevention:
        "Guard browser-only APIs behind useEffect or mounted flags and enforce StrictMode checks.",
    };
  }
  if (/env|secret|api_key|token|unauthorized|401|403/i.test(text)) {
    return {
      category: "Environment & Auth Configuration",
      defaultPrevention:
        "Add schema-based startup validation for required environment variables.",
    };
  }
  return {
    category:
      inc.framework && inc.framework !== "None / Vanilla"
        ? `${inc.framework} Runtime Issues`
        : `${inc.language || "General"} Runtime Issues`,
    defaultPrevention:
      inc.diagnosis?.prevention?.[0] ||
      "Add automated regression tests covering this failure mode.",
  };
}

export function computeExtendedInsights(
  incidents: IncidentRecord[]
): ExtendedInsightsData {
  const fwMap = new Map<string, { count: number; resolved: number }>();
  const bucketMap = new Map<
    string,
    {
      category: string;
      incidents: IncidentRecord[];
      defaultPrevention: string;
    }
  >();

  const successfulApproaches: ExtendedInsightsData["successfulApproaches"] = [];
  const unsuccessfulApproaches: ExtendedInsightsData["unsuccessfulApproaches"] = [];

  for (const inc of incidents) {
    const fw = inc.framework && inc.framework !== "None / Vanilla"
      ? inc.framework
      : "Vanilla / Core";
    const fwEntry = fwMap.get(fw) ?? { count: 0, resolved: 0 };
    fwEntry.count += 1;
    if (inc.status === "resolved") fwEntry.resolved += 1;
    fwMap.set(fw, fwEntry);

    if (inc.status === "resolved") {
      successfulApproaches.push({
        incidentId: inc.id,
        title: inc.title,
        approach:
          inc.feedback?.chosenSolution ||
          inc.diagnosis?.solutions?.[0]?.title ||
          "Confirmed resolved",
        language: inc.language,
        framework: inc.framework,
        updatedAt: inc.updatedAt,
      });
    } else if (inc.status === "unresolved") {
      unsuccessfulApproaches.push({
        incidentId: inc.id,
        title: inc.title,
        attemptedApproach:
          inc.diagnosis?.solutions?.[0]?.title || "Initial AI recommendation",
        notes: inc.feedback?.developerNotes || inc.feedback?.additionalError,
        language: inc.language,
        framework: inc.framework,
        updatedAt: inc.updatedAt,
      });
    }

    const bucket = classifyPatternBucket(inc);
    const existing = bucketMap.get(bucket.category) ?? {
      category: bucket.category,
      incidents: [],
      defaultPrevention: bucket.defaultPrevention,
    };
    existing.incidents.push(inc);
    bucketMap.set(bucket.category, existing);
  }

  const byFramework = Array.from(fwMap.entries())
    .map(([name, v]) => ({ name, count: v.count, resolved: v.resolved }))
    .sort((a, b) => b.count - a.count);

  // Only emit recurring patterns when >= 2 real incidents share a bucket
  const recurringPatterns: RecurringPatternAlert[] = Array.from(
    bucketMap.values()
  )
    .filter((b) => b.incidents.length >= 2)
    .sort((a, b) => b.incidents.length - a.incidents.length)
    .map((b, idx) => {
      const firstCause =
        b.incidents[0]?.diagnosis?.rootCause || "Repeated configuration/runtime fault";
      const prevention =
        b.incidents.find((i) => i.diagnosis?.prevention?.[0])?.diagnosis
          .prevention[0] || b.defaultPrevention;

      return {
        id: `pattern-${idx + 1}`,
        category: b.category,
        occurrences: b.incidents.length,
        commonRootCause: firstCause,
        suggestedPreventiveAction: prevention,
        languages: Array.from(new Set(b.incidents.map((i) => i.language))),
        hasUnresolvedHistory: b.incidents.some((i) => i.status === "unresolved"),
      };
    });

  return {
    byFramework,
    successfulApproaches: successfulApproaches.slice(0, 8),
    unsuccessfulApproaches: unsuccessfulApproaches.slice(0, 8),
    recurringPatterns,
  };
}
