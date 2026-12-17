"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  FileWarning,
  Layers,
  Plus,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import {
  DemoBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/ui/StatusBadges";
import { useIncidents } from "@/hooks/useIncidents";
import type { MemoryVaultResponse } from "@/types/devrecall";

export default function OverviewPage() {
  const {
    incidents,
    hydrated,
    analytics,
    extendedAnalytics,
    mergeDemoIncidents,
    demoSeeded,
  } = useIncidents();

  const [memoryVault, setMemoryVault] = useState<MemoryVaultResponse | null>(null);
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
    setSeedFeedback(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memory.");
      }
      if (Array.isArray(data.incidents)) {
        mergeDemoIncidents(data.incidents);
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
  const memoriesStoredLabel =
    memoryLoading
      ? "..."
      : memoryVault?.status === "connected"
        ? String(memoryVault.totalAvailable)
        : "Offline";

  return (
    <AppShell
      title="Engineering Overview"
      subtitle="Your debugging intelligence, incident history and accumulated engineering memory."
      actions={
        <>
          <button
            type="button"
            disabled={seedingDemo}
            onClick={() => void handleLoadDemo()}
            className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs font-medium text-[#20242A] transition hover:border-[#20242A] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#547DAA]" />
            {seedingDemo
              ? "Seeding Demo..."
              : demoSeeded
                ? "Refresh Demo Memory"
                : "Load Demo Memory"}
          </button>
          <Link
            href="/debug"
            className="inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] transition hover:bg-[#242932]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Investigation
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {/* Demo seed notice / feedback */}
        {seedFeedback && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded border px-4 py-2.5 text-sm ${
              seedFeedback.ok
                ? "border-[#438B68]/35 bg-[#438B68]/10 text-[#23543C]"
                : "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#8F2D24]"
            }`}
          >
            <span>{seedFeedback.message}</span>
            {seedFeedback.ok && (
              <Link
                href="/debug?sample=prisma"
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold underline"
              >
                Test Prisma follow-up in New Debug
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        )}

        {hydrated && analytics.demoCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#547DAA]/35 bg-[#547DAA]/5 px-4 py-2 text-xs text-[#2D5078]">
            <div className="flex items-center gap-2">
              <DemoBadge />
              <span>
                Showing {analytics.demoCount} clearly labeled synthetic demo{" "}
                {analytics.demoCount === 1 ? "incident" : "incidents"} alongside your
                live workbench sessions.
              </span>
            </div>
            <Link
              href="/settings"
              className="font-mono text-[11px] underline hover:text-[#20242A]"
            >
              Manage demo data
            </Link>
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#777D85]">
                Total Debugging Sessions
              </span>
              <Activity className="h-4 w-4 text-[#777D85]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#20242A]">
              {hydrated ? analytics.total : "—"}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              {hydrated
                ? `${analytics.open} open awaiting confirmation`
                : "Loading local history..."}
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#777D85]">
                Resolved Incidents
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#438B68]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#2F6E50]">
              {hydrated ? analytics.resolved : "—"}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              {analytics.resolutionRate !== null
                ? `${analytics.resolutionRate}% confirmed resolution rate`
                : "No decided incidents yet"}
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#777D85]">
                Unresolved Incidents
              </span>
              <XCircle className="h-4 w-4 text-[#D95D52]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#B33D33]">
              {hydrated ? analytics.unresolved : "—"}
            </p>
            <p className="mt-1 text-xs text-[#777D85]">
              Retained as negative evidence
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-[#171A1F] p-4 text-white">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#9AA0A8]">
                Memories Stored
              </span>
              <Database className="h-4 w-4 text-[#C5F36B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#C5F36B]">
              {memoriesStoredLabel}
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-[#9AA0A8]">
              {memoryVault?.status === "connected"
                ? `bank: ${memoryVault.bankId}`
                : memoryVault?.errorMessage || "Hindsight disconnected"}
            </p>
          </div>
        </section>

        {/* Recurring Pattern Detection Callout (Feature 9) */}
        {hydrated && extendedAnalytics.recurringPatterns.length > 0 && (
          <section className="rounded border border-[#D95D52]/35 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] pb-2.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B33D33]">
                Recurring Pattern Detected ({extendedAnalytics.recurringPatterns.length})
              </span>
              <Link
                href="/insights"
                className="font-mono text-[11px] text-[#547DAA] hover:underline"
              >
                Inspect Patterns →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {extendedAnalytics.recurringPatterns.slice(0, 2).map((pat) => (
                <div
                  key={pat.id}
                  className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#20242A]">
                      {pat.occurrences} incidents involved {pat.category}
                    </span>
                    <span className="rounded border border-[#E0E2DC] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5A6068]">
                      {pat.languages.join(", ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[#4A5058]">
                    <span className="font-semibold">Common root cause:</span>{" "}
                    {pat.commonRootCause}
                  </p>
                  <p className="mt-1 text-[#2F6E50]">
                    <span className="font-semibold">Preventive action:</span>{" "}
                    {pat.suggestedPreventiveAction}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Charts Row */}
        <section className="grid gap-4 lg:grid-cols-12">
          <div className="rounded border border-[#E0E2DC] bg-white p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                  Debugging Activity Over Time
                </h2>
                <p className="text-xs text-[#777D85]">
                  Sessions recorded per day in your workbench
                </p>
              </div>
              <Link
                href="/insights"
                className="font-mono text-[11px] text-[#547DAA] hover:underline"
              >
                Full Insights →
              </Link>
            </div>

            {hydrated && analytics.byDate.length > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.byDate}>
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#777D85" }}
                      stroke="#E0E2DC"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#777D85" }}
                      stroke="#E0E2DC"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        borderRadius: "4px",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Sessions"
                      stroke="#20242A"
                      fill="#C5F36B"
                      fillOpacity={0.45}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#438B68"
                      fill="#438B68"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded border border-dashed border-[#E0E2DC] bg-[#FAFAF7] text-center">
                <Activity className="h-5 w-5 text-[#9AA0A8]" />
                <p className="mt-2 text-sm font-medium text-[#4A5058]">
                  No debugging activity recorded yet
                </p>
                <p className="mt-0.5 text-xs text-[#777D85]">
                  Run an investigation or load demo memory to populate timeline telemetry.
                </p>
              </div>
            )}
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-5 lg:col-span-5">
            <div className="mb-4">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Technology Distribution
              </h2>
              <p className="text-xs text-[#777D85]">
                Incidents grouped by programming language
              </p>
            </div>

            {hydrated && analytics.byLanguage.length > 0 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byLanguage} layout="vertical">
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#777D85" }}
                      stroke="#E0E2DC"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={90}
                      tick={{ fontSize: 11, fill: "#20242A" }}
                      stroke="#E0E2DC"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        borderRadius: "4px",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#171A1F"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded border border-dashed border-[#E0E2DC] bg-[#FAFAF7] text-center">
                <Layers className="h-5 w-5 text-[#9AA0A8]" />
                <p className="mt-2 text-sm font-medium text-[#4A5058]">
                  No language breakdown yet
                </p>
                <p className="mt-0.5 text-xs text-[#777D85]">
                  Submit errors across Python, TypeScript, Go, or Rust to track stack frequency.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Recent Incidents & Memory Intelligence */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Recent Incidents */}
          <div className="rounded border border-[#E0E2DC] bg-white lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#E0E2DC] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <FileWarning className="h-4 w-4 text-[#777D85]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                  Recent Incidents
                </h2>
              </div>
              <Link
                href="/incidents"
                className="font-mono text-[11px] text-[#547DAA] hover:underline"
              >
                View All ({incidents.length}) →
              </Link>
            </div>

            {hydrated && recentIncidents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E0E2DC] bg-[#FAFAF7] font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                    <tr>
                      <th className="px-4 py-2.5">ID</th>
                      <th className="px-4 py-2.5">Error Title</th>
                      <th className="px-4 py-2.5">Stack</th>
                      <th className="px-4 py-2.5">Severity</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0E2DC]">
                    {recentIncidents.map((inc) => (
                      <tr
                        key={inc.id}
                        className="transition hover:bg-[#FAFAF7]"
                      >
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-[#5A6068]">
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
                            className="line-clamp-1 font-medium text-[#20242A] hover:underline"
                          >
                            {inc.title}
                          </Link>
                          {inc.isDemo && (
                            <span className="mt-0.5 inline-block font-mono text-[9px] uppercase text-[#547DAA]">
                              Synthetic Demo
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-[#5A6068]">
                          {inc.language}
                          {inc.framework && inc.framework !== "None / Vanilla"
                            ? ` · ${inc.framework}`
                            : ""}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <SeverityBadge severity={inc.severity} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <StatusBadge status={inc.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-[#777D85]">
                          {inc.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-[#4A5058]">
                  No incidents investigated yet
                </p>
                <p className="mt-1 text-xs text-[#777D85]">
                  Start a new debugging session to analyze an error and build persistent memory.
                </p>
                <Link
                  href="/debug"
                  className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-3 py-1.5 font-mono text-xs text-[#C5F36B]"
                >
                  Open Debug Workbench
                </Link>
              </div>
            )}
          </div>

          {/* Memory Intelligence Panel */}
          <div className="rounded border border-[#E0E2DC] bg-white lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E0E2DC] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#438B68]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                  Memory Intelligence
                </h2>
              </div>
              <Link
                href="/memory"
                className="font-mono text-[11px] text-[#547DAA] hover:underline"
              >
                Memory Vault →
              </Link>
            </div>

            <div className="divide-y divide-[#E0E2DC]">
              {/* Most Frequently Occurring Errors */}
              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                  Most Frequently Occurring Errors
                </p>
                {analytics.frequentErrors.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {analytics.frequentErrors.slice(0, 3).map((err, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-2.5 text-xs"
                      >
                        <span className="line-clamp-1 font-medium text-[#20242A]">
                          {err.title}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[#5A6068]">
                          {err.language} · {err.count}x
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#777D85]">
                    No repeated errors recorded yet.
                  </p>
                )}
              </div>

              {/* Recurring Root Causes */}
              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                  Observed Root-Cause Patterns
                </p>
                {analytics.recurringRootCauses.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {analytics.recurringRootCauses.slice(0, 3).map((rc, idx) => (
                      <li
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-2.5 text-xs"
                      >
                        <span className="line-clamp-2 text-[#20242A]">
                          {rc.rootCause}
                        </span>
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5A6068] border border-[#E0E2DC]">
                          {rc.count}x
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#777D85]">
                    No recurring root causes observed yet.
                  </p>
                )}
              </div>

              {/* Confirmed Successful Solutions */}
              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                  Confirmed Successful Solutions
                </p>
                {analytics.confirmedSolutions.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {analytics.confirmedSolutions.slice(0, 3).map((sol) => (
                      <li
                        key={sol.incidentId}
                        className="rounded border border-[#438B68]/25 bg-[#438B68]/5 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#20242A] line-clamp-1">
                            {sol.solution}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[#2F6E50]">
                            {sol.language}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#5A6068] line-clamp-1">
                          {sol.title}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#777D85]">
                    Confirm an incident as Resolved to capture proven solutions.
                  </p>
                )}
              </div>

              {/* Recently Stored Hindsight Memories */}
              <div className="p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                  Recently Stored Hindsight Memories
                </p>
                {memoryVault?.status === "connected" &&
                memoryVault.memories.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {memoryVault.memories.slice(0, 3).map((m) => (
                      <li
                        key={m.id}
                        className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-2.5 font-mono text-[11px] leading-relaxed text-[#2F353E]"
                      >
                        <p className="line-clamp-2">{m.text}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#777D85]">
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
