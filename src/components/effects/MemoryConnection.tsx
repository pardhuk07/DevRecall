"use client";

import React from "react";

interface MemoryConnectionProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  highlighted?: boolean;
  dimmed?: boolean;
  color?: string;
}

export function MemoryConnection({
  x1,
  y1,
  x2,
  y2,
  highlighted = false,
  dimmed = false,
  color = "#72D9C5",
}: MemoryConnectionProps) {
  const midX = (x1 + x2) / 2;
  const path = `M ${x1} ${y1} Q ${midX} ${(y1 + y2) / 2 - 14} ${x2} ${y2}`;

  return (
    <path
      d={path}
      fill="none"
      stroke={highlighted ? color : "rgba(255, 255, 255, 0.14)"}
      strokeOpacity={dimmed ? 0.18 : highlighted ? 0.72 : 0.48}
      strokeWidth={highlighted ? 1.5 : 1}
      strokeDasharray={highlighted ? undefined : "3 3"}
    />
  );
}
