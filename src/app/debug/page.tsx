"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ClipboardPaste,
  Eraser,
  GitCompare,
  Loader2,
  ShieldAlert,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ComparisonView } from "@/components/debug/ComparisonView";
import { DiagnosisPanel } from "@/components/debug/DiagnosisPanel";
import { FeedbackPanel } from "@/components/debug/FeedbackPanel";
import { InvestigationTimeline } from "@/components/debug/InvestigationTimeline";
import { MemoryEvidence } from "@/components/debug/MemoryEvidence";
import { GlassFracture } from "@/components/effects/GlassFracture";
import { PondRipple } from "@/components/effects/PondRipple";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { useIncidents } from "@/hooks/useIncidents";
import {
  MAX_CODE_LENGTH,
  MAX_CONTEXT_LENGTH,
  MAX_ERROR_LENGTH,
} from "@/lib/validation";
import {
  ENVIRONMENTS,
  FRAMEWORKS,
  PROGRAMMING_LANGUAGES,
  type DebugAnalysisResponse,
  type IncidentRecord,
} from "@/types/devrecall";

const PROGRESS_STAGES = [
  "Reading error logs",
  "Searching Hindsight memory",
  "Analysing root cause",
  "Reconstructing diagnosis",
];

const PRISMA_SAMPLE = {
  language: "TypeScript",
  framework: "Next.js",
  environment: "Development",
  errorMessage: `PrismaClientInitializationError: Can't reach database server at \`db.prod-internal.local:5432\`

Please make sure your database server is running at \`db.prod-internal.local:5432\`.
    at r (/app/node_modules/@prisma/client/runtime/library.js:112:2493)
    at async GET (/app/src/app/api/orders/route.ts:18:19)`,
  codeSnippet: `// src/lib/prisma.ts
import { PrismaClient } from "@prisma/client";
export const prisma = new PrismaClient();`,
  context:
    "Happens right after pulling latest changes and running next dev locally with a copied .env file.",
};

