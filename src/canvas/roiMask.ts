import type { ROI } from "../types";

/**
 * Rasterizes a list of ROIs into a single feathered alpha mask (0..1 per pixel)
 * sized to (width x height). Edges are softened with a small feather radius
 * so degradation blends naturally into untouched paper.
 */
export function buildMaskFromROIs(
  roiList: ROI[],
  width: number,
  height: number,
  featherPx = 6
): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new Float32Array(width * height);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fff";

  for (const roi of roiList) {
    ctx.beginPath();
    if (roi.shape === "rectangle") {
      ctx.save();
      const cx = roi.x + roi.width / 2;
      const cy = roi.y + roi.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((roi.rotation * Math.PI) / 180);
      ctx.fillRect(-roi.width / 2, -roi.height / 2, roi.width, roi.height);
      ctx.restore();
    } else if (roi.shape === "circle") {
      ctx.arc(roi.x, roi.y, roi.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (roi.shape === "polygon") {
      const pts = roi.points;
      if (pts.length >= 6) {
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) {
          ctx.lineTo(pts[i], pts[i + 1]);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  if (featherPx > 0) {
    ctx.filter = `blur(${featherPx}px)`;
    const snapshot = ctx.getImageData(0, 0, width, height);
    ctx.putImageData(snapshot, 0, 0);
    ctx.filter = "none";
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const mask = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    mask[i] = imageData.data[i * 4 + 3] / 255; // alpha channel as mask strength
  }
  return mask;
}

export function maskBoundingBox(
  mask: Float32Array,
  width: number,
  height: number
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] > 0.01) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { minX, minY, maxX, maxY };
}
