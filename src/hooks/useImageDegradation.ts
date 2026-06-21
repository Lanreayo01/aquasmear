import { useCallback, useEffect, useRef, useState } from "react";
import type { DegradationParams, QualityMetrics, ROI, SimulationLogEntry } from "../types";
import { buildMaskFromROIs } from "../canvas/roiMask";
import { computeAllMetrics } from "../metrics/quality";
import { cloneImageData } from "../utils/imageUtils";
import type { WorkerRequest, WorkerResponse } from "../workers/degradation.worker";

export function useImageDegradation() {
  const [sourceImage, setSourceImage] = useState<ImageData | null>(null);
  const [degradedImage, setDegradedImage] = useState<ImageData | null>(null);
  const [metrics, setMetrics] = useState<QualityMetrics | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<SimulationLogEntry[]>([]);
  const [lastProcessMs, setLastProcessMs] = useState<number>(0);

  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(
      new URL("../workers/degradation.worker.ts", import.meta.url),
      { type: "module" }
    );
    return () => workerRef.current?.terminate();
  }, []);

  const pushLog = useCallback((message: string, durationMs?: number) => {
    setLogs((prev) => [
      ...prev.slice(-199),
      { id: `${Date.now()}-${Math.random()}`, timestamp: Date.now(), message, durationMs },
    ]);
  }, []);

  const process = useCallback(
    (roiList: ROI[], params: DegradationParams) => {
      if (!sourceImage || !workerRef.current) return;
      setIsProcessing(true);
      pushLog("Starting degradation pipeline…");

      const mask = buildMaskFromROIs(roiList, sourceImage.width, sourceImage.height);
      const imageCopy = cloneImageData(sourceImage);

      const worker = workerRef.current;
      const handle = (e: MessageEvent<WorkerResponse>) => {
        const { output, logs: stepLogs, totalMs } = e.data;
        setDegradedImage(output);
        setLastProcessMs(totalMs);
        for (const s of stepLogs) {
          pushLog(`Step ${s.step}: ${s.name}`, s.durationMs);
        }
        pushLog(`Pipeline complete in ${totalMs.toFixed(1)} ms`);

        const m = computeAllMetrics(sourceImage, output);
        setMetrics(m);
        pushLog(
          `Metrics — PSNR ${Number.isFinite(m.psnr) ? m.psnr.toFixed(2) : "∞"} dB, SSIM ${m.ssim.toFixed(
            4
          )}`
        );

        setIsProcessing(false);
        worker.removeEventListener("message", handle as EventListener);
      };

      worker.addEventListener("message", handle as EventListener);

      const request: WorkerRequest = {
        type: "run",
        imageData: imageCopy,
        mask,
        params,
        seed: 1337,
      };
      worker.postMessage(request, [imageCopy.data.buffer, mask.buffer]);
    },
    [sourceImage, pushLog]
  );

  const reset = useCallback(() => {
    setDegradedImage(null);
    setMetrics(null);
    setLogs([]);
  }, []);

  return {
    sourceImage,
    setSourceImage,
    degradedImage,
    metrics,
    isProcessing,
    logs,
    lastProcessMs,
    process,
    reset,
  };
}
