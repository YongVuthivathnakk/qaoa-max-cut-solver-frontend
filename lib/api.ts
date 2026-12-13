// All types are auto-generated in lib/api.d.ts via `bun run gen:api`.
// This file re-exports the shapes the app needs and provides fetch wrappers.

import type { components } from "./openapi";

export type GraphInfo = components["schemas"]["GraphInfo"];
export type QAOAResult = components["schemas"]["QAOAResult"];
export type ClassicalResult = components["schemas"]["ClassicalResult"];
export type SolveRequest = components["schemas"]["SolveRequest"];
export type SolveResponse = components["schemas"]["SolveResponse"];

// Noise types
export type NoiseConfig = components["schemas"]["NoiseConfig"];
export type MitigationConfig = components["schemas"]["MitigationConfig"];
export type ObjectiveConfig = components["schemas"]["ObjectiveConfig"];
export type NoiseResult = components["schemas"]["NoiseResult"];
export type NoisePoint = components["schemas"]["NoisePoint"];
export type MitigatedPoint = components["schemas"]["MitigatedPoint"];
export type ZneDetail = components["schemas"]["ZneDetail"];
export type GateCount = components["schemas"]["GateCount"];
export type CvarResult = components["schemas"]["CvarResult"];
export type SweepRequest = components["schemas"]["NoiseSweepRequest"];
export type SweepResponse = components["schemas"]["SweepResponse"];
export type SweepPoint = components["schemas"]["SweepPoint"];

// Backend base URL from .env.local (see .env.example); trailing slashes removed so paths join cleanly
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

/** Turns an error response into a readable message: FastAPI sends {detail: string} or {detail: [{msg}]} for 422. */
async function apiError(res: Response): Promise<Error> {
  const body = await res.json().catch(() => null);
  const detail = body?.detail;
  const message = Array.isArray(detail)
    ? detail
        .map((d: { msg?: string }) => d.msg?.replace(/^Value error, /, ""))
        .filter(Boolean)
        .join("; ")
    : typeof detail === "string"
      ? detail
      : res.statusText;
  return new Error(`${message || "Request failed"} (HTTP ${res.status})`);
}

export async function solveProblem(req: SolveRequest): Promise<SolveResponse> {
  const res = await fetch(`${API_URL}/api/solve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw await apiError(res);
  return res.json() as Promise<SolveResponse>;
}

export async function sweepNoise(req: SweepRequest, signal?: AbortSignal): Promise<SweepResponse> {
  const res = await fetch(`${API_URL}/api/noise-sweep`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal,
  });
  if (!res.ok) throw await apiError(res);
  return res.json() as Promise<SweepResponse>;
}
