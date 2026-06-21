import type { QualityMetrics } from "../types";

function toGrayscale(data: Uint8ClampedArray, width: number, height: number): Float32Array {
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }
  return gray;
}

export function computeMSE(a: ImageData, b: ImageData): number {
  let sum = 0;
  const n = a.width * a.height * 3;
  for (let i = 0; i < a.data.length; i += 4) {
    const dr = a.data[i] - b.data[i];
    const dg = a.data[i + 1] - b.data[i + 1];
    const db = a.data[i + 2] - b.data[i + 2];
    sum += dr * dr + dg * dg + db * db;
  }
  return sum / n;
}

export function computeRMSE(mse: number): number {
  return Math.sqrt(mse);
}

export function computePSNR(mse: number): number {
  if (mse === 0) return Infinity;
  return 20 * Math.log10(255 / Math.sqrt(mse));
}

/**
 * Simplified SSIM computed on an 8x8 sliding window over grayscale-converted
 * images (standard simplification for browser-side real-time computation).
 */
export function computeSSIM(a: ImageData, b: ImageData): number {
  const { width, height } = a;
  const grayA = toGrayscale(a.data, width, height);
  const grayB = toGrayscale(b.data, width, height);

  const C1 = 6.5025; // (0.01*255)^2
  const C2 = 58.5225; // (0.03*255)^2
  const win = 8;

  let ssimSum = 0;
  let windows = 0;

  for (let y = 0; y <= height - win; y += win) {
    for (let x = 0; x <= width - win; x += win) {
      let sumA = 0;
      let sumB = 0;
      let sumA2 = 0;
      let sumB2 = 0;
      let sumAB = 0;
      const count = win * win;

      for (let dy = 0; dy < win; dy++) {
        for (let dx = 0; dx < win; dx++) {
          const idx = (y + dy) * width + (x + dx);
          const va = grayA[idx];
          const vb = grayB[idx];
          sumA += va;
          sumB += vb;
          sumA2 += va * va;
          sumB2 += vb * vb;
          sumAB += va * vb;
        }
      }

      const meanA = sumA / count;
      const meanB = sumB / count;
      const varA = sumA2 / count - meanA * meanA;
      const varB = sumB2 / count - meanB * meanB;
      const covAB = sumAB / count - meanA * meanB;

      const numerator = (2 * meanA * meanB + C1) * (2 * covAB + C2);
      const denominator = (meanA * meanA + meanB * meanB + C1) * (varA + varB + C2);

      ssimSum += numerator / denominator;
      windows++;
    }
  }

  return windows > 0 ? ssimSum / windows : 1;
}

export function computeAllMetrics(a: ImageData, b: ImageData): QualityMetrics {
  const start = performance.now();
  const mse = computeMSE(a, b);
  const rmse = computeRMSE(mse);
  const psnr = computePSNR(mse);
  const ssim = computeSSIM(a, b);
  return { mse, rmse, psnr, ssim, computeTimeMs: performance.now() - start };
}
