"use client";

import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  p: number;
  setP: (v: number) => void;
  restarts: number;
  setRestarts: (v: number) => void;
  maxRestarts: number;
  seed: number;
  setSeed: (v: number) => void;
  onSolve: () => void;
  loading: boolean;
  nodeCount: number;
  children?: ReactNode;
}

export default function AlgorithmSettings({
  p,
  setP,
  restarts,
  setRestarts,
  maxRestarts,
  seed,
  setSeed,
  onSolve,
  loading,
  nodeCount,
  children,
}: Props) {
  const canSolve = !loading && nodeCount >= 2;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <p className="text-sm text-muted-foreground">
          QAOA is compared head-to-head with Goemans-Williamson, the classical benchmark with a 0.878 approximation
          guarantee.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="param-p">QAOA layers (p)</Label>
            <Input
              id="param-p"
              type="number"
              min={1}
              max={3}
              value={p}
              onChange={(e) => setP(Math.max(1, Math.min(3, parseInt(e.target.value) || 1)))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="param-restarts">Restarts</Label>
            <Input
              id="param-restarts"
              type="number"
              min={1}
              max={maxRestarts}
              value={restarts}
              onChange={(e) => setRestarts(Math.max(1, Math.min(maxRestarts, parseInt(e.target.value) || 1)))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="param-seed">Seed</Label>
            <Input
              id="param-seed"
              type="number"
              min={0}
              value={seed}
              onChange={(e) => setSeed(Math.max(0, parseInt(e.target.value) || 0))}
            />
          </div>
        </div>

        {children}

        <div className="flex flex-col gap-2">
          <Button onClick={onSolve} disabled={!canSolve} variant="default" className="w-full">
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Solving...
              </>
            ) : (
              "Solve"
            )}
          </Button>
          {nodeCount < 2 && !loading && (
            <p className="text-xs text-muted-foreground text-center">Need at least 2 nodes</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
