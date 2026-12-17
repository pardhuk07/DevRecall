"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Layers,
  Microscope,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { CodePanel } from "@/components/ui/CodePanel";
import { SeverityBadge } from "@/components/ui/StatusBadges";
import type { DiagnosisResult, EvidenceOrigin } from "@/types/devrecall";

interface DiagnosisViewProps {
  diagnosis: DiagnosisResult;
  incidentId?: string;
  model?: string;
  compact?: boolean;
}

function OriginBadge({ origin }: { origin: EvidenceOrigin }) {
  if (origin === "observed_fact") {
    return (
      <span className="rounded border border-[#20242A]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#20242A]">
        Current Error Fact
      </span>
    );
  }
  if (origin === "historical_observation") {
    return (
      <span className="rounded border border-[#438B68]/35 bg-[#438B68]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#2F6E50]">
        Historical Observation
      </span>
    );
  }
  return (
    <span className="rounded border border-[#547DAA]/35 bg-[#547DAA]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#2D5078]">
      AI Hypothesis
    </span>
  );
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

          <div
            title="Heuristic AI estimate, not a statistically calibrated probability"
            className="min-w-[165px] rounded border border-[#E0E2DC] bg-[#FAFAF7] px-3 py-2"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
              <span>AI Confidence (Est.)</span>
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

        {/* Error Summary & Primary Root Cause */}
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
              Supporting Evidence From Current Error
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

      {/* Root Cause Evidence Engine (Potential Causes Breakdown) */}
      {diagnosis.potentialCauses && diagnosis.potentialCauses.length > 0 && (
        <section className="rounded border border-[#E0E2DC] bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E0E2DC] pb-2.5">
            <div className="flex items-center gap-2">
              <Microscope className="h-4 w-4 text-[#547DAA]" />
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Root Cause Evidence Engine
              </h3>
            </div>
            <span className="font-mono text-[10px] text-[#777D85]">
              Facts vs. Historical Observations vs. AI Hypotheses
            </span>
          </div>

          <div className="space-y-3">
            {diagnosis.potentialCauses.map((pc, idx) => (
              <div
                key={idx}
                className="rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#20242A]">
                      #{idx + 1}
                    </span>
                    <h4 className="text-sm font-semibold text-[#20242A]">
                      {pc.cause}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <OriginBadge origin={pc.origin} />
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                        pc.likelihood === "high"
                          ? "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#B33D33]"
                          : pc.likelihood === "medium"
                            ? "border-[#547DAA]/35 bg-[#547DAA]/10 text-[#2D5078]"
                            : "border-[#E0E2DC] bg-white text-[#5A6068]"
                      }`}
                    >
                      {pc.likelihood} likelihood (est.)
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 grid gap-3 md:grid-cols-3 text-xs">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                      Supporting Evidence
                    </p>
                    {pc.supportingEvidence.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#20242A]">
                        {pc.supportingEvidence.map((ev, i) => (
                          <li key={i}>• {ev}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#777D85]">None directly observed</p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                      Historical Incidents
                    </p>
                    {pc.historicalMatches.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#2F6E50]">
                        {pc.historicalMatches.map((hm, i) => (
                          <li key={i}>• {hm}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#777D85]">No matching history</p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#777D85]">
                      Verification Steps
                    </p>
                    {pc.verificationSteps.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#20242A]">
                        {pc.verificationSteps.map((vs, i) => (
                          <li key={i}>• {vs}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#777D85]">Inspect runtime logs</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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

              <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-sm text-[#20242A]">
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
