import React from "react";
import type { IncidentStatus, SeverityLevel } from "@/types/devrecall";

export function SeverityBadge({ severity }: { severity: SeverityLevel | string }) {
  const styles: Record<string, string> = {
    critical: "border-[#D95D52]/35 bg-[#D95D52]/10 text-[#B33D33]",
    high: "border-[#C76B2C]/35 bg-[#C76B2C]/10 text-[#9C4E19]",
    medium: "border-[#547DAA]/35 bg-[#547DAA]/10 text-[#3B5F88]",
    low: "border-[#E0E2DC] bg-[#F0F1EC] text-[#5F656D]",
  };

  const cls = styles[severity] ?? styles.medium;

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider ${cls}`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus | string }) {
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#438B68]/35 bg-[#438B68]/10 px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#2F6E50]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#438B68]" />
        Resolved
      </span>
    );
  }
  if (status === "unresolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#D95D52]/35 bg-[#D95D52]/10 px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#B33D33]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D95D52]" />
        Unresolved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-[#E0E2DC] bg-[#F0F1EC] px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#5A6068]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#777D85]" />
      Open
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded border border-[#547DAA]/35 bg-[#547DAA]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#3B5F88]">
      Synthetic Demo
    </span>
  );
}
