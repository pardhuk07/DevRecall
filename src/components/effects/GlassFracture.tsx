"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface GlassFractureProps {
  active: boolean;
  impactKey: number;
}

const FRACTURE_LINES = [
  "M 200 130 L 145 78 L 88 45",
  "M 200 130 L 258 72 L 325 32",
  "M 200 130 L 285 138 L 368 158",
  "M 200 130 L 242 205 L 298 248",
  "M 200 130 L 154 198 L 96 242",
  "M 200 130 L 116 140 L 34 124",
  "M 145 78 L 164 26",
  "M 258 72 L 310 92",
];

const SHARDS = [
  {
    clip: "polygon(50% 50%, 35% 28%, 62% 24%)",
    dx: -6,
    dy: -10,
    rot: -2.2,
  },
  {
    clip: "polygon(50% 50%, 62% 24%, 78% 54%)",
    dx: 10,
    dy: -6,
    rot: 1.8,
  },
  {
    clip: "polygon(50% 50%, 78% 54%, 58% 82%)",
    dx: 8,
    dy: 8,
    rot: 2.4,
  },
  {
    clip: "polygon(50% 50%, 58% 82%, 30% 76%)",
    dx: -8,
    dy: 9,
    rot: -1.7,
  },
  {
    clip: "polygon(50% 50%, 30% 76%, 35% 28%)",
    dx: -10,
    dy: -2,
    rot: -1.4,
  },
];

export function GlassFracture({ active, impactKey }: GlassFractureProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <AnimatePresence>
        {active && (
          <motion.div
            key={`reduced-${impactKey}`}
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded border-2 border-[#FF735F]/60 bg-[#FF735F]/5"
          />
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key={`fracture-${impactKey}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded"
        >
          {/* Central Impact Distortion Flash */}
          <motion.div
            initial={{ scale: 0.25, opacity: 0.85 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,115,95,0.42) 0%, rgba(240,245,240,0.16) 45%, transparent 72%)",
            }}
          />

          {/* Translucent Glass Shards Separating */}
          {SHARDS.map((shard, idx) => (
            <motion.div
              key={idx}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 0.55 }}
              animate={{
                x: shard.dx,
                y: shard.dy,
                rotate: shard.rot,
                opacity: 0,
              }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 bg-gradient-to-br from-white/[0.12] to-[#FF735F]/[0.08]"
              style={{ clipPath: shard.clip }}
            />
          ))}

          {/* Hairline SVG Fracture Paths */}
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {FRACTURE_LINES.map((d, idx) => (
              <motion.path
                key={idx}
                d={d}
                fill="none"
                stroke={idx < 3 ? "#FF735F" : "rgba(240, 245, 240, 0.75)"}
                strokeWidth={idx < 3 ? 1.4 : 0.9}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.95 }}
                animate={{ pathLength: 1, opacity: 0 }}
                transition={{
                  pathLength: { duration: 0.26, ease: "easeOut" },
                  opacity: { duration: 0.72, delay: 0.08 },
                }}
              />
            ))}
            <motion.circle
              cx={200}
              cy={130}
              r={4}
              fill="#FF735F"
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
