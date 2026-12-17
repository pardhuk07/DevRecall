"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Database, X } from "lucide-react";
import { MemoryConnection } from "@/components/effects/MemoryConnection";
import { MemoryNode } from "@/components/effects/MemoryNode";
import { SeverityBadge, StatusBadge } from "@/components/ui/StatusBadges";
import type { IncidentRecord } from "@/types/devrecall";

interface AmbientMemoryFieldProps {
  variant: "ambient";
}

interface InteractiveMemoryFieldProps {
  variant: "interactive";
  incidents: IncidentRecord[];
}

type MemoryFieldProps = AmbientMemoryFieldProps | InteractiveMemoryFieldProps;

const AMBIENT_NODES = [
  { id: "a1", x: 110, y: 70, dx: 8, dy: 5 },
  { id: "a2", x: 260, y: 46, dx: -6, dy: 7 },
  { id: "a3", x: 430, y: 92, dx: 7, dy: -6 },
  { id: "a4", x: 610, y: 54, dx: -8, dy: 5 },
  { id: "a5", x: 790, y: 108, dx: 6, dy: -7 },
  { id: "a6", x: 210, y: 170, dx: -5, dy: -6 },
  { id: "a7", x: 520, y: 184, dx: 8, dy: 6 },
  { id: "a8", x: 740, y: 190, dx: -7, dy: -5 },
];

const AMBIENT_EDGES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 2],
  [2, 6],
  [6, 7],
  [7, 4],
];

