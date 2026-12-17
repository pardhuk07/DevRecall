"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  FileWarning,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { MemoryField } from "@/components/effects/MemoryField";
import { MagneticButton } from "@/components/ui/MagneticButton";
import {
  DemoBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/ui/StatusBadges";
import { useIncidents } from "@/hooks/useIncidents";
import type { MemoryVaultResponse } from "@/types/devrecall";

export default function EngineeringObservatoryPage() {
  const {
    incidents,
    hydrated,
    analytics,
    extendedAnalytics,
    mergeDemoIncidents,
    demoSeeded,
  } = useIncidents();

  const [memoryVault, setMemoryVault] = useState<MemoryVaultResponse | null>(
    null
  );
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const fetchMemories = useCallback(async () => {
    setMemoryLoading(true);
    try {
      const res = await fetch("/api/memory?limit=20", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as MemoryVaultResponse;
        setMemoryVault(data);
      }
    } catch {
      // handled via null memoryVault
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
    setSeedFeedback(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memory.");
      }
      if (Array.isArray(data.incidents)) {
        await mergeDemoIncidents(data.incidents);
      }
      setSeedFeedback({
        ok: true,
        message: data.message || "Demo memories seeded to Hindsight.",
      });
      await fetchMemories();
    } catch (err) {
      setSeedFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : "Failed to seed demo memory.",
      });
    } finally {
      setSeedingDemo(false);
    }
  };

  const recentIncidents = incidents.slice(0, 6);
  const memoriesStoredLabel = memoryLoading
    ? "..."
    : memoryVault?.status === "connected"
      ? String(memoryVault.totalAvailable)
      : "Offline";

  return (
    <AppShell
      eyebrow="ENGINEERING OBSERVATORY"
      title="DEVRECALL"
      subtitle="Every bug leaves a trace. Every fix becomes knowledge."
      actions={
        <>
          <button
            type="button"
            disabled={seedingDemo}
            onClick={() => void handleLoadDemo()}
            className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111917] px-3 py-2 font-mono text-xs font-medium text-[#F0F5F0] transition hover:border-[#72D9C5]/50 hover:text-[#72D9C5] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#72D9C5]" />
            {seedingDemo
              ? "Seeding..."
              : demoSeeded
                ? "Refresh Demo Memory"
                : "Load Demo Memory"}
          </button>
          <Link href="/debug">
            <MagneticButton
              type="button"
              className="inline-flex items-center gap-1.5 rounded bg-[#C5F36B] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56]"
            >
              Start Investigating
              <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {/* Ambient Observatory Hero Strip */}
        <section className="reflective-panel relative overflow-hidden rounded-md px-6 py-7">
          <MemoryField variant="ambient" />
          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#72D9C5]">
                DEVRECALL · PERSISTENT INCIDENT INTELLIGENCE
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F0F5F0] sm:text-3xl">
                Every bug leaves a trace. Every fix becomes knowledge.
              </h2>
              <p className="text-sm leading-relaxed text-[#89958D]">
                An intelligent debugging agent that turns every engineering incident into experience for the next one—combining Hindsight memory recall with structured Groq root-cause analysis.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                href="/debug"
                className="inline-flex items-center gap-2 rounded bg-[#C5F36B] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56]"
              >
                Start Investigating
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/memory"
                className="inline-flex items-center gap-2 rounded border border-white/[0.12] bg-[#111917]/85 px-4 py-2.5 font-mono text-xs font-medium text-[#72D9C5] transition hover:border-[#72D9C5]/50"
              >
                Open Neural Pond
              </Link>
            </div>
          </div>
        </section>

        {/* Demo seed notice / feedback */}
        {seedFeedback && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded border px-4 py-2.5 text-sm ${
              seedFeedback.ok
                ? "border-[#72D9C5]/35 bg-[#72D9C5]/10 text-[#72D9C5]"
                : "border-[#FF735F]/40 bg-[#FF735F]/10 text-[#FF998A]"
            }`}
          >
            <span>{seedFeedback.message}</span>
            {seedFeedback.ok && (
              <Link
                href="/debug?sample=prisma"
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#C5F36B] underline"
              >
                Test Prisma follow-up in Forensic Lab
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        )}

        {hydrated && analytics.demoCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#72D9C5]/30 bg-[#72D9C5]/[0.06] px-4 py-2 text-xs text-[#72D9C5]">
            <div className="flex items-center gap-2">
              <DemoBadge />
              <span>
                Showing {analytics.demoCount} labeled synthetic demo{" "}
                {analytics.demoCount === 1 ? "incident" : "incidents"} alongside
                live workbench sessions.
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

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="reflective-panel reflective-panel-hover rounded-md p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                Total Investigations
              </span>
              <Activity className="h-4 w-4 text-[#89958D]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#F0F5F0]">
              {hydrated ? analytics.total : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              {hydrated
                ? `${analytics.open} open awaiting verification`
                : "Loading local history..."}
            </p>
          </div>

          <div className="reflective-panel reflective-panel-hover rounded-md p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                Resolved Incidents
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#C5F36B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#C5F36B]">
              {hydrated ? analytics.resolved : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              {analytics.resolutionRate !== null
                ? `${analytics.resolutionRate}% confirmed resolution rate`
                : "No decided incidents yet"}
            </p>
          </div>

          <div className="reflective-panel reflective-panel-hover rounded-md p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                Unresolved Incidents
              </span>
              <XCircle className="h-4 w-4 text-[#FF735F]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#FF735F]">
              {hydrated ? analytics.unresolved : "—"}
            </p>
            <p className="mt-1 text-xs text-[#89958D]">
              Retained as negative evidence
            </p>
          </div>

          <div className="rounded-md border border-[#72D9C5]/30 bg-[#111917] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#72D9C5]">
                Memories Retained
              </span>
              <Database className="h-4 w-4 text-[#72D9C5]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#72D9C5]">
              {memoriesStoredLabel}
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-[#89958D]">
              {memoryVault?.status === "connected"
                ? `bank: ${memoryVault.bankId}`
                : memoryVault?.errorMessage || "Hindsight disconnected"}
            </p>
          </div>
        </section>

        {/* Interactive Incident Memory Field */}
        <MemoryField variant="interactive" incidents={incidents} />

        {/* Recurring Pattern Detection Callout */}
        {hydrated && extendedAnalytics.recurringPatterns.length > 0 && (
          <section className="rounded-md border border-[#FF735F]/35 bg-[#111917] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] pb-2.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FF735F]">
                Recurring Pattern Detected ({extendedAnalytics.recurringPatterns.length})
              </span>
              <Link
                href="/insights"
                className="font-mono text-[11px] text-[#72D9C5] hover:underline"
              >
                Inspect Patterns →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {extendedAnalytics.recurringPatterns.slice(0, 2).map((pat) => (
                <div
                  key={pat.id}
                  className="rounded border border-white/[0.08] bg-[#080D0C] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F0F5F0]">
                      {pat.occurrences} incidents involved {pat.category}
                    </span>
                    <span className="rounded border border-white/[0.1] bg-[#19221F] px-1.5 py-0.5 font-mono text-[10px] text-[#89958D]">
                      {pat.languages.join(", ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[#89958D]">
                    <span className="font-semibold text-[#F0F5F0]">
                      Common root cause:
                    </span>{" "}
                    {pat.commonRootCause}
                  </p>
                  <p className="mt-1 text-[#C5F36B]">
                    <span className="font-semibold">Preventive action:</span>{" "}
                    {pat.suggestedPreventiveAction}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recent Activity + Debugging Trends + Memory Intelligence */}
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {/* Recent Incidents */}
            <div className="reflective-panel rounded-md">
              <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <FileWarning className="h-4 w-4 text-[#89958D]" />
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                    Recent Activity
                  </h2>
                </div>
                <Link
                  href="/incidents"
                  className="font-mono text-[11px] text-[#72D9C5] hover:underline"
                >
                  Archive ({incidents.length}) →
                </Link>
              </div>

              {hydrated && recentIncidents.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.09] bg-[#080D0C] font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                      <tr>
                        <th className="px-4 py-2.5">ID</th>
                        <th className="px-4 py-2.5">Error Signature</th>
                        <th className="px-4 py-2.5">Stack</th>
                        <th className="px-4 py-2.5">Severity</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07]">
                      {recentIncidents.map((inc) => (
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
                          <td className="max-w-[220px] px-4 py-2.5">
                            <Link
                              href={`/incidents?id=${encodeURIComponent(inc.id)}`}
                              className="line-clamp-1 font-medium text-[#F0F5F0] hover:underline"
                            >
                              {inc.title}
                            </Link>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-[#89958D]">
                            {inc.language}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <SeverityBadge severity={inc.severity} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <StatusBadge status={inc.status} />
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
                    No incidents investigated yet
                  </p>
                  <p className="mt-1 text-xs text-[#89958D]">
                    Launch Forensic Lab to analyze an error and begin retaining debugging memory.
                  </p>
                </div>
              )}
            </div>

            {/* Debugging Trends (single clean chart) */}
            <div className="reflective-panel rounded-md p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                    Debugging Trends
                  </h2>
                  <p className="text-xs text-[#89958D]">
                    Recorded investigations vs confirmed resolutions over time
                  </p>
                </div>
                <Link
                  href="/insights"
                  className="font-mono text-[11px] text-[#72D9C5] hover:underline"
                >
                  Full Telemetry →
                </Link>
              </div>

              {hydrated && analytics.byDate.length > 0 ? (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.byDate}>
                      <CartesianGrid
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#89958D" }}
                        stroke="rgba(255,255,255,0.09)"
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#89958D" }}
                        stroke="rgba(255,255,255,0.09)"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#111917",
                          border: "1px solid rgba(255,255,255,0.12)",
                          borderRadius: "4px",
                          color: "#F0F5F0",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Investigations"
                        stroke="#72D9C5"
                        fill="#72D9C5"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        name="Resolved"
                        stroke="#C5F36B"
                        fill="#C5F36B"
                        fillOpacity={0.22}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-44 items-center justify-center rounded border border-dashed border-white/[0.1] bg-[#080D0C] text-xs text-[#89958D]">
                  No timeline data recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Memory Activity & Intelligence */}
          <div className="reflective-panel rounded-md lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#72D9C5]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                  Memory Activity
                </h2>
              </div>
              <Link
                href="/memory"
                className="font-mono text-[11px] text-[#72D9C5] hover:underline"
              >
                Neural Pond →
              </Link>
            </div>

            <div className="divide-y divide-white/[0.08]">
              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#89958D]">
                  Most Frequent Errors
                </p>
                {analytics.frequentErrors.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {analytics.frequentErrors.slice(0, 3).map((err, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded border border-white/[0.07] bg-[#080D0C] p-2.5 text-xs"
                      >
                        <span className="line-clamp-1 font-medium text-[#F0F5F0]">
                          {err.title}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[#72D9C5]">
                          {err.language} · {err.count}x
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#5F6B64]">
                    No repeated errors recorded yet.
                  </p>
                )}
              </div>

              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#89958D]">
                  Confirmed Solutions
                </p>
                {analytics.confirmedSolutions.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {analytics.confirmedSolutions.slice(0, 3).map((sol) => (
                      <li
                        key={sol.incidentId}
                        className="rounded border border-[#C5F36B]/25 bg-[#C5F36B]/[0.05] p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="line-clamp-1 font-medium text-[#F0F5F0]">
                            {sol.solution}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#C5F36B]">
                            {sol.language}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#89958D]">
                          {sol.title}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#5F6B64]">
                    Confirm an incident as Resolved to capture proven solutions.
                  </p>
                )}
              </div>

              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#89958D]">
                  Recent Hindsight Memories
                </p>
                {memoryVault?.status === "connected" &&
                memoryVault.memories.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {memoryVault.memories.slice(0, 3).map((m) => (
                      <li
                        key={m.id}
                        className="rounded border border-white/[0.07] bg-[#080D0C] p-2.5 font-mono text-[11px] leading-relaxed text-[#D0DBD3]"
                      >
                        <p className="line-clamp-2">{m.text}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#5F6B64]">
                    {memoryVault?.status === "connected"
                      ? "Bank is connected and empty."
                      : memoryVault?.errorMessage ||
                        "Connect Hindsight in .env.local to view live stored memories."}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
