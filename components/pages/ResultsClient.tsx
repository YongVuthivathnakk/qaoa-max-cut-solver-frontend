"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { NoiseResult, QAOAResult, SolveRequest, SolveResponse } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft } from "lucide-react";
import HeadToHead from "../HeadToHead";
import PartitionHeatmap from "../PartitionHeatmap";
import ProbabilityChart, { type ProbabilitySeries } from "../ProbabilityChart";
import NoiseLadderChart, { SERIES_COLORS } from "../NoiseLadderChart";
import ZneChart from "../ZneChart";
import GateCountCard from "../GateCountCard";
import SweepCard from "../SweepCard";
import NoiseInfo from "../NoiseInfo";
import { REQUEST_KEY, RESULT_KEY } from "@/lib/session-keys";

type Loaded = { result: SolveResponse; request: SolveRequest | null };

function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function probabilitySeries(qaoa: QAOAResult): ProbabilitySeries[] {
  const noise = qaoa.noise;
  if (!noise) return [{ label: "QAOA (ideal)", color: SERIES_COLORS.ideal, probs: qaoa.probabilities }];
  const readout = noise.mitigated.find((m) => m.name === "readout");
  return [
    { label: "Ideal", color: SERIES_COLORS.ideal, probs: noise.ideal.probabilities },
    { label: "Noisy", color: SERIES_COLORS.noisy, probs: noise.noisy.probabilities },
    ...(readout ? [{ label: "Readout-mitigated", color: SERIES_COLORS.mitigated, probs: readout.probabilities }] : []),
  ];
}

function ShotsSummary({ noise, maxCut, optimal }: { noise: NoiseResult; maxCut: number; optimal: Set<string> }) {
  const mf = noise.noisy.most_frequent_bitstring;
  const readout = noise.mitigated.find((m) => m.name === "readout");
  const mark = (ok: boolean) => (ok ? "✓ optimal" : "not optimal");
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
      <dt className="text-muted-foreground">Most frequent bitstring</dt>
      <dd className="text-right">
        <span className="font-mono">{mf}</span>{" "}
        <span className="text-xs text-muted-foreground">{mark(optimal.has(mf))}</span>
      </dd>
      <dt className="text-muted-foreground">
        {noise.model.shots ? `Best of ${noise.model.shots} shots` : "Best of N shots"}
      </dt>
      <dd className="text-right tabular-nums">
        {noise.noisy.best_of_shots != null ? (
          <>
            {noise.noisy.best_of_shots}{" "}
            <span className="text-xs text-muted-foreground">{mark(noise.noisy.best_of_shots === maxCut)}</span>
          </>
        ) : (
          <span className="text-muted-foreground">exact mode</span>
        )}
      </dd>
      <dt className="text-muted-foreground">P(optimal) ideal / noisy</dt>
      <dd className="text-right tabular-nums">
        {noise.ideal.p_optimal.toFixed(3)} / {noise.noisy.p_optimal.toFixed(3)}
      </dd>
      {readout?.p_optimal != null && (
        <>
          <dt className="text-muted-foreground">P(optimal) readout-mitigated</dt>
          <dd className="text-right tabular-nums">{readout.p_optimal.toFixed(3)}</dd>
        </>
      )}
      {noise.cvar && (
        <>
          <dt className="text-muted-foreground">CVaR (α = {noise.cvar.alpha})</dt>
          <dd className="text-right tabular-nums">{noise.cvar.value.toFixed(3)}</dd>
        </>
      )}
      <dt className="text-muted-foreground">Optimizer trained on</dt>
      <dd className="text-right">{noise.model.train_on ?? "noisy"}</dd>
    </dl>
  );
}

export default function ResultsClient() {
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);

  // sessionStorage is client-only; read it after hydration to avoid SSR mismatch
  useEffect(() => {
    let next: Loaded | null = null;
    try {
      const raw = sessionStorage.getItem(RESULT_KEY);
      const rawReq = sessionStorage.getItem(REQUEST_KEY);
      if (raw) next = { result: JSON.parse(raw), request: rawReq ? JSON.parse(rawReq) : null };
    } catch {
      next = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded(next);
  }, []);

  if (loaded === undefined) return null;

  if (loaded === null) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-lg font-semibold">No results yet</h1>
        <p className="text-sm text-muted-foreground max-w-md">
          Results are kept in this browser tab only. Solve a graph on the home page and you will be brought here
          automatically; opening this page directly or in a new tab shows nothing.
        </p>
        <Link href="/" className="text-sm font-medium text-primary underline underline-offset-4">
          Go to the solver
        </Link>
      </div>
    );
  }

  const { result, request } = loaded;
  const { graph, qaoa, classical } = result;
  const gw = classical.goemans_williamson ?? Object.values(classical)[0] ?? null;
  const noise = qaoa?.noise ?? null;
  const optimal = new Set(qaoa?.optimal_bitstrings ?? []);
  const zneEntries = noise?.mitigated.filter((m) => m.zne) ?? [];

  return (
    <div className="bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => router.push("/")} className="shrink-0">
            <ChevronLeft /> Return
          </Button>
          <div className="flex-1 flex items-center gap-3 min-w-0">
            <h1 className="text-lg font-bold truncate">Results</h1>
            <Badge variant="secondary" className="shrink-0">
              Max Cut = {graph.max_cut}
            </Badge>
            <span className="text-sm text-muted-foreground hidden sm:block">
              {graph.nodes.length} nodes · {graph.edges.length} edges · random guess{" "}
              {(graph.edges.length / 2 / graph.max_cut).toFixed(3)}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-6">
        <HeadToHead graph={graph} qaoa={qaoa} gw={gw} />

        {noise && (
          <>
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground px-1 -mb-2">
              Noise &amp; mitigation (toy model)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <Section title="Ideal vs noisy vs mitigated">
                <NoiseLadderChart noise={noise} />
              </Section>
              <Section title="Shots and answers">
                <ShotsSummary noise={noise} maxCut={graph.max_cut} optimal={optimal} />
              </Section>
            </div>
          </>
        )}

        {qaoa && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <Section title="Measurement probabilities">
              <ProbabilityChart series={probabilitySeries(qaoa)} optimal={qaoa.optimal_bitstrings} />
              <p className="mt-3 text-xs text-muted-foreground">
                Noise-free optimum: γ = [{qaoa.params.gamma.map((v) => v.toFixed(3)).join(", ")}], β = [
                {qaoa.params.beta.map((v) => v.toFixed(3)).join(", ")}] · {qaoa.optimal_bitstrings.length} optimal
                bitstrings
              </p>
            </Section>
            <Section title="Partition heatmap">
              <PartitionHeatmap qaoa={qaoa} />
            </Section>
          </div>
        )}

        {noise && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {zneEntries.map(
              (m) =>
                m.zne && (
                  <Section key={m.name} title={m.name === "zne" ? "ZNE extrapolation" : "Readout + ZNE extrapolation"}>
                    <ZneChart zne={m.zne} idealCut={noise.ideal.expected_cut} />
                  </Section>
                ),
            )}
            <Section title="Gate counts">
              <GateCountCard gates={noise.gate_counts} />
            </Section>
          </div>
        )}

        {noise && request?.noise && (
          <Section title="Noise sweep">
            <SweepCard request={request} />
          </Section>
        )}

        {noise && <NoiseInfo />}

        {!qaoa && <p className="text-sm text-muted-foreground">QAOA was not part of this run.</p>}
      </div>
    </div>
  );
}
