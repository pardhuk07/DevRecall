"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Maximize2, Network, Search, ZoomIn, ZoomOut } from "lucide-react";
import type { IncidentRecord, MemoryVaultItem } from "@/types/devrecall";

type NodeKind = "language" | "framework" | "incident" | "rootCause" | "solution";

interface GraphNode {
  id: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
  details: string;
  status?: string;
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
}

interface MemoryGraphProps {
  incidents: IncidentRecord[];
  memories?: MemoryVaultItem[];
}

const COLUMN_X: Record<NodeKind, number> = {
  language: 95,
  framework: 300,
  incident: 520,
  rootCause: 750,
  solution: 980,
};

const KIND_LABELS: Record<NodeKind, string> = {
  language: "Language",
  framework: "Framework",
  incident: "Incident",
  rootCause: "Root Cause",
  solution: "Outcome / Fix",
};

const KIND_PALETTE: Record<
  NodeKind,
  { fill: string; stroke: string; text: string; tag: string }
> = {
  language: {
    fill: "#19221F",
    stroke: "#C5F36B",
    text: "#F0F5F0",
    tag: "#C5F36B",
  },
  framework: {
    fill: "#111917",
    stroke: "#72D9C5",
    text: "#F0F5F0",
    tag: "#72D9C5",
  },
  incident: {
    fill: "#111917",
    stroke: "rgba(255,255,255,0.22)",
    text: "#F0F5F0",
    tag: "#89958D",
  },
  rootCause: {
    fill: "#181211",
    stroke: "#FF735F",
    text: "#F0F5F0",
    tag: "#FF735F",
  },
  solution: {
    fill: "#101B16",
    stroke: "#C5F36B",
    text: "#F0F5F0",
    tag: "#C5F36B",
  },
};

