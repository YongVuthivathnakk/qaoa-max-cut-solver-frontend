"use client";

import { useReducer, useState } from "react";
import { useRouter } from "next/navigation";
import { solveProblem } from "@/lib/api";
import type { NoiseConfig, MitigationConfig, ObjectiveConfig, SolveRequest } from "@/lib/api";
import type { GraphState, GraphAction, CanvasNode } from "@/lib/graph-types";
import { GRAPH_PRESETS, randomGuessRatio } from "@/lib/graph-presets";
import GraphCanvas from "../GraphCanvas";
import Logo from "../Logo";
import AlgorithmSettings from "../AlgorithmSettings";
import NoiseSettings, { NOISE_PRESETS } from "../NoiseSettings";
import { REQUEST_KEY, RESULT_KEY } from "@/lib/session-keys";
import { DEFAULT_SIMULATOR, type Simulator } from "@/lib/simulators";

const ALGORITHMS = ["qaoa", "goemans_williamson"];
const MAX_RESTARTS = 20;
const MAX_NOISY_RESTARTS = 10;

function graphReducer(state: GraphState, action: GraphAction): GraphState {
  switch (action.type) {
    case "ADD_NODE": {
      const maxId = state.nodes.length === 0 ? -1 : Math.max(...state.nodes.map((n) => n.id));
      const newNode: CanvasNode = { id: maxId + 1, x: action.x, y: action.y };
      return { ...state, nodes: [...state.nodes, newNode] };
    }
    case "REMOVE_NODE":
      return {
        nodes: state.nodes.filter((n) => n.id !== action.id),
        edges: state.edges.filter((e) => e.source !== action.id && e.target !== action.id),
      };
    case "ADD_EDGE": {
      if (action.source === action.target) return state;
      const exists = state.edges.some(
        (e) =>
          (e.source === action.source && e.target === action.target) ||
          (e.source === action.target && e.target === action.source),
      );
      if (exists) return state;
      return { ...state, edges: [...state.edges, { source: action.source, target: action.target }] };
    }
    case "REMOVE_EDGE":
      return {
        ...state,
        edges: state.edges.filter(
          (e) =>
            !(e.source === action.source && e.target === action.target) &&
            !(e.source === action.target && e.target === action.source),
        ),
      };
    case "RESET":
      return { nodes: [], edges: [] };
    case "LOAD_PRESET":
      return action.graph;
    default:
      return state;
  }
}

const TYPICAL = NOISE_PRESETS[1];
const DEFAULT_NOISE: NoiseConfig = {
  p1: TYPICAL.p1,
  p2: TYPICAL.p2,
  readout: TYPICAL.readout,
  shots: 4096,
  train_on: "noisy",
  shot_noise_in_optimizer: false,
};
const DEFAULT_MITIGATION: MitigationConfig = {
  readout: true,
  zne: true,
  zne_factors: [1, 3, 5],
  zne_method: "richardson",
};
const DEFAULT_OBJECTIVE: ObjectiveConfig = { type: "mean", alpha: 1.0 };

export default function AppShell() {
  const router = useRouter();
  const [presetId, setPresetId] = useState(GRAPH_PRESETS[0].id);
  const [graph, dispatch] = useReducer(graphReducer, GRAPH_PRESETS[0].graph);
  const [simulator, setSimulator] = useState<Simulator>(DEFAULT_SIMULATOR);
  const [p, setP] = useState(1);
  const [restarts, setRestarts] = useState(10);
  const [seed, setSeed] = useState(42);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [noiseEnabled, setNoiseEnabled] = useState(false);
  const [noise, setNoise] = useState<NoiseConfig>(DEFAULT_NOISE);
  const [mitigation, setMitigation] = useState<MitigationConfig>(DEFAULT_MITIGATION);
  const [objective, setObjective] = useState<ObjectiveConfig>(DEFAULT_OBJECTIVE);

  const preset = GRAPH_PRESETS.find((g) => g.id === presetId) ?? GRAPH_PRESETS[0];
  const noiseActive = noiseEnabled && graph.nodes.length <= 8;

  function selectPreset(id: string) {
    const next = GRAPH_PRESETS.find((g) => g.id === id);
    if (!next) return;
    setPresetId(id);
    dispatch({ type: "LOAD_PRESET", graph: next.graph });
  }

  function toggleNoise(on: boolean) {
    setNoiseEnabled(on);
    if (on) setRestarts((r) => Math.min(r, MAX_NOISY_RESTARTS));
  }

  async function handleSolve() {
    setLoading(true);
    setError(null);
    try {
      const req: SolveRequest = {
        nodes: graph.nodes.map((n) => n.id),
        edges: graph.edges.map((e) => [e.source, e.target] as [number, number]),
        p,
        restarts,
        seed,
        algorithms: ALGORITHMS,
        backend: simulator,
        shots: 1024, // measurement shots; only Qiskit Aer uses them
        noise: noiseActive ? noise : null,
        mitigation: noiseActive ? mitigation : null,
        objective: noiseActive ? objective : null,
      };
      const res = await solveProblem(req);
      sessionStorage.setItem(RESULT_KEY, JSON.stringify(res));
      sessionStorage.setItem(REQUEST_KEY, JSON.stringify(req));
      router.push("/results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-6 py-4">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <div>
            <h1 className="text-xl font-bold text-foreground">QAOA Max-Cut Solver</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              QAOA vs Goemans-Williamson on Max-Cut, ideal and noisy
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Graph presets">
          <span className="text-sm text-muted-foreground mr-1">Graph:</span>
          {GRAPH_PRESETS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === presetId}
              onClick={() => selectPreset(g.id)}
              className={`rounded-md border px-3 py-1 text-sm transition-colors ${
                g.id === presetId ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
              }`}
            >
              {g.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">
            max cut {preset.maxCut} · random-guess ratio {randomGuessRatio(preset).toFixed(3)}
          </span>
        </div>

        <GraphCanvas graph={graph} dispatch={dispatch} partitions={null} />

        <AlgorithmSettings
          simulator={simulator}
          setSimulator={setSimulator}
          p={p}
          setP={setP}
          restarts={restarts}
          setRestarts={setRestarts}
          maxRestarts={noiseEnabled ? MAX_NOISY_RESTARTS : MAX_RESTARTS}
          seed={seed}
          setSeed={setSeed}
          onSolve={handleSolve}
          loading={loading}
          nodeCount={graph.nodes.length}
        >
          <NoiseSettings
            enabled={noiseEnabled}
            onEnabledChange={toggleNoise}
            noise={noise}
            onNoiseChange={setNoise}
            mitigation={mitigation}
            onMitigationChange={setMitigation}
            objective={objective}
            onObjectiveChange={setObjective}
            nodeCount={graph.nodes.length}
            edgeCount={graph.edges.length}
            p={p}
            restarts={restarts}
          />
        </AlgorithmSettings>

        {error && (
          <div
            role="alert"
            className="w-full rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive text-left"
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
