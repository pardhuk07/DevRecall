"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Microscope,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { CodePanel } from "@/components/ui/CodePanel";
import { SeverityBadge } from "@/components/ui/StatusBadges";
import type { DiagnosisResult, EvidenceOrigin } from "@/types/devrecall";

interface DiagnosisPanelProps {
  diagnosis: DiagnosisResult;
  incidentId?: string;
  model?: string;
  memoryCount?: number;
  compact?: boolean;
}

function OriginBadge({ origin }: { origin: EvidenceOrigin }) {
  if (origin === "observed_fact") {
    return (
      <span className="rounded border border-white/[0.14] bg-[#19221F] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#F0F5F0]">
        Observed Error Fact
      </span>
    );
  }
  if (origin === "historical_observation") {
    return (
      <span className="rounded border border-[#72D9C5]/35 bg-[#72D9C5]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#72D9C5]">
        Historical Observation
      </span>
    );
  }
  return (
    <span className="rounded border border-[#EAB76C]/35 bg-[#EAB76C]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#EAB76C]">
      AI Hypothesis
    </span>
  );
}

export function DiagnosisPanel({
  diagnosis,
  incidentId,
  model,
  memoryCount,
  compact = false,
}: DiagnosisPanelProps) {
  const shouldReduceMotion = useReducedMotion();
  const confidencePct = Math.round(
    Math.max(0, Math.min(1, diagnosis.confidence)) * 100
  );

  const primarySolution = diagnosis.solutions[0];
  const secondarySolutions = diagnosis.solutions.slice(1);

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="reflective-panel divide-y divide-white/[0.09] rounded-md"
    >
      {/* Header + Confidence Assessment */}
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {incidentId && (
              <span className="rounded border border-white/[0.12] bg-[#080D0C] px-2 py-0.5 font-mono text-[11px] font-medium text-[#C5F36B]">
                {incidentId}
              </span>
            )}
            <SeverityBadge severity={diagnosis.severity} />
            {model && (
              <span className="font-mono text-[11px] text-[#89958D]">
                model: {model}
              </span>
            )}
          </div>
          <h2 className="type-section-title text-lg text-[#F0F5F0]">
            {diagnosis.title}
          </h2>
        </div>

        <div
          title="Heuristic AI estimate, not a statistically calibrated probability"
          className="min-w-[195px] rounded border border-white/[0.09] bg-[#080D0C] px-3 py-2"
        >
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
            <span>Confidence Assessment</span>
            <span className="font-semibold text-[#F0F5F0]">
              {confidencePct}% (est.)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#19221F]">
            <div
              className={`h-full transition-all ${
                confidencePct >= 75
                  ? "bg-[#C5F36B]"
                  : confidencePct >= 50
                    ? "bg-[#72D9C5]"
                    : "bg-[#FF735F]"
              }`}
              style={{ width: `${confidencePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Missing info notice if uncertain */}
      {diagnosis.requiresMoreInformation && (
        <div className="bg-[#EAB76C]/[0.06] px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-[#EAB76C]">
            <HelpCircle className="h-4 w-4 shrink-0" />
            More Context Needed for Full Certainty
          </div>
          {diagnosis.additionalInformationNeeded.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#F0F5F0]">
              {diagnosis.additionalInformationNeeded.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Primary Visual Focus: Recommended Solution & Step-by-Step Fix */}
      {primarySolution && (
        <div className="border-l-2 border-l-[#C5F36B] bg-[#C5F36B]/[0.03] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#C5F36B]" />
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C5F36B]">
                Recommended Solution & Step-by-Step Fix
              </p>
            </div>
            <span className="rounded border border-[#C5F36B]/35 bg-[#C5F36B]/10 px-2 py-0.5 font-mono text-[10px] text-[#C5F36B]">
              PRIMARY ACTION
            </span>
          </div>

          <h3 className="font-display text-base font-semibold text-[#F0F5F0]">
            {primarySolution.title}
          </h3>

          <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-sm text-[#F0F5F0]">
            {primarySolution.steps.map((step, stepIdx) => (
              <li key={stepIdx} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ol>

          {primarySolution.code && primarySolution.code.trim().length > 0 && (
            <div className="mt-3.5">
              <CodePanel
                code={primarySolution.code}
                label={primarySolution.title}
              />
            </div>
          )}

          <div className="mt-3.5 rounded border border-white/[0.08] bg-[#080D0C] p-3 text-xs leading-relaxed text-[#D0DBD3]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#72D9C5]">
              Why This Fix Should Work:{" "}
            </span>
            {primarySolution.explanation}
          </div>

          {secondarySolutions.length > 0 && (
            <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                Alternative Approaches
              </p>
              {secondarySolutions.map((sol, idx) => (
                <div
                  key={idx}
                  className="rounded border border-white/[0.08] bg-[#080D0C] p-3.5"
                >
                  <h4 className="text-sm font-semibold text-[#F0F5F0]">
                    Option {idx + 2}: {sol.title}
                  </h4>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-[#D0DBD3]">
                    {sol.steps.map((s, si) => (
                      <li key={si}>{s}</li>
                    ))}
                  </ol>
                  {sol.code && sol.code.trim().length > 0 && (
                    <div className="mt-2.5">
                      <CodePanel code={sol.code} label={sol.title} />
                    </div>
                  )}
                  <p className="mt-2 text-[11px] text-[#89958D]">
                    <span className="font-semibold text-[#F0F5F0]">Why: </span>
                    {sol.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Executive Summary */}
      <div className="p-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#72D9C5]">
          Executive Summary
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#F0F5F0]">
          {diagnosis.summary}
        </p>

        {diagnosis.evidence.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {diagnosis.evidence.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded border border-white/[0.07] bg-[#080D0C] px-3 py-2 text-xs text-[#D0DBD3]"
              >
                <span className="mt-0.5 font-mono text-[10px] text-[#5F6B64]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Likely Root Cause + Root Cause Evidence Engine */}
      <div className="p-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF735F]">
          Likely Root Cause
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#F0F5F0]">
          {diagnosis.rootCause}
        </p>

        {diagnosis.potentialCauses && diagnosis.potentialCauses.length > 0 && (
          <div className="mt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#89958D]">
                <Microscope className="h-3.5 w-3.5 text-[#72D9C5]" />
                Candidate Causes (Observed Facts vs. Historical Info vs. AI Hypotheses)
              </span>
            </div>

            {diagnosis.potentialCauses.map((pc, idx) => (
              <div
                key={idx}
                className="rounded border border-white/[0.08] bg-[#080D0C] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#89958D]">
                      #{idx + 1}
                    </span>
                    <h4 className="text-sm font-medium text-[#F0F5F0]">
                      {pc.cause}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <OriginBadge origin={pc.origin} />
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                        pc.likelihood === "high"
                          ? "border-[#FF735F]/35 bg-[#FF735F]/10 text-[#FF735F]"
                          : pc.likelihood === "medium"
                            ? "border-[#72D9C5]/35 bg-[#72D9C5]/10 text-[#72D9C5]"
                            : "border-white/[0.1] bg-[#19221F] text-[#89958D]"
                      }`}
                    >
                      {pc.likelihood} likelihood (est.)
                    </span>
                  </div>
                </div>

                <div
                  className={`mt-2.5 grid gap-3 text-xs ${
                    compact ? "grid-cols-1" : "md:grid-cols-3"
                  }`}
                >
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
                      Supporting Evidence
                    </p>
                    {pc.supportingEvidence.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#D0DBD3]">
                        {pc.supportingEvidence.map((ev, i) => (
                          <li key={i}>• {ev}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#5F6B64]">None directly observed</p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
                      Historical Incidents
                    </p>
                    {pc.historicalMatches.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#72D9C5]">
                        {pc.historicalMatches.map((hm, i) => (
                          <li key={i}>• {hm}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#5F6B64]">No matching history</p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#5F6B64]">
                      Verification Steps
                    </p>
                    {pc.verificationSteps.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-[#D0DBD3]">
                        {pc.verificationSteps.map((vs, i) => (
                          <li key={i}>• {vs}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[#5F6B64]">Inspect runtime logs</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Historical Evidence Summary + Previously Failed Approaches */}
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#72D9C5]">
            Historical Evidence
          </p>
          {typeof memoryCount === "number" && (
            <span className="font-mono text-[10px] text-[#89958D]">
              {memoryCount} memory match(es) referenced
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed text-[#D0DBD3]">
          {diagnosis.memoryInfluence}
        </p>

        {diagnosis.previousFailedApproachesWarning &&
          diagnosis.previousFailedApproachesWarning.trim().length > 0 && (
            <div className="rounded border border-[#FF735F]/35 bg-[#FF735F]/10 p-3 text-xs text-[#FF998A]">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF735F]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Previously Failed Approaches
              </p>
              <p className="mt-1 leading-relaxed text-[#F0F5F0]">
                {diagnosis.previousFailedApproachesWarning}
              </p>
            </div>
          )}
      </div>

      {/* Prevention Recommendations */}
      <div className="p-5">
        <div className="mb-2.5 flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-[#72D9C5]" />
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#72D9C5]">
            Prevention Recommendations
          </p>
        </div>
        {diagnosis.prevention.length > 0 ? (
          <ul className="space-y-1.5">
            {diagnosis.prevention.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-[#D0DBD3]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C5F36B]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[#89958D]">
            Verify environment configuration in CI before deployment.
          </p>
        )}
      </div>
    </motion.div>
  );
}
