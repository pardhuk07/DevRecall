"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Layers,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { DemoBadge, StatusBadge } from "@/components/ui/StatusBadges";
import { useIncidents } from "@/hooks/useIncidents";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#FF735F",
  high: "#EAB76C",
  medium: "#72D9C5",
  low: "#89958D",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#111917",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "4px",
  color: "#F0F5F0",
  fontSize: "12px",
};

export default function InsightsPage() {
  const { incidents, hydrated, analytics, extendedAnalytics } = useIncidents();

  const hasData = hydrated && incidents.length > 0;
  const recentTrendItems = incidents.slice(0, 5);

  return (
    <AppShell
      eyebrow="SYSTEM INSIGHTS"
      title="Engineering Telemetry"
      subtitle="Activity, recurring patterns, and resolution analytics computed strictly from recorded sessions."
      actions={
        <Link
          href="/debug"
          className="rounded bg-[#C5F36B] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#080D0C] hover:bg-[#b8ea56]"
        >
          New Investigation
        </Link>
      }
    >
      {!hydrated ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading analytics telemetry">
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="reflective-panel rounded-md p-4">
                <div className="h-3 w-32 animate-pulse rounded bg-white/[0.06]" />
                <div className="mt-3 h-7 w-20 animate-pulse rounded bg-white/[0.08]" />
                <div className="mt-2 h-3 w-40 animate-pulse rounded bg-white/[0.05]" />
              </div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="reflective-panel rounded-md p-5">
                <div className="h-3.5 w-48 animate-pulse rounded bg-white/[0.06]" />
                <div className="mt-4 h-56 animate-pulse rounded bg-white/[0.04]" />
              </div>
            ))}
          </div>
        </div>
      ) : !hasData ? (
        <div className="reflective-panel flex flex-col items-center justify-center rounded-md p-12 text-center">
          <BarChart3 className="h-7 w-7 text-[#72D9C5]" />
          <h2 className="mt-3 text-base font-semibold text-[#F0F5F0]">
            Insufficient Incident Data for Analytics
          </h2>
          <p className="mt-1 max-w-md text-xs text-[#89958D]">
            DevRecall does not fabricate synthetic charts. Submit investigations in Forensic Lab or load demo memory to view real telemetry.
          </p>
          <div className="mt-4 flex gap-2.5">
            <Link
              href="/debug"
              className="rounded bg-[#C5F36B] px-4 py-2 font-mono text-xs font-bold uppercase text-[#080D0C]"
            >
              Start Investigating
            </Link>
            <Link
              href="/memory"
              className="rounded border border-white/[0.12] bg-[#19221F] px-4 py-2 font-mono text-xs text-[#F0F5F0]"
            >
              Open Neural Pond
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {analytics.demoCount > 0 && (
            <div className="flex items-center gap-2 rounded border border-[#72D9C5]/30 bg-[#72D9C5]/[0.06] px-4 py-2 text-xs text-[#72D9C5]">
              <DemoBadge />
              <span>
                Analytics include {analytics.demoCount} synthetic demo{" "}
                {analytics.demoCount === 1 ? "record" : "records"}.
              </span>
            </div>
          )}

          {/* Summary Row */}
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="reflective-panel rounded-md p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                  Successful Resolution Rate
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#C5F36B]" />
              </div>
              <p className="type-stat mt-2 text-2xl text-[#C5F36B]">
                {analytics.resolutionRate !== null
                  ? `${analytics.resolutionRate}%`
                  : "N/A"}
              </p>
              <p className="mt-1 text-xs text-[#89958D]">
                {analytics.resolved} resolved /{" "}
                {analytics.resolved + analytics.unresolved} feedback-verified
              </p>
            </div>

            <div className="reflective-panel rounded-md p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                  Top Programming Language
                </span>
                <Layers className="h-4 w-4 text-[#72D9C5]" />
              </div>
              <p className="type-stat mt-2 text-2xl text-[#F0F5F0]">
                {analytics.byLanguage[0]?.name || "—"}
              </p>
              <p className="mt-1 text-xs text-[#89958D]">
                {analytics.byLanguage[0]?.count ?? 0} total incidents
              </p>
            </div>

            <div className="reflective-panel rounded-md p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                  Memory-Assisted Sessions
                </span>
                <TrendingUp className="h-4 w-4 text-[#72D9C5]" />
              </div>
              <p className="type-stat mt-2 text-2xl text-[#72D9C5]">
                {
                  incidents.filter(
                    (i) => i.memoryEvidence?.status === "connected_with_matches"
                  ).length
                }
              </p>
              <p className="mt-1 text-xs text-[#89958D]">
                Out of {incidents.length} recorded sessions
              </p>
            </div>
          </section>

          {/* Recurring Bug Detection Panel */}
          {extendedAnalytics.recurringPatterns.length > 0 && (
            <section className="rounded-md border border-[#FF735F]/35 bg-[#111917] p-5">
              <div className="mb-3 flex items-center gap-2 border-b border-white/[0.09] pb-2.5">
                <AlertTriangle className="h-4 w-4 text-[#FF735F]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FF735F]">
                  Recurring Pattern Detection
                </h2>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {extendedAnalytics.recurringPatterns.map((pat) => (
                  <div
                    key={pat.id}
                    className="rounded border border-white/[0.08] bg-[#080D0C] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F0F5F0]">
                        {pat.occurrences} incident(s) involved {pat.category}
                      </span>
                      <span className="font-mono text-[10px] text-[#72D9C5]">
                        {pat.languages.join(", ")}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#89958D]">
                      <span className="font-semibold text-[#F0F5F0]">
                        Common root cause:
                      </span>{" "}
                      {pat.commonRootCause}
                    </p>
                    <p className="mt-1 text-[#C5F36B]">
                      <span className="font-semibold">
                        Suggested preventive action:
                      </span>{" "}
                      {pat.suggestedPreventiveAction}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Charts Grid */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Debugging Activity Over Time
              </h2>
              <p className="mb-4 text-xs text-[#89958D]">
                Total vs resolved sessions by date
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.byDate}>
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
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#72D9C5"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#72D9C5" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#C5F36B"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#C5F36B" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Most Common Programming Languages
              </h2>
              <p className="mb-4 text-xs text-[#89958D]">
                Recorded sessions grouped by language
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byLanguage} layout="vertical">
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#89958D" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={92}
                      tick={{ fontSize: 11, fill: "#F0F5F0" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#C5F36B"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Most Common Frameworks
              </h2>
              <p className="mb-4 text-xs text-[#89958D]">
                Incidents grouped by runtime or framework
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={extendedAnalytics.byFramework}
                    layout="vertical"
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#89958D" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: "#F0F5F0" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#72D9C5"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Frequent Error Categories
              </h2>
              <p className="mb-4 text-xs text-[#89958D]">
                Categorized from incident logs and frameworks
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory} layout="vertical">
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#89958D" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fontSize: 11, fill: "#F0F5F0" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#EAB76C"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Severity Breakdown + Recent Debugging Trends */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Severity Breakdown
              </h2>
              <p className="mb-4 text-xs text-[#89958D]">
                Incident severity classification across sessions
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.bySeverity}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#F0F5F0" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#89958D" }}
                      stroke="rgba(255,255,255,0.09)"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Incidents" radius={[3, 3, 0, 0]}>
                      {analytics.bySeverity.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={SEVERITY_COLORS[entry.name] || "#72D9C5"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="reflective-panel rounded-md p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
                Recent Debugging Trends
              </h2>
              <p className="mb-3 text-xs text-[#89958D]">
                Latest sessions, environments, and memory recall hit rate
              </p>
              <div className="space-y-2">
                {recentTrendItems.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.08] bg-[#080D0C] p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[#F0F5F0]">
                        {inc.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#89958D]">
                        {inc.language} · {inc.environment} ·{" "}
                        {inc.memoryEvidence?.status === "connected_with_matches"
                          ? `${inc.memoryEvidence.count} memory match`
                          : "fresh run"}
                      </p>
                    </div>
                    <StatusBadge status={inc.status} />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Successful vs Unsuccessful Approaches + Recurring Root Causes */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="reflective-panel rounded-md p-5">
              <h2 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B]">
                <CheckCircle2 className="h-4 w-4" />
                Successful Debugging Approaches
              </h2>
              {extendedAnalytics.successfulApproaches.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {extendedAnalytics.successfulApproaches.map((item) => (
                    <li
                      key={item.incidentId}
                      className="rounded border border-[#C5F36B]/25 bg-[#C5F36B]/[0.05] p-3 text-xs"
                    >
                      <p className="font-semibold text-[#F0F5F0]">
                        {item.approach}
                      </p>
                      <p className="mt-0.5 text-[#89958D]">
                        {item.title} ({item.language} · {item.framework})
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#89958D]">
                  No confirmed resolved approaches recorded yet.
                </p>
              )}
            </div>

            <div className="reflective-panel rounded-md p-5">
              <h2 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#FF735F]">
                <XCircle className="h-4 w-4" />
                Unsuccessful Debugging Approaches
              </h2>
              {extendedAnalytics.unsuccessfulApproaches.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {extendedAnalytics.unsuccessfulApproaches.map((item) => (
                    <li
                      key={item.incidentId}
                      className="rounded border border-[#FF735F]/30 bg-[#FF735F]/[0.06] p-3 text-xs"
                    >
                      <p className="font-semibold text-[#F0F5F0]">
                        {item.attemptedApproach}
                      </p>
                      <p className="mt-0.5 text-[#89958D]">
                        {item.title} ({item.language} · {item.framework})
                      </p>
                      {item.notes && (
                        <p className="mt-1 font-mono text-[11px] text-[#FF998A]">
                          {item.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#89958D]">
                  No unresolved attempts recorded yet.
                </p>
              )}
            </div>
          </section>

          {/* Recurring Root Causes */}
          <section className="reflective-panel rounded-md p-5">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
              Recurring Root Causes
            </h2>
            <p className="mb-3 text-xs text-[#89958D]">
              Grouped from observed incident diagnoses
            </p>
            <div className="space-y-2">
              {analytics.recurringRootCauses.map((rc, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-white/[0.08] bg-[#080D0C] p-3 text-xs"
                >
                  <p className="max-w-xl text-[#F0F5F0]">{rc.rootCause}</p>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="rounded border border-white/[0.1] bg-[#19221F] px-2 py-0.5 text-[#F0F5F0]">
                      {rc.count}x
                    </span>
                    <span className="rounded border border-[#C5F36B]/30 bg-[#C5F36B]/10 px-2 py-0.5 text-[#C5F36B]">
                      {rc.resolvedCount} resolved
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
