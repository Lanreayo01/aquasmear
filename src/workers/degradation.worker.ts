import { runDegradationPipeline } from "../algorithms/degrade";
import type { DegradationParams } from "../types";

export interface WorkerRequest {
  type: "run";
  imageData: ImageData;
  mask: Float32Array;
  params: DegradationParams;
  seed: number;
}

export interface WorkerResponse {
  type: "done";
  output: ImageData;
  logs: { step: number; name: string; durationMs: number }[];
  totalMs: number;
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { imageData, mask, params, seed } = e.data;
  const result = runDegradationPipeline(imageData, mask, params, seed);
  const response: WorkerResponse = {
    type: "done",
    output: result.output,
    logs: result.logs,
    totalMs: result.totalMs,
  };
  // Transfer the underlying buffers back to avoid copy cost.
  (self as unknown as Worker).postMessage(response, [
    result.output.data.buffer,
  ]);
};

export {};
