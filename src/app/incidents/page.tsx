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
import { DebuggingTimeline } from "@/components/debug/DebuggingTimeline";
import { DiagnosisView } from "@/components/debug/DiagnosisView";
import { FeedbackPanel } from "@/components/debug/FeedbackPanel";
import { HindsightEvidencePanel } from "@/components/debug/HindsightEvidencePanel";
import {
  DemoBadge,
  SeverityBadge,
  StatusBadge,
} from "@/components/ui/StatusBadges";
import { useIncidents } from "@/hooks/useIncidents";
import { PROGRAMMING_LANGUAGES, type IncidentRecord } from "@/types/devrecall";

function IncidentsContent() {
  const searchParams = useSearchParams();
  const { incidents, hydrated, storageError, upsertIncident, clearAll } =
    useIncidents();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedIncident, setSelectedIncident] =
    useState<IncidentRecord | null>(null);

  useEffect(() => {
    const idParam = searchParams.get("id");
    if (idParam && hydrated) {
      const found = incidents.find((i) => i.id === idParam);
      if (found) setSelectedIncident(found);
    }
  }, [searchParams, hydrated, incidents]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents
      .filter((inc) => {
        if (statusFilter !== "all" && inc.status !== statusFilter) return false;
        if (languageFilter !== "all" && inc.language !== languageFilter)
          return false;
        if (severityFilter !== "all" && inc.severity !== severityFilter)
          return false;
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
    severityFilter,
    sortOrder,
  ]);

  const handleFeedbackSaved = (updated: IncidentRecord) => {
    upsertIncident(updated);
    setSelectedIncident(updated);
  };

  return (
    <AppShell
      title="Incident History"
      subtitle="Searchable log of analyzed errors, root causes, and confirmed Hindsight retention outcomes."
      actions={
        <>
          {incidents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearAll();
                setSelectedIncident(null);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs text-[#5A6068] transition hover:border-[#D95D52] hover:text-[#B33D33]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Local History
            </button>
          )}
          <Link
            href="/debug"
            className="inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] transition hover:bg-[#242932]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Debug
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {storageError && (
          <div className="rounded border border-[#D95D52]/40 bg-[#D95D52]/10 p-3 text-xs text-[#8F2D24]">
            {storageError}
          </div>
        )}

        {/* Filter Bar */}
        <section className="grid gap-3 rounded border border-[#E0E2DC] bg-white p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#777D85]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, error title, root cause, framework..."
              className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] py-1.5 pl-9 pr-3 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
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
              className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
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
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))
              }
              title={`Sort: ${sortOrder}`}
              className="flex w-full items-center justify-center gap-1 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2 py-1.5 font-mono text-xs text-[#20242A] hover:border-[#20242A]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortOrder === "newest" ? "New" : "Old"}
            </button>
          </div>
        </section>

        {/* Incidents Table */}
        <section className="overflow-hidden rounded border border-[#E0E2DC] bg-white">
          {hydrated && filtered.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E0E2DC] bg-[#FAFAF7] font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                  <tr>
                    <th className="px-4 py-3">Incident ID</th>
                    <th className="px-4 py-3">Error Title & Root Cause</th>
                    <th className="px-4 py-3">Language</th>
                    <th className="px-4 py-3">Framework</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0E2DC]">
                  {filtered.map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => setSelectedIncident(inc)}
                      className="cursor-pointer transition hover:bg-[#FAFAF7]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] font-medium text-[#20242A]">
                        {inc.id}
                      </td>
                      <td className="max-w-md px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[#20242A]">
                            {inc.title}
                          </span>
                          {inc.isDemo && <DemoBadge />}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#777D85]">
                          {inc.diagnosis?.rootCause}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#20242A]">
                        {inc.language}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#5A6068]">
                        {inc.framework || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#777D85]">
                        {inc.createdAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <FileWarning className="h-6 w-6 text-[#9AA0A8]" />
              <p className="mt-2.5 text-sm font-medium text-[#20242A]">
                {incidents.length === 0
                  ? "No debugging incidents recorded yet"
                  : "No incidents match your active filters"}
              </p>
              <p className="mt-1 max-w-md text-xs text-[#777D85]">
                {incidents.length === 0
                  ? "Investigate an error in the Debug Workbench or load synthetic demo memories to see structured incident logs."
                  : "Try clearing one of the status, language, or severity filters."}
              </p>
              <Link
                href="/debug"
                className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-3.5 py-2 font-mono text-xs font-semibold text-[#C5F36B]"
              >
                Start Investigation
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
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-3xl overflow-y-auto border-l border-[#E0E2DC] bg-[#F5F5F1] shadow-2xl focus:outline-none">
            {selectedIncident && (
              <div className="flex flex-col">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E0E2DC] bg-[#171A1F] px-5 py-4 text-white">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#C5F36B]">
                        {selectedIncident.id}
                      </span>
                      <StatusBadge status={selectedIncident.status} />
                      {selectedIncident.isDemo && <DemoBadge />}
                    </div>
                    <Dialog.Title className="mt-1 text-base font-semibold text-white">
                      {selectedIncident.title}
                    </Dialog.Title>
                  </div>
                  <Dialog.Close
                    aria-label="Close incident details"
                    className="rounded border border-[#2F3540] p-1.5 text-[#C5CBD3] hover:bg-[#242932] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </Dialog.Close>
                </div>

                <div className="space-y-5 p-5">
                  <div className="rounded border border-[#E0E2DC] bg-white p-4">
                    <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                      Submitted Error Trace ({selectedIncident.language} ·{" "}
                      {selectedIncident.framework} · {selectedIncident.environment})
                    </p>
                    <pre className="max-h-48 overflow-auto rounded border border-[#2A2F38] bg-[#171A1F] p-3 font-mono text-xs text-[#E6E8EB]">
                      {selectedIncident.errorMessage}
                    </pre>
                  </div>

                  <HindsightEvidencePanel
                    memoryEvidence={selectedIncident.memoryEvidence}
                    memoryInfluence={selectedIncident.diagnosis.memoryInfluence}
                    previousFailedApproachesWarning={
                      selectedIncident.diagnosis.previousFailedApproachesWarning
                    }
                  />

                  <DiagnosisView
                    diagnosis={selectedIncident.diagnosis}
                    incidentId={selectedIncident.id}
                  />

                  {selectedIncident.timeline &&
                    selectedIncident.timeline.length > 0 && (
                      <DebuggingTimeline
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
        <div className="min-h-screen bg-[#F5F5F1] p-8 font-mono text-xs text-[#777D85]">
          Loading incidents...
        </div>
      }
    >
      <IncidentsContent />
    </Suspense>
  );
}
