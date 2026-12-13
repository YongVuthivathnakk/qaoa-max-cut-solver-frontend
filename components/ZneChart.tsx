"use client";

import type { ZneDetail } from "@/lib/api";
import DataTable from "./DataTable";
import { SERIES_COLORS } from "./NoiseLadderChart";

function evalFit(zne: ZneDetail, s: number): number {
  const poly = zne.fit.reduce((acc, c) => acc * s + c, 0);
  return zne.method === "exponential" ? Math.exp(poly) : poly;
}

/** Zero-noise extrapolation, drawn as approximation ratios (cut / max cut) like the rest of the noise section. */
export default function ZneChart({ zne, idealCut, maxCut }: { zne: ZneDetail; idealCut: number; maxCut: number }) {
  if (zne.factors.length < 2) return null;

  const W = 420,
    H = 210;
  const pad = { top: 16, right: 64, bottom: 36, left: 48 };
  const cw = W - pad.left - pad.right;
  const ch = H - pad.top - pad.bottom;

  const r = (cut: number) => (maxCut > 0 ? cut / maxCut : 0);
  const sMax = Math.max(...zne.factors);
  const values = zne.values.map(r);
  const extrapolated = r(evalFit(zne, 0));
  const ideal = r(idealCut);
  const curve = Array.from({ length: 61 }, (_, i) => (i / 60) * sMax).map((s) => [s, r(evalFit(zne, s))] as const);
  const all = [...values, extrapolated, ideal, ...curve.map(([, v]) => v)];
  const lo = Math.min(...all),
    hi = Math.max(...all);
  const span = hi - lo || 1;
  const yMin = lo - span * 0.1,
    yMax = hi + span * 0.1;

  const x = (s: number) => (s / sMax) * cw;
  const y = (v: number) => ch - ((v - yMin) / (yMax - yMin)) * ch;
  const path = curve.map(([s, v], i) => `${i ? "L" : "M"}${x(s).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Zero-noise extrapolation: approximation ratio against noise scale factor"
      >
        <g transform={`translate(${pad.left},${pad.top})`}>
          <line x1={0} x2={cw} y1={ch} y2={ch} stroke="currentColor" strokeOpacity={0.3} />
          <line x1={0} x2={0} y1={0} y2={ch} stroke="currentColor" strokeOpacity={0.3} />

          <line x1={0} x2={cw} y1={y(ideal)} y2={y(ideal)} stroke={SERIES_COLORS.ideal} strokeDasharray="5 4" />

          <path d={path} fill="none" stroke={SERIES_COLORS.mitigated} strokeWidth={1.5} strokeDasharray="2 3" />

          {zne.factors.map((s, i) => (
            <g key={s}>
              <circle cx={x(s)} cy={y(values[i])} r={4.5} fill={SERIES_COLORS.noisy} stroke="white" strokeWidth={1} />
              <text x={x(s)} y={ch + 14} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.65}>
                {s}×
              </text>
            </g>
          ))}

          <rect
            x={-5}
            y={y(extrapolated) - 5}
            width={10}
            height={10}
            fill={SERIES_COLORS.mitigated}
            stroke="white"
            strokeWidth={1}
          />
          <text x={8} y={y(extrapolated) - 8} fontSize={10} fontWeight={600} fill={SERIES_COLORS.mitigated}>
            {extrapolated.toFixed(3)}
          </text>
          <text x={0} y={ch + 14} textAnchor="middle" fontSize={10} fill={SERIES_COLORS.mitigated}>
            0
          </text>
          <text x={cw / 2} y={ch + 30} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.6}>
            noise scale factor
          </text>

          {[yMin + (yMax - yMin) * 0.1, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.1].map((t) => (
            <text
              key={t}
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
          ))}
        </g>
      </svg>
      <ul
        className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"
        aria-label="Chart key"
      >
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden>
            <circle cx="6" cy="6" r="4.5" fill={SERIES_COLORS.noisy} />
          </svg>
          measured ratio at {zne.factors.map((s) => `${s}×`).join(", ")}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="22" height="12" aria-hidden>
            <line
              x1="1"
              x2="21"
              y1="6"
              y2="6"
              stroke={SERIES_COLORS.mitigated}
              strokeWidth="1.5"
              strokeDasharray="2 3"
            />
          </svg>
          {zne.method} fit
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="12" height="12" aria-hidden>
            <rect x="1" y="1" width="10" height="10" fill={SERIES_COLORS.mitigated} />
          </svg>
          zero-noise estimate
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="22" height="12" aria-hidden>
            <line x1="1" x2="21" y1="6" y2="6" stroke={SERIES_COLORS.ideal} strokeWidth="1.5" strokeDasharray="5 4" />
          </svg>
          ideal ratio
        </li>
      </ul>
      <DataTable
        caption="ZNE points"
        columns={["Scale factor", "Approximation ratio"]}
        rows={[
          ...zne.factors.map((s, i) => [`${s}×`, values[i].toFixed(4)]),
          ["0 (extrapolated)", extrapolated.toFixed(4)],
        ]}
      />
    </div>
  );
}
