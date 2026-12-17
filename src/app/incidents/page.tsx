"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpDown,
  FileWarning,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DiagnosisPanel } from "@/components/debug/DiagnosisPanel";
import { FeedbackPanel } from "@/components/debug/FeedbackPanel";
import { InvestigationTimeline } from "@/components/debug/InvestigationTimeline";
import { MemoryEvidence } from "@/components/debug/MemoryEvidence";
import {
  DemoBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/ui/StatusBadges";
import { useIncidents } from "@/hooks/useIncidents";
import { PROGRAMMING_LANGUAGES, type IncidentRecord } from "@/types/devrecall";

function InvestigationArchiveContent() {
  const searchParams = useSearchParams();
  const { incidents, hydrated, storageError, upsertIncident, clearAll } =
    useIncidents();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [frameworkFilter, setFrameworkFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "24h" | "7d">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedIncident, setSelectedIncident] =
    useState<IncidentRecord | null>(null);

  const availableFrameworks = useMemo(() => {
    const set = new Set<string>();
    for (const inc of incidents) {
      if (inc.framework) set.add(inc.framework);
    }
    return Array.from(set).sort();
  }, [incidents]);

  useEffect(() => {
    const idParam = searchParams.get("id");
    if (idParam && hydrated) {
      const found = incidents.find((i) => i.id === idParam);
      if (found) setSelectedIncident(found);
    }
  }, [searchParams, hydrated, incidents]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return incidents
      .filter((inc) => {
        if (statusFilter !== "all" && inc.status !== statusFilter) return false;
        if (languageFilter !== "all" && inc.language !== languageFilter)
          return false;
        if (frameworkFilter !== "all" && inc.framework !== frameworkFilter)
          return false;
        if (severityFilter !== "all" && inc.severity !== severityFilter)
          return false;
        if (dateFilter !== "all") {
          const ageMs = nowMs - new Date(inc.createdAt).getTime();
          const maxMs =
            dateFilter === "24h" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
          if (Number.isFinite(ageMs) && ageMs > maxMs) return false;
        }
        if (q) {
          const hay = [
            inc.id,
            inc.title,
            inc.errorMessage,
            inc.framework,
            inc.diagnosis?.rootCause,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortOrder === "newest"
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt)
      );
  }, [
    incidents,
    searchQuery,
    statusFilter,
    languageFilter,
    frameworkFilter,
    severityFilter,
    dateFilter,
    sortOrder,
  ]);

  const handleFeedbackSaved = (updated: IncidentRecord) => {
    void upsertIncident(updated);
    setSelectedIncident(updated);
  };

  return (
    <AppShell
      eyebrow="INVESTIGATION ARCHIVE"
      title="Incident History"
      subtitle="Compact log of analyzed stack traces, root causes, debugging timelines, and Hindsight retention outcomes."
      actions={
        <>
          {incidents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                void clearAll();
                setSelectedIncident(null);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111917] px-3 py-2 font-mono text-xs text-[#89958D] transition hover:border-[#FF735F]/50 hover:text-[#FF735F]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Local History
            </button>
          )}
          <Link
            href="/debug"
            className="inline-flex items-center gap-1.5 rounded bg-[#C5F36B] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Investigation
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {storageError && (
          <div className="rounded border border-[#FF735F]/40 bg-[#FF735F]/10 p-3 text-xs text-[#FF998A]">
            {storageError}
          </div>
        )}

        {/* Filter Bar */}
        <section className="reflective-panel grid gap-3 rounded-md p-4 md:grid-cols-12">
          <div className="relative md:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#89958D]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, title, root cause..."
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] py-1.5 pl-9 pr-3 text-sm text-[#F0F5F0] placeholder:text-[#5F6B64] focus:border-[#72D9C5] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-sm text-[#F0F5F0] focus:border-[#72D9C5] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
              <option value="unresolved">Unresolved</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-sm text-[#F0F5F0] focus:border-[#72D9C5] focus:outline-none"
            >
              <option value="all">All Languages</option>
              {PROGRAMMING_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by framework"
              value={frameworkFilter}
              onChange={(e) => setFrameworkFilter(e.target.value)}
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-sm text-[#F0F5F0] focus:border-[#72D9C5] focus:outline-none"
            >
              <option value="all">All Frameworks</option>
              {availableFrameworks.map((fw) => (
                <option key={fw} value={fw}>
                  {fw}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2 py-1.5 text-sm text-[#F0F5F0] focus:border-[#72D9C5] focus:outline-none"
            >
              <option value="all">Severity</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <select
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) =>
                setDateFilter(e.target.value as "all" | "24h" | "7d")
              }
              className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2 py-1.5 text-sm text-[#F0F5F0] focus:border-[#72D9C5] focus:outline-none"
            >
              <option value="all">All Time</option>
              <option value="24h">24h</option>
              <option value="7d">7 Days</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) =>
                  prev === "newest" ? "oldest" : "newest"
                )
              }
              title={`Sort: ${sortOrder}`}
              className="flex w-full items-center justify-center gap-1 rounded border border-white/[0.1] bg-[#080D0C] px-2 py-1.5 font-mono text-xs text-[#F0F5F0] hover:border-[#72D9C5]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortOrder === "newest" ? "New" : "Old"}
            </button>
          </div>
        </section>

        {/* Incidents Table */}
        <section className="reflective-panel overflow-hidden rounded-md">
          {hydrated && filtered.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.09] bg-[#080D0C] font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                  <tr>
                    <th className="px-4 py-3">Incident ID</th>
                    <th className="px-4 py-3">Error Title & Root Cause</th>
                    <th className="px-4 py-3">Technology</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Evidence</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {filtered.map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => setSelectedIncident(inc)}
                      className="cursor-pointer transition hover:bg-[#19221F]/70"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] font-medium text-[#72D9C5]">
                        {inc.id}
                      </td>
                      <td className="max-w-md px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[#F0F5F0]">
                            {inc.title}
                          </span>
                          {inc.isDemo && <DemoBadge />}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#89958D]">
                          {inc.diagnosis?.rootCause}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#89958D]">
                        <span className="text-[#F0F5F0]">{inc.language}</span>
                        {inc.framework && inc.framework !== "None / Vanilla"
                          ? ` · ${inc.framework}`
                          : ""}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px]">
                        {inc.memoryEvidence?.status ===
                        "connected_with_matches" ? (
                          <span className="text-[#72D9C5]">
                            {inc.memoryEvidence.count} recalled
                          </span>
                        ) : (
                          <span className="text-[#5F6B64]">Fresh</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#89958D]">
                        {inc.createdAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <FileWarning className="h-6 w-6 text-[#89958D]" />
              <p className="mt-2.5 text-sm font-medium text-[#F0F5F0]">
                {incidents.length === 0
                  ? "No debugging incidents recorded yet"
                  : "No incidents match your active filters"}
              </p>
              <p className="mt-1 max-w-md text-xs text-[#89958D]">
                {incidents.length === 0
                  ? "Investigate an error in Forensic Lab or load demo memory to populate your Investigation Archive."
                  : "Try clearing one of the status, language, or severity filters."}
              </p>
              <Link
                href="/debug"
                className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#C5F36B] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#080D0C]"
              >
                Open Forensic Lab
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* Incident Detail Dialog (Radix UI) */}
      <Dialog.Root
        open={Boolean(selectedIncident)}
        onOpenChange={(open) => {
          if (!open) setSelectedIncident(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-3xl overflow-y-auto border-l border-white/[0.1] bg-[#080D0C] shadow-2xl focus:outline-none">
            {selectedIncident && (
              <div className="flex flex-col">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.09] bg-[#0B1210]/95 px-5 py-4 text-[#F0F5F0] backdrop-blur-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#C5F36B]">
                        {selectedIncident.id}
                      </span>
                      <StatusBadge status={selectedIncident.status} />
                      {selectedIncident.isDemo && <DemoBadge />}
                    </div>
                    <Dialog.Title className="mt-1 text-base font-semibold text-[#F0F5F0]">
                      {selectedIncident.title}
                    </Dialog.Title>
                  </div>
                  <Dialog.Close
                    aria-label="Close incident details"
                    className="rounded border border-white/[0.12] bg-[#111917] p-1.5 text-[#89958D] hover:text-[#F0F5F0]"
                  >
                    <X className="h-4 w-4" />
                  </Dialog.Close>
                </div>

                <div className="space-y-5 p-5">
                  {/* Persistence Scope Clarification */}
                  <div className="grid gap-3 rounded border border-white/[0.08] bg-[#111917] p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                        Local Incident Record
                      </p>
                      <p className="mt-0.5 text-[#F0F5F0]">
                        Stored in browser <code className="font-mono text-[#72D9C5]">localStorage</code>
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                        Hindsight Persistent Memory
                      </p>
                      <p className="mt-0.5 font-mono text-[#F0F5F0]">
                        {selectedIncident.feedback?.retainedToHindsight
                          ? "Retained in Hindsight bank"
                          : selectedIncident.feedback
                            ? "Retention failed (local only)"
                            : "Awaiting developer feedback"}
                      </p>
                    </div>
                  </div>

                  <div className="reflective-panel rounded-md p-4">
                    <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#89958D]">
                      Submitted Error Trace ({selectedIncident.language} ·{" "}
                      {selectedIncident.framework} ·{" "}
                      {selectedIncident.environment})
                    </p>
                    <pre className="max-h-48 overflow-auto rounded border border-white/[0.08] bg-[#080D0C] p-3 font-mono text-xs text-[#F0F5F0]">
                      {selectedIncident.errorMessage}
                    </pre>
                  </div>

                  <MemoryEvidence
                    memoryEvidence={selectedIncident.memoryEvidence}
                    memoryInfluence={selectedIncident.diagnosis.memoryInfluence}
                    previousFailedApproachesWarning={
                      selectedIncident.diagnosis.previousFailedApproachesWarning
                    }
                  />

                  <DiagnosisPanel
                    diagnosis={selectedIncident.diagnosis}
                    incidentId={selectedIncident.id}
                    memoryCount={selectedIncident.memoryEvidence.count}
                  />

                  {selectedIncident.timeline &&
                    selectedIncident.timeline.length > 0 && (
                      <InvestigationTimeline
                        incidentId={selectedIncident.id}
                        events={selectedIncident.timeline}
                      />
                    )}

                  <FeedbackPanel
                    incident={selectedIncident}
                    onFeedbackSaved={handleFeedbackSaved}
                  />
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AppShell>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080D0C] p-8 font-mono text-xs text-[#89958D]">
          Loading Investigation Archive...
        </div>
      }
    >
      <InvestigationArchiveContent />
    </Suspense>
  );
}
