import jsPDF from "jspdf";
import Papa from "papaparse";
import type { DegradationParams, QualityMetrics } from "../types";

export function imageDataToCanvas(imageData: ImageData): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export function downloadCanvasAsPNG(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

export function downloadImageDataAsPNG(imageData: ImageData, filename: string): void {
  downloadCanvasAsPNG(imageDataToCanvas(imageData), filename);
}

export interface CSVRow {
  timestamp: string;
  waterIntensity: number;
  exposureTime: number;
  smearDirection: number;
  blurStrength: number;
  diffusionRadius: number;
  inkLoss: number;
  contrastLoss: number;
  opacity: number;
  randomness: number;
  psnr: number;
  ssim: number;
  mse: number;
  rmse: number;
}

export function buildCSVRow(params: DegradationParams, metrics: QualityMetrics): CSVRow {
  return {
    timestamp: new Date().toISOString(),
    waterIntensity: params.waterIntensity,
    exposureTime: params.exposureTime,
    smearDirection: params.smearDirection,
    blurStrength: params.blurStrength,
    diffusionRadius: params.diffusionRadius,
    inkLoss: params.inkLoss,
    contrastLoss: params.contrastLoss,
    opacity: params.opacity,
    randomness: params.randomness,
    psnr: Number.isFinite(metrics.psnr) ? Number(metrics.psnr.toFixed(4)) : 999,
    ssim: Number(metrics.ssim.toFixed(4)),
    mse: Number(metrics.mse.toFixed(4)),
    rmse: Number(metrics.rmse.toFixed(4)),
  };
}

export function downloadCSV(rows: CSVRow[], filename: string): void {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generatePDFReport(
  originalCanvas: HTMLCanvasElement,
  degradedCanvas: HTMLCanvasElement,
  diffCanvas: HTMLCanvasElement,
  params: DegradationParams,
  metrics: QualityMetrics
): void {
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 40;

  pdf.setFontSize(18);
  pdf.text("AquaSmearLab — Degradation Report", margin, 50);
  pdf.setFontSize(10);
  pdf.text(`Generated: ${new Date().toLocaleString()}`, margin, 68);

  const imgW = (pageWidth - margin * 2 - 20) / 3;
  const imgH = imgW * (originalCanvas.height / originalCanvas.width);
  const y = 90;

  pdf.addImage(originalCanvas.toDataURL("image/png"), "PNG", margin, y, imgW, imgH);
  pdf.addImage(
    degradedCanvas.toDataURL("image/png"),
    "PNG",
    margin + imgW + 10,
    y,
    imgW,
    imgH
  );
  pdf.addImage(
    diffCanvas.toDataURL("image/png"),
    "PNG",
    margin + (imgW + 10) * 2,
    y,
    imgW,
    imgH
  );

  pdf.setFontSize(9);
  pdf.text("Original", margin, y + imgH + 14);
  pdf.text("Degraded", margin + imgW + 10, y + imgH + 14);
  pdf.text("Difference Map", margin + (imgW + 10) * 2, y + imgH + 14);

  let tableY = y + imgH + 40;
  pdf.setFontSize(13);
  pdf.text("Parameters", margin, tableY);
  tableY += 16;
  pdf.setFontSize(10);

  const paramRows: [string, string][] = [
    ["Water Intensity", params.waterIntensity.toFixed(2)],
    ["Exposure Time (min)", params.exposureTime.toFixed(0)],
    ["Smear Direction (deg)", params.smearDirection.toFixed(0)],
    ["Blur Strength (px)", `${params.blurStrength.toFixed(1)} (${params.blurType})`],
    ["Diffusion Radius (px)", params.diffusionRadius.toFixed(0)],
    ["Ink Loss (%)", params.inkLoss.toFixed(0)],
    ["Contrast Loss (%)", params.contrastLoss.toFixed(0)],
    ["Opacity (%)", params.opacity.toFixed(0)],
    ["Randomness (%)", params.randomness.toFixed(0)],
  ];

  for (const [label, value] of paramRows) {
    pdf.text(`${label}:`, margin, tableY);
    pdf.text(value, margin + 180, tableY);
    tableY += 15;
  }

  tableY += 10;
  pdf.setFontSize(13);
  pdf.text("Quality Metrics", margin, tableY);
  tableY += 16;
  pdf.setFontSize(10);

  const metricRows: [string, string][] = [
    ["PSNR (dB)", Number.isFinite(metrics.psnr) ? metrics.psnr.toFixed(3) : "∞"],
    ["SSIM", metrics.ssim.toFixed(4)],
    ["MSE", metrics.mse.toFixed(3)],
    ["RMSE", metrics.rmse.toFixed(3)],
  ];

  for (const [label, value] of metricRows) {
    pdf.text(`${label}:`, margin, tableY);
    pdf.text(value, margin + 180, tableY);
    tableY += 15;
  }

  pdf.save(`aquasmear-report-${Date.now()}.pdf`);
}
