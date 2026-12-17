"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface PondRippleProps {
  mode: "idle" | "recall" | "retain";
  label?: string;
  compact?: boolean;
}

export function PondRipple({
  mode,
  label,
  compact = false,
}: PondRippleProps) {
  const shouldReduceMotion = useReducedMotion();
  const isRetain = mode === "retain";
  const isRecall = mode === "recall";
  const accent = isRetain ? "#C5F36B" : "#72D9C5";

  const heightClass = compact ? "h-28" : "h-44";

  return (
    <div
      className={`relative flex ${heightClass} w-full items-center justify-center overflow-hidden rounded border border-white/[0.09] bg-[#080D0C]`}
    >
      {/* Concentric SVG Ripples */}
      <svg
        viewBox="0 0 400 180"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`pond-glow-${mode}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="65%" stopColor={accent} stopOpacity="0.05" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={200} cy={90} r={95} fill={`url(#pond-glow-${mode})`} />

        {/* Expanding Ripples */}
        {!shouldReduceMotion && (isRecall || isRetain) ? (
          [0, 1, 2].map((ring) => (
            <motion.circle
              key={`${mode}-${ring}`}
              cx={200}
              cy={90}
              r={10}
              fill="none"
              stroke={accent}
              strokeWidth={1.25}
              initial={{ r: 8, opacity: 0.8 }}
              animate={{ r: 92, opacity: 0 }}
              transition={{
                duration: isRetain ? 1.8 : 2.1,
                repeat: isRecall ? Infinity : 1,
                delay: ring * 0.55,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))
        ) : (
          <>
            <circle
              cx={200}
              cy={90}
              r={34}
              fill="none"
              stroke={accent}
              strokeOpacity={0.22}
              strokeWidth={1}
            />
            <circle
              cx={200}
              cy={90}
              r={62}
              fill="none"
              stroke={accent}
              strokeOpacity={0.12}
              strokeWidth={1}
            />
          </>
        )}

        {/* Emerging Memory Nodes & Connections during Recall / Retain */}
        {(isRecall || isRetain) && (
          <g>
            {[
              { x: 112, y: 52, delay: 0.2 },
              { x: 294, y: 48, delay: 0.35 },
              { x: 128, y: 134, delay: 0.45 },
              { x: 282, y: 132, delay: 0.55 },
            ].map((node, idx) => (
              <React.Fragment key={idx}>
                <motion.line
                  x1={200}
                  y1={90}
                  x2={node.x}
                  y2={node.y}
                  stroke={accent}
                  strokeWidth={0.9}
                  strokeDasharray="3 3"
                  initial={shouldReduceMotion ? { opacity: 0.45 } : { opacity: 0 }}
                  animate={{ opacity: 0.45 }}
                  transition={{ duration: 0.5, delay: node.delay }}
                />
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r={4.2}
                  fill="#111917"
                  stroke={accent}
                  strokeWidth={1.4}
                  initial={
                    shouldReduceMotion ? { opacity: 1 } : { scale: 0, opacity: 0 }
                  }
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, delay: node.delay + 0.1 }}
                />
              </React.Fragment>
            ))}
          </g>
        )}

        {/* Central Luminous Origin Point */}
        <motion.circle
          cx={200}
          cy={90}
          r={isRetain ? 6.5 : 5}
          fill={accent}
          animate={
            !shouldReduceMotion && isRecall
              ? { scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85] }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      </svg>

      {/* Center / Bottom Status Label */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
        <span
          className={`rounded border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] ${
            isRetain
              ? "border-[#C5F36B]/45 bg-[#111917]/95 text-[#C5F36B]"
              : "border-[#72D9C5]/35 bg-[#111917]/95 text-[#72D9C5]"
          }`}
        >
          {label ||
            (isRetain
              ? "EXPERIENCE RETAINED"
              : isRecall
                ? "POND RECALL ACTIVE"
                : "MEMORY FIELD IDLE")}
        </span>
      </div>
    </div>
  );
}
