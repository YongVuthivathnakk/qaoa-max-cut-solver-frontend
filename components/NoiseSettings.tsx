"use client";

import type { NoiseConfig, MitigationConfig, ObjectiveConfig } from "@/lib/api";

interface Props {
  enabled: boolean;
  onEnabledChange: (v: boolean) => void;
  noise: NoiseConfig;
  onNoiseChange: (v: NoiseConfig) => void;
  mitigation: MitigationConfig;
  onMitigationChange: (v: MitigationConfig) => void;
  objective: ObjectiveConfig;
  onObjectiveChange: (v: ObjectiveConfig) => void;
  nodeCount: number;
  edgeCount: number;
  p: number;
  restarts: number;
}

export const NOISE_PRESETS = [
  { label: "Low", p1: 0.0005, p2: 0.005, readout: 0.01 },
  { label: "Typical", p1: 0.001, p2: 0.01, readout: 0.02 },
  { label: "High", p1: 0.003, p2: 0.03, readout: 0.05 },
] as const;

const DEFAULT_SHOTS = 4096;

/** Rough wall-clock estimate, calibrated on this machine's density-matrix simulator. */
function runtimeHint(n: number, edges: number, p: number, restarts: number, zne: boolean): string {
  const seconds = 2e-6 * restarts * p * p * Math.max(edges, 1) * 4 ** n * (zne ? 1.3 : 1) + 0.5;
  if (seconds < 5) return "under 5 seconds";
  if (seconds < 30) return "about 10–30 seconds";
  if (seconds < 90) return "about a minute";
  return "several minutes";
}

const inputCls = "w-full rounded-md border border-input bg-background px-2 py-1 text-sm disabled:opacity-50";

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 items-center">
      <label htmlFor={htmlFor} className="text-sm text-muted-foreground">
        {label}
      </label>
      <div>{children}</div>
    </div>
  );
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        className="accent-primary"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-sm">{label}</span>
    </label>
  );
}

function Num({
  id,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <input
      id={id}
      type="number"
      className={inputCls}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
    />
  );
}

export default function NoiseSettings({
  enabled,
  onEnabledChange,
  noise,
  onNoiseChange,
  mitigation,
  onMitigationChange,
  objective,
  onObjectiveChange,
  nodeCount,
  edgeCount,
  p,
  restarts,
}: Props) {
  const blockers = [
    nodeCount > 8 && `the graph has ${nodeCount} nodes (max 8: the density matrix grows as 4^n)`,
  ].filter(Boolean) as string[];
  const active = enabled && blockers.length === 0;
  const activePreset = NOISE_PRESETS.find(
    (pr) => pr.p1 === noise.p1 && pr.p2 === noise.p2 && pr.readout === noise.readout,
  )?.label;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-sm font-semibold">Noise &amp; mitigation</span>
          <p className="text-xs text-muted-foreground">Toy depolarizing + readout model, not a specific device.</p>
        </div>
        <Check checked={enabled} onChange={onEnabledChange} label="Simulate noise" />
      </div>

      {enabled && blockers.length > 0 && (
        <p className="text-xs text-destructive">Noise is unavailable because {blockers.join(" and ")}.</p>
      )}

      {active && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Error rates</span>
            <div className="flex gap-2" role="group" aria-label="Noise presets">
              {NOISE_PRESETS.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  aria-pressed={activePreset === pr.label}
                  onClick={() => onNoiseChange({ ...noise, p1: pr.p1, p2: pr.p2, readout: pr.readout })}
                  className={`rounded-md border px-3 py-1 text-xs transition-colors ${
                    activePreset === pr.label
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
            <Row label="p₁ (1-qubit depolarizing)" htmlFor="noise-p1">
              <Num
                id="noise-p1"
                value={noise.p1}
                min={0}
                max={0.05}
                step={0.0005}
                onChange={(v) => onNoiseChange({ ...noise, p1: v })}
              />
            </Row>
            <Row label="p₂ (per RZZ ≈ 2 CNOTs)" htmlFor="noise-p2">
              <Num
                id="noise-p2"
                value={noise.p2}
                min={0}
                max={0.2}
                step={0.001}
                onChange={(v) => onNoiseChange({ ...noise, p2: v })}
              />
            </Row>
            <Row label="Readout bit-flip" htmlFor="noise-readout">
              <Num
                id="noise-readout"
                value={noise.readout}
                min={0}
                max={0.2}
                step={0.005}
                onChange={(v) => onNoiseChange({ ...noise, readout: v })}
              />
            </Row>
            <Row label="Shots" htmlFor="noise-shots">
              <div className="flex items-center gap-2">
                <input
                  id="noise-shots"
                  type="number"
                  className={inputCls}
                  disabled={noise.shots == null}
                  value={noise.shots ?? DEFAULT_SHOTS}
                  min={100}
                  max={100000}
                  step={100}
                  onChange={(e) =>
                    onNoiseChange({ ...noise, shots: Math.min(100000, Math.max(100, Number(e.target.value) || 100)) })
                  }
                />
                <Check
                  checked={noise.shots == null}
                  onChange={(exact) => onNoiseChange({ ...noise, shots: exact ? null : DEFAULT_SHOTS })}
                  label="Exact"
                />
              </div>
            </Row>
            <Row label="Train on" htmlFor="noise-train">
              <select
                id="noise-train"
                className={inputCls}
                value={noise.train_on ?? "noisy"}
                onChange={(e) => onNoiseChange({ ...noise, train_on: e.target.value as "noisy" | "ideal" })}
              >
                <option value="noisy">Noisy objective (like real hardware)</option>
                <option value="ideal">Ideal, then run on noisy device</option>
              </select>
            </Row>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Mitigation</span>
            <Check
              checked={mitigation.readout ?? false}
              label="Readout correction"
              onChange={(v) => onMitigationChange({ ...mitigation, readout: v })}
            />
            <Check
              checked={mitigation.zne ?? false}
              label="Zero-noise extrapolation (ZNE, folds 1×/3×/5×)"
              onChange={(v) => onMitigationChange({ ...mitigation, zne: v })}
            />
            {mitigation.zne && (
              <Row label="ZNE fit" htmlFor="zne-method">
                <select
                  id="zne-method"
                  className={inputCls}
                  value={mitigation.zne_method ?? "richardson"}
                  onChange={(e) =>
                    onMitigationChange({
                      ...mitigation,
                      zne_method: e.target.value as "linear" | "richardson" | "exponential",
                    })
                  }
                >
                  <option value="richardson">Richardson (polynomial)</option>
                  <option value="linear">Linear</option>
                  <option value="exponential">Exponential</option>
                </select>
              </Row>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Objective</span>
            <Row label="Optimize" htmlFor="obj-type">
              <select
                id="obj-type"
                className={inputCls}
                value={objective.type ?? "mean"}
                onChange={(e) => onObjectiveChange({ ...objective, type: e.target.value as "mean" | "cvar" })}
              >
                <option value="mean">Mean ⟨C⟩</option>
                <option value="cvar">CVaR (best α of the mass)</option>
              </select>
            </Row>
            {objective.type === "cvar" && (
              <Row label="α" htmlFor="obj-alpha">
                <Num
                  id="obj-alpha"
                  value={objective.alpha ?? 1}
                  min={0.05}
                  max={1}
                  step={0.05}
                  onChange={(v) => onObjectiveChange({ ...objective, alpha: v })}
                />
              </Row>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Expected runtime: {runtimeHint(nodeCount, edgeCount, p, restarts, mitigation.zne ?? false)}. Restarts are
            capped at 10 with noise.
          </p>
        </div>
      )}
    </div>
  );
}
