"use client";

import DataTable from "./DataTable";

export interface ProbabilitySeries {
  label: string;
  color: string;
  probs: Record<string, number>;
}

interface Props {
  series: ProbabilitySeries[];
  optimal: string[];
  maxBars?: number;
}

export default function ProbabilityChart({ series, optimal, maxBars }: Props) {
  if (series.length === 0) return null;
  const optimalSet = new Set(optimal);
  const limit = maxBars ?? (series.length > 1 ? 12 : 32);
  const lead = series[0].probs;
  const bitstrings = Object.keys(lead)
    .sort((a, b) => lead[b] - lead[a])
    .slice(0, limit);
  const maxProb = Math.max(...series.flatMap((s) => bitstrings.map((bs) => s.probs[bs] ?? 0)), 1e-9);

  const W = 600,
    H = 300;
  const m = { left: 52, right: 16, top: 16, bottom: 76 };
  const cw = W - m.left - m.right;
  const ch = H - m.top - m.bottom;
  const slot = cw / bitstrings.length;
  const groupW = slot * 0.8;
  const barW = groupW / series.length;
  const y = (v: number) => m.top + ch - (v / maxProb) * ch;
  const labelSize = Math.min(10, Math.max(7, 90 / bitstrings.length));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ maxHeight: 300 }}
        role="img"
        aria-label="Measurement probabilities by bitstring"
      >
        {Array.from({ length: 6 }, (_, i) => (maxProb * i) / 5).map((t, i) => (
          <g key={i}>
            <line x1={m.left} x2={W - m.right} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={0.08} />
            <text x={m.left - 6} y={y(t) + 3} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.55}>
              {t.toFixed(3)}
            </text>
          </g>
        ))}

        {bitstrings.map((bs, i) => {
          const gx = m.left + i * slot + (slot - groupW) / 2;
          const lx = gx + groupW / 2;
          const ly = m.top + ch + 8;
          return (
            <g key={bs}>
              {series.map((s, j) => {
                const v = s.probs[bs] ?? 0;
                return (
                  <rect
                    key={s.label}
                    x={gx + j * barW}
                    y={y(v)}
                    width={Math.max(1, barW - 1)}
                    height={m.top + ch - y(v)}
                    fill={s.color}
                    rx={1}
                  >
                    <title>{`${bs} · ${s.label}: ${v.toFixed(4)}`}</title>
                  </rect>
                );
              })}
              <text
                x={lx}
                y={ly}
                textAnchor="end"
                fontSize={labelSize}
                fill="currentColor"
                opacity={optimalSet.has(bs) ? 1 : 0.6}
                fontWeight={optimalSet.has(bs) ? 700 : 400}
                transform={`rotate(-45, ${lx}, ${ly})`}
              >
                {optimalSet.has(bs) ? `★ ${bs}` : bs}
              </text>
            </g>
          );
        })}

        <line x1={m.left} x2={W - m.right} y1={m.top + ch} y2={m.top + ch} stroke="currentColor" strokeOpacity={0.3} />

        {series.map((s, j) => (
          <g key={s.label} transform={`translate(${m.left + j * 110}, ${H - 14})`}>
            <rect width={10} height={10} y={-9} fill={s.color} rx={1} />
            <text x={14} fontSize={10} fill="currentColor" opacity={0.7}>
              {s.label}
            </text>
          </g>
        ))}
        <text x={W - m.right} y={H - 5} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.7}>
          ★ optimal cut
        </text>
      </svg>
      <DataTable
        caption="Measurement probabilities"
        columns={["Bitstring", "Optimal", ...series.map((s) => s.label)]}
        rows={bitstrings.map((bs) => [
          bs,
          optimalSet.has(bs) ? "yes" : "",
          ...series.map((s) => (s.probs[bs] ?? 0).toFixed(4)),
        ])}
      />
    </div>
  );
}
