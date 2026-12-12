import type { SolveRequest } from "./api";

/** Where the noise-free QAOA circuit runs: the request's `backend`. */
export type Simulator = SolveRequest["backend"];

export const SIMULATORS: { id: Simulator; label: string; note: string }[] = [
  {
    id: "qiskit_aer",
    label: "Qiskit Aer",
    note: "Quantum circuit simulator. It also measures the final circuit shot by shot, like real hardware.",
  },
  { id: "pennylane", label: "PennyLane", note: "Quantum circuit simulator." },
  {
    id: "numpy",
    label: "NumPy",
    note: "Our own statevector code: the fastest, and the reference the other two are checked against.",
  },
];

export const DEFAULT_SIMULATOR: Simulator = "qiskit_aer";

/** Name of the simulator a result came from. The API leaves `backend` out for NumPy. */
export function simulatorLabel(backend?: string | null): string {
  const id = backend ?? "numpy";
  return SIMULATORS.find((s) => s.id === id)?.label ?? id;
}
