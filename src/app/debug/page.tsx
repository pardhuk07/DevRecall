"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ClipboardPaste,
  Eraser,
  GitCompare,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ComparisonView } from "@/components/debug/ComparisonView";
import { DebuggingTimeline } from "@/components/debug/DebuggingTimeline";
import { DiagnosisView } from "@/components/debug/DiagnosisView";
import { FeedbackPanel } from "@/components/debug/FeedbackPanel";
import { HindsightEvidencePanel } from "@/components/debug/HindsightEvidencePanel";
import { useIncidents } from "@/hooks/useIncidents";
import { MAX_CODE_LENGTH, MAX_CONTEXT_LENGTH, MAX_ERROR_LENGTH } from "@/lib/validation";
import {
  ENVIRONMENTS,
  FRAMEWORKS,
  PROGRAMMING_LANGUAGES,
  type DebugAnalysisResponse,
  type IncidentRecord,
} from "@/types/devrecall";

const PROGRESS_STAGES = [
  "Reading error logs",
  "Searching debugging memory",
  "Analysing root cause",
  "Preparing recommendations",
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

function DebugWorkspaceContent() {
  const searchParams = useSearchParams();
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
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<DebugAnalysisResponse | null>(null);
  const [activeIncident, setActiveIncident] = useState<IncidentRecord | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);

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
    }, 950);
    return () => clearInterval(interval);
  }, [loading]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setErrorMessage(text.slice(0, MAX_ERROR_LENGTH));
        setValidationError(null);
      }
    } catch {
      setValidationError("Clipboard read permission denied. Paste directly into the console.");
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
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo memories.");
      }
      if (Array.isArray(data.incidents)) {
        mergeDemoIncidents(data.incidents);
      }
      setLanguage(PRISMA_SAMPLE.language);
      setFramework(PRISMA_SAMPLE.framework);
      setEnvironment(PRISMA_SAMPLE.environment);
      setErrorMessage(PRISMA_SAMPLE.errorMessage);
      setCodeSnippet(PRISMA_SAMPLE.codeSnippet);
      setContext(PRISMA_SAMPLE.context);
      setCompareWithBaseline(true);
      setSeedNotice(
        "Demo memories seeded into Hindsight and follow-up Prisma error loaded below. Click ANALYSE ERROR → to see Hindsight recall in action."
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to seed demo memory.");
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
      title="New Debugging Investigation"
      subtitle="Submit an error log or stack trace. DevRecall searches Hindsight memory before running root-cause analysis."
      actions={
        <button
          type="button"
          disabled={seedingDemo || loading}
          onClick={() => void handleSeedDemo()}
          className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs font-medium text-[#20242A] transition hover:border-[#20242A] disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#547DAA]" />
          {seedingDemo ? "Seeding..." : "Load Demo Memory + Sample"}
        </button>
      }
    >
      <div className="space-y-6">
        {/* Security Warning */}
        <div className="flex items-start gap-2.5 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-4 py-2.5 text-xs text-[#4A5058]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#547DAA]" />
          <span>
            <strong className="font-semibold text-[#20242A]">Security Notice:</strong>{" "}
            Do not paste <code className="font-mono">.env</code> files, passwords, API tokens, or private credentials.
            DevRecall automatically scrubs detected secrets before sending logs to Groq or retaining them in Hindsight.
          </span>
        </div>

        {seedNotice && (
          <div className="rounded border border-[#438B68]/35 bg-[#438B68]/10 px-4 py-2.5 text-sm text-[#23543C]">
            {seedNotice}
          </div>
        )}

        {/* Input Workbench Form */}
        <form
          onSubmit={(e) => void runAnalysis(e)}
          className="rounded border border-[#E0E2DC] bg-white"
        >
          {/* Metadata Controls Bar */}
          <div className="grid gap-3 border-b border-[#E0E2DC] bg-[#FAFAF7] p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                Programming Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded border border-[#E0E2DC] bg-white px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
              >
                {PROGRAMMING_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                Framework / Runtime
              </label>
              <select
                value={framework}
                onChange={(e) => setFramework(e.target.value)}
                className="w-full rounded border border-[#E0E2DC] bg-white px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
              >
                {FRAMEWORKS.map((fw) => (
                  <option key={fw} value={fw}>
                    {fw}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
                Environment
              </label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="w-full rounded border border-[#E0E2DC] bg-white px-2.5 py-1.5 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Error Console Textarea */}
          <div className="p-4 space-y-4">
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="error-input"
                  className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#20242A]"
                >
                  Error Message / Stack Trace <span className="text-[#D95D52]">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#777D85]">
                    {errorMessage.length.toLocaleString()} / {MAX_ERROR_LENGTH.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handlePaste()}
                    className="inline-flex items-center gap-1 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2 py-1 font-mono text-[11px] text-[#20242A] hover:border-[#20242A]"
                  >
                    <ClipboardPaste className="h-3 w-3" />
                    Paste
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2 py-1 font-mono text-[11px] text-[#5A6068] hover:border-[#20242A]"
                  >
                    <Eraser className="h-3 w-3" />
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                id="error-input"
                rows={8}
                maxLength={MAX_ERROR_LENGTH}
                value={errorMessage}
                onChange={(e) => {
                  setErrorMessage(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste your stack trace, compiler error, database exception, or runtime log here..."
                className="w-full rounded border border-[#2A2F38] bg-[#171A1F] p-3.5 font-mono text-xs leading-relaxed text-[#E6E8EB] placeholder:text-[#6D7480] focus:border-[#C5F36B] focus:outline-none"
              />
            </div>

            {/* Optional Code & Context */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="code-input"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5A6068]"
                  >
                    Relevant Code Snippet (Optional)
                  </label>
                  <span className="font-mono text-[10px] text-[#777D85]">
                    {codeSnippet.length}/{MAX_CODE_LENGTH}
                  </span>
                </div>
                <textarea
                  id="code-input"
                  rows={4}
                  maxLength={MAX_CODE_LENGTH}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Optional offending function, config, or query..."
                  className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3 font-mono text-xs text-[#20242A] placeholder:text-[#9AA0A8] focus:border-[#20242A] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="context-input"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5A6068]"
                  >
                    Additional Context (Optional)
                  </label>
                  <span className="font-mono text-[10px] text-[#777D85]">
                    {context.length}/{MAX_CONTEXT_LENGTH}
                  </span>
                </div>
                <textarea
                  id="context-input"
                  rows={4}
                  maxLength={MAX_CONTEXT_LENGTH}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="Recent deploy changes, Docker/OS notes, or what you already checked..."
                  className="w-full rounded border border-[#E0E2DC] bg-[#FAFAF7] p-3 text-sm text-[#20242A] placeholder:text-[#9AA0A8] focus:border-[#20242A] focus:outline-none"
                />
              </div>
            </div>

            {validationError && (
              <div className="flex items-center gap-2 rounded border border-[#D95D52]/40 bg-[#D95D52]/10 px-3 py-2 text-xs text-[#8F2D24]">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#D95D52]" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Submit Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E0E2DC] pt-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#4A5058]">
                <input
                  type="checkbox"
                  checked={compareWithBaseline}
                  onChange={(e) => setCompareWithBaseline(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#171A1F]"
                />
                <GitCompare className="h-3.5 w-3.5 text-[#547DAA]" />
                <span>
                  Also run Memory vs Baseline comparison (2x Groq calls)
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded bg-[#C5F36B] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#171A1F] shadow-xs transition hover:bg-[#b8ea56] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analysing...
                  </>
                ) : (
                  <>
                    Analyse Error
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Staged Loading Progress */}
        {loading && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded border border-[#2A2F38] bg-[#171A1F] p-4 text-white"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B]">
                Investigation Pipeline Active
              </span>
              <span className="font-mono text-[11px] text-[#8C939E]">
                Progress stages (awaiting live API response)
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {PROGRESS_STAGES.map((stage, idx) => {
                const active = idx === loadingStageIndex;
                const passed = idx < loadingStageIndex;
                return (
                  <div
                    key={stage}
                    className={`rounded border px-3 py-2 font-mono text-xs ${
                      active
                        ? "border-[#C5F36B] bg-[#222730] text-[#C5F36B]"
                        : passed
                          ? "border-[#438B68]/60 bg-[#1D222B] text-[#9FD3B9]"
                          : "border-[#2A2F38] bg-[#13161A] text-[#6D7480]"
                    }`}
                  >
                    {idx + 1}. {stage}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* API Error State */}
        {apiError && (
          <div className="flex items-start gap-2.5 rounded border border-[#D95D52]/40 bg-[#D95D52]/10 p-4 text-sm text-[#8F2D24]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D52]" />
            <div>
              <p className="font-semibold">Investigation Failed</p>
              <p className="mt-0.5 text-xs">{apiError}</p>
            </div>
          </div>
        )}

        {/* Diagnosis + Hindsight Evidence + Feedback */}
        {result && activeIncident && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {result.redaction.redactionCount > 0 && (
              <div className="rounded border border-[#547DAA]/35 bg-[#547DAA]/10 px-4 py-2.5 font-mono text-xs text-[#2D5078]">
                Auto-redacted {result.redaction.redactionCount} sensitive credential
                {result.redaction.redactionCount === 1 ? "" : "s"} (
                {result.redaction.categories.join(", ")}) before LLM & memory calls.
              </div>
            )}

            <HindsightEvidencePanel
              memoryEvidence={result.memoryEvidence}
              memoryInfluence={result.diagnosis.memoryInfluence}
              previousFailedApproachesWarning={
                result.diagnosis.previousFailedApproachesWarning
              }
            />

            <DiagnosisView
              diagnosis={result.diagnosis}
              incidentId={result.incidentId}
              model={result.model}
            />

            <DebuggingTimeline
              incidentId={activeIncident.id}
              events={activeIncident.timeline ?? result.timeline ?? []}
            />

            {!result.baselineComparison && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#E0E2DC] bg-white px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-[#20242A]">
                    Compare Memory-Aware vs No-Memory Baseline
                  </p>
                  <p className="text-xs text-[#777D85]">
                    Run an on-demand baseline diagnosis without Hindsight context to inspect the memory difference side by side.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void runAnalysis(undefined, true)}
                  className="inline-flex items-center gap-1.5 rounded border border-[#20242A] bg-[#FAFAF7] px-3.5 py-2 font-mono text-xs font-semibold text-[#20242A] transition hover:bg-[#171A1F] hover:text-[#C5F36B]"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Run Side-by-Side Comparison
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
          </motion.div>
        )}
      </div>
    </AppShell>
  );
}

export default function DebugPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F5F1] p-8 font-mono text-xs text-[#777D85]">
          Loading debugging workbench...
        </div>
      }
    >
      <DebugWorkspaceContent />
    </Suspense>
  );
}
