"use client";

import React, { useMemo, useState } from "react";
import {
  Maximize2,
  Network,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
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
  language: 90,
  framework: 290,
  incident: 510,
  rootCause: 740,
  solution: 970,
};

const KIND_LABELS: Record<NodeKind, string> = {
  language: "Language",
  framework: "Framework",
  incident: "Incident",
  rootCause: "Root Cause",
  solution: "Outcome / Fix",
};

const KIND_COLORS: Record<NodeKind, { fill: string; stroke: string; text: string }> = {
  language: { fill: "#171A1F", stroke: "#171A1F", text: "#C5F36B" },
  framework: { fill: "#FFFFFF", stroke: "#547DAA", text: "#20242A" },
  incident: { fill: "#FAFAF7", stroke: "#20242A", text: "#20242A" },
  rootCause: { fill: "#FFF8F6", stroke: "#D95D52", text: "#8F2D24" },
  solution: { fill: "#F2F9F5", stroke: "#438B68", text: "#23543C" },
};

export function MemoryGraph({ incidents, memories = [] }: MemoryGraphProps) {
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 16, y: 16 });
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
        label: label.length > 28 ? `${label.slice(0, 26)}…` : label,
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

    // Derive nodes strictly from real incidents (cap at 10 recent incidents for readability)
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

  const maxY = Math.max(340, ...nodes.map((n) => n.y + 80));

  if (incidents.length === 0) {
    return (
      <section className="rounded border border-[#E0E2DC] bg-white p-8 text-center">
        <Network className="mx-auto h-6 w-6 text-[#9AA0A8]" />
        <h3 className="mt-2.5 text-sm font-semibold text-[#20242A]">
          Engineering Memory Graph Empty
        </h3>
        <p className="mt-1 text-xs text-[#777D85]">
          Investigate an error or load demo memory to visualize real relationships
          between languages, frameworks, incidents, root causes, and solutions.
          {memories.length > 0
            ? ` (${memories.length} raw memories exist in Hindsight.)`
            : ""}
        </p>
      </section>
    );
  }

  return (
    <section className="rounded border border-[#E0E2DC] bg-white">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E0E2DC] bg-[#FAFAF7] px-4 py-3">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#20242A]" />
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#20242A]">
              Engineering Memory Graph
            </h2>
            <p className="text-[11px] text-[#777D85]">
              Derived from {Math.min(incidents.length, 10)} recent incident(s) · Drag canvas to pan, click nodes to inspect
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#777D85]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter nodes..."
              className="w-40 rounded border border-[#E0E2DC] bg-white py-1 pl-8 pr-2 text-xs text-[#20242A] focus:border-[#20242A] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter node type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as "all" | NodeKind)}
            className="rounded border border-[#E0E2DC] bg-white px-2 py-1 text-xs text-[#20242A]"
          >
            <option value="all">All Layers</option>
            <option value="language">Languages</option>
            <option value="framework">Frameworks</option>
            <option value="incident">Incidents</option>
            <option value="rootCause">Root Causes</option>
            <option value="solution">Solutions</option>
          </select>

          <div className="flex items-center rounded border border-[#E0E2DC] bg-white">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.12).toFixed(2)))}
              className="p-1.5 text-[#5A6068] hover:text-[#20242A]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[10px] text-[#5A6068]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.12).toFixed(2)))}
              className="p-1.5 text-[#5A6068] hover:text-[#20242A]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset graph view"
              onClick={() => {
                setZoom(0.92);
                setPan({ x: 16, y: 16 });
              }}
              className="border-l border-[#E0E2DC] p-1.5 text-[#5A6068] hover:text-[#20242A]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas + Selected Node Inspector */}
      <div className="grid lg:grid-cols-12">
        <div
          className="relative h-[400px] overflow-hidden bg-[#F5F5F1] lg:col-span-9 cursor-grab active:cursor-grabbing"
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
        >
          {/* Column Headers */}
          <div className="pointer-events-none absolute top-2 left-3 z-10 flex gap-2">
            {(Object.keys(KIND_LABELS) as NodeKind[]).map((k) => (
              <span
                key={k}
                className="rounded border border-[#E0E2DC] bg-white/90 px-2 py-0.5 font-mono text-[10px] text-[#5A6068]"
              >
                {KIND_LABELS[k]}
              </span>
            ))}
          </div>

          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 1160 ${maxY}`}
            className="select-none"
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {edges.map((edge) => {
                const fromNode = nodes.find((n) => n.id === edge.from);
                const toNode = nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;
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
                    stroke={dimmed ? "#E0E2DC" : "#9AA0A8"}
                    strokeWidth={dimmed ? 1 : 1.5}
                    opacity={dimmed ? 0.45 : 0.85}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const palette = KIND_COLORS[node.kind];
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
                    opacity={isVisible ? 1 : 0.25}
                  >
                    <rect
                      width={168}
                      height={44}
                      rx={4}
                      fill={unresolvedSolution ? "#FFF5F4" : palette.fill}
                      stroke={
                        isSelected
                          ? "#C5F36B"
                          : unresolvedSolution
                            ? "#D95D52"
                            : palette.stroke
                      }
                      strokeWidth={isSelected ? 2.5 : 1.25}
                    />
                    <text
                      x={10}
                      y={16}
                      fontSize={9}
                      fontFamily="monospace"
                      fill={
                        node.kind === "language" ? "#9AA0A8" : "#777D85"
                      }
                    >
                      {KIND_LABELS[node.kind].toUpperCase()}
                    </text>
                    <text
                      x={10}
                      y={32}
                      fontSize={11}
                      fontWeight={600}
                      fill={unresolvedSolution ? "#B33D33" : palette.text}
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
        <div className="border-t border-[#E0E2DC] bg-white p-4 lg:col-span-3 lg:border-t-0 lg:border-l">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777D85]">
            Node Inspector
          </p>
          {selectedNode ? (
            <div className="mt-3 space-y-2.5">
              <span className="inline-block rounded border border-[#E0E2DC] bg-[#FAFAF7] px-2 py-0.5 font-mono text-[10px] uppercase text-[#20242A]">
                {KIND_LABELS[selectedNode.kind]}
              </span>
              <h3 className="text-sm font-semibold text-[#20242A] break-words">
                {selectedNode.label}
              </h3>
              <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#4A5058]">
                {selectedNode.details}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#777D85]">
              Select any node in the graph to inspect linked error signatures,
              root causes, or developer-confirmed resolutions.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