function ForensicLabContent() {
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const { upsertIncident, mergeDemoIncidents } = useIncidents();

  const [errorMessage, setErrorMessage] = useState("");
  const [language, setLanguage] = useState<string>("TypeScript");
  const [framework, setFramework] = useState<string>("Next.js");
  const [environment, setEnvironment] = useState<string>("Local");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [context, setContext] = useState("");
  const [compareWithBaseline, setCompareWithBaseline] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [fractureActive, setFractureActive] = useState(false);
  const [fractureKey, setFractureKey] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<DebugAnalysisResponse | null>(null);
  const [activeIncident, setActiveIncident] = useState<IncidentRecord | null>(
    null
  );
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);

  const lineNumbers = useMemo(() => {
    const count = Math.max(8, errorMessage.split(/\r?\n/).length);
    return Array.from({ length: Math.min(count, 200) }, (_, i) => i + 1);
  }, [errorMessage]);

  useEffect(() => {
    if (searchParams.get("sample") === "prisma") {
      setLanguage(PRISMA_SAMPLE.language);
      setFramework(PRISMA_SAMPLE.framework);
      setEnvironment(PRISMA_SAMPLE.environment);
      setErrorMessage(PRISMA_SAMPLE.errorMessage);
      setCodeSnippet(PRISMA_SAMPLE.codeSnippet);
      setContext(PRISMA_SAMPLE.context);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!loading) {
      setLoadingStageIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingStageIndex((prev) =>
        prev < PROGRESS_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 900);
    return () => clearInterval(interval);
  }, [loading]);

  const triggerGlassFracture = () => {
    setFractureKey((k) => k + 1);
    setFractureActive(true);
    setTimeout(() => {
      setFractureActive(false);
    }, 820);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setErrorMessage(text.slice(0, MAX_ERROR_LENGTH));
        setValidationError(null);
      }
    } catch {
      setValidationError(
        "Clipboard read permission denied. Paste directly into the console."
      );
    }
  };

  const handleClear = () => {
    setErrorMessage("");
    setCodeSnippet("");
    setContext("");
    setValidationError(null);
    setApiError(null);
  };

  const handleSeedDemo = async () => {
    if (seedingDemo) return;
    setSeedingDemo(true);
    setSeedNotice(null);
    setApiError(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memories.");
      }
      if (Array.isArray(data.incidents)) {
        await mergeDemoIncidents(data.incidents);
      }
      setLanguage(PRISMA_SAMPLE.language);
      setFramework(PRISMA_SAMPLE.framework);
      setEnvironment(PRISMA_SAMPLE.environment);
      setErrorMessage(PRISMA_SAMPLE.errorMessage);
      setCodeSnippet(PRISMA_SAMPLE.codeSnippet);
      setContext(PRISMA_SAMPLE.context);
      setCompareWithBaseline(true);
      setSeedNotice(
        "Demo memories seeded into Hindsight and follow-up Prisma error loaded. Click Investigate → to trigger recall and comparison."
      );
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to seed demo memory."
      );
    } finally {
      setSeedingDemo(false);
    }
  };

  const runAnalysis = async (e?: React.FormEvent, forceCompare?: boolean) => {
    if (e) e.preventDefault();
    setValidationError(null);
    setApiError(null);

    const trimmed = errorMessage.trim();
    if (trimmed.length < 5) {
      setValidationError(
        "Please paste an error message or stack trace (minimum 5 characters)."
      );
      return;
    }
    if (errorMessage.length > MAX_ERROR_LENGTH) {
      setValidationError(
        `Error trace exceeds ${MAX_ERROR_LENGTH.toLocaleString()} characters.`
      );
      return;
    }

    // Non-blocking signature glass fracture impact on console
    triggerGlassFracture();
    setLoading(true);
    setLoadingStageIndex(0);
    const submittedAt = new Date().toISOString();

    try {
      const useCompare = forceCompare ?? compareWithBaseline;
      const res = await fetch("/api/debug", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          errorMessage,
          language,
          framework,
          environment,
          codeSnippet: codeSnippet.trim() ? codeSnippet : undefined,
          context: context.trim() ? context : undefined,
          compareWithBaseline: useCompare,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Analysis failed with HTTP ${res.status}`);
      }

      const analysis = data as DebugAnalysisResponse;
      const displayedAt = new Date().toISOString();
      const fullTimeline = [
        {
          id: "evt-submitted",
          event: "Error submitted by developer",
          timestamp: submittedAt,
          status: "completed" as const,
        },
        ...(analysis.timeline ?? []),
        {
          id: "evt-displayed",
          event: "Diagnosis & memory evidence displayed",
          timestamp: displayedAt,
          status: "completed" as const,
        },
      ];
      analysis.timeline = fullTimeline;
      setResult(analysis);

      const now = analysis.analyzedAt || displayedAt;
      const record: IncidentRecord = {
        id: analysis.incidentId,
        title: analysis.diagnosis.title,
        errorMessage,
        codeSnippet: codeSnippet.trim() || undefined,
        context: context.trim() || undefined,
        language,
        framework,
        environment,
        severity: analysis.diagnosis.severity,
        status: "open",
        diagnosis: analysis.diagnosis,
        memoryEvidence: analysis.memoryEvidence,
        timeline: fullTimeline,
        createdAt: now,
        updatedAt: now,
      };

      await upsertIncident(record);
      setActiveIncident(record);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Network or server error while analyzing the incident."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFeedbackSaved = (updated: IncidentRecord) => {
    void upsertIncident(updated);
    setActiveIncident(updated);
  };

  return (
    <AppShell
      eyebrow="FORENSIC LAB"
      title="Incident Investigation Workbench"
      subtitle="Submit an error trace in the Investigation Console. Hindsight recalls prior incidents before Groq reconstructs the root cause."
      actions={
        <button
          type="button"
          disabled={seedingDemo || loading}
          onClick={() => void handleSeedDemo()}
          className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#111917] px-3 py-2 font-mono text-xs font-medium text-[#F0F5F0] transition hover:border-[#72D9C5]/50 hover:text-[#72D9C5] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#72D9C5]" />
          {seedingDemo ? "Seeding..." : "Load Demo Memory + Sample"}
        </button>
      }
    >
      <div className="space-y-5">
        {/* Security Notice */}
        <div className="flex items-start gap-2.5 rounded border border-white/[0.09] bg-[#111917] px-4 py-2.5 text-xs text-[#89958D]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#72D9C5]" />
          <span>
            <strong className="font-semibold text-[#F0F5F0]">
              Security Safeguard:
            </strong>{" "}
            Do not paste <code className="font-mono text-[#72D9C5]">.env</code>{" "}
            files, passwords, or API tokens. Submitted logs are automatically scrubbed
            for credentials before Groq inference or Hindsight retention.
          </span>
        </div>

        {seedNotice && (
          <div className="rounded border border-[#72D9C5]/35 bg-[#72D9C5]/10 px-4 py-2.5 text-sm text-[#72D9C5]">
            {seedNotice}
          </div>
        )}

        {/* Two-Region Forensic Lab Layout */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT: Investigation Console */}
          <motion.section
            animate={
              fractureActive && !shouldReduceMotion
                ? { scale: [1, 0.992, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.22 }}
            className="reflective-panel relative overflow-hidden rounded-md lg:col-span-5"
          >
            <GlassFracture active={fractureActive} impactKey={fractureKey} />

            <div className="flex items-center justify-between border-b border-white/[0.09] bg-[#0B1210] px-4 py-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[#FF735F]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#F0F5F0]">
                  Investigation Console
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[#5F6B64]">
                INPUT · UNTRUSTED LOGS
              </span>
            </div>

            <form
              onSubmit={(e) => void runAnalysis(e)}
              className="space-y-4 p-4"
            >
              {/* Stack Metadata Selectors */}
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="lang-select"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#89958D]"
                  >
                    Language
                  </label>
                  <select
                    id="lang-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-xs text-[#F0F5F0] focus:border-[#C5F36B] focus:outline-none"
                  >
                    {PROGRAMMING_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fw-select"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#89958D]"
                  >
                    Framework
                  </label>
                  <select
                    id="fw-select"
                    value={framework}
                    onChange={(e) => setFramework(e.target.value)}
                    className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-xs text-[#F0F5F0] focus:border-[#C5F36B] focus:outline-none"
                  >
                    {FRAMEWORKS.map((fw) => (
                      <option key={fw} value={fw}>
                        {fw}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="env-select"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#89958D]"
                  >
                    Environment
                  </label>
                  <select
                    id="env-select"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="w-full rounded border border-white/[0.1] bg-[#080D0C] px-2.5 py-1.5 text-xs text-[#F0F5F0] focus:border-[#C5F36B] focus:outline-none"
                  >
                    {ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {env}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Refined Code-Editor Error Input with Line-Number Gutter */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="error-input"
                    className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F0F5F0]"
                  >
                    Error / Stack Trace <span className="text-[#FF735F]">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-[#5F6B64]">
                      {errorMessage.length.toLocaleString()} /{" "}
                      {MAX_ERROR_LENGTH.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handlePaste()}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#19221F] px-2 py-0.5 font-mono text-[10px] text-[#F0F5F0] hover:border-[#72D9C5]/50"
                    >
                      <ClipboardPaste className="h-3 w-3" />
                      Paste
                    </button>
                    <button
                      type="button"
                      onClick={handleClear}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-[#19221F] px-2 py-0.5 font-mono text-[10px] text-[#89958D] hover:text-[#F0F5F0]"
                    >
                      <Eraser className="h-3 w-3" />
                      Clear
                    </button>
                  </div>
                </div>

                <div className="flex overflow-hidden rounded border border-white/[0.12] bg-[#080D0C] focus-within:border-[#C5F36B]">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-white/[0.07] bg-[#0B1210] px-2.5 py-3 text-right font-mono text-[11px] leading-[1.625] text-[#5F6B64]"
                  >
                    {lineNumbers.slice(0, 12).map((n) => (
                      <div key={n}>{n}</div>
                    ))}
                  </div>
                  <textarea
                    id="error-input"
                    rows={9}
                    maxLength={MAX_ERROR_LENGTH}
                    value={errorMessage}
                    onChange={(e) => {
                      setErrorMessage(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Paste stack trace, exception, or runtime error log..."
                    className="w-full resize-y bg-transparent p-3 font-mono text-xs leading-[1.625] text-[#F0F5F0] placeholder:text-[#5F6B64] focus:outline-none"
                  />
                </div>
              </div>

              {/* Relevant Code */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="code-input"
                    className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]"
                  >
                    Relevant Code Snippet (Optional)
                  </label>
                  <span className="font-mono text-[10px] text-[#5F6B64]">
                    {codeSnippet.length}/{MAX_CODE_LENGTH}
                  </span>
                </div>
                <textarea
                  id="code-input"
                  rows={4}
                  maxLength={MAX_CODE_LENGTH}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Optional offending function, schema, or config..."
                  className="w-full rounded border border-white/[0.1] bg-[#080D0C] p-3 font-mono text-xs text-[#F0F5F0] placeholder:text-[#5F6B64] focus:border-[#72D9C5] focus:outline-none"
                />
              </div>

              {/* Additional Context */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="context-input"
                    className="font-mono text-[10px] uppercase tracking-wider text-[#89958D]"
                  >
                    Additional Context (Optional)
                  </label>
                  <span className="font-mono text-[10px] text-[#5F6B64]">
                    {context.length}/{MAX_CONTEXT_LENGTH}
                  </span>
                </div>
                <textarea
                  id="context-input"
                  rows={3}
                  maxLength={MAX_CONTEXT_LENGTH}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="Recent deploys, container setup, or steps already tried..."
                  className="w-full rounded border border-white/[0.1] bg-[#080D0C] p-3 text-xs text-[#F0F5F0] placeholder:text-[#5F6B64] focus:border-[#72D9C5] focus:outline-none"
                />
              </div>

              {validationError && (
                <div className="flex items-center gap-2 rounded border border-[#FF735F]/40 bg-[#FF735F]/10 px-3 py-2 text-xs text-[#FF998A]">
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#FF735F]" />
                  <span>{validationError}</span>
                </div>
              )}

              {/* Comparison Toggle + Investigate CTA */}
              <div className="space-y-3 border-t border-white/[0.09] pt-3.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#89958D]">
                  <input
                    type="checkbox"
                    checked={compareWithBaseline}
                    onChange={(e) => setCompareWithBaseline(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#C5F36B]"
                  />
                  <GitCompare className="h-3.5 w-3.5 text-[#72D9C5]" />
                  <span>
                    Compare Baseline AI vs Memory-Aware DevRecall (2x calls)
                  </span>
                </label>

                <MagneticButton
                  type="submit"
                  disabled={loading}
                  className="font-display flex w-full items-center justify-center gap-2 rounded bg-[#C5F36B] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#080D0C] transition hover:bg-[#b8ea56] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Investigating...
                    </>
                  ) : (
                    <>
                      Investigate
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </MagneticButton>
              </div>
            </form>
          </motion.section>

          {/* RIGHT: Intelligence and Diagnosis */}
          <section className="space-y-5 lg:col-span-7">
            {/* Idle State */}
            {!loading && !result && !apiError && (
              <div className="reflective-panel rounded-md p-6">
                <PondRipple
                  mode="idle"
                  label="AWAITING INVESTIGATION"
                />
                <div className="mt-5 grid gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded border border-white/[0.08] bg-[#080D0C] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF735F]">
                      1. Glass Fracture
                    </p>
                    <p className="mt-1 text-[#89958D]">
                      Incident trace triggers input validation and secret redaction.
                    </p>
                  </div>
                  <div className="rounded border border-white/[0.08] bg-[#080D0C] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#72D9C5]">
                      2. Pond Ripple
                    </p>
                    <p className="mt-1 text-[#89958D]">
                      Hindsight searches persistent memory and scores relevance.
                    </p>
                  </div>
                  <div className="rounded border border-white/[0.08] bg-[#080D0C] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#C5F36B]">
                      3. Reconstruction
                    </p>
                    <p className="mt-1 text-[#89958D]">
                      Groq synthesizes root cause, fixes, and timeline evidence.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Loading State — Pond Ripple Recall */}
            {loading && (
              <div className="reflective-panel space-y-4 rounded-md p-5">
                <PondRipple
                  mode="recall"
                  label="HINDSIGHT RECALL & ROOT-CAUSE ANALYSIS"
                />
                <div className="grid gap-2 sm:grid-cols-4">
                  {PROGRESS_STAGES.map((stage, idx) => {
                    const active = idx === loadingStageIndex;
                    const passed = idx < loadingStageIndex;
                    return (
                      <div
                        key={stage}
                        className={`rounded border px-3 py-2 font-mono text-[11px] ${
                          active
                            ? "border-[#72D9C5]/60 bg-[#19221F] text-[#72D9C5]"
                            : passed
                              ? "border-[#C5F36B]/40 bg-[#111917] text-[#C5F36B]"
                              : "border-white/[0.07] bg-[#080D0C] text-[#5F6B64]"
                        }`}
                      >
                        {idx + 1}. {stage}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* API Error State */}
            {apiError && !loading && (
              <div className="flex items-start gap-2.5 rounded-md border border-[#FF735F]/45 bg-[#FF735F]/10 p-4 text-sm text-[#FF998A]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF735F]" />
                <div>
                  <p className="font-semibold text-[#F0F5F0]">
                    Investigation Failed
                  </p>
                  <p className="mt-0.5 text-xs">{apiError}</p>
                </div>
              </div>
            )}

            {/* Result Stack */}
            {result && activeIncident && !loading && (
              <div className="space-y-5">
                {result.redaction.redactionCount > 0 && (
                  <div className="rounded border border-[#72D9C5]/35 bg-[#72D9C5]/10 px-4 py-2.5 font-mono text-xs text-[#72D9C5]">
                    Auto-redacted {result.redaction.redactionCount} sensitive
                    credential{result.redaction.redactionCount === 1 ? "" : "s"}{" "}
                    ({result.redaction.categories.join(", ")}) before LLM &
                    memory calls.
                  </div>
                )}

                <MemoryEvidence
                  memoryEvidence={result.memoryEvidence}
                  memoryInfluence={result.diagnosis.memoryInfluence}
                  previousFailedApproachesWarning={
                    result.diagnosis.previousFailedApproachesWarning
                  }
                />

                <DiagnosisPanel
                  diagnosis={result.diagnosis}
                  incidentId={result.incidentId}
                  model={result.model}
                  memoryCount={result.memoryEvidence.count}
                />

                <InvestigationTimeline
                  incidentId={activeIncident.id}
                  events={activeIncident.timeline ?? result.timeline ?? []}
                />

                {!result.baselineComparison && (
                  <div className="reflective-panel flex flex-wrap items-center justify-between gap-3 rounded-md px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-[#F0F5F0]">
                        Compare Memory-Aware vs Baseline AI
                      </p>
                      <p className="text-xs text-[#89958D]">
                        Run a stateless diagnosis on demand to inspect how Hindsight memory changed the recommendation.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runAnalysis(undefined, true)}
                      className="inline-flex items-center gap-1.5 rounded border border-white/[0.14] bg-[#19221F] px-3.5 py-2 font-mono text-xs font-semibold text-[#F0F5F0] transition hover:border-[#C5F36B]/50 hover:text-[#C5F36B]"
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      Run Comparison
                    </button>
                  </div>
                )}

                {result.baselineComparison && (
                  <ComparisonView
                    baselineDiagnosis={result.baselineComparison.diagnosis}
                    memoryDiagnosis={result.diagnosis}
                    memoryEvidence={result.memoryEvidence}
                    model={result.model}
                  />
                )}

                <FeedbackPanel
                  incident={activeIncident}
                  onFeedbackSaved={handleFeedbackSaved}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

export default function DebugPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080D0C] p-8 font-mono text-xs text-[#89958D]">
          Loading Forensic Lab...
        </div>
      }
    >
      <ForensicLabContent />
    </Suspense>
  );
}
