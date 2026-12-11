"use client";

export default function NoiseInfo() {
  return (
    <details className="rounded-lg border border-border p-4 text-sm">
      <summary className="cursor-pointer font-semibold select-none">How noise is modeled</summary>
      <div className="mt-3 flex flex-col gap-3 text-muted-foreground">
        <p>
          This is a <strong className="text-foreground">toy model</strong>, not a specific device. The circuit is
          simulated exactly as a density matrix: after every H and RX gate a 1-qubit depolarizing channel (p₁) acts on
          that qubit, after every RZZ a 2-qubit depolarizing channel (p₂, roughly the error of two CNOTs) acts on that
          pair, and each measured bit flips with the readout probability. Finite shots are sampled from the final
          distribution.
        </p>
        <p>
          <strong className="text-foreground">Mitigation costs extra runs.</strong> Readout correction inverts the
          per-qubit confusion matrix and needs calibration circuits on hardware. ZNE re-runs the circuit with every gate
          folded 3× and 5× and extrapolates back to zero noise, so it multiplies the number of circuit runs and
          amplifies shot noise.
        </p>
        <p>
          <strong className="text-foreground">Not modeled:</strong> dynamical decoupling, Pauli twirling, probabilistic
          error cancellation, device layout and SWAP overhead, T1/T2 idle decay, crosstalk, real hardware.
        </p>
      </div>
    </details>
  );
}
