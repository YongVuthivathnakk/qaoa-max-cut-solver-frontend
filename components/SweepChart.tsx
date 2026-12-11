"use client";

import type { SweepPoint } from "@/lib/api";
import DataTable from "./DataTable";
import { SERIES_COLORS } from "./NoiseLadderChart";

const SERIES = [
  { key: "ideal", label: "Ideal", color: SERIES_COLORS.ideal, dash: "" },
  { key: "noisy", label: "Noisy", color: SERIES_COLORS.noisy, dash: "" },
  { key: "readout", label: "Readout", color: SERIES_COLORS.mitigated, dash: "6 4" },
  { key: "zne", label: "ZNE", color: SERIES_COLORS.mitigated, dash: "2 3" },
  { key: "readout_zne", label: "Readout + ZNE", color: SERIES_COLORS.mitigated, dash: "10 3 2 3" },
] as const;

interface Props {
  points: SweepPoint[];
  randomGuess: number;
  kind: "p" | "p2";
}

export default function SweepChart({ points, randomGuess, kind }: Props) {
  const active = SERIES.filter((s) => points.some((pt) => pt[s.key] != null));
  const values = points.flatMap((pt) => active.map((s) => pt[s.key] as number));
  const lo = Math.min(randomGuess, ...values);
  const hi = Math.max(1, ...values);
  const span = hi - lo || 1;
  const yMin = lo - span * 0.08,
    yMax = hi + span * 0.08;

  const W = 560,
    H = 260;
  const pad = { top: 16, right: 110, bottom: 40, left: 48 };
  const cw = W - pad.left - pad.right;
  const ch = H - pad.top - pad.bottom;
  const x = (i: number) => (points.length === 1 ? cw / 2 : (i / (points.length - 1)) * cw);
  const y = (v: number) => ch - ((v - yMin) / (yMax - yMin)) * ch;
  const xLabel = (v: number) => (kind === "p" ? `p=${v}` : String(v));

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Approximation ratio against ${kind === "p" ? "circuit depth p" : "two-qubit error rate p2"}`}
      >
        <g transform={`translate(${pad.left},${pad.top})`}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const t = yMin + f * (yMax - yMin);
            return (
              <g key={f}>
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
            );
          })}
          <line
            x1={0}
            x2={cw}
            y1={y(randomGuess)}
            y2={y(randomGuess)}
            stroke={SERIES_COLORS.baseline}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text x={cw + 6} y={y(randomGuess)} dominantBaseline="middle" fontSize={10} fill={SERIES_COLORS.baseline}>
            random guess
          </text>

          {[...active].reverse().map((s) => (
            <g key={s.key}>
              <path
                d={points.map((pt, i) => `${i ? "L" : "M"}${x(i)},${y(pt[s.key] as number)}`).join(" ")}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dash}
              />
              {points.map((pt, i) => (
                <circle key={i} cx={x(i)} cy={y(pt[s.key] as number)} r={3} fill={s.color}>
                  <title>{`${s.label} at ${xLabel(pt.x)}: ${(pt[s.key] as number).toFixed(4)}`}</title>
                </circle>
              ))}
            </g>
          ))}

          {points.map((pt, i) => (
            <text key={i} x={x(i)} y={ch + 16} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.7}>
              {xLabel(pt.x)}
            </text>
          ))}
          <text x={cw / 2} y={ch + 33} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.6}>
            {kind === "p" ? "QAOA depth p" : "2-qubit error rate p₂ (p = 1)"}
          </text>

          {active.map((s, i) => (
            <g key={s.key} transform={`translate(${cw + 10}, ${i * 16})`}>
              <line x1={0} x2={22} y1={0} y2={0} stroke={s.color} strokeWidth={2} strokeDasharray={s.dash} />
              <text x={27} dominantBaseline="middle" fontSize={10} fill="currentColor" opacity={0.8}>
                {s.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <DataTable
        caption="Sweep results"
        columns={[kind === "p" ? "p" : "p₂", ...active.map((s) => s.label)]}
        rows={points.map((pt) => [pt.x, ...active.map((s) => (pt[s.key] as number).toFixed(4))])}
      />
    </div>
  );
}
