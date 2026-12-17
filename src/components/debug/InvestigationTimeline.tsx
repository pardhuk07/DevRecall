"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Clock, Info, XCircle } from "lucide-react";
import type { DebuggingTimelineEvent } from "@/types/devrecall";

interface InvestigationTimelineProps {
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

export function InvestigationTimeline({
  incidentId,
  events,
}: InvestigationTimelineProps) {
  const shouldReduceMotion = useReducedMotion();

  if (!events || events.length === 0) {
    return null;
  }

  return (
    <section className="reflective-panel rounded-md p-5">
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.09] pb-2.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#72D9C5]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
            Investigation Timeline · {incidentId}
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[#89958D]">
          {events.length} recorded events
        </span>
      </div>

      <ol className="relative ml-2 space-y-3.5 border-l border-white/[0.12] pl-5">
        {events.map((evt, idx) => {
          const icon =
            evt.status === "completed" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C5F36B]" />
            ) : evt.status === "failed" ? (
              <XCircle className="h-3.5 w-3.5 text-[#FF735F]" />
            ) : (
              <Info className="h-3.5 w-3.5 text-[#72D9C5]" />
            );

          return (
            <motion.li
              key={evt.id}
              initial={shouldReduceMotion ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.24) }}
              className="relative"
            >
              <span className="absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#111917]">
                {icon}
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-[#F0F5F0]">{evt.event}</p>
                <span className="font-mono text-[11px] text-[#89958D]">
                  {formatTime(evt.timestamp)}
                </span>
              </div>
              {evt.details && (
                <p className="mt-0.5 font-mono text-[11px] text-[#89958D]">
                  {evt.details}
                </p>
              )}
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
