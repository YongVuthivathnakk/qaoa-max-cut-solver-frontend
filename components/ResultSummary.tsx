"use client";

import type { ClassicalResult, GraphInfo, QAOAResult } from "@/lib/api";
import { simulatorLabel } from "@/lib/simulators";
import { SERIES_COLORS } from "./NoiseLadderChart";

const MITIGATION_LABELS: Record<string, string> = { readout: "readout", zne: "ZNE", "readout+zne": "readout + ZNE" };

/** Number of edges a bitstring cuts. Node 0 is the rightmost character. */
export function cutOf(bitstring: string, edges: GraphInfo["edges"]): number {
  const side = (node: number) => bitstring[bitstring.length - 1 - node];
  return edges.filter(([a, b]) => side(a) !== side(b)).length;
}

/**
 * The best single cut QAOA produced, from the most realistic source available:
 * noisy shots, then noise-free shots (Qiskit Aer), then the most likely outcome of the exact distribution.
 */
export function qaoaBestAnswer(graph: GraphInfo, qaoa: QAOAResult): { cut: number; source: string } {
  const noisy = qaoa.noise?.noisy.best_of_shots;
  if (noisy != null) return { cut: noisy, source: `best of ${qaoa.noise?.model.shots} noisy shots` };
  if (qaoa.counts && Object.keys(qaoa.counts).length > 0) {
    const cut = Math.max(...Object.keys(qaoa.counts).map((bs) => cutOf(bs, graph.edges)));
    return { cut, source: `best of ${qaoa.shots} shots` };
  }
  const mostLikely = Object.entries(qaoa.probabilities).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return { cut: cutOf(mostLikely, graph.edges), source: "most likely outcome" };
}

function Stat({
  label,
  value,
  detail,
  color,
  ok,
}: {
  label: string;
  value: string;
  detail: React.ReactNode;
  color?: string;
  ok?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
      <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-2">
        <span className="text-2xl font-bold tabular-nums" style={color ? { color } : undefined}>
          {value}
        </span>
        {ok !== undefined && (
          <span
            className={
              ok ? "text-xs font-semibold text-emerald-600 dark:text-emerald-400" : "text-xs text-muted-foreground"
            }
          >
            {ok ? "✓ optimal" : "not optimal"}
          </span>
        )}
      </span>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </div>
  );
}

interface Props {
  graph: GraphInfo;
  qaoa: QAOAResult | null;
  gw: ClassicalResult | null;
}

/** One row of headline numbers, all as approximation ratios (cut / max cut, 1.000 = optimal). */
export default function ResultSummary({ graph, qaoa, gw }: Props) {
  const maxCut = graph.max_cut;
  const ratio = (cut: number) => (maxCut > 0 ? cut / maxCut : 0);
  const randomGuess = ratio(graph.edges.length / 2);
  const best = qaoa ? qaoaBestAnswer(graph, qaoa) : null;
  const noise = qaoa?.noise;
  const mitigated = noise?.mitigated.at(-1);

  return (
    <section aria-label="Summary" className="flex flex-col gap-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label="Max cut"
          value={`${maxCut} edges`}
          detail={`of ${graph.edges.length} · random guess scores ${randomGuess.toFixed(3)}`}
        />
        {qaoa && (
          <Stat
            label="QAOA average"
            value={qaoa.approximation_ratio.toFixed(3)}
            color={SERIES_COLORS.ideal}
            detail={`average cut ${qaoa.expected_cut.toFixed(2)} · p = ${qaoa.p} · ${simulatorLabel(qaoa.backend)}, noise-free`}
          />
        )}
        {best && (
          <Stat
            label="QAOA best answer"
            value={ratio(best.cut).toFixed(3)}
            ok={best.cut === maxCut}
            detail={`cut ${best.cut} · ${best.source}`}
          />
        )}
        {gw && (
          <Stat
            label="Goemans-Williamson"
            value={gw.ratio.toFixed(3)}
            ok={gw.cut === maxCut}
            detail={`cut ${gw.cut} · best of 50 roundings`}
          />
        )}
      </div>

      {noise && (
        <p className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm">
          <span className="font-semibold">With noise: </span>
          <span className="tabular-nums">
            ideal <strong style={{ color: SERIES_COLORS.ideal }}>{noise.ideal.approximation_ratio.toFixed(3)}</strong>
            {" → "}noisy{" "}
            <strong style={{ color: SERIES_COLORS.noisy }}>{noise.noisy.approximation_ratio.toFixed(3)}</strong>
            {mitigated && (
              <>
                {" → "}after {MITIGATION_LABELS[mitigated.name] ?? mitigated.name}{" "}
                <strong style={{ color: SERIES_COLORS.mitigated }}>{mitigated.approximation_ratio.toFixed(3)}</strong>
              </>
            )}
          </span>
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        All scores are <strong>cut ÷ max cut</strong> (1.000 = optimal). Compare <em>QAOA best answer</em> with{" "}
        <em>Goemans-Williamson</em>: both are the best single cut found. <em>QAOA average</em> is the mean over all
        measurements, so it is always lower.
      </p>
    </section>
  );
}
