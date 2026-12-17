"use client";

import React from "react";
import { CheckCircle2, Clock, Info, XCircle } from "lucide-react";
import type { DebuggingTimelineEvent } from "@/types/devrecall";

interface DebuggingTimelineProps {
  incidentId: string;
  events: DebuggingTimelineEvent[];
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso.slice(11, 19);
  }
}

export function DebuggingTimeline({
  incidentId,
  events,
}: DebuggingTimelineProps) {
  if (!events || events.length === 0) {
    return null;
  }

  return (
    <section className="rounded border border-[#E0E2DC] bg-white p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[#E0E2DC] pb-2.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#20242A]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
            Investigation Timeline · {incidentId}
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#777D85]">
          {events.length} recorded events
        </span>
      </div>

      <ol className="relative ml-2 space-y-3 border-l border-[#E0E2DC] pl-5">
        {events.map((evt) => {
          const icon =
            evt.status === "completed" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#438B68]" />
            ) : evt.status === "failed" ? (
              <XCircle className="h-3.5 w-3.5 text-[#D95D52]" />
            ) : (
              <Info className="h-3.5 w-3.5 text-[#547DAA]" />
            );

          return (
            <li key={evt.id} className="relative">
              <span className="absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white">
                {icon}
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-[#20242A]">{evt.event}</p>
                <span className="font-mono text-[11px] text-[#777D85]">
                  {formatTime(evt.timestamp)}
                </span>
              </div>
              {evt.details && (
                <p className="mt-0.5 font-mono text-[11px] text-[#5A6068]">
                  {evt.details}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
