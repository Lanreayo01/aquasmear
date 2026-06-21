// Separable Gaussian blur and directional motion blur, operating directly
// on Uint8ClampedArray RGBA buffers for performance.

export function gaussianKernel1D(radius: number): Float32Array {
  const sigma = Math.max(radius / 2, 0.5);
  const size = radius * 2 + 1;
  const kernel = new Float32Array(size);
  let sum = 0;
  for (let i = 0; i < size; i++) {
    const x = i - radius;
    const v = Math.exp(-(x * x) / (2 * sigma * sigma));
    kernel[i] = v;
    sum += v;
  }
  for (let i = 0; i < size; i++) kernel[i] /= sum;
  return kernel;
}

/**
 * Applies a separable Gaussian blur to a region of an RGBA buffer.
 * mask: optional alpha mask (0-1) limiting blur strength per pixel (for ROI feathering).
 */
export function gaussianBlur(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  mask?: Float32Array
): Uint8ClampedArray {
  if (radius <= 0) return data;
  const r = Math.max(1, Math.round(radius));
  const kernel = gaussianKernel1D(r);
  const temp = new Uint8ClampedArray(data.length);
  const out = new Uint8ClampedArray(data.length);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      for (let k = -r; k <= r; k++) {
        const sx = Math.min(width - 1, Math.max(0, x + k));
        const idx = (y * width + sx) * 4;
        const w = kernel[k + r];
        rSum += data[idx] * w;
        gSum += data[idx + 1] * w;
        bSum += data[idx + 2] * w;
        aSum += data[idx + 3] * w;
      }
      const oIdx = (y * width + x) * 4;
      temp[oIdx] = rSum;
      temp[oIdx + 1] = gSum;
      temp[oIdx + 2] = bSum;
      temp[oIdx + 3] = aSum;
    }
  }

  // Vertical pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      for (let k = -r; k <= r; k++) {
        const sy = Math.min(height - 1, Math.max(0, y + k));
        const idx = (sy * width + x) * 4;
        const w = kernel[k + r];
        rSum += temp[idx] * w;
        gSum += temp[idx + 1] * w;
        bSum += temp[idx + 2] * w;
        aSum += temp[idx + 3] * w;
      }
      const oIdx = (y * width + x) * 4;
      const m = mask ? mask[y * width + x] : 1;
      out[oIdx] = data[oIdx] * (1 - m) + rSum * m;
      out[oIdx + 1] = data[oIdx + 1] * (1 - m) + gSum * m;
      out[oIdx + 2] = data[oIdx + 2] * (1 - m) + bSum * m;
      out[oIdx + 3] = data[oIdx + 3] * (1 - m) + aSum * m;
    }
  }

  return out;
}

/**
 * Directional motion blur simulating water flow streaking along `angleDeg`.
 */
export function motionBlur(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  strength: number,
  angleDeg: number,
  mask?: Float32Array
): Uint8ClampedArray {
  if (strength <= 0) return data;
  const out = new Uint8ClampedArray(data.length);
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const steps = Math.max(1, Math.round(strength));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;
      for (let s = -steps; s <= steps; s++) {
        const sx = Math.round(x + dx * s);
        const sy = Math.round(y + dy * s);
        if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
        const idx = (sy * width + sx) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        aSum += data[idx + 3];
        count++;
      }
      const oIdx = (y * width + x) * 4;
      const m = mask ? mask[y * width + x] : 1;
      const br = count ? rSum / count : data[oIdx];
      const bg = count ? gSum / count : data[oIdx + 1];
      const bb = count ? bSum / count : data[oIdx + 2];
      const ba = count ? aSum / count : data[oIdx + 3];
      out[oIdx] = data[oIdx] * (1 - m) + br * m;
      out[oIdx + 1] = data[oIdx + 1] * (1 - m) + bg * m;
      out[oIdx + 2] = data[oIdx + 2] * (1 - m) + bb * m;
      out[oIdx + 3] = data[oIdx + 3] * (1 - m) + ba * m;
    }
  }

  return out;
}
