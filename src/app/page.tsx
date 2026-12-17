"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileWarning,
  GitCompare,
  History,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MemoryField } from "@/components/effects/MemoryField";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { DemoBadge, StatusBadge } from "@/components/ui/StatusBadges";
import { ToastBanner, type ToastMessage } from "@/components/ui/Toast";
import { useIncidents } from "@/hooks/useIncidents";
import { classifyHindsightMemory } from "@/lib/memory-utils";
import type { MemoryVaultResponse } from "@/types/devrecall";

export default function EngineeringCommandCenterPage() {
  const shouldReduceMotion = useReducedMotion();
  const {
    incidents,
    hydrated,
    analytics,
    mergeDemoIncidents,
    demoSeeded,
  } = useIncidents();

  const [memoryVault, setMemoryVault] = useState<MemoryVaultResponse | null>(
    null
  );
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Dashboard table local filter
  const [recentSearch, setRecentSearch] = useState("");
  const [recentStatus, setRecentStatus] = useState<string>("all");
  const [selectedComparedId, setSelectedComparedId] = useState<string>("");

  const fetchMemories = useCallback(async () => {
    setMemoryLoading(true);
    try {
      const res = await fetch("/api/memory?limit=30", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as MemoryVaultResponse;
        setMemoryVault(data);
      }
    } catch {
      // handled gracefully via null memoryVault
    } finally {
      setMemoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMemories();
  }, [fetchMemories]);

  const handleLoadDemo = async () => {
    if (seedingDemo) return;
    setSeedingDemo(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memory.");
      }
      if (Array.isArray(data.incidents)) {
        await mergeDemoIncidents(data.incidents);
      }
      setToast({
        id: `demo-${Date.now()}`,
        tone: "success",
        title: "Demo memories retained in Hindsight",
        description:
          "3 synthetic debugging experiences loaded. Test a Prisma P1001 follow-up in Debugging Lab.",
      });
      await fetchMemories();
    } catch (err) {
      setToast({
        id: `demo-err-${Date.now()}`,
        tone: "error",
        title: "Demo seeding failed",
        description:
          err instanceof Error ? err.message : "Failed to seed demo memory.",
      });
    } finally {
      setSeedingDemo(false);
    }
  };

  // Real metrics strictly derived from actual data
  const memoriesStoredLabel = memoryLoading
    ? "…"
    : memoryVault?.status === "connected"
      ? String(memoryVault.totalAvailable)
      : "Unavailable";

  const unresolvedMemoryCount = useMemo(() => {
    if (memoryVault?.status !== "connected") return 0;
    return memoryVault.memories.filter(
      (m) => classifyHindsightMemory(m).isUnresolved
    ).length;
  }, [memoryVault]);

  const failedFixesAvoidedCount = Math.max(
    analytics.unresolved,
    unresolvedMemoryCount
  );

  // Real saved Baseline vs Memory-Aware comparison
  const comparedIncidents = useMemo(
    () => incidents.filter((inc) => Boolean(inc.baselineComparison)),
    [incidents]
  );

  const activeComparedIncident = useMemo(() => {
    if (comparedIncidents.length === 0) return null;
    return (
      comparedIncidents.find((i) => i.id === selectedComparedId) ??
      comparedIncidents[0]
    );
  }, [comparedIncidents, selectedComparedId]);

  // Recent investigations filter
  const filteredRecent = useMemo(() => {
    const q = recentSearch.trim().toLowerCase();
    return incidents
      .filter((inc) => {
        if (recentStatus !== "all" && inc.status !== recentStatus) return false;
        if (q) {
          const hay =
            `${inc.id} ${inc.title} ${inc.language} ${inc.framework}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [incidents, recentSearch, recentStatus]);

  // Known Traps (only real unresolved incidents)
  const knownTraps = useMemo(
    () => incidents.filter((inc) => inc.status === "unresolved"),
    [incidents]
  );

  // Real chronological activity timeline aggregated across investigations
  const recentActivityEvents = useMemo(() => {
    const collected: Array<{
      id: string;
      incidentId: string;
      incidentTitle: string;
      event: string;
      timestamp: string;
      status: "completed" | "failed" | "info";
      details?: string;
    }> = [];

    for (const inc of incidents.slice(0, 8)) {
      if (inc.timeline && inc.timeline.length > 0) {
        for (const evt of inc.timeline) {
          if (
            /recall|retrieved|diagnosis|resolved|unresolved|retention/i.test(
              evt.event
            )
          ) {
            collected.push({
              id: `${inc.id}-${evt.id}`,
              incidentId: inc.id,
              incidentTitle: inc.title,
              event: evt.event,
              timestamp: evt.timestamp,
              status: evt.status,
              details: evt.details,
            });
          }
        }
      } else {
        collected.push({
          id: `${inc.id}-created`,
          incidentId: inc.id,
          incidentTitle: inc.title,
          event:
            inc.status === "resolved"
              ? "Resolved incident retained"
              : inc.status === "unresolved"
                ? "Unresolved attempt recorded"
                : "Diagnosis generated",
          timestamp: inc.updatedAt || inc.createdAt,
          status: inc.status === "unresolved" ? "info" : "completed",
          details: `${inc.language} · ${inc.framework}`,
        });
      }
    }

    return collected
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8);
  }, [incidents]);

  const cardMotion = (delay: number) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.25, delay },
        };

  return (
    <AppShell
      eyebrow="ENGINEERING COMMAND CENTER"
      title="Overview"
      subtitle="Every bug leaves a trace. Every fix becomes knowledge."
      actions={
        <>
          <button
            type="button"
            disabled={seedingDemo}
            onClick={() => void handleLoadDemo()}
            className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111917] px-3 py-2 text-xs font-medium text-[#F0F5F0] transition hover:border-[#72D9C5]/50 hover:text-[#72D9C5] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#72D9C5]" />
            {seedingDemo
              ? "Seeding Demo…"
              : demoSeeded
                ? "Refresh Demo Memory"
                : "Load Demo Memory"}
          </button>
          <Link href="/debug">
            <MagneticButton
              type="button"
              className="font-display inline-flex items-center gap-1.5 rounded bg-[#C5F36B] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56]"
            >
              Start Investigation
              <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </Link>
        </>
      }
    >
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div className="space-y-6">
        {/* B. Hero Section */}
        <section className="reflective-panel relative overflow-hidden rounded-md px-6 py-8">
          <MemoryField variant="ambient" />
          <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#72D9C5]">
                DEVRECALL · PERSISTENT ENGINEERING MEMORY
              </p>
              <h2 className="type-display text-2xl text-[#F0F5F0] sm:text-4xl">
                Your team&apos;s debugging intelligence.
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#89958D]">
                Investigate new errors using what your team has already learned.
                DevRecall retrieves relevant incidents from Hindsight, warns you
                away from previously failed fixes, and retains every confirmed
                resolution.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/debug"
                  className="font-display inline-flex items-center gap-2 rounded bg-[#C5F36B] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56]"
                >
                  Start Investigation
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/incidents"
                  className="inline-flex items-center gap-2 rounded border border-white/[0.12] bg-[#111917]/90 px-4 py-2.5 text-xs font-medium text-[#F0F5F0] transition hover:border-[#72D9C5]/50 hover:text-[#72D9C5]"
                >
                  <History className="h-3.5 w-3.5 text-[#72D9C5]" />
                  Browse Historical Incidents
                </Link>
              </div>
            </div>

            {/* Subtle Focal Visual: Accumulated Knowledge Signal */}
            <div className="rounded-md border border-[#72D9C5]/25 bg-[#080D0C]/85 p-4 backdrop-blur-sm lg:col-span-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#72D9C5]">
                  Knowledge Loop Telemetry
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    memoryVault?.status === "connected"
                      ? "bg-[#72D9C5]"
                      : "bg-[#FF735F]"
                  }`}
                />
              </div>
              <ol className="mt-3 space-y-2 font-mono text-[11px]">
                <li className="flex items-center justify-between text-[#89958D]">
                  <span>01. Recall prior incidents</span>
                  <span className="text-[#72D9C5]">
                    {memoryLoading
                      ? "…"
                      : memoryVault?.status === "connected"
                        ? `${memoryVault.totalAvailable} indexed`
                        : "Offline"}
                  </span>
                </li>
                <li className="flex items-center justify-between text-[#89958D]">
                  <span>02. Flag failed approaches</span>
                  <span className="text-[#FF735F]">
                    {hydrated ? `${knownTraps.length} known traps` : "…"}
                  </span>
                </li>
                <li className="flex items-center justify-between text-[#89958D]">
                  <span>03. Retain confirmed fixes</span>
                  <span className="text-[#C5F36B]">
                    {hydrated ? `${analytics.resolved} verified` : "…"}
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {hydrated && analytics.demoCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#72D9C5]/30 bg-[#72D9C5]/[0.06] px-4 py-2 text-xs text-[#72D9C5]">
            <div className="flex items-center gap-2">
              <DemoBadge />
              <span>
                Includes {analytics.demoCount} labeled synthetic demo{" "}
                {analytics.demoCount === 1 ? "incident" : "incidents"} for live
                walkthroughs.
              </span>
            </div>
            <Link
              href="/settings"
              className="font-mono text-[11px] underline hover:text-[#F0F5F0]"
            >
              Manage demo data
            </Link>
          </div>
        )}

        {/* C. Intelligence Metrics */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <motion.div
            {...cardMotion(0.02)}
            className="reflective-panel reflective-panel-hover rounded-md p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#89958D]">
                Total Incidents
              </span>
              <Activity className="h-4 w-4 text-[#89958D]" />
            </div>
            <p className="type-stat mt-2 text-2xl text-[#F0F5F0]">
              {hydrated ? analytics.total : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              {hydrated
                ? `${analytics.open} open awaiting feedback`
                : "Loading session records…"}
            </p>
          </motion.div>

          <motion.div
            {...cardMotion(0.06)}
            className="reflective-panel reflective-panel-hover rounded-md p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#89958D]">
                Resolved Incidents
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#C5F36B]" />
            </div>
            <p className="type-stat mt-2 text-2xl text-[#C5F36B]">
              {hydrated ? analytics.resolved : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              {analytics.resolutionRate !== null
                ? `${analytics.resolutionRate}% verified resolution rate`
                : "Awaiting confirmed outcomes"}
            </p>
          </motion.div>

          <motion.div
            {...cardMotion(0.1)}
            className="rounded-md border border-[#72D9C5]/30 bg-[#111917] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#72D9C5]">
                Memories Retained
              </span>
              <Database className="h-4 w-4 text-[#72D9C5]" />
            </div>
            <p className="type-stat mt-2 text-2xl text-[#72D9C5]">
              {memoriesStoredLabel}
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-[#89958D]">
              {memoryVault?.status === "connected"
                ? `Hindsight bank: ${memoryVault.bankId}`
                : memoryVault?.errorMessage || "Hindsight connection unavailable"}
            </p>
          </motion.div>

          <motion.div
            {...cardMotion(0.14)}
            className="reflective-panel reflective-panel-hover rounded-md p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#89958D]">
                Failed Fixes Avoided
              </span>
              <ShieldAlert className="h-4 w-4 text-[#FF735F]" />
            </div>
            <p className="type-stat mt-2 text-2xl text-[#FF735F]">
              {hydrated ? failedFixesAvoidedCount : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              {failedFixesAvoidedCount > 0
                ? "Known unsuccessful paths indexed"
                : "No failed attempts recorded yet"}
            </p>
          </motion.div>
        </section>

        {/* D. Memory Advantage — Side-by-Side Comparison */}
        <section className="reflective-panel overflow-hidden rounded-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] bg-[#0B1210] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[#C5F36B]" />
              <div>
                <h2 className="type-section-title text-sm text-[#F0F5F0]">
                  Memory Advantage · Stateless LLM vs. DevRecall
                </h2>
                <p className="text-xs text-[#89958D]">
                  Real side-by-side comparison from your Debugging Lab investigations
                </p>
              </div>
            </div>

            {comparedIncidents.length > 1 && activeComparedIncident && (
              <select
                aria-label="Select compared incident"
                value={activeComparedIncident.id}
                onChange={(e) => setSelectedComparedId(e.target.value)}
                className="rounded border border-white/[0.12] bg-[#080D0C] px-2.5 py-1 font-mono text-xs text-[#F0F5F0]"
              >
                {comparedIncidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} · {inc.title.slice(0, 38)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {activeComparedIncident && activeComparedIncident.baselineComparison ? (
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-white/[0.1] bg-[#080D0C] px-2 py-0.5 font-mono text-[#72D9C5]">
                    {activeComparedIncident.id}
                  </span>
                  <span className="font-medium text-[#F0F5F0]">
                    {activeComparedIncident.title}
                  </span>
                </div>
                <Link
                  href={`/incidents?id=${encodeURIComponent(
                    activeComparedIncident.id
                  )}`}
                  className="font-mono text-[11px] text-[#C5F36B] hover:underline"
                >
                  Inspect Full Report →
                </Link>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* LEFT: WITHOUT DEVRECALL MEMORY */}
                <div className="rounded border border-white/[0.08] bg-[#080D0C] p-4">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                    <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#89958D]">
                      <Cpu className="h-3.5 w-3.5" />
                      Without DevRecall Memory
                    </span>
                    <span className="rounded border border-white/[0.1] bg-[#111917] px-2 py-0.5 font-mono text-[10px] text-[#89958D]">
                      Generic Diagnosis
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
                        Root Cause (Stateless)
                      </p>
                      <p className="mt-1 leading-relaxed text-[#89958D]">
                        {activeComparedIncident.baselineComparison.diagnosis.rootCause}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
                        Suggested Fix
                      </p>
                      <p className="mt-1 font-medium text-[#D0DBD3]">
                        {activeComparedIncident.baselineComparison.diagnosis
                          .solutions[0]?.title || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* RIGHT: WITH DEVRECALL MEMORY */}
                <div className="rounded border border-[#72D9C5]/35 bg-[#080D0C] p-4">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                    <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#72D9C5]">
                      <Database className="h-3.5 w-3.5" />
                      With DevRecall Memory
                    </span>
                    <span className="rounded border border-[#C5F36B]/35 bg-[#C5F36B]/10 px-2 py-0.5 font-mono text-[10px] text-[#C5F36B]">
                      Memory-Aware Diagnosis ·{" "}
                      {activeComparedIncident.memoryEvidence.count} recalled
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#72D9C5]">
                        Historical Context Applied
                      </p>
                      <p className="mt-1 leading-relaxed text-[#F0F5F0]">
                        {activeComparedIncident.diagnosis.memoryInfluence}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#C5F36B]">
                        Memory-Informed Fix
                      </p>
                      <p className="mt-1 font-medium text-[#C5F36B]">
                        {activeComparedIncident.diagnosis.solutions[0]?.title ||
                          "—"}
                      </p>
                    </div>
                    {activeComparedIncident.diagnosis
                      .previousFailedApproachesWarning && (
                      <p className="rounded border border-[#FF735F]/35 bg-[#FF735F]/10 px-2.5 py-1.5 text-[11px] text-[#FF998A]">
                        Known trap avoided:{" "}
                        {
                          activeComparedIncident.diagnosis
                            .previousFailedApproachesWarning
                        }
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 p-5 lg:grid-cols-12 lg:items-center">
              <div className="space-y-1.5 lg:col-span-8">
                <p className="text-sm font-medium text-[#F0F5F0]">
                  No baseline vs. memory-aware comparison recorded yet
                </p>
                <p className="text-xs leading-relaxed text-[#89958D]">
                  DevRecall never fabricates comparison results. Run an
                  investigation in Debugging Lab with{" "}
                  <strong className="text-[#F0F5F0]">
                    Compare Baseline AI vs Memory-Aware DevRecall
                  </strong>{" "}
                  enabled (or click Load Demo Memory and submit the sample Prisma
                  error) to populate this live comparison.
                </p>
              </div>
              <div className="flex lg:col-span-4 lg:justify-end">
                <Link
                  href="/debug?sample=prisma"
                  className="inline-flex items-center gap-1.5 rounded border border-[#C5F36B]/40 bg-[#C5F36B]/10 px-3.5 py-2 font-mono text-xs font-semibold text-[#C5F36B] transition hover:bg-[#C5F36B] hover:text-[#080D0C]"
                >
                  Run Real Comparison
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Interactive Incident Memory Field */}
        <MemoryField variant="interactive" incidents={incidents} />

        {/* F. Known Traps — Fixes That Failed Before */}
        <section className="rounded-md border border-[#FF735F]/35 bg-[#111917]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[#16100F] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-[#FF735F]" />
              <div>
                <h2 className="type-section-title text-sm text-[#FF998A]">
                  Known Traps — Fixes That Failed Before
                </h2>
                <p className="text-xs text-[#89958D]">
                  Approaches explicitly marked Not Resolved so engineers avoid repeating dead ends
                </p>
              </div>
            </div>
            <span className="rounded border border-[#FF735F]/35 bg-[#FF735F]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#FF735F]">
              {knownTraps.length} Recorded
            </span>
          </div>

          {hydrated && knownTraps.length > 0 ? (
            <div className="divide-y divide-white/[0.08]">
              {knownTraps.slice(0, 4).map((trap) => {
                const failedFix =
                  trap.diagnosis?.solutions?.[0]?.title ||
                  "Initial AI recommendation";
                return (
                  <div
                    key={trap.id}
                    className="grid gap-3 px-5 py-4 md:grid-cols-12 md:items-center"
                  >
                    <div className="space-y-1 md:col-span-5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF735F]">
                        Attempted Fix Failed
                      </p>
                      <p className="text-sm font-medium text-[#FF998A] line-through decoration-[#FF735F]/70">
                        {failedFix}
                      </p>
                      <p className="text-xs text-[#89958D]">
                        {trap.title}
                      </p>
                    </div>

                    <div className="space-y-1 md:col-span-4 text-xs">
                      <p className="font-mono text-[11px] text-[#F0F5F0]">
                        {trap.language} · {trap.framework} · {trap.environment}
                      </p>
                      <p className="text-[#89958D]">
                        {trap.feedback?.developerNotes ||
                          trap.feedback?.additionalError ||
                          trap.diagnosis?.rootCause}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-3 md:justify-end">
                      <span className="font-mono text-[11px] text-[#89958D]">
                        {trap.updatedAt.slice(0, 10)}
                      </span>
                      <Link
                        href={`/incidents?id=${encodeURIComponent(trap.id)}`}
                        className="rounded border border-[#FF735F]/35 bg-[#FF735F]/10 px-2.5 py-1 font-mono text-[11px] text-[#FF735F] hover:bg-[#FF735F]/20"
                      >
                        {trap.id} →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 text-xs text-[#89958D]">
              No unsuccessful fixes have been recorded yet. When a developer marks an investigation{" "}
              <strong className="text-[#F0F5F0]">Not Resolved</strong>, it appears here as a known trap.
            </div>
          )}
        </section>

        {/* E. Recent Investigations & G. Memory Activity Timeline */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Recent Investigations */}
          <div className="reflective-panel rounded-md lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <FileWarning className="h-4 w-4 text-[#89958D]" />
                <h2 className="type-section-title text-sm text-[#F0F5F0]">
                  Recent Investigations
                </h2>
              </div>
              <Link
                href="/incidents"
                className="font-mono text-[11px] text-[#72D9C5] hover:underline"
              >
                Full Incident History ({incidents.length}) →
              </Link>
            </div>

            {/* Search & Status Filters */}
            <div className="flex flex-col gap-2 border-b border-white/[0.08] bg-[#0B1210] px-4 py-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#89958D]" />
                <input
                  type="text"
                  value={recentSearch}
                  onChange={(e) => setRecentSearch(e.target.value)}
                  placeholder="Filter recent investigations…"
                  className="w-full rounded border border-white/[0.09] bg-[#080D0C] py-1 pl-8 pr-2 text-xs text-[#F0F5F0] placeholder:text-[#5F6B64] focus:border-[#72D9C5] focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter recent status"
                value={recentStatus}
                onChange={(e) => setRecentStatus(e.target.value)}
                className="rounded border border-white/[0.09] bg-[#080D0C] px-2.5 py-1 text-xs text-[#F0F5F0]"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="resolved">Resolved</option>
                <option value="unresolved">Unresolved</option>
              </select>
            </div>

            {hydrated && filteredRecent.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.09] bg-[#080D0C] font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                    <tr>
                      <th className="px-4 py-2.5">ID</th>
                      <th className="px-4 py-2.5">Incident</th>
                      <th className="px-4 py-2.5">Technology</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Memory</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredRecent.map((inc) => (
                      <tr
                        key={inc.id}
                        className="transition hover:bg-[#19221F]/60"
                      >
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-[#72D9C5]">
                          <Link
                            href={`/incidents?id=${encodeURIComponent(inc.id)}`}
                            className="hover:underline"
                          >
                            {inc.id}
                          </Link>
                        </td>
                        <td className="max-w-[210px] px-4 py-2.5">
                          <Link
                            href={`/incidents?id=${encodeURIComponent(inc.id)}`}
                            className="line-clamp-1 font-medium text-[#F0F5F0] hover:underline"
                          >
                            {inc.title}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-[#89958D]">
                          {inc.language}
                          {inc.framework && inc.framework !== "None / Vanilla"
                            ? ` · ${inc.framework}`
                            : ""}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <StatusBadge status={inc.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px]">
                          {inc.memoryEvidence?.status ===
                          "connected_with_matches" ? (
                            <span className="text-[#72D9C5]">
                              {inc.memoryEvidence.count} recalled
                            </span>
                          ) : (
                            <span className="text-[#5F6B64]">Fresh</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-[#89958D]">
                          {inc.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-[#F0F5F0]">
                  {incidents.length === 0
                    ? "No investigations recorded yet"
                    : "No matching recent investigations"}
                </p>
                <p className="mt-1 text-xs text-[#89958D]">
                  Start a new debugging session to analyze an error and populate activity.
                </p>
              </div>
            )}
          </div>

          {/* G. Memory Activity Timeline */}
          <div className="reflective-panel rounded-md lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#72D9C5]" />
                <h2 className="type-section-title text-sm text-[#F0F5F0]">
                  Memory Activity Timeline
                </h2>
              </div>
              <Link
                href="/memory"
                className="font-mono text-[11px] text-[#72D9C5] hover:underline"
              >
                Memory Vault →
              </Link>
            </div>

            <div className="p-5">
              {hydrated && recentActivityEvents.length > 0 ? (
                <ol className="relative ml-2 space-y-3.5 border-l border-white/[0.12] pl-5">
                  {recentActivityEvents.map((evt) => (
                    <li key={evt.id} className="relative">
                      <span
                        className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border border-[#080D0C] ${
                          evt.status === "completed"
                            ? "bg-[#C5F36B]"
                            : evt.status === "failed"
                              ? "bg-[#FF735F]"
                              : "bg-[#72D9C5]"
                        }`}
                      />
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-medium text-[#F0F5F0]">
                          {evt.event}
                        </p>
                        <span className="shrink-0 font-mono text-[10px] text-[#89958D]">
                          {evt.timestamp.slice(11, 19)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 font-mono text-[11px] text-[#72D9C5]">
                        <Link
                          href={`/incidents?id=${encodeURIComponent(
                            evt.incidentId
                          )}`}
                          className="hover:underline"
                        >
                          {evt.incidentId}
                        </Link>
                        {evt.details ? ` · ${evt.details}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-[#89958D]">
                  Real memory recall, diagnosis, and retention events will appear here as you investigate incidents.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
