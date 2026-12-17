"use client";

import React from "react";
import { Cpu, Database, GitCompare } from "lucide-react";
import { DiagnosisPanel } from "@/components/debug/DiagnosisPanel";
import type { DiagnosisResult, MemoryEvidencePayload } from "@/types/devrecall";

interface ComparisonViewProps {
  baselineDiagnosis: DiagnosisResult;
  memoryDiagnosis: DiagnosisResult;
  memoryEvidence: MemoryEvidencePayload;
  model: string;
}

export function ComparisonView({
  baselineDiagnosis,
  memoryDiagnosis,
  memoryEvidence,
  model,
}: ComparisonViewProps) {
  const hasMemories =
    memoryEvidence.status === "connected_with_matches" &&
    memoryEvidence.memories.length > 0;

  return (
    <section className="reflective-panel rounded-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[#0B1210] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-[#C5F36B]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
            Memory vs No-Memory Comparison
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#89958D]">
          {hasMemories
            ? `Memory-aware DevRecall conditioned on ${memoryEvidence.count} relevant Hindsight memories`
            : "No matching Hindsight memories found for this comparison"}
        </span>
      </div>

      {!hasMemories && (
        <div className="border-b border-white/[0.09] bg-[#19221F]/50 px-5 py-2.5 text-xs text-[#89958D]">
          Note: Hindsight returned 0 relevant memories for this error, so both runs
          operated on current incident context only. Seed demo memory or retain a
          prior incident to observe the memory delta.
        </div>
      )}

      {/* Structured Comparison Matrix */}
      <div className="overflow-x-auto border-b border-white/[0.09]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/[0.09] bg-[#080D0C] font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
            <tr>
              <th className="w-40 px-4 py-2.5">Dimension</th>
              <th className="px-4 py-2.5">Baseline AI (Stateless)</th>
              <th className="px-4 py-2.5 text-[#72D9C5]">
                Memory-Aware DevRecall (Hindsight)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.08]">
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#89958D]">
                Root Cause
              </td>
              <td className="px-4 py-2.5 text-[#89958D]">
                {baselineDiagnosis.rootCause}
              </td>
              <td className="px-4 py-2.5 text-[#F0F5F0]">
                {memoryDiagnosis.rootCause}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#89958D]">
                Suggested Fix
              </td>
              <td className="px-4 py-2.5 text-[#89958D]">
                {baselineDiagnosis.solutions[0]?.title || "—"}
              </td>
              <td className="px-4 py-2.5 font-medium text-[#C5F36B]">
                {memoryDiagnosis.solutions[0]?.title || "—"}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#89958D]">
                Historical Evidence
              </td>
              <td className="px-4 py-2.5 text-[#5F6B64]">
                None (no historical memory)
              </td>
              <td className="px-4 py-2.5 text-[#72D9C5]">
                {memoryDiagnosis.memoryInfluence}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#89958D]">
                Prevention Focus
              </td>
              <td className="px-4 py-2.5 text-[#89958D]">
                {baselineDiagnosis.prevention[0] || "—"}
              </td>
              <td className="px-4 py-2.5 text-[#F0F5F0]">
                {memoryDiagnosis.prevention[0] || "—"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 p-4 xl:grid-cols-2">
        <div className="space-y-2 rounded border border-white/[0.08] bg-[#080D0C] p-3">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2">
            <Cpu className="h-4 w-4 text-[#89958D]" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#89958D]">
              LEFT · Baseline AI
            </span>
          </div>
          <DiagnosisPanel diagnosis={baselineDiagnosis} model={model} compact />
        </div>

        <div className="space-y-2 rounded border border-[#72D9C5]/35 bg-[#080D0C] p-3">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
            <span className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
              <Database className="h-4 w-4 text-[#72D9C5]" />
              RIGHT · Memory-Aware DevRecall
            </span>
            <span className="rounded border border-[#C5F36B]/30 bg-[#C5F36B]/10 px-2 py-0.5 font-mono text-[10px] text-[#C5F36B]">
              {memoryEvidence.count} recalled
            </span>
          </div>
          <div className="rounded border border-[#72D9C5]/25 bg-[#72D9C5]/[0.06] p-2.5 text-xs text-[#F0F5F0]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#72D9C5]">
              Memory Influence:{" "}
            </span>
            {memoryDiagnosis.memoryInfluence}
          </div>
          <DiagnosisPanel
            diagnosis={memoryDiagnosis}
            model={model}
            memoryCount={memoryEvidence.count}
            compact
          />
        </div>
      </div>
    </section>
  );
}
