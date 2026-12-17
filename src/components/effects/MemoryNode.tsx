"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface MemoryNodeProps {
  x: number;
  y: number;
  label: string;
  sublabel?: string;
  status?: "resolved" | "unresolved" | "open" | "memory" | "ambient";
  selected?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
}

const STATUS_ACCENT: Record<NonNullable<MemoryNodeProps["status"]>, string> = {
  resolved: "#C5F36B",
  unresolved: "#FF735F",
  open: "#EAB76C",
  memory: "#72D9C5",
  ambient: "#72D9C5",
};

export function MemoryNode({
  x,
  y,
  label,
  sublabel,
  status = "memory",
  selected = false,
  dimmed = false,
  onClick,
}: MemoryNodeProps) {
  const shouldReduceMotion = useReducedMotion();
  const color = STATUS_ACCENT[status];
  const radius = status === "ambient" ? 3.5 : selected ? 7.5 : 6;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `${label}${sublabel ? ` (${sublabel})` : ""}` : undefined}
      className={onClick ? "cursor-pointer focus:outline-none" : undefined}
      opacity={dimmed ? 0.28 : 1}
    >
      {/* Selected Pond Ripple Ring */}
      {selected && !shouldReduceMotion && (
        <motion.circle
          cx={0}
          cy={0}
          r={10}
          fill="none"
          stroke={color}
          strokeWidth={1.25}
          initial={{ r: 8, opacity: 0.9 }}
          animate={{ r: 24, opacity: 0 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
        />
      )}

      {/* Subtle Halo */}
      <circle
        cx={0}
        cy={0}
        r={selected ? 13 : 10}
        fill={color}
        fillOpacity={selected ? 0.18 : 0.08}
      />

      {/* Core Node */}
      <circle
        cx={0}
        cy={0}
        r={radius}
        fill="#111917"
        stroke={color}
        strokeWidth={selected ? 2.2 : 1.5}
      />
      <circle cx={0} cy={0} r={radius * 0.4} fill={color} />

      {status !== "ambient" && (
        <g transform="translate(12, -4)">
          <text
            x={0}
            y={0}
            fontSize={10.5}
            fontWeight={600}
            fill="#F0F5F0"
            fontFamily="var(--font-sans)"
          >
            {label.length > 26 ? `${label.slice(0, 24)}…` : label}
          </text>
          {sublabel && (
            <text
              x={0}
              y={12}
              fontSize={9}
              fill="#89958D"
              fontFamily="var(--font-mono)"
            >
              {sublabel}
            </text>
          )}
        </g>
      )}
    </g>
  );
}
