"use client";

import type { ClassicalResult, GraphInfo, QAOAResult } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SERIES_COLORS } from "./NoiseLadderChart";
import { GraphView } from "./GraphCanvas";
import { graphLayout } from "@/lib/graph-presets";
import { bitstringToPartitions } from "@/lib/graph-types";
import { simulatorLabel } from "@/lib/simulators";

function PartitionGraph({ graph, bitstring, caption }: { graph: GraphInfo; bitstring: string; caption: string }) {
  const layout = graphLayout(graph.nodes, graph.edges as [number, number][]);
  const partitions = bitstringToPartitions(bitstring, graph.nodes);
  const cut = graph.edges.filter(([a, b]) => partitions[a] !== partitions[b]).length;
  return (
    <figure className="mb-2">
      <GraphView graph={layout} partitions={partitions} compact />
      <figcaption className="mt-1 text-xs text-muted-foreground">
        {caption} <span className="font-mono">{bitstring}</span>: {cut} of {graph.edges.length} edges cut
      </figcaption>
    </figure>
  );
}

const GW_GUARANTEE = 0.878;

function RatioBar({
  ratio,
  color,
  markers,
}: {
  ratio: number;
  color: string;
  markers: { at: number; label: string }[];
}) {
  return (
    <div className="relative mt-1 mb-5">
      <div className="h-3 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(ratio, 1) * 100}%`, background: color }} />
      </div>
      {markers.map((mk) => (
        <div
          key={mk.label}
          className="absolute top-0 h-3 border-l-2 border-dashed border-zinc-500/70"
          style={{ left: `${mk.at * 100}%` }}
        >
          <span className="absolute top-3.5 -translate-x-1/2 whitespace-nowrap text-[10px] text-muted-foreground">
            {mk.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function OptimalMark({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">✓ optimal</span>
  ) : (
    <span className="text-muted-foreground text-xs">not optimal</span>
  );
}

function Row({ label, qaoa, gw }: { label: string; qaoa: React.ReactNode; gw: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground text-sm py-1.5 border-t border-border/60">{label}</dt>
      <dd className="text-sm tabular-nums py-1.5 border-t border-border/60">{qaoa}</dd>
      <dd className="text-sm tabular-nums py-1.5 border-t border-border/60">{gw}</dd>
    </>
  );
}

interface Props {
  graph: GraphInfo;
  qaoa: QAOAResult | null;
  gw: ClassicalResult | null;
}

export default function HeadToHead({ graph, qaoa, gw }: Props) {
  const optimal = new Set(qaoa?.optimal_bitstrings ?? []);
  const maxCut = graph.max_cut;
  const guess = graph.edges.length / 2 / maxCut;
  const mostLikely = qaoa ? Object.entries(qaoa.probabilities).reduce((a, b) => (b[1] > a[1] ? b : a))[0] : null;
  const pOptimal = qaoa ? qaoa.optimal_bitstrings.reduce((s, bs) => s + (qaoa.probabilities[bs] ?? 0), 0) : 0;
  const noise = qaoa?.noise;
  const na = <span className="text-muted-foreground">—</span>;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>QAOA vs Goemans-Williamson</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">
                QAOA{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  p={qaoa?.p}
                  {qaoa && ` · ${simulatorLabel(qaoa.backend)}`}
                </span>
              </span>
              <Badge style={{ background: SERIES_COLORS.ideal }}>
                {qaoa ? (qaoa.approximation_ratio * 100).toFixed(1) : "—"}%
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">expected cut ⟨C⟩ / max cut, noise-free</p>
            {qaoa && (
              <RatioBar
                ratio={qaoa.approximation_ratio}
                color={SERIES_COLORS.ideal}
                markers={[{ at: guess, label: "random" }]}
              />
            )}
            {mostLikely && <PartitionGraph graph={graph} bitstring={mostLikely} caption="Most likely outcome" />}
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">Goemans-Williamson</span>
              <Badge variant="secondary">{gw ? (gw.ratio * 100).toFixed(1) : "—"}%</Badge>
            </div>
            <p className="text-xs text-muted-foreground">best of 50 random-hyperplane roundings / max cut</p>
            {gw && (
              <RatioBar
                ratio={gw.ratio}
                color="#52525b"
                markers={[
                  { at: guess, label: "random" },
                  { at: GW_GUARANTEE, label: "0.878" },
                ]}
              />
            )}
            {gw?.bitstring && <PartitionGraph graph={graph} bitstring={gw.bitstring} caption="Best rounding" />}
          </div>
        </div>

        <dl className="grid grid-cols-[minmax(8rem,1fr)_1fr_1fr] gap-x-4">
          <dt className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pb-1">Metric</dt>
          <dd className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pb-1">QAOA</dd>
          <dd className="text-xs font-semibold uppercase tracking-widest text-muted-foreground pb-1">GW</dd>
          <Row
            label="Cut value"
            qaoa={qaoa ? `${qaoa.expected_cut.toFixed(3)} (expected)` : na}
            gw={gw ? `${gw.cut} (best found)` : na}
          />
          <Row
            label="Answer bitstring"
            qaoa={
              mostLikely ? (
                <span className="font-mono">
                  {mostLikely} <OptimalMark ok={optimal.has(mostLikely)} />
                </span>
              ) : (
                na
              )
            }
            gw={
              gw?.bitstring ? (
                <span className="font-mono">
                  {gw.bitstring} <OptimalMark ok={gw.cut === maxCut} />
                </span>
              ) : (
                na
              )
            }
          />
          <Row label="P(optimal cut)" qaoa={qaoa ? pOptimal.toFixed(3) : na} gw={na} />
          {noise && (
            <>
              <Row label="Noisy ratio" qaoa={noise.noisy.approximation_ratio.toFixed(3)} gw={na} />
              <Row
                label={noise.model.shots ? `Best of ${noise.model.shots} shots` : "Best of N shots"}
                qaoa={
                  noise.noisy.best_of_shots != null ? (
                    <span>
                      {noise.noisy.best_of_shots} <OptimalMark ok={noise.noisy.best_of_shots === maxCut} />
                    </span>
                  ) : (
                    <span className="text-muted-foreground">exact mode, no shots</span>
                  )
                }
                gw={gw ? `${gw.cut}` : na}
              />
            </>
          )}
          <Row
            label="Evaluations"
            qaoa={qaoa?.evaluations.toLocaleString() ?? na}
            gw={gw?.evaluations.toLocaleString() ?? na}
          />
          <Row
            label="Time"
            qaoa={qaoa ? `${qaoa.time_seconds.toFixed(3)} s` : na}
            gw={gw ? `${gw.time_seconds.toFixed(3)} s` : na}
          />
        </dl>

        <p className="mt-3 text-xs text-muted-foreground">
          QAOA reports the <em>expected</em> cut averaged over many shots, while GW reports its best rounding. The fair
          like-for-like comparison is QAOA&apos;s best of N shots against GW&apos;s best found. GW guarantees at least
          0.878 of the max cut in expectation. The answer bitstring for QAOA is the most likely outcome.
        </p>
      </CardContent>
    </Card>
  );
}
