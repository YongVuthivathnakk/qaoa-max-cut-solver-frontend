"use client";

import { useEffect, useRef, useState } from "react";
import { sweepNoise } from "@/lib/api";
import type { SolveRequest, SweepResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";
import SweepChart from "./SweepChart";

const SWEEP_VALUES = { p: [1, 2, 3], p2: [0, 0.005, 0.01, 0.02, 0.05, 0.1] } as const;
const MAX_SWEEP_NODES = 6;

export default function SweepCard({ request }: { request: SolveRequest }) {
  const [kind, setKind] = useState<"p" | "p2">("p");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ kind: "p" | "p2"; data: SweepResponse } | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const tooBig = request.nodes.length > MAX_SWEEP_NODES;

  async function run() {
    if (!request.noise) return;
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setRunning(true);
    setError(null);
    try {
      const data = await sweepNoise(
        {
          nodes: request.nodes,
          edges: request.edges,
          noise: request.noise,
          mitigation: request.mitigation,
          objective: request.objective,
          restarts: Math.min(request.restarts ?? 5, 5),
          seed: request.seed,
          sweep: { kind, values: [...SWEEP_VALUES[kind]] },
        },
        ctrl.signal,
      );
      setResult({ kind, data });
    } catch (err) {
      if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : "Sweep failed");
    } finally {
      if (controller.current === ctrl) {
        controller.current = null;
        setRunning(false);
      }
    }
  }

  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setRunning(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Re-optimizes QAOA at each point with the same noise and mitigation settings, to find where extra layers stop
        helping. Each depth also starts from the previous depth&apos;s best angles plus a zero layer.
      </p>
      {tooBig ? (
        <p className="text-sm text-muted-foreground">
          Sweeps are limited to graphs with at most {MAX_SWEEP_NODES} nodes.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="sweep-kind" className="text-sm text-muted-foreground">
            Sweep over
          </label>
          <select
            id="sweep-kind"
            value={kind}
            disabled={running}
            onChange={(e) => setKind(e.target.value as "p" | "p2")}
            className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          >
            <option value="p">depth p = 1, 2, 3</option>
            <option value="p2">2-qubit error p₂ (at p = 1)</option>
          </select>
          {running ? (
            <Button variant="outline" size="sm" onClick={cancel}>
              Cancel
            </Button>
          ) : (
            <Button size="sm" onClick={run}>
              Run sweep
            </Button>
          )}
          {running && (
            <span className="text-sm text-muted-foreground" role="status">
              Running…
            </span>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {result && (
        <SweepChart points={result.data.points} randomGuess={result.data.random_guess_ratio} kind={result.kind} />
      )}
    </div>
  );
}
