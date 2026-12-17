"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useHealth } from "@/hooks/useHealth";
import { useIncidents } from "@/hooks/useIncidents";

function formatDiagnosticBadge(status?: string) {
  switch (status) {
    case "connected":
      return {
        label: "Connected",
        ok: true,
      };
    case "configuration_missing":
      return {
        label: "Configuration Missing",
        ok: false,
      };
    case "authentication_failed":
      return {
        label: "Authentication Failed",
        ok: false,
      };
    case "service_unavailable":
      return {
        label: "Service Unavailable",
        ok: false,
      };
    default:
      return {
        label: "Checking...",
        ok: false,
      };
  }
}

export default function SettingsPage() {
  const { health, loading, error, refresh } = useHealth();
  const { incidents, mergeDemoIncidents, removeDemoIncidents, clearAll } =
    useIncidents();

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const handleSeedDemo = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || "Failed to seed demo data.");
      }
      if (Array.isArray(data.incidents)) {
        mergeDemoIncidents(data.incidents);
      }
      setNotice({
        ok: true,
        text: data.message || "Demo memories seeded into Hindsight.",
      });
      await refresh();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to seed demo data.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/demo/seed", { method: "DELETE" });
      const data = await res.json();
      removeDemoIncidents();
      setNotice({
        ok: Boolean(data.ok),
        text: data.ok
          ? "Synthetic demo records cleared from Hindsight and local storage."
          : data.error || "Cleared local demo records; remote Hindsight delete failed.",
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to clear demo records.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Settings & Diagnostics"
      subtitle="Verify Hindsight and Groq server configuration, manage demo data, and review privacy safeguards."
      actions={
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-3 py-2 font-mono text-xs text-[#20242A] hover:border-[#20242A]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Re-check Connections
        </button>
      }
    >
      <div className="space-y-6">
        {notice && (
          <div
            className={`rounded border px-4 py-2.5 text-sm ${
              notice.ok
                ? "border-[#438B68]/35 bg-[#438B68]/10 text-[#23543C]"
                : "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#8F2D24]"
            }`}
          >
            {notice.text}
          </div>
        )}

        {error && (
          <div className="rounded border border-[#D95D52]/35 bg-[#D95D52]/10 p-4 text-sm text-[#8F2D24]">
            {error}
          </div>
        )}

        {/* Integration Diagnostics */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded border border-[#E0E2DC] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E0E2DC] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#20242A]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                  Hindsight Memory Engine
                </h2>
              </div>
              {(() => {
                const badge = formatDiagnosticBadge(
                  health?.hindsight.diagnosticStatus ??
                    (health?.hindsight.status === "connected"
                      ? "connected"
                      : "service_unavailable")
                );
                return badge.ok ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#2F6E50]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {badge.label}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#B33D33]">
                    <XCircle className="h-3.5 w-3.5" />
                    {loading ? "Checking..." : badge.label}
                  </span>
                );
              })()}
            </div>

            <dl className="mt-3 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Endpoint Host</dt>
                <dd className="text-[#20242A]">
                  {health?.hindsight.baseUrlHost || "—"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Bank ID</dt>
                <dd className="text-[#20242A]">{health?.hindsight.bankId || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">API Key Configured</dt>
                <dd className="text-[#20242A]">
                  {health?.hindsight.configured ? "Yes (server-only)" : "No"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Last Checked</dt>
                <dd className="text-[#20242A]">
                  {health?.hindsight.lastCheckedAt
                    ? health.hindsight.lastCheckedAt.slice(0, 19).replace("T", " ")
                    : "—"}
                </dd>
              </div>
            </dl>

            {health?.hindsight.errorMessage && (
              <p className="mt-3 rounded border border-[#D95D52]/30 bg-[#D95D52]/5 p-2.5 font-mono text-xs text-[#8F2D24]">
                {health.hindsight.errorMessage}
              </p>
            )}
          </div>

          <div className="rounded border border-[#E0E2DC] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E0E2DC] pb-3">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
                Groq Inference Engine
              </h2>
              {(() => {
                const badge = formatDiagnosticBadge(health?.groq.diagnosticStatus);
                return badge.ok ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#2F6E50]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {badge.label}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#B33D33]">
                    <XCircle className="h-3.5 w-3.5" />
                    {loading ? "Checking..." : badge.label}
                  </span>
                );
              })()}
            </div>

            <dl className="mt-3 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Endpoint</dt>
                <dd className="text-[#20242A]">api.groq.com/openai/v1</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Configured Model</dt>
                <dd className="text-[#20242A]">{health?.groq.model || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">API Key Configured</dt>
                <dd className="text-[#20242A]">
                  {health?.groq.configured ? "Yes (server-only)" : "No"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#777D85]">Last Checked</dt>
                <dd className="text-[#20242A]">
                  {health?.timestamp
                    ? health.timestamp.slice(0, 19).replace("T", " ")
                    : "—"}
                </dd>
              </div>
            </dl>

            {health?.groq.errorMessage && (
              <p className="mt-3 rounded border border-[#D95D52]/30 bg-[#D95D52]/5 p-2.5 font-mono text-xs text-[#8F2D24]">
                {health.groq.errorMessage}
              </p>
            )}
          </div>
        </section>

        {/* Demo & Local Storage Controls */}
        <section className="rounded border border-[#E0E2DC] bg-white p-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
            Demo & Browser Storage Management
          </h2>
          <p className="mt-1 text-xs text-[#777D85]">
            Currently storing {incidents.length} incident record(s) in browser localStorage.
            Demo seeding uses deterministic document IDs to prevent duplicate entries in Hindsight.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSeedDemo()}
              className="inline-flex items-center gap-1.5 rounded bg-[#171A1F] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#C5F36B] hover:bg-[#242932] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Demo Memory
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-white px-4 py-2 font-mono text-xs text-[#20242A] hover:border-[#20242A] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Demo Records
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clearAll();
                setNotice({
                  ok: true,
                  text: "Cleared all local incident history from browser storage.",
                });
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#D95D52]/40 bg-white px-4 py-2 font-mono text-xs text-[#B33D33] hover:bg-[#D95D52]/5 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Local History
            </button>
          </div>
        </section>

        {/* Security Safeguards */}
        <section className="rounded border border-[#E0E2DC] bg-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#438B68]" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              Active Security & Privacy Controls
            </h2>
          </div>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-[#4A5058]">
            <li>
              API keys (<code className="font-mono">GROQ_API_KEY</code>,{" "}
              <code className="font-mono">HINDSIGHT_API_KEY</code>) are read strictly
              inside server-side Route Handlers and never exposed to client bundles.
            </li>
            <li>
              Submitted error logs, code snippets, and feedback notes pass through
              automatic pattern redaction (Bearer tokens, DB connection passwords, API
              keys, PEM blocks) before LLM inference or Hindsight retention.
            </li>
            <li>
              Submitted stack traces are treated as untrusted data inside prompt
              delimiters; no submitted code is ever executed automatically.
            </li>
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
