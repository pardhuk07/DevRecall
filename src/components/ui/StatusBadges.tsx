import React from "react";
import type { IncidentStatus, SeverityLevel } from "@/types/devrecall";

export function SeverityBadge({ severity }: { severity: SeverityLevel | string }) {
  const styles: Record<string, string> = {
    critical: "border-[#FF735F]/40 bg-[#FF735F]/15 text-[#FF998A]",
    high: "border-[#EAB76C]/40 bg-[#EAB76C]/15 text-[#F2CA8A]",
    medium: "border-[#72D9C5]/35 bg-[#72D9C5]/10 text-[#8FE4D4]",
    low: "border-white/[0.12] bg-[#19221F] text-[#89958D]",
  };

  const cls = styles[severity] ?? styles.medium;

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${cls}`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus | string }) {
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#C5F36B]/35 bg-[#C5F36B]/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#C5F36B]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#C5F36B]" />
        Resolved
      </span>
    );
  }
  if (status === "unresolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-[#FF735F]/40 bg-[#FF735F]/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#FF735F]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FF735F]" />
        Unresolved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#19221F] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#89958D]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#89958D]" />
      Open
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded border border-[#72D9C5]/35 bg-[#72D9C5]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#72D9C5]">
      Synthetic Demo
    </span>
  );
}
