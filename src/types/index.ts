export type ROIShape = "rectangle" | "circle" | "polygon";

export interface RectROI {
  id: string;
  shape: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface CircleROI {
  id: string;
  shape: "circle";
  x: number;
  y: number;
  radius: number;
}

export interface PolygonROI {
  id: string;
  shape: "polygon";
  points: number[]; // flat [x1,y1,x2,y2,...]
}

export type ROI = RectROI | CircleROI | PolygonROI;

export interface DegradationParams {
  waterIntensity: number; // 0-1
  exposureTime: number; // 0-120 minutes
  smearDirection: number; // 0-360 deg
  blurStrength: number; // 0-20 px
  blurType: "gaussian" | "motion";
  diffusionRadius: number; // 0-50 px
  inkLoss: number; // 0-100 %
  contrastLoss: number; // 0-100 %
  opacity: number; // 0-100 %
  randomness: number; // 0-100 %
  enabledChannels: {
    water: boolean;
    blur: boolean;
    exposure: boolean;
    angle: boolean;
    inkLoss: boolean;
    diffusion: boolean;
    contrast: boolean;
  };
}

export const DEFAULT_PARAMS: DegradationParams = {
  waterIntensity: 0.5,
  exposureTime: 30,
  smearDirection: 45,
  blurStrength: 4,
  blurType: "gaussian",
  diffusionRadius: 12,
  inkLoss: 25,
  contrastLoss: 20,
  opacity: 100,
  randomness: 40,
  enabledChannels: {
    water: true,
    blur: true,
    exposure: true,
    angle: true,
    inkLoss: true,
    diffusion: true,
    contrast: true,
  },
};

export interface QualityMetrics {
  psnr: number;
  ssim: number;
  mse: number;
  rmse: number;
  computeTimeMs: number;
}

export type DiffMode = "absolute" | "heatmap" | "overlay";

export interface SimulationLogEntry {
  id: string;
  timestamp: number;
  message: string;
  durationMs?: number;
}

export interface HistoryEntry {
  params: DegradationParams;
  roiList: ROI[];
}

export interface ProjectFile {
  version: 1;
  params: DegradationParams;
  roiList: ROI[];
  imageDataUrl: string | null;
}
