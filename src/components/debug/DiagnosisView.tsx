"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { CodePanel } from "@/components/ui/CodePanel";
import { SeverityBadge } from "@/components/ui/StatusBadges";
import type { DiagnosisResult } from "@/types/devrecall";

interface DiagnosisViewProps {
  diagnosis: DiagnosisResult;
  incidentId?: string;
  model?: string;
  compact?: boolean;
}

export function DiagnosisView({
  diagnosis,
  incidentId,
  model,
  compact = false,
}: DiagnosisViewProps) {
  const confidencePct = Math.round(
    Math.max(0, Math.min(1, diagnosis.confidence)) * 100
  );

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <section className="rounded border border-[#E0E2DC] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E0E2DC] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {incidentId && (
                <span className="rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2 py-0.5 font-mono text-[11px] font-medium text-[#20242A]">
                  {incidentId}
                </span>
              )}
              <SeverityBadge severity={diagnosis.severity} />
              {model && (
                <span className="font-mono text-[11px] text-[#777D85]">
                  model: {model}
                </span>
              )}
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-[#20242A]">
              {diagnosis.title}
            </h2>
          </div>

          <div className="min-w-[140px] rounded border border-[#E0E2DC] bg-[#FAFAF7] px-3 py-2">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              <span>AI Confidence</span>
              <span className="font-semibold text-[#20242A]">{confidencePct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E0E2DC]">
              <div
                className={`h-full transition-all ${
                  confidencePct >= 75
                    ? "bg-[#438B68]"
                    : confidencePct >= 50
                      ? "bg-[#547DAA]"
                      : "bg-[#D95D52]"
                }`}
                style={{ width: `${confidencePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Missing info alert */}
        {diagnosis.requiresMoreInformation && (
          <div className="mt-4 rounded border border-[#547DAA]/40 bg-[#547DAA]/5 p-3.5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#2D5078]">
              <HelpCircle className="h-4 w-4 shrink-0 text-[#547DAA]" />
              More Context Needed for Full Certainty
            </div>
            {diagnosis.additionalInformationNeeded.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#3C424A]">
                {diagnosis.additionalInformationNeeded.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 1. Error Summary & 2. Probable Root Cause */}
        <div className={`mt-4 grid gap-4 ${compact ? "grid-cols-1" : "md:grid-cols-2"}`}>
          <div className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#777D85]">
              1. Error Summary
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#20242A]">
              {diagnosis.summary}
            </p>
          </div>

          <div className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3.5">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#777D85]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#D95D52]" />
              2. Probable Root Cause
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#20242A]">
              {diagnosis.rootCause}
            </p>
          </div>
        </div>

        {/* Supporting Evidence */}
        {diagnosis.evidence.length > 0 && (
          <div className="mt-4">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#777D85]">
              <Layers className="h-3.5 w-3.5 text-[#547DAA]" />
              Supporting Evidence
            </p>
            <ul className="mt-2 space-y-1.5">
              {diagnosis.evidence.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-3 py-2 text-xs text-[#20242A]"
                >
                  <span className="mt-0.5 font-mono text-[10px] text-[#777D85]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Recommended Solutions */}
      <section className="rounded border border-[#E0E2DC] bg-white p-5">
        <div className="mb-3 flex items-center gap-2 border-b border-[#E0E2DC] pb-2.5">
          <Wrench className="h-4 w-4 text-[#438B68]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
            Recommended Solutions
          </h3>
        </div>

        <div className="space-y-4">
          {diagnosis.solutions.map((sol, idx) => (
            <div
              key={idx}
              className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-4"
            >
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#171A1F] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#C5F36B]">
                  OPTION {idx + 1}
                </span>
                <h4 className="text-sm font-semibold text-[#20242A]">
                  {sol.title}
                </h4>
              </div>

              <ol className="mt-2.5 space-y-1.5 pl-4 text-sm text-[#20242A] list-decimal">
                {sol.steps.map((step, stepIdx) => (
                  <li key={stepIdx} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>

              {sol.code && sol.code.trim().length > 0 && (
                <div className="mt-3">
                  <CodePanel code={sol.code} label={sol.title} />
                </div>
              )}

              <div className="mt-3 border-t border-[#E0E2DC] pt-2.5 text-xs leading-relaxed text-[#4A5058]">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                  Why this works:{" "}
                </span>
                {sol.explanation}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Prevention Recommendations */}
      {diagnosis.prevention.length > 0 && (
        <section className="rounded border border-[#E0E2DC] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#547DAA]" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              Prevention Recommendations
            </h3>
          </div>
          <ul className="space-y-1.5">
            {diagnosis.prevention.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-[#20242A]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#438B68]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