export function MemoryGraph({ incidents, memories = [] }: MemoryGraphProps) {
  const shouldReduceMotion = useReducedMotion();
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 16, y: 20 });
  const [dragging, setDragging] = useState<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | NodeKind>("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const nodeMap = new Map<string, GraphNode>();
    const edgeMap = new Map<string, GraphEdge>();
    const colCounts: Record<NodeKind, number> = {
      language: 0,
      framework: 0,
      incident: 0,
      rootCause: 0,
      solution: 0,
    };

    const ensureNode = (
      id: string,
      label: string,
      kind: NodeKind,
      details: string,
      status?: string
    ) => {
      if (nodeMap.has(id)) return;
      const idx = colCounts[kind];
      colCounts[kind] += 1;
      nodeMap.set(id, {
        id,
        label: label.length > 26 ? `${label.slice(0, 24)}…` : label,
        kind,
        x: COLUMN_X[kind],
        y: 44 + idx * 78,
        details,
        status,
      });
    };

    const addEdge = (from: string, to: string) => {
      const id = `${from}->${to}`;
      if (!edgeMap.has(id)) {
        edgeMap.set(id, { id, from, to });
      }
    };

    for (const inc of incidents.slice(0, 10)) {
      const lang = inc.language || "Other";
      const fw =
        inc.framework && inc.framework !== "None / Vanilla"
          ? inc.framework
          : `${lang} Core`;
      const rcText = inc.diagnosis?.rootCause || "Root cause pending";
      const solText =
        inc.status === "resolved"
          ? inc.feedback?.chosenSolution ||
            inc.diagnosis?.solutions?.[0]?.title ||
            "Confirmed Fix"
          : inc.status === "unresolved"
            ? `Unresolved: ${inc.feedback?.developerNotes || "Attempt failed"}`
            : inc.diagnosis?.solutions?.[0]?.title || "Suggested Fix (Open)";

      const langId = `lang:${lang}`;
      const fwId = `fw:${lang}:${fw}`;
      const incId = `inc:${inc.id}`;
      const rcId = `rc:${rcText.toLowerCase().slice(0, 48)}`;
      const solId = `sol:${inc.status}:${solText.toLowerCase().slice(0, 48)}`;

      ensureNode(langId, lang, "language", `Programming language: ${lang}`);
      ensureNode(fwId, fw, "framework", `Framework / Runtime: ${fw} (${lang})`);
      ensureNode(
        incId,
        `${inc.id}: ${inc.title}`,
        "incident",
        `${inc.title}\nSeverity: ${inc.severity} · Status: ${inc.status}\nError: ${inc.errorMessage.slice(0, 220)}`,
        inc.status
      );
      ensureNode(rcId, rcText, "rootCause", `Root Cause: ${rcText}`);
      ensureNode(
        solId,
        solText,
        "solution",
        `Outcome (${inc.status.toUpperCase()}): ${solText}`,
        inc.status
      );

      addEdge(langId, fwId);
      addEdge(fwId, incId);
      addEdge(incId, rcId);
      addEdge(rcId, solId);
    }

    return {
      nodes: Array.from(nodeMap.values()),
      edges: Array.from(edgeMap.values()),
    };
  }, [incidents]);

  const queryLower = search.trim().toLowerCase();
  const visibleNodeIds = useMemo(() => {
    const set = new Set<string>();
    for (const n of nodes) {
      if (kindFilter !== "all" && n.kind !== kindFilter) continue;
      if (
        queryLower &&
        !n.label.toLowerCase().includes(queryLower) &&
        !n.details.toLowerCase().includes(queryLower)
      ) {
        continue;
      }
      set.add(n.id);
    }
    return set;
  }, [nodes, kindFilter, queryLower]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const maxY = Math.max(360, ...nodes.map((n) => n.y + 80));

  if (incidents.length === 0) {
    return (
      <section className="reflective-panel rounded-md p-8 text-center">
        <Network className="mx-auto h-6 w-6 text-[#72D9C5]" />
        <h3 className="mt-2.5 text-sm font-semibold text-[#F0F5F0]">
          Neural Pond Graph Empty
        </h3>
        <p className="mt-1 text-xs text-[#89958D]">
          Investigate an error or load demo memory to visualize real relationships
          between languages, frameworks, incidents, root causes, and solutions.
          {memories.length > 0
            ? ` (${memories.length} memories stored in Hindsight.)`
            : ""}
        </p>
      </section>
    );
  }

  return (
    <section className="reflective-panel overflow-hidden rounded-md">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] bg-[#0B1210] px-4 py-3">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#72D9C5]" />
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F0F5F0]">
              Engineering Memory Graph
            </h2>
            <p className="text-[11px] text-[#89958D]">
              Derived from {Math.min(incidents.length, 10)} recent incident(s) · Drag canvas to pan, select nodes for ripple inspection
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#89958D]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter nodes..."
              className="w-40 rounded border border-white/[0.1] bg-[#080D0C] py-1 pl-8 pr-2 text-xs text-[#F0F5F0] placeholder:text-[#5F6B64] focus:border-[#72D9C5] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter node type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as "all" | NodeKind)}
            className="rounded border border-white/[0.1] bg-[#080D0C] px-2 py-1 text-xs text-[#F0F5F0]"
          >
            <option value="all">All Layers</option>
            <option value="language">Languages</option>
            <option value="framework">Frameworks</option>
            <option value="incident">Incidents</option>
            <option value="rootCause">Root Causes</option>
            <option value="solution">Solutions</option>
          </select>

          <div className="flex items-center rounded border border-white/[0.1] bg-[#080D0C]">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.12).toFixed(2)))}
              className="p-1.5 text-[#89958D] hover:text-[#F0F5F0]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[10px] text-[#89958D]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.12).toFixed(2)))}
              className="p-1.5 text-[#89958D] hover:text-[#F0F5F0]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset graph view"
              onClick={() => {
                setZoom(0.92);
                setPan({ x: 16, y: 20 });
              }}
              className="border-l border-white/[0.1] p-1.5 text-[#89958D] hover:text-[#F0F5F0]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas + Selected Node Inspector */}
      <div className="grid lg:grid-cols-12">
        <div
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("[data-graph-node]")) return;
            setDragging({
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            });
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({
              x: dragging.origX + (e.clientX - dragging.startX),
              y: dragging.origY + (e.clientY - dragging.startY),
            });
          }}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
          className="devrecall-grid-bg relative h-[410px] overflow-x-auto overflow-y-hidden bg-[#080D0C] lg:col-span-9 cursor-grab active:cursor-grabbing"
        >
          {/* Column Headers */}
          <div className="pointer-events-none absolute top-2.5 left-3 z-10 flex flex-wrap gap-2">
            {(Object.keys(KIND_LABELS) as NodeKind[]).map((k) => (
              <span
                key={k}
                className="rounded border border-white/[0.1] bg-[#111917]/90 px-2 py-0.5 font-mono text-[10px] text-[#89958D]"
              >
                {KIND_LABELS[k]}
              </span>
            ))}
          </div>

          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 1160 ${maxY}`}
            className="min-w-[720px] select-none"
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {edges.map((edge) => {
                const fromNode = nodes.find((n) => n.id === edge.from);
                const toNode = nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;
                const activeEdge =
                  selectedNodeId === fromNode.id || selectedNodeId === toNode.id;
                const dimmed =
                  !visibleNodeIds.has(fromNode.id) &&
                  !visibleNodeIds.has(toNode.id);

                return (
                  <path
                    key={edge.id}
                    d={`M ${fromNode.x + 84} ${fromNode.y + 22} C ${
                      fromNode.x + 140
                    } ${fromNode.y + 22}, ${toNode.x - 140} ${
                      toNode.y + 22
                    }, ${toNode.x - 84} ${toNode.y + 22}`}
                    fill="none"
                    stroke={
                      activeEdge
                        ? "#72D9C5"
                        : dimmed
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(114,217,197,0.28)"
                    }
                    strokeWidth={activeEdge ? 1.8 : 1.2}
                    opacity={dimmed ? 0.35 : 0.9}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const palette = KIND_PALETTE[node.kind];
                const isSelected = node.id === selectedNodeId;
                const isVisible = visibleNodeIds.has(node.id);
                const unresolvedSolution =
                  node.kind === "solution" && node.status === "unresolved";

                return (
                  <g
                    key={node.id}
                    data-graph-node="true"
                    transform={`translate(${node.x - 84}, ${node.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                    opacity={isVisible ? 1 : 0.22}
                  >
                    {isSelected && !shouldReduceMotion && (
                      <motion.rect
                        x={-6}
                        y={-6}
                        width={180}
                        height={56}
                        rx={8}
                        fill="none"
                        stroke="#72D9C5"
                        strokeWidth={1.2}
                        initial={{ opacity: 0.85 }}
                        animate={{ opacity: [0.85, 0.2, 0.85] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                      />
                    )}
                    <rect
                      width={168}
                      height={44}
                      rx={4}
                      fill={unresolvedSolution ? "#1E1211" : palette.fill}
                      stroke={
                        isSelected
                          ? "#C5F36B"
                          : unresolvedSolution
                            ? "#FF735F"
                            : palette.stroke
                      }
                      strokeWidth={isSelected ? 2 : 1.15}
                    />
                    <text
                      x={10}
                      y={16}
                      fontSize={8.5}
                      fontFamily="monospace"
                      fill={unresolvedSolution ? "#FF735F" : palette.tag}
                    >
                      {KIND_LABELS[node.kind].toUpperCase()}
                    </text>
                    <text
                      x={10}
                      y={32}
                      fontSize={11}
                      fontWeight={600}
                      fill={palette.text}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Details Panel */}
        <div className="border-t border-white/[0.09] bg-[#111917] p-4 lg:col-span-3 lg:border-t-0 lg:border-l">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#72D9C5]">
            Node Inspector
          </p>
          {selectedNode ? (
            <div className="mt-3 space-y-2.5">
              <span className="inline-block rounded border border-white/[0.12] bg-[#080D0C] px-2 py-0.5 font-mono text-[10px] uppercase text-[#C5F36B]">
                {KIND_LABELS[selectedNode.kind]}
              </span>
              <h3 className="text-sm font-semibold text-[#F0F5F0] break-words">
                {selectedNode.label}
              </h3>
              <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#89958D]">
                {selectedNode.details}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#89958D]">
              Select any node in the Neural Pond graph to illuminate its connections and inspect linked incident details.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
