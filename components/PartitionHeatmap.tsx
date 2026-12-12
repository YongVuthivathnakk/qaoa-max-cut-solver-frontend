"use client";

import type { QAOAResult } from "@/lib/api";

const MAX_ROWS = 16;

// Qiskit convention: qubit 0 is on the right of the bitstring
function getPartition(bitstring: string, nodeIndex: number): 0 | 1 {
  return bitstring[bitstring.length - 1 - nodeIndex] === "1" ? 1 : 0;
}

interface Props {
  qaoa: QAOAResult;
}

export default function PartitionHeatmap({ qaoa }: Props) {
  const { probabilities, optimal_bitstrings } = qaoa;
  const n = optimal_bitstrings[0]?.length ?? Object.keys(probabilities)[0]?.length ?? 0;
  if (n === 0) return null;

  const optimalSet = new Set(optimal_bitstrings);

  const sorted = Object.entries(probabilities)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_ROWS);

  const maxProb = sorted[0]?.[1] ?? 1;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left text-muted-foreground font-medium pr-3 py-1.5 whitespace-nowrap">State</th>
            {Array.from({ length: n }, (_, i) => (
              <th key={i} className="text-center text-muted-foreground font-medium w-7 py-1.5">
                n{i}
              </th>
            ))}
            <th className="pl-4 py-1.5 text-left text-muted-foreground font-medium min-w-[80px]">Probability</th>
            <th className="text-right text-muted-foreground font-medium pr-1 py-1.5 tabular-nums">%</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map(([bitstring, prob]) => {
            const isOptimal = optimalSet.has(bitstring);
            // Fade rows with lower probability; floor at 0.15 so they stay legible
            const cellOpacity = 0.15 + 0.85 * (prob / maxProb);

            return (
              <tr key={bitstring} className={isOptimal ? "bg-orange-50/60 dark:bg-orange-950/25" : "hover:bg-muted/30"}>
                {/* Bitstring label */}
                <td className="pr-3 py-1 font-mono whitespace-nowrap text-foreground">
                  {isOptimal && <span className="text-orange-500 mr-1 text-[10px]">★</span>}
                  {bitstring}
                </td>

                {/* Partition cells */}
                {Array.from({ length: n }, (_, i) => {
                  const part = getPartition(bitstring, i);
                  return (
                    <td key={i} className="p-0.5 text-center">
                      <div
                        className="mx-auto rounded-sm w-5 h-5"
                        style={{
                          backgroundColor: part === 1 ? "#00b894" : "#257de0",
                          opacity: cellOpacity,
                        }}
                        title={`Node ${i} → partition ${part}`}
                      />
                    </td>
                  );
                })}

                {/* Probability bar */}
                <td className="pl-4 pr-2 py-1">
                  <div className="flex items-center">
                    <div className="h-2 rounded-full overflow-hidden bg-muted" style={{ width: 80 }}>
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOptimal ? "bg-orange-400" : "bg-primary/60"
                        }`}
                        style={{ width: `${(prob / maxProb) * 100}%` }}
                      />
                    </div>
                  </div>
                </td>

                {/* Percentage */}
                <td className="text-right pr-1 py-1 tabular-nums font-mono text-muted-foreground">
                  {(prob * 100).toFixed(1)}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground border-t border-border pt-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-sm bg-[#257de0]" />
          Partition 0
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-3.5 rounded-sm bg-[#00b894]" />
          Partition 1
        </span>
        <span className="flex items-center gap-1.5">
          <span className="text-orange-500">★</span>
          Optimal (max-cut)
        </span>
        <span className="ml-auto italic opacity-70">Opacity ∝ probability · top {MAX_ROWS} shown</span>
      </div>
    </div>
  );
}
