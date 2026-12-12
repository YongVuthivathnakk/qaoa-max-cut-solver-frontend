export interface CanvasNode {
  id: number;
  x: number;
  y: number;
}
export interface CanvasEdge {
  source: number;
  target: number;
}
export interface GraphState {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export type GraphAction =
  | { type: "ADD_NODE"; x: number; y: number }
  | { type: "REMOVE_NODE"; id: number }
  | { type: "ADD_EDGE"; source: number; target: number }
  | { type: "REMOVE_EDGE"; source: number; target: number }
  | { type: "RESET" }
  | { type: "LOAD_PRESET"; graph: GraphState };

export function bitstringToPartitions(bitstring: string, orderedNodeIds: number[]): Record<number, 0 | 1> {
  const result: Record<number, 0 | 1> = {};
  orderedNodeIds.forEach((nodeId, i) => {
    result[nodeId] = bitstring[bitstring.length - 1 - i] === "1" ? 1 : 0;
  });
  return result;
}
