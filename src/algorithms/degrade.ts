import type { DegradationParams } from "../types";
import { PerlinNoise } from "./perlin";
import { gaussianBlur, motionBlur } from "./blur";

export interface PipelineStepLog {
  step: number;
  name: string;
  durationMs: number;
}

export interface PipelineResult {
  output: ImageData;
  logs: PipelineStepLog[];
  totalMs: number;
}

function timeStep<T>(name: string, step: number, fn: () => T, logs: PipelineStepLog[]): T {
  const start = performance.now();
  const result = fn();
  logs.push({ step, name, durationMs: performance.now() - start });
  return result;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Runs the full water-smear degradation pipeline over `source` ImageData,
 * restricted to the region indicated by `mask` (0..1 alpha per pixel).
 * Implements the 12-step model described in the project spec:
 * mask -> intensity map -> perlin noise -> flow field -> displacement ->
 * diffusion -> gaussian blur -> motion blur -> contrast -> saturation ->
 * ink fade -> blend back.
 */
export function runDegradationPipeline(
  source: ImageData,
  mask: Float32Array,
  params: DegradationParams,
  seed = 42
): PipelineResult {
  const logs: PipelineStepLog[] = [];
  const totalStart = performance.now();
  const { width, height } = source;
  const { enabledChannels: en } = params;

  // Step 1: ROI mask already provided as `mask`.
  logs.push({ step: 1, name: "ROI mask received", durationMs: 0 });

  // Step 2: Water intensity map = mask scaled by waterIntensity, with exposure
  // time increasing effective coverage slightly (longer soak = wider spread).
  const intensityMap = timeStep(
    "Generate water intensity map",
    2,
    () => {
      const map = new Float32Array(width * height);
      const exposureFactor = en.exposure ? clamp(params.exposureTime / 120, 0, 1) : 0;
      const baseIntensity = en.water ? params.waterIntensity : 0;
      for (let i = 0; i < map.length; i++) {
        map[i] = mask[i] * (baseIntensity * 0.7 + exposureFactor * 0.3);
      }
      return map;
    },
    logs
  );

  // Step 3: Procedural Perlin noise field for organic irregularity.
  const perlin = new PerlinNoise(seed);
  const noiseField = timeStep(
    "Generate procedural Perlin noise",
    3,
    () => {
      const field = new Float32Array(width * height);
      const scale = 0.015 + (params.randomness / 100) * 0.02;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          field[y * width + x] = perlin.fractal2D(x * scale, y * scale, 4, 0.55);
        }
      }
      return field;
    },
    logs
  );

  // Step 4: Directional flow field combining smear angle + noise-driven jitter.
  const angleRad = en.angle ? (params.smearDirection * Math.PI) / 180 : 0;
  const flowField = timeStep(
    "Generate directional flow field",
    4,
    () => {
      const fx = new Float32Array(width * height);
      const fy = new Float32Array(width * height);
      const jitterAmount = (params.randomness / 100) * 0.6;
      for (let i = 0; i < width * height; i++) {
        const n = noiseField[i];
        const jitterAngle = angleRad + n * jitterAmount * Math.PI;
        fx[i] = Math.cos(jitterAngle);
        fy[i] = Math.sin(jitterAngle);
      }
      return { fx, fy };
    },
    logs
  );

  // Step 5: Displace pixels along flow field, weighted by intensity & exposure.
  const displaced = timeStep(
    "Displace pixels",
    5,
    () => {
      const out = new Uint8ClampedArray(source.data.length);
      const exposureFactor = en.exposure ? clamp(params.exposureTime / 120, 0, 1) : 0;
      const maxDisplace = 2 + exposureFactor * 10 + (params.diffusionRadius / 50) * 6;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          const m = intensityMap[i];
          const idx = i * 4;
          if (m <= 0.001) {
            out[idx] = source.data[idx];
            out[idx + 1] = source.data[idx + 1];
            out[idx + 2] = source.data[idx + 2];
            out[idx + 3] = source.data[idx + 3];
            continue;
          }
          const dist = m * maxDisplace;
          const sx = clamp(Math.round(x - flowField.fx[i] * dist), 0, width - 1);
          const sy = clamp(Math.round(y - flowField.fy[i] * dist), 0, height - 1);
          const sIdx = (sy * width + sx) * 4;
          out[idx] = source.data[sIdx];
          out[idx + 1] = source.data[sIdx + 1];
          out[idx + 2] = source.data[sIdx + 2];
          out[idx + 3] = source.data[sIdx + 3];
        }
      }
      return out;
    },
    logs
  );

  // Step 6: Diffuse ink — weighted random diffusion sampling neighborhood
  // proportional to diffusionRadius and water intensity (ink bleeding).
  const diffused = timeStep(
    "Diffuse ink",
    6,
    () => {
      if (!en.diffusion || params.diffusionRadius <= 0) return displaced;
      const out = new Uint8ClampedArray(displaced.length);
      const radius = Math.max(1, Math.round(params.diffusionRadius / 4));
      let rngState = seed * 7919;
      const rand = (): number => {
        rngState ^= rngState << 13;
        rngState ^= rngState >>> 17;
        rngState ^= rngState << 5;
        return ((rngState >>> 0) % 1000) / 1000;
      };

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          const idx = i * 4;
          const m = intensityMap[i];
          if (m <= 0.001) {
            out[idx] = displaced[idx];
            out[idx + 1] = displaced[idx + 1];
            out[idx + 2] = displaced[idx + 2];
            out[idx + 3] = displaced[idx + 3];
            continue;
          }
          const samples = 4;
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          for (let s = 0; s < samples; s++) {
            const ang = rand() * Math.PI * 2;
            const dist = rand() * radius * m;
            const sx = clamp(Math.round(x + Math.cos(ang) * dist), 0, width - 1);
            const sy = clamp(Math.round(y + Math.sin(ang) * dist), 0, height - 1);
            const sIdx = (sy * width + sx) * 4;
            r += displaced[sIdx];
            g += displaced[sIdx + 1];
            b += displaced[sIdx + 2];
            a += displaced[sIdx + 3];
          }
          out[idx] = r / samples;
          out[idx + 1] = g / samples;
          out[idx + 2] = b / samples;
          out[idx + 3] = a / samples;
        }
      }
      return out;
    },
    logs
  );

  // Step 7: Gaussian blur (feathered by mask).
  const gaussianBlurred = timeStep(
    "Apply Gaussian blur",
    7,
    () => {
      if (!en.blur || params.blurType !== "gaussian" || params.blurStrength <= 0)
        return diffused;
      return gaussianBlur(diffused, width, height, params.blurStrength, mask);
    },
    logs
  );

  // Step 8: Motion blur along smear direction (feathered by mask).
  const motionBlurred = timeStep(
    "Apply motion blur",
    8,
    () => {
      if (!en.blur || params.blurType !== "motion" || params.blurStrength <= 0)
        return gaussianBlurred;
      return motionBlur(
        gaussianBlurred,
        width,
        height,
        params.blurStrength,
        params.smearDirection,
        mask
      );
    },
    logs
  );

  // Step 9: Reduce contrast within affected region.
  const contrastReduced = timeStep(
    "Reduce contrast",
    9,
    () => {
      if (!en.contrast || params.contrastLoss <= 0) return motionBlurred;
      const out = new Uint8ClampedArray(motionBlurred.length);
      const loss = params.contrastLoss / 100;
      for (let i = 0; i < width * height; i++) {
        const m = intensityMap[i] * loss;
        const idx = i * 4;
        for (let c = 0; c < 3; c++) {
          const v = motionBlurred[idx + c];
          const reduced = 128 + (v - 128) * (1 - 0.6 * m);
          out[idx + c] = motionBlurred[idx + c] * (1 - m) + reduced * m;
        }
        out[idx + 3] = motionBlurred[idx + 3];
      }
      return out;
    },
    logs
  );

  // Step 10: Reduce saturation (water washes out pigment vibrancy).
  const desaturated = timeStep(
    "Reduce saturation",
    10,
    () => {
      const out = new Uint8ClampedArray(contrastReduced.length);
      for (let i = 0; i < width * height; i++) {
        const m = intensityMap[i] * 0.5;
        const idx = i * 4;
        const r = contrastReduced[idx];
        const g = contrastReduced[idx + 1];
        const b = contrastReduced[idx + 2];
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        out[idx] = r * (1 - m) + gray * m;
        out[idx + 1] = g * (1 - m) + gray * m;
        out[idx + 2] = b * (1 - m) + gray * m;
        out[idx + 3] = contrastReduced[idx + 3];
      }
      return out;
    },
    logs
  );

  // Step 11: Fade ink toward paper white, proportional to inkLoss & opacity.
  const faded = timeStep(
    "Fade ink",
    11,
    () => {
      if (!en.inkLoss) return desaturated;
      const out = new Uint8ClampedArray(desaturated.length);
      const lossAmount = (params.inkLoss / 100) * (params.opacity / 100);
      for (let i = 0; i < width * height; i++) {
        const m = intensityMap[i] * lossAmount;
        const idx = i * 4;
        out[idx] = desaturated[idx] * (1 - m) + 245 * m;
        out[idx + 1] = desaturated[idx + 1] * (1 - m) + 240 * m;
        out[idx + 2] = desaturated[idx + 2] * (1 - m) + 230 * m;
        out[idx + 3] = desaturated[idx + 3];
      }
      return out;
    },
    logs
  );

  // Step 12: Blend degraded ROI back into the original image using mask alpha
  // and global opacity slider.
  const blended = timeStep(
    "Blend degraded ROI back",
    12,
    () => {
      const out = new Uint8ClampedArray(source.data.length);
      const globalOpacity = params.opacity / 100;
      for (let i = 0; i < width * height; i++) {
        const m = mask[i] * globalOpacity;
        const idx = i * 4;
        out[idx] = source.data[idx] * (1 - m) + faded[idx] * m;
        out[idx + 1] = source.data[idx + 1] * (1 - m) + faded[idx + 1] * m;
        out[idx + 2] = source.data[idx + 2] * (1 - m) + faded[idx + 2] * m;
        out[idx + 3] = source.data[idx + 3];
      }
      return out;
    },
    logs
  );

  const output = new ImageData(blended, width, height);
  return { output, logs, totalMs: performance.now() - totalStart };
}
