"use client";

import React from "react";
import { Cpu, Database, GitCompare } from "lucide-react";
import { DiagnosisView } from "@/components/debug/DiagnosisView";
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
    <section className="rounded border border-[#E0E2DC] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] bg-[#FAFAF7] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-[#20242A]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
            Side-by-Side Comparison: Baseline AI vs DevRecall AI (Hindsight)
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#777D85]">
          {hasMemories
            ? `Memory-aware answer conditioned on ${memoryEvidence.count} relevant Hindsight memories`
            : "No matching Hindsight memories found for this comparison"}
        </span>
      </div>

      {!hasMemories && (
        <div className="border-b border-[#E0E2DC] bg-[#FAFAF7] px-5 py-2.5 text-xs text-[#5A6068]">
          Note: Hindsight returned 0 relevant memories for this error, so both runs
          operated on current incident context only. Seed demo memory or retain a
          prior incident to observe the memory delta.
        </div>
      )}

      {/* Structured Comparison Matrix */}
      <div className="overflow-x-auto border-b border-[#E0E2DC]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E0E2DC] bg-[#FAFAF7] font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
            <tr>
              <th className="w-40 px-4 py-2.5">Dimension</th>
              <th className="px-4 py-2.5">A. Baseline AI (No Memory)</th>
              <th className="px-4 py-2.5 text-[#20242A]">
                B. DevRecall AI (With Hindsight)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E0E2DC]">
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#5A6068]">
                Root Cause
              </td>
              <td className="px-4 py-2.5 text-[#4A5058]">
                {baselineDiagnosis.rootCause}
              </td>
              <td className="px-4 py-2.5 text-[#20242A]">
                {memoryDiagnosis.rootCause}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#5A6068]">
                Primary Solution
              </td>
              <td className="px-4 py-2.5 text-[#4A5058]">
                {baselineDiagnosis.solutions[0]?.title || "—"}
              </td>
              <td className="px-4 py-2.5 font-medium text-[#20242A]">
                {memoryDiagnosis.solutions[0]?.title || "—"}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#5A6068]">
                Historical Context
              </td>
              <td className="px-4 py-2.5 text-[#777D85]">
                None (stateless diagnosis)
              </td>
              <td className="px-4 py-2.5 text-[#2F6E50]">
                {memoryDiagnosis.memoryInfluence}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#5A6068]">
                Prevention Focus
              </td>
              <td className="px-4 py-2.5 text-[#4A5058]">
                {baselineDiagnosis.prevention[0] || "—"}
              </td>
              <td className="px-4 py-2.5 text-[#20242A]">
                {memoryDiagnosis.prevention[0] || "—"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 p-4 xl:grid-cols-2">
        <div className="space-y-2 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3">
          <div className="flex items-center gap-2 border-b border-[#E0E2DC] pb-2">
            <Cpu className="h-4 w-4 text-[#777D85]" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#5A6068]">
              A. Baseline AI (No Memory)
            </span>
          </div>
          <DiagnosisView diagnosis={baselineDiagnosis} model={model} compact />
        </div>

        <div className="space-y-2 rounded border border-[#C5F36B] bg-[#FAFAF7] p-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#E0E2DC] pb-2">
            <span className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              <Database className="h-4 w-4 text-[#438B68]" />
              B. DevRecall AI (With Hindsight)
            </span>
            <span className="rounded bg-[#171A1F] px-2 py-0.5 font-mono text-[10px] text-[#C5F36B]">
              {memoryEvidence.count} recalled
            </span>
          </div>
          <div className="rounded border border-[#438B68]/25 bg-[#438B68]/5 p-2.5 text-xs text-[#20242A]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2F6E50]">
              Memory Influence:{" "}
            </span>
            {memoryDiagnosis.memoryInfluence}
          </div>
          <DiagnosisView diagnosis={memoryDiagnosis} model={model} compact />
        </div>
      </div>
    </section>
  );
}
