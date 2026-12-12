"use client";

import type { Dispatch } from "react";
import type { GraphState, GraphAction } from "@/lib/graph-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Partitions = Record<number, 0 | 1> | null;

function nodeColor(id: number, partitions: Partitions): string {
  if (!partitions) return "#9c9c9c";
  return partitions[id] === 1 ? "#00b894" : "#257de0";
}

function edgeStyle(source: number, target: number, partitions: Partitions) {
  if (!partitions) return { color: "#d4d4d4", width: 2, dash: "" };
  if (partitions[source] !== partitions[target]) return { color: "#f47230", width: 4, dash: "" };
  return { color: "#93c5fd", width: 2, dash: "5 5" };
}

const NODE_RADIUS = 18;

/** Graph drawing; with partitions, nodes are colored by side and cut edges are thick orange. */
export function GraphView({
  graph,
  partitions,
  compact = false,
}: {
  graph: GraphState;
  partitions: Partitions;
  compact?: boolean;
}) {
  return (
    <div>
      <svg
        viewBox="0 0 500 400"
        className="w-full rounded-lg border border-border bg-muted/30 select-none"
        style={compact ? { maxHeight: 220 } : undefined}
        role="img"
        aria-label={partitions ? "Graph colored by partition, cut edges highlighted" : "Graph"}
      >
        {graph.edges.map((edge) => {
          const src = graph.nodes.find((n) => n.id === edge.source);
          const tgt = graph.nodes.find((n) => n.id === edge.target);
          if (!src || !tgt) return null;
          const { color, width, dash } = edgeStyle(edge.source, edge.target, partitions);
          return (
            <line
              key={`${edge.source}-${edge.target}`}
              x1={src.x}
              y1={src.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke={color}
              strokeWidth={width}
              strokeDasharray={dash}
              strokeLinecap="round"
            />
          );
        })}
        {graph.nodes.map((node) => (
          <g key={node.id}>
            <circle
              cx={node.x}
              cy={node.y}
              r={NODE_RADIUS}
              fill={nodeColor(node.id, partitions)}
              stroke="#fff"
              strokeWidth={2}
            />
            <text
              x={node.x}
              y={node.y + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={12}
              fontWeight="bold"
              fill="#fff"
              pointerEvents="none"
            >
              {node.id}
            </text>
          </g>
        ))}
      </svg>
      {partitions && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-full bg-[#257de0]" />
            Partition 0
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-3 rounded-full bg-[#00b894]" />
            Partition 1
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-4 h-1 bg-[#f47230]" />
            Cut edge (thick)
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-4 border-t-2 border-dashed border-[#93c5fd]" />
            Uncut (dashed)
          </span>
        </div>
      )}
    </div>
  );
}

export default function GraphCanvas({
  graph,
  partitions,
}: {
  graph: GraphState;
  dispatch: Dispatch<GraphAction>;
  partitions: Partitions;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Graph
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {graph.nodes.length} nodes · {graph.edges.length} edges
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <GraphView graph={graph} partitions={partitions} />
      </CardContent>
    </Card>
  );
}
