"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BrainCircuit,
  Database,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MemoryGraph } from "@/components/memory/MemoryGraph";
import { useIncidents } from "@/hooks/useIncidents";
import { classifyHindsightMemory } from "@/lib/memory-utils";
import type { MemoryVaultResponse } from "@/types/devrecall";

function renderInlineTokens(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, pIdx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const inner = part.slice(2, -2);
      const subParts = inner.split(/(`[^`]+`)/g);
      return (
        <strong key={pIdx} className="font-semibold text-[#20242A]">
          {subParts.map((sp, sIdx) =>
            sp.startsWith("`") && sp.endsWith("`") ? (
              <code
                key={sIdx}
                className="rounded bg-white px-1 py-0.5 font-mono text-xs font-medium text-[#20242A]"
              >
                {sp.slice(1, -1)}
              </code>
            ) : (
              <React.Fragment key={sIdx}>{sp}</React.Fragment>
            )
          )}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={pIdx}
          className="rounded bg-white px-1 py-0.5 font-mono text-xs text-[#20242A]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={pIdx}>{part}</React.Fragment>;
  });
}

function FormattedReflection({ text }: { text: string }) {
  const normalized = text
    .replace(/\s*(#{3,4}\s+)/g, "\n\n$1")
    .replace(/\s+([-*]\s+\*\*)/g, "\n$1");
  const lines = normalized.split(/\r?\n/);

  return (
    <div className="mt-3 space-y-2 rounded border border-[#547DAA]/30 bg-[#547DAA]/5 p-4 text-sm leading-relaxed text-[#20242A]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;
        if (line.startsWith("#### ")) {
          return (
            <h4
              key={idx}
              className="pt-1 font-mono text-xs font-semibold text-[#20242A]"
            >
              {renderInlineTokens(line.replace(/^####\s+/, ""))}
            </h4>
          );
        }
        if (line.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="pt-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#2D5078]"
            >
              {renderInlineTokens(line.replace(/^###\s+/, ""))}
            </h3>
          );
        }
        const isBullet = /^[-*]\s+/.test(line);
        const content = isBullet ? line.replace(/^[-*]\s+/, "") : line;
        return (
          <p key={idx} className={isBullet ? "pl-3" : undefined}>
            {isBullet ? "• " : null}
            {renderInlineTokens(content)}
          </p>
        );
      })}
    </div>
  );
}

export default function MemoryVaultPage() {
  const { incidents, mergeDemoIncidents, removeDemoIncidents } = useIncidents();

  const [vault, setVault] = useState<MemoryVaultResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [reflectPrompt, setReflectPrompt] = useState(
    "Based on accumulated debugging experiences, what are the recurring causes of connection or environment failures?"
  );
  const [reflectLoading, setReflectLoading] = useState(false);
  const [reflectionText, setReflectionText] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const loadMemories = useCallback(async (query?: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: "40" });
      if (query && query.trim().length > 0) {
        qs.set("q", query.trim());
      }
      const res = await fetch(`/api/memory?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as MemoryVaultResponse;
      setVault(data);
    } catch (err) {
      setVault({
        status: "error",
        bankId: "unknown",
        query: query ?? null,
        memories: [],
        totalAvailable: 0,
        errorMessage:
          err instanceof Error ? err.message : "Failed to query Hindsight vault.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
    void loadMemories(searchInput.trim());
  };

  const handleReflect = async () => {
    if (!reflectPrompt.trim() || reflectLoading) return;
    setReflectLoading(true);
    setReflectionText(null);
    try {
      const qs = new URLSearchParams({
        limit: "20",
        reflect: reflectPrompt.trim(),
      });
      const res = await fetch(`/api/memory?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as MemoryVaultResponse;
      if (data.reflection?.text) {
        setReflectionText(data.reflection.text);
      } else {
        setReflectionText(
          data.errorMessage ||
            "Hindsight Reflect returned no synthesis yet (ensure memories exist in the bank)."
        );
      }
    } catch {
      setReflectionText("Failed to execute Hindsight Reflect request.");
    } finally {
      setReflectLoading(false);
    }
  };

  const handleSeedDemo = async () => {
    if (seedingDemo) return;
    setSeedingDemo(true);
    setActionMessage(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memories.");
      }
      if (Array.isArray(data.incidents)) {
        mergeDemoIncidents(data.incidents);
      }
      setActionMessage({
        ok: true,
        text:
          data.message ||
          "Seeded synthetic demo debugging memories into Hindsight.",
      });
      await loadMemories(activeQuery);
    } catch (err) {
      setActionMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Demo seeding failed.",
      });
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleResetDemo = async () => {
    setActionMessage(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "DELETE" });
      const data = await res.json();
      removeDemoIncidents();
      setActionMessage({
        ok: Boolean(data.ok),
        text: data.ok
          ? "Removed synthetic demo memories from Hindsight and local storage."
          : data.error || "Removed local demo records; remote cleanup returned an error.",
      });
      await loadMemories(activeQuery);
    } catch (err) {
      setActionMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to reset demo records.",
      });
    }
  };

  const memories = vault?.memories ?? [];
  const classifiedMemories = memories.map((m) => ({
    mem: m,
    ...classifyHindsightMemory(m),
  }));
  const resolvedCount = classifiedMemories.filter((x) => x.isResolved).length;
  const unresolvedCount = classifiedMemories.filter((x) => x.isUnresolved).length;
  const latestMemoryDate =
    memories.find((m) => Boolean(m.mentionedAt))?.mentionedAt?.slice(0, 10) || null;

  return (
    <AppShell
      title="Memory Vault"
      subtitle="Inspect, search, and synthesize persistent engineering memories stored in Hindsight."
      actions={
        <>
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs text-[#5A6068] transition hover:border-[#D95D52] hover:text-[#B33D33]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset Demo
          </button>
          <button
            type="button"
            disabled={seedingDemo}
            onClick={() => void handleSeedDemo()}
            className="inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] transition hover:bg-[#242932] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {seedingDemo ? "Seeding..." : "Load Demo Memory"}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {actionMessage && (
          <div
            className={`rounded border px-4 py-2.5 text-sm ${
              actionMessage.ok
                ? "border-[#438B68]/35 bg-[#438B68]/10 text-[#23543C]"
                : "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#8F2D24]"
            }`}
          >
            {actionMessage.text}
          </div>
        )}

        {/* Memory Stats + Connection Status */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded border border-[#E0E2DC] bg-[#171A1F] p-4 text-white">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#9AA0A8]">
              Hindsight Connection
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  vault?.status === "connected"
                    ? "bg-[#C5F36B]"
                    : vault?.status === "error"
                      ? "bg-[#D95D52]"
                      : "bg-[#777D85]"
                }`}
              />
              <span className="font-mono text-lg font-semibold capitalize">
                {loading ? "Checking..." : vault?.status ?? "Disconnected"}
              </span>
            </div>
            <p className="mt-1 truncate font-mono text-[11px] text-[#8C939E]">
              bank: {vault?.bankId || "—"}
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              Memories Available
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#20242A]">
              {loading ? "..." : vault?.totalAvailable ?? 0}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              {activeQuery ? `Matching "${activeQuery}"` : "Loaded from memory bank"}
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              Confirmed Resolved
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#2F6E50]">
              {loading ? "..." : resolvedCount}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              Verified working solutions
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              Unsuccessful Attempts
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#B33D33]">
              {loading ? "..." : unresolvedCount}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              Flagged so agent avoids failed fixes
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              Recent Memory Activity
            </p>
            <p className="mt-2 font-mono text-lg font-semibold text-[#20242A]">
              {loading ? "..." : latestMemoryDate ?? (memories.length > 0 ? "Active" : "None")}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              {memories.length > 0
                ? `${memories.length} item(s) in latest view`
                : "No memory events yet"}
            </p>
          </div>
        </section>

        {/* Natural-Language Recall Search */}
        <section className="rounded border border-[#E0E2DC] bg-white p-4">
          <form onSubmit={handleSearch} className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#777D85]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder='Natural-language Hindsight recall, e.g. "Show previous database connection failures"'
                className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] py-2 pl-9 pr-3 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded bg-[#C5F36B] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#171A1F] hover:bg-[#b8ea56] disabled:opacity-50"
              >
                Recall Search
              </button>
              {activeQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setActiveQuery("");
                    void loadMemories("");
                  }}
                  className="rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs text-[#5A6068] hover:border-[#20242A]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                aria-label="Refresh memories"
                onClick={() => void loadMemories(activeQuery)}
                className="rounded border border-[#E0E2DC] bg-white p-2 text-[#5A6068] hover:border-[#20242A]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </form>
        </section>

        {/* Optional Hindsight Reflect Synthesis */}
        <section className="rounded border border-[#E0E2DC] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] pb-2.5">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-[#547DAA]" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Hindsight Reflect (Cross-Incident Synthesis)
              </h2>
            </div>
            <span className="font-mono text-[10px] text-[#777D85]">
              Powered by Hindsight reflect()
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={reflectPrompt}
              onChange={(e) => setReflectPrompt(e.target.value)}
              className="flex-1 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-3 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
            <button
              type="button"
              disabled={reflectLoading || vault?.status !== "connected"}
              onClick={() => void handleReflect()}
              className="inline-flex items-center justify-center gap-1.5 rounded border border-[#20242A] bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-[#20242A] transition hover:bg-[#171A1F] hover:text-[#C5F36B] disabled:opacity-50"
            >
              {reflectLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Synthesize Insight
            </button>
          </div>

          {reflectionText && <FormattedReflection text={reflectionText} />}
        </section>

        {/* Engineering Memory Graph (P2 Feature 8) */}
        <MemoryGraph incidents={incidents} memories={memories} />

        {/* Error / Disconnected State */}
        {vault && vault.status !== "connected" && (
          <div className="flex items-start gap-2.5 rounded border border-[#D95D52]/40 bg-[#D95D52]/10 p-4 text-sm text-[#8F2D24]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D52]" />
            <div>
              <p className="font-semibold">
                Hindsight Memory Vault is {vault.status}
              </p>
              <p className="mt-0.5 text-xs">
                {vault.errorMessage ||
                  "Configure HINDSIGHT_API_KEY and HINDSIGHT_BASE_URL in .env.local to connect your memory bank."}
              </p>
            </div>
          </div>
        )}

        {/* Memory Cards */}
        <section className="space-y-3">
          {loading ? (
            <div className="rounded border border-[#E0E2DC] bg-white p-8 text-center font-mono text-xs text-[#777D85]">
              Querying Hindsight memory bank...
            </div>
          ) : memories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded border border-[#E0E2DC] bg-white p-10 text-center">
              <Database className="h-6 w-6 text-[#9AA0A8]" />
              <p className="mt-2.5 text-sm font-medium text-[#20242A]">
                {activeQuery
                  ? `No Hindsight memories matched "${activeQuery}"`
                  : "No memories stored in this Hindsight bank yet"}
              </p>
              <p className="mt-1 max-w-md text-xs text-[#777D85]">
                Debug an issue and mark it Resolved or Not Resolved, or click Load Demo Memory to seed sample engineering experiences.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {classifiedMemories.map(({ mem, isUnresolved, isResolved, isDemo }, idx) => {

                return (
                  <article
                    key={mem.id || idx}
                    className="flex flex-col justify-between rounded border border-[#E0E2DC] bg-white p-4"
                  >
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] pb-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[#20242A]">
                            #{idx + 1}
                          </span>
                          {mem.type && (
                            <span className="rounded border border-[#E0E2DC] bg-[#FAFAF7] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#5A6068]">
                              {mem.type}
                            </span>
                          )}
                          {isDemo && (
                            <span className="rounded border border-[#547DAA]/35 bg-[#547DAA]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#3B5F88]">
                              Synthetic Demo
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isResolved && (
                            <span className="rounded border border-[#438B68]/35 bg-[#438B68]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#2F6E50]">
                              Resolved
                            </span>
                          )}
                          {isUnresolved && (
                            <span className="rounded border border-[#D95D52]/35 bg-[#D95D52]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#B33D33]">
                              Unresolved
                            </span>
                          )}
                          {mem.mentionedAt && (
                            <span className="font-mono text-[10px] text-[#777D85]">
                              {mem.mentionedAt.slice(0, 10)}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#2F353E]">
                        {mem.text}
                      </p>
                    </div>

                    {(mem.context || mem.documentId) && (
                      <div className="mt-3 border-t border-[#E0E2DC] pt-2 font-mono text-[10px] text-[#777D85]">
                        {mem.context && <span className="mr-3">ctx: {mem.context}</span>}
                        {mem.documentId && <span>doc: {mem.documentId}</span>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
