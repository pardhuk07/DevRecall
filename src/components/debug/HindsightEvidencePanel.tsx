"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  History,
  Sparkles,
  XCircle,
} from "lucide-react";
import { classifyHindsightMemory } from "@/lib/memory-utils";
import type { MemoryEvidencePayload } from "@/types/devrecall";

interface HindsightEvidencePanelProps {
  memoryEvidence: MemoryEvidencePayload;
  memoryInfluence: string;
  previousFailedApproachesWarning?: string;
}

export function HindsightEvidencePanel({
  memoryEvidence,
  memoryInfluence,
  previousFailedApproachesWarning,
}: HindsightEvidencePanelProps) {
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
    <section className="rounded border border-[#E0E2DC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] bg-[#171A1F] px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#C5F36B]" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-widest text-white">
            What DevRecall Remembered · Hindsight Memory
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasMatches ? (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#C5F36B]/40 bg-[#C5F36B]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#C5F36B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C5F36B]" />
              {memoryEvidence.count} Relevant{" "}
              {memoryEvidence.count === 1 ? "Memory" : "Memories"}
            </span>
          ) : isError ? (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#D95D52]/50 bg-[#D95D52]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#F29B93]">
              Retrieval Unavailable
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#343A46] bg-[#222730] px-2 py-0.5 font-mono text-[11px] text-[#9AA0A8]">
              0 Relevant Matches
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Recall query audit line */}
        <div className="rounded border border-[#E0E2DC] bg-[#FAFAF7] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              Hindsight Recall Query
            </p>
            {typeof memoryEvidence.filteredOutCount === "number" &&
              memoryEvidence.filteredOutCount > 0 && (
                <span className="font-mono text-[10px] text-[#777D85]">
                  {memoryEvidence.filteredOutCount} weakly related candidate(s) filtered out
                </span>
              )}
          </div>
          <p className="mt-0.5 font-mono text-xs text-[#20242A] break-words">
            {memoryEvidence.query}
          </p>
        </div>

        {/* Status-specific body */}
        {isError ? (
          <div className="flex items-start gap-2.5 rounded border border-[#D95D52]/35 bg-[#D95D52]/5 p-3 text-sm text-[#8F2D24]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D52]" />
            <div>
              <p className="font-medium">
                Memory retrieval failed — diagnosis ran without Hindsight history.
              </p>
              <p className="mt-0.5 text-xs text-[#777D85]">
                {memoryEvidence.errorMessage ||
                  "Check Hindsight configuration on the Settings page."}
              </p>
            </div>
          </div>
        ) : !hasMatches ? (
          <div className="flex items-start gap-2.5 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3.5 text-sm text-[#4A5058]">
            <History className="mt-0.5 h-4 w-4 shrink-0 text-[#777D85]" />
            <p>
              No relevant historical debugging experience found. This is a fresh
              investigation.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Previous Unsuccessful Approach Warning (Feature 5) */}
            {hasUnresolvedWarning && (
              <div className="rounded border border-[#D95D52]/40 bg-[#D95D52]/5 p-3.5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B33D33]">
                  <AlertTriangle className="h-4 w-4 text-[#D95D52]" />
                  Previous Unsuccessful Approach Detected
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#20242A]">
                  {previousFailedApproachesWarning?.trim() ||
                    summary?.unsuccessfulApproaches.join(" · ")}
                </p>
              </div>
            )}

            {/* Structured Summary: What DevRecall Remembered */}
            {summary && (
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                    Previous Root Causes
                  </p>
                  {summary.previousRootCauses.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#20242A]">
                      {summary.previousRootCauses.map((rc, i) => (
                        <li key={i}>• {rc}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#777D85]">
                      See recalled context below
                    </p>
                  )}
                </div>

                <div className="rounded border border-[#438B68]/30 bg-[#438B68]/5 p-3">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2F6E50]">
                    <CheckCircle2 className="h-3 w-3" />
                    Previous Successful Fixes
                  </p>
                  {summary.successfulApproaches.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#20242A]">
                      {summary.successfulApproaches.map((fix, i) => (
                        <li key={i}>• {fix}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#777D85]">
                      No confirmed fixes in retrieved set
                    </p>
                  )}
                </div>

                <div className="rounded border border-[#D95D52]/30 bg-[#D95D52]/5 p-3">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B33D33]">
                    <XCircle className="h-3 w-3" />
                    Previous Unsuccessful Attempts
                  </p>
                  {summary.unsuccessfulApproaches.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-xs text-[#20242A]">
                      {summary.unsuccessfulApproaches.map((fail, i) => (
                        <li key={i}>• {fail}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#777D85]">
                      None recorded for this error
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="rounded border border-[#438B68]/30 bg-[#438B68]/5 p-3">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#2F6E50]">
                <Sparkles className="h-3.5 w-3.5" />
                How Historical Evidence Influenced This Diagnosis
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[#20242A]">
                {memoryInfluence}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#777D85]">
                Retrieved Debugging Experiences & Relevance Evaluation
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

                return (
                  <div
                    key={mem.id || idx}
                    className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-[#20242A]">
                          Memory #{idx + 1}
                        </span>
                        {relevanceLabel && (
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                              mem.relevance === "highly_relevant"
                                ? "border-[#171A1F] bg-[#171A1F] text-[#C5F36B]"
                                : "border-[#547DAA]/35 bg-[#547DAA]/10 text-[#2D5078]"
                            }`}
                          >
                            {relevanceLabel}
                          </span>
                        )}
                        {mem.type && (
                          <span className="rounded border border-[#E0E2DC] bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#777D85]">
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
                            Confirmed Resolved
                          </span>
                        )}
                        {isUnresolved && (
                          <span className="rounded border border-[#D95D52]/35 bg-[#D95D52]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#B33D33]">
                            Prior Attempt Failed
                          </span>
                        )}
                        {mem.mentionedAt && (
                          <span className="font-mono text-[10px] text-[#777D85]">
                            {mem.mentionedAt.slice(0, 10)}
                          </span>
                        )}
                      </div>
                    </div>

                    {mem.relevanceReasons && mem.relevanceReasons.length > 0 && (
                      <p className="mb-1.5 font-mono text-[10px] text-[#547DAA]">
                        Why selected: {mem.relevanceReasons.join(" · ")}
                      </p>
                    )}

                    <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#2F353E]">
                      {mem.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
