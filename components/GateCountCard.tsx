"use client";

import type { GateCount } from "@/lib/api";

export default function GateCountCard({ gates }: { gates: GateCount }) {
  const items = [
    { label: "H (state prep)", value: gates.h },
    { label: "RX (mixer)", value: gates.rx },
    { label: "RZZ (cost)", value: gates.rzz },
    { label: "CNOT equivalent", value: gates.cnot_equivalent },
  ];
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        {items.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Why p has a sweet spot: each extra layer adds one RZZ per edge (about 2 CNOTs each) and one RX per qubit.
        Without noise, more layers never hurt. With noise, every gate adds error, so beyond some depth the extra gates
        cost more than the extra layer gains.
      </p>
    </div>
  );
}
