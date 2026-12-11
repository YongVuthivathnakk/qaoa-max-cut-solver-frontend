"use client";

import type { NoiseResult } from "@/lib/api";
import DataTable from "./DataTable";

export const SERIES_COLORS = { ideal: "#257de0", noisy: "#f47230", mitigated: "#00b894", baseline: "#9c9c9c" };

const MITIGATION_LABELS: Record<string, string> = { readout: "Readout", zne: "ZNE", "readout+zne": "Readout + ZNE" };

export default function NoiseLadderChart({ noise }: { noise: NoiseResult }) {
  const bars = [
    { label: "Ideal", ratio: noise.ideal.approximation_ratio, color: SERIES_COLORS.ideal },
    { label: "Noisy", ratio: noise.noisy.approximation_ratio, color: SERIES_COLORS.noisy },
    ...noise.mitigated.map((m) => ({
      label: MITIGATION_LABELS[m.name] ?? m.name,
      ratio: m.approximation_ratio,
      color: SERIES_COLORS.mitigated,
    })),
  ];
  const overshoot = noise.mitigated.filter((m) => m.approximation_ratio > 1);

  const W = 520,
    H = 230;
  const pad = { top: 20, right: 84, bottom: 34, left: 40 };
  const cw = W - pad.left - pad.right;
  const ch = H - pad.top - pad.bottom;
  const yMax = Math.max(1, ...bars.map((b) => b.ratio)) * 1.08;
  const y = (v: number) => ch - (v / yMax) * ch;
  const slot = cw / bars.length;
  const barW = Math.min(56, slot * 0.6);
  const guess = noise.random_guess_ratio;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Approximation ratio for ideal, noisy and mitigated QAOA"
      >
        <g transform={`translate(${pad.left},${pad.top})`}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={0} x2={cw} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={0.08} />
              <text
                x={-6}
                y={y(t)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={10}
                fill="currentColor"
                opacity={0.55}
              >
                {t.toFixed(2)}
              </text>
            </g>
          ))}
          <line x1={0} x2={cw} y1={y(1)} y2={y(1)} stroke="currentColor" strokeOpacity={0.35} />
          <text x={cw + 6} y={y(1)} dominantBaseline="middle" fontSize={10} fill="currentColor" opacity={0.6}>
            optimum
          </text>
          <line
            x1={0}
            x2={cw}
            y1={y(guess)}
            y2={y(guess)}
            stroke={SERIES_COLORS.baseline}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text x={cw + 6} y={y(guess)} dominantBaseline="middle" fontSize={10} fill={SERIES_COLORS.baseline}>
            random {guess.toFixed(2)}
          </text>

          {bars.map((b, i) => {
            const x = i * slot + (slot - barW) / 2;
            return (
              <g key={b.label}>
                <rect x={x} y={y(b.ratio)} width={barW} height={ch - y(b.ratio)} fill={b.color} rx={3} />
                <text
                  x={x + barW / 2}
                  y={y(b.ratio) - 5}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill="currentColor"
                >
                  {b.ratio.toFixed(3)}
                </text>
                <text x={x + barW / 2} y={ch + 16} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.75}>
                  {b.label}
                </text>
              </g>
            );
          })}
          <line x1={0} x2={cw} y1={ch} y2={ch} stroke="currentColor" strokeOpacity={0.3} />
        </g>
      </svg>

      {overshoot.length > 0 && (
        <p
          role="status"
          className="mt-2 rounded-md border border-amber-400/50 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {overshoot.map((m) => MITIGATION_LABELS[m.name] ?? m.name).join(", ")} exceeds 1.0: extrapolation overshoot.
          ZNE amplifies noise in the estimate, so a ratio above 1 is an artifact, not a better-than-optimal cut.
        </p>
      )}

      <DataTable
        caption="Approximation ratio by series"
        columns={["Series", "Approximation ratio"]}
        rows={[...bars.map((b) => [b.label, b.ratio.toFixed(4)]), ["Random guess", guess.toFixed(4)]]}
      />
    </div>
  );
}
