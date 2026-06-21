import type { DegradationParams } from "../types";
import { DEFAULT_PARAMS } from "../types";

export interface Preset {
  id: string;
  name: string;
  params: DegradationParams;
}

export const PRESETS: Preset[] = [
  {
    id: "light-splash",
    name: "Light Splash",
    params: {
      ...DEFAULT_PARAMS,
      waterIntensity: 0.25,
      exposureTime: 8,
      blurStrength: 2,
      diffusionRadius: 6,
      inkLoss: 10,
      contrastLoss: 8,
      randomness: 30,
    },
  },
  {
    id: "soaked-archive",
    name: "Soaked Archive",
    params: {
      ...DEFAULT_PARAMS,
      waterIntensity: 0.85,
      exposureTime: 90,
      blurStrength: 9,
      blurType: "gaussian",
      diffusionRadius: 30,
      inkLoss: 60,
      contrastLoss: 55,
      randomness: 65,
    },
  },
  {
    id: "flood-streaked",
    name: "Flood Streak",
    params: {
      ...DEFAULT_PARAMS,
      waterIntensity: 0.7,
      exposureTime: 60,
      smearDirection: 90,
      blurType: "motion",
      blurStrength: 14,
      diffusionRadius: 20,
      inkLoss: 35,
      contrastLoss: 25,
      randomness: 55,
    },
  },
  {
    id: "fresh-paper",
    name: "Reset / Fresh Paper",
    params: { ...DEFAULT_PARAMS, waterIntensity: 0, blurStrength: 0, inkLoss: 0, contrastLoss: 0 },
  },
];
