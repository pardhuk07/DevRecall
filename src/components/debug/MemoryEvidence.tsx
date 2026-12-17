"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  History,
  Sparkles,
  XCircle,
} from "lucide-react";
import { classifyHindsightMemory } from "@/lib/memory-utils";
import type { MemoryEvidencePayload } from "@/types/devrecall";

interface MemoryEvidenceProps {
  memoryEvidence: MemoryEvidencePayload;
  memoryInfluence: string;
  previousFailedApproachesWarning?: string;
}

export function MemoryEvidence({
  memoryEvidence,
  memoryInfluence,
  previousFailedApproachesWarning,
}: MemoryEvidenceProps) {
  const shouldReduceMotion = useReducedMotion();
  const isError =
    memoryEvidence.status === "error" || memoryEvidence.status === "unavailable";
  const hasMatches =
    memoryEvidence.status === "connected_with_matches" &&
    memoryEvidence.memories.length > 0;

  const summary = memoryEvidence.rememberedSummary;
  const hasUnresolvedWarning =
    Boolean(previousFailedApproachesWarning?.trim()) ||
    Boolean(summary && summary.unsuccessfulApproaches.length > 0);

  return (
    <section className="rounded-md border border-[#72D9C5]/25 bg-[#111917]/90 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[#0B1210] px-4 py-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#72D9C5]" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#F0F5F0]">
            Historical Evidence · Hindsight Memory
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasMatches ? (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#72D9C5]/40 bg-[#72D9C5]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#72D9C5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#72D9C5]" />
              {memoryEvidence.count} Relevant{" "}
              {memoryEvidence.count === 1 ? "Memory" : "Memories"}
            </span>
          ) : isError ? (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#FF735F]/40 bg-[#FF735F]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#FF735F]">
              Retrieval Unavailable
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded border border-white/[0.1] bg-[#19221F] px-2.5 py-0.5 font-mono text-[11px] text-[#89958D]">
              0 Relevant Matches
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Recall query audit line */}
        <div className="rounded border border-white/[0.08] bg-[#080D0C] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
              Hindsight Recall Query
            </p>
            {typeof memoryEvidence.filteredOutCount === "number" &&
              memoryEvidence.filteredOutCount > 0 && (
                <span className="font-mono text-[10px] text-[#89958D]">
                  {memoryEvidence.filteredOutCount} weakly related candidate(s)
                  filtered out
                </span>
              )}
          </div>
          <p className="mt-0.5 break-words font-mono text-xs text-[#F0F5F0]">
            {memoryEvidence.query}
          </p>
        </div>

        {isError ? (
          <div className="flex items-start gap-2.5 rounded border border-[#FF735F]/35 bg-[#FF735F]/10 p-3 text-sm text-[#FF998A]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF735F]" />
            <div>
              <p className="font-medium">
                Memory retrieval failed — diagnosis ran without Hindsight history.
              </p>
              <p className="mt-0.5 text-xs text-[#89958D]">
                {memoryEvidence.errorMessage ||
                  "Check Hindsight configuration on the Settings page."}
              </p>
            </div>
          </div>
        ) : !hasMatches ? (
          <div className="flex items-start gap-2.5 rounded border border-white/[0.08] bg-[#19221F]/60 p-3.5 text-sm text-[#89958D]">
            <History className="mt-0.5 h-4 w-4 shrink-0 text-[#72D9C5]" />
            <p>
              No relevant historical debugging experience found. This is a fresh
              investigation.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {hasUnresolvedWarning && (
              <div className="rounded border border-[#FF735F]/40 bg-[#FF735F]/10 p-3.5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF735F]">
                  <AlertTriangle className="h-4 w-4 text-[#FF735F]" />
                  Previously Failed Approach — Known Trap
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F0F5F0]">
                  {previousFailedApproachesWarning?.trim() ||
                    summary?.unsuccessfulApproaches.join(" · ")}
                </p>
              </div>
            )}

            {summary && (
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded border border-white/[0.08] bg-[#19221F]/65 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#89958D]">
                    Previous Root Causes
                  </p>
                  {summary.previousRootCauses.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#F0F5F0]">
                      {summary.previousRootCauses.map((rc, i) => (
                        <li key={i}>• {rc}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#5F6B64]">
                      See retrieved evidence below
                    </p>
                  )}
                </div>

                <div className="rounded border border-[#72D9C5]/25 bg-[#72D9C5]/[0.05] p-3">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#72D9C5]">
                    <CheckCircle2 className="h-3 w-3" />
                    Confirmed Fixes
                  </p>
                  {summary.successfulApproaches.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#F0F5F0]">
                      {summary.successfulApproaches.map((fix, i) => (
                        <li key={i}>• {fix}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#89958D]">
                      No confirmed fixes in retrieved set
                    </p>
                  )}
                </div>

                <div className="rounded border border-[#FF735F]/25 bg-[#FF735F]/[0.06] p-3">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF735F]">
                    <XCircle className="h-3 w-3" />
                    Failed Attempts
                  </p>
                  {summary.unsuccessfulApproaches.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#F0F5F0]">
                      {summary.unsuccessfulApproaches.map((fail, i) => (
                        <li key={i}>• {fail}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#89958D]">
                      None recorded for this error
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="rounded border border-[#72D9C5]/30 bg-[#72D9C5]/[0.06] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#72D9C5]">
                <Sparkles className="h-3.5 w-3.5" />
                Relationship to Current Investigation
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[#F0F5F0]">
                {memoryInfluence}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#89958D]">
                Retrieved Hindsight Memories (Inspect Original Incident Where Linked)
              </p>
              {memoryEvidence.memories.map((mem, idx) => {
                const { isUnresolved, isResolved, isDemo } =
                  classifyHindsightMemory(mem);
                const relevanceLabel =
                  mem.relevance === "highly_relevant"
                    ? "Highly Relevant"
                    : mem.relevance === "related"
                      ? "Related"
                      : null;

                const linkedIncidentId =
                  typeof mem.metadata?.incidentId === "string"
                    ? mem.metadata.incidentId
                    : null;

                return (
                  <motion.div
                    key={mem.id || idx}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(idx * 0.05, 0.2),
                    }}
                    className={`rounded border bg-[#080D0C] p-3 ${
                      isUnresolved
                        ? "border-[#FF735F]/35"
                        : isResolved
                          ? "border-[#72D9C5]/35"
                          : "border-white/[0.08]"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-[#F0F5F0]">
                          Memory #{idx + 1}
                        </span>
                        {linkedIncidentId ? (
                          <Link
                            href={`/incidents?id=${encodeURIComponent(
                              linkedIncidentId
                            )}`}
                            className="inline-flex items-center gap-0.5 rounded border border-[#72D9C5]/35 bg-[#72D9C5]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#72D9C5] hover:bg-[#72D9C5]/20"
                          >
                            {linkedIncidentId}
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          </Link>
                        ) : mem.documentId ? (
                          <span className="rounded border border-white/[0.1] bg-[#111917] px-1.5 py-0.5 font-mono text-[10px] text-[#89958D]">
                            {mem.documentId}
                          </span>
                        ) : null}

                        {relevanceLabel && (
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                              mem.relevance === "highly_relevant"
                                ? "border-[#C5F36B]/40 bg-[#C5F36B]/15 text-[#C5F36B]"
                                : "border-[#72D9C5]/35 bg-[#72D9C5]/10 text-[#72D9C5]"
                            }`}
                          >
                            {relevanceLabel}
                          </span>
                        )}
                        {isDemo && (
                          <span className="rounded border border-[#72D9C5]/30 bg-[#72D9C5]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#72D9C5]">
                            Synthetic Demo
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isResolved ? (
                          <span className="rounded border border-[#72D9C5]/40 bg-[#72D9C5]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#72D9C5]">
                            Confirmed Developer Feedback
                          </span>
                        ) : isUnresolved ? (
                          <span className="rounded border border-[#FF735F]/40 bg-[#FF735F]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#FF735F]">
                            Failed Attempt
                          </span>
                        ) : (
                          <span className="rounded border border-white/[0.1] bg-[#111917] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#89958D]">
                            Retrieved Historical Info
                          </span>
                        )}
                        {mem.mentionedAt && (
                          <span className="font-mono text-[10px] text-[#5F6B64]">
                            {mem.mentionedAt.slice(0, 10)}
                          </span>
                        )}
                      </div>
                    </div>

                    {mem.relevanceReasons && mem.relevanceReasons.length > 0 && (
                      <p className="mb-1.5 font-mono text-[10px] text-[#72D9C5]">
                        Why selected: {mem.relevanceReasons.join(" · ")} · Source: Hindsight Bank
                      </p>
                    )}

                    <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#D0DBD3]">
                      {mem.text}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