export function MemoryField(props: MemoryFieldProps) {
  const shouldReduceMotion = useReducedMotion();
  const [cursor, setCursor] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const interactiveLayout = useMemo(() => {
    if (props.variant !== "interactive") {
      return { positioned: [], connections: [] };
    }

    const list = props.incidents.slice(0, 10);
    const positioned = list.map((inc, idx) => {
      const cols = 3;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const jitterX = (idx % 2 === 0 ? 1 : -1) * 18;
      const jitterY = ((idx * 17) % 24) - 12;
      return {
        incident: inc,
        x: 95 + col * 245 + jitterX,
        y: 62 + row * 86 + jitterY,
      };
    });

    const connections: Array<{
      id: string;
      a: (typeof positioned)[number];
      b: (typeof positioned)[number];
      reason: string;
    }> = [];

    for (let i = 0; i < positioned.length; i++) {
      for (let j = i + 1; j < positioned.length; j++) {
        const A = positioned[i];
        const B = positioned[j];
        const sameLang = A.incident.language === B.incident.language;
        const sameFw =
          A.incident.framework &&
          A.incident.framework !== "None / Vanilla" &&
          A.incident.framework === B.incident.framework;
        if (sameFw || sameLang) {
          connections.push({
            id: `${A.incident.id}-${B.incident.id}`,
            a: A,
            b: B,
            reason: sameFw ? A.incident.framework : A.incident.language,
          });
        }
      }
    }

    return { positioned, connections };
  }, [props]);

  if (props.variant === "ambient") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="devrecall-grid-bg absolute inset-0 opacity-70" />
        <svg
          viewBox="0 0 900 240"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-55"
        >
          {AMBIENT_EDGES.map(([i, j], idx) => (
            <MemoryConnection
              key={idx}
              x1={AMBIENT_NODES[i].x}
              y1={AMBIENT_NODES[i].y}
              x2={AMBIENT_NODES[j].x}
              y2={AMBIENT_NODES[j].y}
            />
          ))}
          {AMBIENT_NODES.map((node) => (
            <motion.g
              key={node.id}
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      x: [0, node.dx, 0],
                      y: [0, node.dy, 0],
                    }
              }
              transition={{
                duration: 9,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <MemoryNode
                x={node.x}
                y={node.y}
                label=""
                status="ambient"
              />
            </motion.g>
          ))}
        </svg>
      </div>
    );
  }

  const { positioned, connections } = interactiveLayout;
  const selectedItem =
    positioned.find((p) => p.incident.id === selectedId)?.incident ?? null;
  const svgHeight = Math.max(250, Math.ceil(positioned.length / 3) * 95 + 50);

  return (
    <div className="reflective-panel relative overflow-hidden rounded-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#72D9C5]" />
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
              Incident Memory Field
            </h2>
            <p className="text-xs text-[#89958D]">
              Nodes represent recorded incidents linked by shared language or framework. Select any node to inspect.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-[#89958D]">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#C5F36B]" /> Resolved
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#FF735F]" /> Unresolved
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#EAB76C]" /> Open
          </span>
        </div>
      </div>

      {positioned.length === 0 ? (
        <div className="devrecall-grid-bg flex h-56 flex-col items-center justify-center p-6 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-[#72D9C5]">
            Pond Surface Calm · 0 Incident Nodes
          </p>
          <p className="mt-1 max-w-md text-xs text-[#89958D]">
            Investigate an incident in Forensic Lab or load demo memory to populate interactive incident nodes and connections.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12">
          <div
            onPointerMove={(e) => {
              if (shouldReduceMotion) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setCursor({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                active: true,
              });
            }}
            onPointerLeave={() =>
              setCursor((prev) => ({ ...prev, active: false }))
            }
            className="devrecall-grid-bg relative overflow-x-auto bg-[#080D0C] lg:col-span-8"
          >
            {cursor.active && !shouldReduceMotion && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(280px circle at ${cursor.x}px ${cursor.y}px, rgba(114, 217, 197, 0.08), transparent 70%)`,
                }}
              />
            )}

            <svg
              viewBox={`0 0 820 ${svgHeight}`}
              className="min-w-[640px] w-full"
            >
              {connections.map((conn) => {
                const isHighlighted =
                  selectedId !== null &&
                  (conn.a.incident.id === selectedId ||
                    conn.b.incident.id === selectedId);
                return (
                  <MemoryConnection
                    key={conn.id}
                    x1={conn.a.x}
                    y1={conn.a.y}
                    x2={conn.b.x}
                    y2={conn.b.y}
                    highlighted={isHighlighted}
                    dimmed={selectedId !== null && !isHighlighted}
                  />
                );
              })}

              {positioned.map((item) => (
                <MemoryNode
                  key={item.incident.id}
                  x={item.x}
                  y={item.y}
                  label={item.incident.title}
                  sublabel={`${item.incident.id} · ${item.incident.language}`}
                  status={item.incident.status}
                  selected={selectedId === item.incident.id}
                  onClick={() =>
                    setSelectedId((prev) =>
                      prev === item.incident.id ? null : item.incident.id
                    )
                  }
                />
              ))}
            </svg>
          </div>

          <div className="border-t border-white/[0.09] bg-[#111917] p-4 lg:col-span-4 lg:border-t-0 lg:border-l">
            {selectedItem ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#72D9C5]">
                    {selectedItem.id}
                  </span>
                  <button
                    type="button"
                    aria-label="Close selected node"
                    onClick={() => setSelectedId(null)}
                    className="rounded p-1 text-[#89958D] hover:bg-[#19221F] hover:text-[#F0F5F0]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedItem.status} />
                  <SeverityBadge severity={selectedItem.severity} />
                </div>

                <h3 className="text-sm font-semibold text-[#F0F5F0]">
                  {selectedItem.title}
                </h3>

                <p className="text-xs leading-relaxed text-[#89958D]">
                  <span className="font-mono text-[10px] uppercase text-[#F0F5F0]">
                    Root Cause:{" "}
                  </span>
                  {selectedItem.diagnosis?.rootCause}
                </p>

                <Link
                  href={`/incidents?id=${encodeURIComponent(selectedItem.id)}`}
                  className="inline-flex items-center gap-1 font-mono text-xs text-[#C5F36B] hover:underline"
                >
                  Open in Archive
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-center text-xs text-[#89958D]">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#72D9C5]">
                  Node Inspector
                </p>
                <p className="mt-1.5 leading-relaxed">
                  Click any incident node in the field to trigger a pond ripple and inspect its root cause and resolution status.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
