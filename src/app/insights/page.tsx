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
  critical: "#D95D52",
  high: "#C76B2C",
  medium: "#547DAA",
  low: "#777D85",
};

export default function InsightsPage() {
  const { incidents, hydrated, analytics, extendedAnalytics } = useIncidents();

  const hasData = hydrated && incidents.length > 0;
  const recentTrendItems = incidents.slice(0, 5);

  return (
    <AppShell
      title="Engineering Insights"
      subtitle="Telemetry, recurring patterns, and resolution analytics computed strictly from recorded sessions."
      actions={
        <Link
          href="/debug"
          className="rounded bg-[#171A1F] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] hover:bg-[#242932]"
        >
          New Investigation
        </Link>
      }
    >
      {!hydrated ? (
        <div className="rounded border border-[#E0E2DC] bg-white p-8 font-mono text-xs text-[#777D85]">
          Loading local telemetry...
        </div>
      ) : !hasData ? (
        <div className="flex flex-col items-center justify-center rounded border border-[#E0E2DC] bg-white p-12 text-center">
          <BarChart3 className="h-7 w-7 text-[#9AA0A8]" />
          <h2 className="mt-3 text-base font-semibold text-[#20242A]">
            Insufficient Incident Data for Analytics
          </h2>
          <p className="mt-1 max-w-md text-xs text-[#777D85]">
            DevRecall does not fabricate synthetic charts. Submit debugging investigations or seed demo incidents from the Overview or Memory Vault pages to view real analytics.
          </p>
          <div className="mt-4 flex gap-2.5">
            <Link
              href="/debug"
              className="rounded bg-[#C5F36B] px-4 py-2 font-mono text-xs font-bold uppercase text-[#171A1F]"
            >
              Start Debugging
            </Link>
            <Link
              href="/memory"
              className="rounded border border-[#E0E2DC] bg-white px-4 py-2 font-mono text-xs text-[#20242A]"
            >
              Open Memory Vault
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {analytics.demoCount > 0 && (
            <div className="flex items-center gap-2 rounded border border-[#547DAA]/35 bg-[#547DAA]/5 px-4 py-2 text-xs text-[#2D5078]">
              <DemoBadge />
              <span>
                Analytics include {analytics.demoCount} synthetic demo{" "}
                {analytics.demoCount === 1 ? "record" : "records"}.
              </span>
            </div>
          )}

          {/* Summary Row */}
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded border border-[#E0E2DC] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                  Successful Resolution Rate
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#438B68]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#20242A]">
                {analytics.resolutionRate !== null
                  ? `${analytics.resolutionRate}%`
                  : "N/A"}
              </p>
              <p className="mt-1 text-xs text-[#777D85]">
                {analytics.resolved} resolved /{" "}
                {analytics.resolved + analytics.unresolved} feedback-verified
              </p>
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                  Top Programming Language
                </span>
                <Layers className="h-4 w-4 text-[#547DAA]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#20242A]">
                {analytics.byLanguage[0]?.name || "—"}
              </p>
              <p className="mt-1 text-xs text-[#777D85]">
                {analytics.byLanguage[0]?.count ?? 0} total incidents
              </p>
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                  Memory-Assisted Sessions
                </span>
                <TrendingUp className="h-4 w-4 text-[#438B68]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#20242A]">
                {
                  incidents.filter(
                    (i) => i.memoryEvidence?.status === "connected_with_matches"
                  ).length
                }
              </p>
              <p className="mt-1 text-xs text-[#777D85]">
                Out of {incidents.length} recorded sessions
              </p>
            </div>
          </section>

          {/* Recurring Bug Detection Panel */}
          {extendedAnalytics.recurringPatterns.length > 0 && (
            <section className="rounded border border-[#D95D52]/35 bg-white p-5">
              <div className="mb-3 flex items-center gap-2 border-b border-[#E0E2DC] pb-2.5">
                <AlertTriangle className="h-4 w-4 text-[#D95D52]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B33D33]">
                  Recurring Pattern Detection
                </h2>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {extendedAnalytics.recurringPatterns.map((pat) => (
                  <div
                    key={pat.id}
                    className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#20242A]">
                        {pat.occurrences} incident(s) involved {pat.category}
                      </span>
                      <span className="font-mono text-[10px] text-[#5A6068]">
                        {pat.languages.join(", ")}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#4A5058]">
                      <span className="font-semibold text-[#20242A]">
                        Common root cause:
                      </span>{" "}
                      {pat.commonRootCause}
                    </p>
                    <p className="mt-1 text-[#2F6E50]">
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
            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Debugging Sessions Over Time
              </h2>
              <p className="mb-4 text-xs text-[#777D85]">
                Total vs resolved sessions by date
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.byDate}>
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#777D85" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#777D85" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#20242A"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#438B68"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Most Common Programming Languages
              </h2>
              <p className="mb-4 text-xs text-[#777D85]">
                Recorded sessions grouped by language
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byLanguage} layout="vertical">
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#777D85" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={92}
                      tick={{ fontSize: 11, fill: "#20242A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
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
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Most Common Frameworks
              </h2>
              <p className="mb-4 text-xs text-[#777D85]">
                Incidents grouped by runtime or framework
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={extendedAnalytics.byFramework} layout="vertical">
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#777D85" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: "#20242A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#438B68"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Most Frequent Error Categories
              </h2>
              <p className="mb-4 text-xs text-[#777D85]">
                Categorized from incident logs and frameworks
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory} layout="vertical">
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#777D85" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fontSize: 11, fill: "#20242A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Incidents"
                      fill="#547DAA"
                      radius={[0, 3, 3, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Severity Breakdown + Recent Debugging Trends */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Severity Breakdown
              </h2>
              <p className="mb-4 text-xs text-[#777D85]">
                Incident severity classification across sessions
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.bySeverity}>
                    <CartesianGrid stroke="#E0E2DC" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#20242A" }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#777D85" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#171A1F",
                        border: "1px solid #2A2F38",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" name="Incidents" radius={[3, 3, 0, 0]}>
                      {analytics.bySeverity.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={SEVERITY_COLORS[entry.name] || "#547DAA"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Recent Debugging Trends
              </h2>
              <p className="mb-3 text-xs text-[#777D85]">
                Latest sessions, environments, and memory recall hit rate
              </p>
              <div className="space-y-2">
                {recentTrendItems.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-[#20242A]">
                        {inc.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#777D85]">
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
            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#2F6E50]">
                <CheckCircle2 className="h-4 w-4" />
                Successful Debugging Approaches
              </h2>
              {extendedAnalytics.successfulApproaches.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {extendedAnalytics.successfulApproaches.map((item) => (
                    <li
                      key={item.incidentId}
                      className="rounded border border-[#438B68]/25 bg-[#438B68]/5 p-3 text-xs"
                    >
                      <p className="font-semibold text-[#20242A]">
                        {item.approach}
                      </p>
                      <p className="mt-0.5 text-[#5A6068]">
                        {item.title} ({item.language} · {item.framework})
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#777D85]">
                  No confirmed resolved approaches recorded yet.
                </p>
              )}
            </div>

            <div className="rounded border border-[#E0E2DC] bg-white p-5">
              <h2 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#B33D33]">
                <XCircle className="h-4 w-4" />
                Unsuccessful Debugging Approaches
              </h2>
              {extendedAnalytics.unsuccessfulApproaches.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {extendedAnalytics.unsuccessfulApproaches.map((item) => (
                    <li
                      key={item.incidentId}
                      className="rounded border border-[#D95D52]/25 bg-[#D95D52]/5 p-3 text-xs"
                    >
                      <p className="font-semibold text-[#20242A]">
                        {item.attemptedApproach}
                      </p>
                      <p className="mt-0.5 text-[#5A6068]">
                        {item.title} ({item.language} · {item.framework})
                      </p>
                      {item.notes && (
                        <p className="mt-1 font-mono text-[11px] text-[#8F2D24]">
                          {item.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[#777D85]">
                  No unresolved attempts recorded yet.
                </p>
              )}
            </div>
          </section>

          {/* Recurring Root Causes */}
          <section className="rounded border border-[#E0E2DC] bg-white p-5">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              Recurring Root Causes
            </h2>
            <p className="mb-3 text-xs text-[#777D85]">
              Grouped from observed incident diagnoses
            </p>
            <div className="space-y-2">
              {analytics.recurringRootCauses.map((rc, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3 text-xs"
                >
                  <p className="max-w-xl text-[#20242A]">{rc.rootCause}</p>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="rounded border border-[#E0E2DC] bg-white px-2 py-0.5 text-[#20242A]">
                      {rc.count}x
                    </span>
                    <span className="rounded border border-[#438B68]/35 bg-[#438B68]/10 px-2 py-0.5 text-[#2F6E50]">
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
