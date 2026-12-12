import type { GraphState } from "./graph-types";

export interface GraphPreset {
  id: string;
  label: string;
  graph: GraphState;
  maxCut: number;
}

function preset(
  id: string,
  label: string,
  pos: [number, number][],
  edges: [number, number][],
  maxCut: number,
): GraphPreset {
  return {
    id,
    label,
    maxCut,
    graph: {
      nodes: pos.map(([x, y], id) => ({ id, x, y })),
      edges: edges.map(([source, target]) => ({ source, target })),
    },
  };
}

const SQUARE: [number, number][] = [
  [150, 80],
  [350, 80],
  [350, 280],
  [150, 280],
];

export const GRAPH_PRESETS: GraphPreset[] = [
  preset(
    "k4",
    "K4 (complete)",
    SQUARE,
    [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
    4,
  ),
  preset(
    "cycle4",
    "4-cycle",
    SQUARE,
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
    4,
  ),
  preset(
    "paper5",
    "Paper 5-node, 8-edge",
    [
      [250, 60],
      [374, 150],
      [327, 295],
      [173, 295],
      [126, 150],
    ],
    [
      [0, 1],
      [0, 2],
      [0, 4],
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [3, 4],
    ],
    6,
  ),
];

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Node positions for a solved graph: the matching preset's layout, else a circle. */
export function graphLayout(nodes: number[], edges: [number, number][]): GraphState {
  const keys = new Set(edges.map(([a, b]) => edgeKey(a, b)));
  const match = GRAPH_PRESETS.find(
    (p) =>
      p.graph.nodes.length === nodes.length &&
      p.graph.edges.length === keys.size &&
      p.graph.edges.every((e) => keys.has(edgeKey(e.source, e.target))),
  );
  if (match) return match.graph;
  return {
    nodes: nodes.map((id, i) => {
      const a = (2 * Math.PI * i) / nodes.length - Math.PI / 2;
      return { id, x: 250 + 150 * Math.cos(a), y: 200 + 150 * Math.sin(a) };
    }),
    edges: edges.map(([source, target]) => ({ source, target })),
  };
}

/** Expected cut of a uniformly random partition, as a fraction of the max cut: (|E|/2) / max_cut. */
export function randomGuessRatio(p: GraphPreset): number {
  return p.graph.edges.length / 2 / p.maxCut;
}
