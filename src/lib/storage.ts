import type { IncidentRecord } from "@/types/devrecall";

const INCIDENTS_STORAGE_KEY = "devrecall_incidents_v1";
const DEMO_SEEDED_STORAGE_KEY = "devrecall_demo_seeded_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadIncidentsFromStorage(): {
  incidents: IncidentRecord[];
  error?: string;
} {
  if (!isBrowser()) {
    return { incidents: [] };
  }
  try {
    const raw = window.localStorage.getItem(INCIDENTS_STORAGE_KEY);
    if (!raw) {
      return { incidents: [] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { incidents: [] };
    }
    return { incidents: parsed as IncidentRecord[] };
  } catch (err) {
    return {
      incidents: [],
      error:
        err instanceof Error
          ? `Failed to read browser incident storage: ${err.message}`
          : "Failed to read browser incident storage.",
    };
  }
}

export function saveIncidentsToStorage(incidents: IncidentRecord[]): {
  ok: boolean;
  error?: string;
} {
  if (!isBrowser()) {
    return { ok: false, error: "Browser storage is unavailable during SSR." };
  }
  try {
    window.localStorage.setItem(INCIDENTS_STORAGE_KEY, JSON.stringify(incidents));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Browser storage write failed: ${err.message}`
          : "Browser storage write failed.",
    };
  }
}

export function upsertIncidentInStorage(record: IncidentRecord): {
  incidents: IncidentRecord[];
  ok: boolean;
  error?: string;
} {
  const { incidents } = loadIncidentsFromStorage();
  const idx = incidents.findIndex((item) => item.id === record.id);
  const next =
    idx >= 0
      ? incidents.map((item, i) => (i === idx ? record : item))
      : [record, ...incidents];
  const saved = saveIncidentsToStorage(next);
  return { incidents: next, ok: saved.ok, error: saved.error };
}

export function clearIncidentsStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(INCIDENTS_STORAGE_KEY);
    window.localStorage.removeItem(DEMO_SEEDED_STORAGE_KEY);
  } catch {
    // ignore storage cleanup errors
  }
}

export function getDemoSeedFlag(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(DEMO_SEEDED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setDemoSeedFlag(seeded: boolean): void {
  if (!isBrowser()) return;
  try {
    if (seeded) {
      window.localStorage.setItem(DEMO_SEEDED_STORAGE_KEY, "true");
    } else {
      window.localStorage.removeItem(DEMO_SEEDED_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export interface ComputedIncidentAnalytics {
  total: number;
  resolved: number;
  unresolved: number;
  open: number;
  resolutionRate: number | null;
  demoCount: number;
  byLanguage: Array<{ name: string; count: number; resolved: number }>;
  byCategory: Array<{ name: string; count: number }>;
  bySeverity: Array<{ name: string; count: number }>;
  byDate: Array<{ date: string; total: number; resolved: number; unresolved: number }>;
  frequentErrors: Array<{ title: string; language: string; count: number }>;
  recurringRootCauses: Array<{ rootCause: string; count: number; resolvedCount: number }>;
  confirmedSolutions: Array<{
    incidentId: string;
    title: string;
    language: string;
    solution: string;
    updatedAt: string;
    isDemo?: boolean;
  }>;
}

function classifyErrorCategory(inc: IncidentRecord): string {
  const text = `${inc.title} ${inc.errorMessage} ${inc.diagnosis?.rootCause || ""}`.toLowerCase();
  if (/database|prisma|postgres|mysql|mongo|redis|sql|p1001|connection/i.test(text)) {
    return "Database / Network";
  }
  if (/hydration|ssr|window|react|next|dom|render/i.test(text)) {
    return "Frontend / Hydration";
  }
  if (/auth|token|jwt|401|403|permission|cors|tls|ssl/i.test(text)) {
    return "Auth / Security / TLS";
  }
  if (/timeout|etimedout|econnrefused|eaddrinuse|port|socket/i.test(text)) {
    return "Runtime / Ports";
  }
  if (/typeerror|referenceerror|syntax|undefined|null|build|compile|module/i.test(text)) {
    return "Type / Build / Module";
  }
  return inc.framework && inc.framework !== "None / Vanilla" ? inc.framework : "General Runtime";
}

export function computeIncidentAnalytics(
  incidents: IncidentRecord[]
): ComputedIncidentAnalytics {
  const total = incidents.length;
  const resolved = incidents.filter((i) => i.status === "resolved").length;
  const unresolved = incidents.filter((i) => i.status === "unresolved").length;
  const open = incidents.filter((i) => i.status === "open").length;
  const decided = resolved + unresolved;
  const resolutionRate = decided > 0 ? Math.round((resolved / decided) * 100) : null;
  const demoCount = incidents.filter((i) => Boolean(i.isDemo)).length;

  const langMap = new Map<string, { count: number; resolved: number }>();
  const categoryMap = new Map<string, number>();
  const sevMap = new Map<string, number>();
  const dateMap = new Map<string, { total: number; resolved: number; unresolved: number }>();
  const freqErrorMap = new Map<string, { title: string; language: string; count: number }>();
  const rootCauseMap = new Map<string, { rootCause: string; count: number; resolvedCount: number }>();

  for (const inc of incidents) {
    const lang = inc.language || "Other";
    const langEntry = langMap.get(lang) ?? { count: 0, resolved: 0 };
    langEntry.count += 1;
    if (inc.status === "resolved") langEntry.resolved += 1;
    langMap.set(lang, langEntry);

    const cat = classifyErrorCategory(inc);
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);

    const sev = inc.severity || "medium";
    sevMap.set(sev, (sevMap.get(sev) ?? 0) + 1);

    const dateKey = inc.createdAt.slice(0, 10);
    const dateEntry = dateMap.get(dateKey) ?? { total: 0, resolved: 0, unresolved: 0 };
    dateEntry.total += 1;
    if (inc.status === "resolved") dateEntry.resolved += 1;
    if (inc.status === "unresolved") dateEntry.unresolved += 1;
    dateMap.set(dateKey, dateEntry);

    const titleKey = (inc.title || "").trim().toLowerCase().slice(0, 70);
    if (titleKey) {
      const errEntry = freqErrorMap.get(titleKey) ?? {
        title: inc.title,
        language: inc.language,
        count: 0,
      };
      errEntry.count += 1;
      freqErrorMap.set(titleKey, errEntry);
    }

    const normalizedCause = (inc.diagnosis?.rootCause || "").trim();
    if (normalizedCause) {
      const key = normalizedCause.toLowerCase().slice(0, 90);
      const rcEntry = rootCauseMap.get(key) ?? {
        rootCause: normalizedCause,
        count: 0,
        resolvedCount: 0,
      };
      rcEntry.count += 1;
      if (inc.status === "resolved") rcEntry.resolvedCount += 1;
      rootCauseMap.set(key, rcEntry);
    }
  }

  const byLanguage = Array.from(langMap.entries())
    .map(([name, v]) => ({ name, count: v.count, resolved: v.resolved }))
    .sort((a, b) => b.count - a.count);

  const byCategory = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const severityOrder = ["critical", "high", "medium", "low"];
  const bySeverity = severityOrder
    .filter((s) => sevMap.has(s))
    .map((s) => ({ name: s, count: sevMap.get(s) ?? 0 }));

  const byDate = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date: date.slice(5),
      total: v.total,
      resolved: v.resolved,
      unresolved: v.unresolved,
    }));

  const frequentErrors = Array.from(freqErrorMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const recurringRootCauses = Array.from(rootCauseMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const confirmedSolutions = incidents
    .filter((i) => i.status === "resolved")
    .slice(0, 5)
    .map((i) => ({
      incidentId: i.id,
      title: i.title,
      language: i.language,
      solution:
        i.feedback?.chosenSolution ||
        i.diagnosis?.solutions?.[0]?.title ||
        "Confirmed resolved by developer",
      updatedAt: i.updatedAt,
      isDemo: i.isDemo,
    }));

  return {
    total,
    resolved,
    unresolved,
    open,
    resolutionRate,
    demoCount,
    byLanguage,
    byCategory,
    bySeverity,
    byDate,
    frequentErrors,
    recurringRootCauses,
    confirmedSolutions,
  };
}
