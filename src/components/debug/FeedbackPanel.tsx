"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, XCircle } from "lucide-react";
import type { IncidentFeedback, IncidentRecord } from "@/types/devrecall";

interface FeedbackPanelProps {
  incident: IncidentRecord;
  onFeedbackSaved: (updated: IncidentRecord) => void;
}

export function FeedbackPanel({ incident, onFeedbackSaved }: FeedbackPanelProps) {
  const [mode, setMode] = useState<"idle" | "resolved" | "unresolved">("idle");
  const [chosenSolution, setChosenSolution] = useState(
    incident.diagnosis.solutions[0]?.title ?? ""
  );
  const [developerNotes, setDeveloperNotes] = useState("");
  const [additionalError, setAdditionalError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const existingFeedback = incident.feedback;

  const handleSubmit = async (outcome: "resolved" | "unresolved") => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setStatusBanner(null);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentId: incident.id,
          outcome,
          title: incident.title,
          errorMessage: incident.errorMessage,
          language: incident.language,
          framework: incident.framework,
          environment: incident.environment,
          severity: incident.severity,
          rootCause: incident.diagnosis.rootCause,
          suggestedSolution: incident.diagnosis.solutions[0]?.title,
          chosenSolution: outcome === "resolved" ? chosenSolution : undefined,
          developerNotes: developerNotes.trim() || undefined,
          additionalError:
            outcome === "unresolved" && additionalError.trim()
              ? additionalError.trim()
              : undefined,
          isDemo: Boolean(incident.isDemo),
        }),
      });

      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to submit debugging feedback.");
      }

      const submittedAt = data.submittedAt || new Date().toISOString();
      const feedback: IncidentFeedback = {
        outcome,
        chosenSolution: outcome === "resolved" ? chosenSolution : undefined,
        developerNotes: developerNotes.trim() || undefined,
        additionalError:
          outcome === "unresolved" && additionalError.trim()
            ? additionalError.trim()
            : undefined,
        retainedToHindsight: Boolean(data.retainedToHindsight),
        retentionError: data.errorMessage,
        submittedAt,
      };

      const nextTimeline = [
        ...(incident.timeline ?? []),
        {
          id: `evt-feedback-${Date.now()}`,
          event:
            outcome === "resolved"
              ? "Developer marked incident resolved"
              : "Developer marked incident unresolved",
          timestamp: submittedAt,
          status: outcome === "resolved" ? ("completed" as const) : ("info" as const),
          details:
            outcome === "resolved"
              ? `Confirmed fix: ${chosenSolution}`
              : developerNotes.trim() || "Recorded unresolved troubleshooting attempt",
        },
        {
          id: `evt-retain-${Date.now() + 1}`,
          event: data.retainedToHindsight
            ? "Hindsight memory retention completed"
            : "Hindsight memory retention failed",
          timestamp: new Date().toISOString(),
          status: data.retainedToHindsight ? ("completed" as const) : ("failed" as const),
          details: data.retainedToHindsight
            ? `Stored as ${data.documentId || incident.id}`
            : data.errorMessage || "Unable to persist to Hindsight",
        },
      ];

      const updatedRecord: IncidentRecord = {
        ...incident,
        status: outcome,
        feedback,
        timeline: nextTimeline,
        updatedAt: feedback.submittedAt,
      };

      onFeedbackSaved(updatedRecord);
      setMode("idle");
      setStatusBanner(
        data.message ||
          (data.retainedToHindsight
            ? "Debugging outcome retained in Hindsight."
            : "Incident saved locally, but Hindsight retention failed.")
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to save feedback."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded border border-[#E0E2DC] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E0E2DC] pb-3">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
            Developer Verification & Memory Retention
          </p>
          <p className="mt-0.5 text-xs text-[#777D85]">
            Only confirmed outcomes are retained as proven fixes in Hindsight.
          </p>
        </div>

        {!existingFeedback && mode === "idle" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMode("resolved")}
              className="inline-flex items-center gap-1.5 rounded border border-[#438B68] bg-[#438B68] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#387557]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolved
            </button>
            <button
              type="button"
              onClick={() => setMode("unresolved")}
              className="inline-flex items-center gap-1.5 rounded border border-[#D95D52] bg-white px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#B33D33] transition hover:bg-[#D95D52]/5"
            >
              <XCircle className="h-3.5 w-3.5" />
              Not Resolved
            </button>
          </div>
        )}
      </div>

      {statusBanner && (
        <div
          className={`mt-4 flex items-start gap-2 rounded border p-3 text-sm ${
            existingFeedback?.retainedToHindsight
              ? "border-[#438B68]/35 bg-[#438B68]/10 text-[#23543C]"
              : "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#8F2D24]"
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {submitError && (
        <div className="mt-4 flex items-start gap-2 rounded border border-[#D95D52]/40 bg-[#D95D52]/10 p-3 text-sm text-[#8F2D24]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D52]" />
          <span>{submitError}</span>
        </div>
      )}

      {existingFeedback && (
        <div className="mt-4 rounded border border-[#E0E2DC] bg-[#FAFAF7] p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              Feedback Recorded:{" "}
              <span
                className={
                  existingFeedback.outcome === "resolved"
                    ? "text-[#2F6E50]"
                    : "text-[#B33D33]"
                }
              >
                {existingFeedback.outcome.toUpperCase()}
              </span>
            </span>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                existingFeedback.retainedToHindsight
                  ? "border-[#438B68]/35 bg-[#438B68]/10 text-[#2F6E50]"
                  : "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#B33D33]"
              }`}
            >
              {existingFeedback.retainedToHindsight
                ? "Retained in Hindsight"
                : "Hindsight Retain Failed"}
            </span>
          </div>

          {existingFeedback.chosenSolution && (
            <p className="mt-2 text-xs text-[#20242A]">
              <span className="font-semibold">Confirmed fix: </span>
              {existingFeedback.chosenSolution}
            </p>
          )}
          {existingFeedback.developerNotes && (
            <p className="mt-1 text-xs text-[#4A5058]">
              <span className="font-semibold">Notes: </span>
              {existingFeedback.developerNotes}
            </p>
          )}
          {existingFeedback.retentionError && (
            <p className="mt-1.5 font-mono text-xs text-[#B33D33]">
              Retention error: {existingFeedback.retentionError}
            </p>
          )}
        </div>
      )}

      {mode === "resolved" && !existingFeedback && (
        <div className="mt-4 space-y-3 rounded border border-[#438B68]/30 bg-[#438B68]/5 p-4">
          <p className="text-sm font-medium text-[#20242A]">
            Confirm which solution fixed the issue
          </p>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#5A6068]">
              Working Solution
            </label>
            <select
              value={chosenSolution}
              onChange={(e) => setChosenSolution(e.target.value)}
              className="w-full rounded border border-[#E0E2DC] bg-white px-3 py-2 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            >
              {incident.diagnosis.solutions.map((s, idx) => (
                <option key={idx} value={s.title}>
                  Option {idx + 1}: {s.title}
                </option>
              ))}
              <option value="Custom fix based on diagnosis">
                Custom fix based on diagnosis
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#5A6068]">
              Optional Verification Context (saved to Hindsight memory)
            </label>
            <textarea
              rows={2}
              value={developerNotes}
              onChange={(e) => setDeveloperNotes(e.target.value)}
              placeholder="e.g., Needed to restart next dev after updating DATABASE_URL in .env.local"
              className="w-full rounded border border-[#E0E2DC] bg-white px-3 py-2 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit("resolved")}
              className="inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] transition hover:bg-[#242932] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm & Retain in Hindsight
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setMode("idle")}
              className="rounded border border-[#E0E2DC] bg-white px-3 py-2 text-xs text-[#5A6068] hover:bg-[#FAFAF7]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {mode === "unresolved" && !existingFeedback && (
        <div className="mt-4 space-y-3 rounded border border-[#D95D52]/30 bg-[#D95D52]/5 p-4">
          <p className="text-sm font-medium text-[#20242A]">
            Record what happened so DevRecall does not repeat an ineffective fix
          </p>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#5A6068]">
              What did you try & what happened?
            </label>
            <textarea
              rows={2}
              value={developerNotes}
              onChange={(e) => setDeveloperNotes(e.target.value)}
              placeholder="e.g., Tried increasing timeout and restarting container, but connection still fails."
              className="w-full rounded border border-[#E0E2DC] bg-white px-3 py-2 text-sm text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#5A6068]">
              Follow-up Error Message (Optional)
            </label>
            <textarea
              rows={3}
              value={additionalError}
              onChange={(e) => setAdditionalError(e.target.value)}
              placeholder="Paste any new stack trace or symptom observed after trying the fix..."
              className="w-full rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit("unresolved")}
              className="inline-flex items-center gap-1.5 rounded bg-[#D95D52] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#B8483E] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Retain Unresolved Attempt
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setMode("idle")}
              className="rounded border border-[#E0E2DC] bg-white px-3 py-2 text-xs text-[#5A6068] hover:bg-[#FAFAF7]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
