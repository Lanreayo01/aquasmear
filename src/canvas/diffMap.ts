import type { DiffMode } from "../types";

function heatColor(t: number): [number, number, number] {
  // t in [0,1] -> blue (cold/no diff) to red (hot/high diff)
  const stops: [number, number, number][] = [
    [10, 10, 40],
    [40, 60, 180],
    [40, 200, 200],
    [250, 230, 50],
    [230, 50, 30],
  ];
  const scaled = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - i;
  const [r1, g1, b1] = stops[i];
  const [r2, g2, b2] = stops[i + 1];
  return [r1 + (r2 - r1) * frac, g1 + (g2 - g1) * frac, b1 + (b2 - b1) * frac];
}

export function buildDifferenceMap(
  original: ImageData,
  degraded: ImageData,
  mode: DiffMode
): ImageData {
  const { width, height } = original;
  const out = new Uint8ClampedArray(original.data.length);

  let maxDiff = 1;
  const diffs = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const dr = Math.abs(original.data[idx] - degraded.data[idx]);
    const dg = Math.abs(original.data[idx + 1] - degraded.data[idx + 1]);
    const db = Math.abs(original.data[idx + 2] - degraded.data[idx + 2]);
    const d = (dr + dg + db) / 3;
    diffs[i] = d;
    if (d > maxDiff) maxDiff = d;
  }

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const norm = diffs[i] / maxDiff;

    if (mode === "absolute") {
      out[idx] = diffs[i];
      out[idx + 1] = diffs[i];
      out[idx + 2] = diffs[i];
      out[idx + 3] = 255;
    } else if (mode === "heatmap") {
      const [r, g, b] = heatColor(norm);
      out[idx] = r;
      out[idx + 1] = g;
      out[idx + 2] = b;
      out[idx + 3] = 255;
    } else {
      // overlay: original dimmed + heat-colored diff blended on top
      const [r, g, b] = heatColor(norm);
      const baseDim = 0.45;
      const overlayStrength = norm;
      out[idx] = original.data[idx] * baseDim * (1 - overlayStrength) + r * overlayStrength;
      out[idx + 1] =
        original.data[idx + 1] * baseDim * (1 - overlayStrength) + g * overlayStrength;
      out[idx + 2] =
        original.data[idx + 2] * baseDim * (1 - overlayStrength) + b * overlayStrength;
      out[idx + 3] = 255;
    }
  }

  return new ImageData(out, width, height);
}
