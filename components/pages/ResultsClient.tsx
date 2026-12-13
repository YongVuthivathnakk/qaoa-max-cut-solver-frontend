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
import SweepCard from "../SweepCard";
import ResultSummary from "../ResultSummary";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import NoiseInfo from "../NoiseInfo";
import Logo from "../Logo";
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

function Group({
  step,
  title,
  question,
  children,
}: {
  step: number;
  title: string;
  question: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby={`group-${step}`}>
      <div className="border-b border-border pb-2">
        <h2 id={`group-${step}`} className="text-base font-semibold">
          <span className="text-muted-foreground">{step}.</span> {title}
        </h2>
        <p className="text-sm text-muted-foreground">{question}</p>
      </div>
      {children}
    </section>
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
          <dt className="text-muted-foreground">CVaR ratio (best {Math.round(noise.cvar.alpha * 100)}% of shots)</dt>
          <dd className="text-right tabular-nums">{(noise.cvar.value / maxCut).toFixed(3)}</dd>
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
            <Link href="/" aria-label="QAOA Max-Cut Solver home" className="shrink-0">
              <Logo size={28} />
            </Link>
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

      <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-10">
        <ResultSummary graph={graph} qaoa={qaoa} gw={gw} />

        <Group
          step={1}
          title="Answer quality"
          question="How good are the cuts QAOA finds, and how do they compare with the classical benchmark?"
        >
          <HeadToHead graph={graph} qaoa={qaoa} gw={gw} />
          {qaoa && (
            <Section title="Which answers QAOA gives">
              <Tabs defaultValue="probabilities">
                <TabsList>
                  <TabsTrigger value="probabilities">Probabilities</TabsTrigger>
                  <TabsTrigger value="partitions">Partitions</TabsTrigger>
                </TabsList>
                <TabsContent value="probabilities" className="pt-2">
                  <p className="mb-2 text-xs text-muted-foreground">
                    The most likely measurement outcomes. ★ marks an optimal cut: you want those bars to be the tallest.{" "}
                    {qaoa.optimal_bitstrings.length} bitstrings give the max cut.
                  </p>
                  <ProbabilityChart series={probabilitySeries(qaoa)} optimal={qaoa.optimal_bitstrings} />
                </TabsContent>
                <TabsContent value="partitions" className="pt-2">
                  <p className="mb-2 text-xs text-muted-foreground">
                    The same outcomes as node sides: each row is one cut, coloured by which side each node is on.
                  </p>
                  <PartitionHeatmap qaoa={qaoa} />
                </TabsContent>
              </Tabs>
            </Section>
          )}
        </Group>

        {noise && (
          <Group
            step={2}
            title="Effect of noise (toy model)"
            question="How much does a noisy device lose, and how much does error mitigation win back? All values are cut ÷ max cut."
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <Section title="Ideal → noisy → mitigated">
                <NoiseLadderChart noise={noise} />
              </Section>
              <Section title="What a measurement gives you">
                <ShotsSummary noise={noise} maxCut={graph.max_cut} optimal={optimal} />
              </Section>
            </div>
            {zneEntries.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {zneEntries.map(
                  (m) =>
                    m.zne && (
                      <Section
                        key={m.name}
                        title={m.name === "zne" ? "ZNE extrapolation" : "Readout + ZNE extrapolation"}
                      >
                        <p className="mb-2 text-xs text-muted-foreground">
                          The circuit is re-run with the noise amplified, then the trend is extended back to zero noise.
                          The closer the square is to the dashed ideal line, the better ZNE worked.
                        </p>
                        <ZneChart zne={m.zne} idealCut={noise.ideal.expected_cut} maxCut={graph.max_cut} />
                      </Section>
                    ),
                )}
              </div>
            )}
            {request?.noise && (
              <Section title="Noise sweep">
                <SweepCard request={request} />
              </Section>
            )}
            <NoiseInfo />
          </Group>
        )}

        {!qaoa && <p className="text-sm text-muted-foreground">QAOA was not part of this run.</p>}
      </div>
    </div>
  );
}
