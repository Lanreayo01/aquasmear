import type { DegradationParams, QualityMetrics } from "../types";
import { Slider } from "./Slider";
import "./RightSidebar.css";

interface RightSidebarProps {
  params: DegradationParams;
  onParamsChange: (params: DegradationParams) => void;
  metrics: QualityMetrics | null;
  isProcessing: boolean;
  onRun: () => void;
  onExportOriginal: () => void;
  onExportMask: () => void;
  onExportDegraded: () => void;
  onExportDiff: () => void;
  onExportCSV: () => void;
  onExportPDF: () => void;
  onSaveProject: () => void;
  onLoadProject: () => void;
}

const CHANNEL_LABELS: { key: keyof DegradationParams["enabledChannels"]; label: string }[] = [
  { key: "water", label: "Water" },
  { key: "blur", label: "Blur" },
  { key: "exposure", label: "Exposure" },
  { key: "angle", label: "Angle" },
  { key: "inkLoss", label: "Ink Loss" },
  { key: "diffusion", label: "Diffusion" },
  { key: "contrast", label: "Contrast" },
];

export function RightSidebar({
  params,
  onParamsChange,
  metrics,
  isProcessing,
  onRun,
  onExportOriginal,
  onExportMask,
  onExportDegraded,
  onExportDiff,
  onExportCSV,
  onExportPDF,
  onSaveProject,
  onLoadProject,
}: RightSidebarProps) {
  const set = <K extends keyof DegradationParams>(key: K, value: DegradationParams[K]) =>
    onParamsChange({ ...params, [key]: value });

  const toggleChannel = (key: keyof DegradationParams["enabledChannels"]) =>
    onParamsChange({
      ...params,
      enabledChannels: { ...params.enabledChannels, [key]: !params.enabledChannels[key] },
    });

  return (
    <aside className="right-sidebar glass">
      <div className="right-sidebar__section">
        <div className="right-sidebar__section-title">Parameter Channels</div>
        <div className="right-sidebar__channels">
          {CHANNEL_LABELS.map((c) => (
            <button
              key={c.key}
              className={`right-sidebar__channel-chip ${
                params.enabledChannels[c.key] ? "right-sidebar__channel-chip--on" : ""
              }`}
              onClick={() => toggleChannel(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="right-sidebar__section">
        <div className="right-sidebar__section-title">Degradation Parameters</div>
        <Slider
          label="Water Intensity"
          value={params.waterIntensity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => set("waterIntensity", v)}
          disabled={!params.enabledChannels.water}
        />
        <Slider
          label="Exposure Time"
          value={params.exposureTime}
          min={0}
          max={120}
          unit=" min"
          onChange={(v) => set("exposureTime", v)}
          disabled={!params.enabledChannels.exposure}
        />
        <Slider
          label="Smear Direction"
          value={params.smearDirection}
          min={0}
          max={360}
          unit="°"
          onChange={(v) => set("smearDirection", v)}
          disabled={!params.enabledChannels.angle}
        />

        <div className="right-sidebar__direction-arrow">
          <div
            className="right-sidebar__arrow"
            style={{ transform: `rotate(${params.smearDirection}deg)` }}
          >
            ➤
          </div>
        </div>

        <div className="right-sidebar__blur-type">
          <label>Blur Type</label>
          <div className="right-sidebar__seg">
            <button
              className={params.blurType === "gaussian" ? "right-sidebar__seg--active" : ""}
              onClick={() => set("blurType", "gaussian")}
            >
              Gaussian
            </button>
            <button
              className={params.blurType === "motion" ? "right-sidebar__seg--active" : ""}
              onClick={() => set("blurType", "motion")}
            >
              Motion
            </button>
          </div>
        </div>

        <Slider
          label="Blur Strength"
          value={params.blurStrength}
          min={0}
          max={20}
          unit=" px"
          onChange={(v) => set("blurStrength", v)}
          disabled={!params.enabledChannels.blur}
        />
        <Slider
          label="Diffusion Radius"
          value={params.diffusionRadius}
          min={0}
          max={50}
          unit=" px"
          onChange={(v) => set("diffusionRadius", v)}
          disabled={!params.enabledChannels.diffusion}
        />
        <Slider
          label="Ink Loss"
          value={params.inkLoss}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => set("inkLoss", v)}
          disabled={!params.enabledChannels.inkLoss}
        />
        <Slider
          label="Contrast Loss"
          value={params.contrastLoss}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => set("contrastLoss", v)}
          disabled={!params.enabledChannels.contrast}
        />
        <Slider
          label="Opacity"
          value={params.opacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => set("opacity", v)}
        />
        <Slider
          label="Randomness"
          value={params.randomness}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => set("randomness", v)}
        />
      </div>

      <button className="right-sidebar__run-btn" onClick={onRun} disabled={isProcessing}>
        {isProcessing ? "Processing…" : "Run Simulation"}
      </button>

      <div className="right-sidebar__section">
        <div className="right-sidebar__section-title">Quality Metrics</div>
        <div className="right-sidebar__metrics-grid">
          <Metric label="PSNR" value={metrics ? fmt(metrics.psnr, "dB") : "—"} />
          <Metric label="SSIM" value={metrics ? metrics.ssim.toFixed(4) : "—"} />
          <Metric label="MSE" value={metrics ? metrics.mse.toFixed(2) : "—"} />
          <Metric label="RMSE" value={metrics ? metrics.rmse.toFixed(2) : "—"} />
        </div>
      </div>

      <div className="right-sidebar__section">
        <div className="right-sidebar__section-title">Export</div>
        <div className="right-sidebar__export-grid">
          <button onClick={onExportOriginal}>Original PNG</button>
          <button onClick={onExportMask}>ROI Mask PNG</button>
          <button onClick={onExportDegraded}>Degraded PNG</button>
          <button onClick={onExportDiff}>Difference PNG</button>
          <button onClick={onExportCSV}>CSV Data</button>
          <button onClick={onExportPDF} className="right-sidebar__export-wide">
            PDF Report
          </button>
        </div>
        <div className="right-sidebar__project-row">
          <button onClick={onSaveProject}>Save Project</button>
          <button onClick={onLoadProject}>Load Project</button>
        </div>
      </div>
    </aside>
  );
}

function fmt(v: number, unit: string): string {
  return Number.isFinite(v) ? `${v.toFixed(2)} ${unit}` : `∞ ${unit}`;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="right-sidebar__metric">
      <div className="right-sidebar__metric-label">{label}</div>
      <div className="right-sidebar__metric-value">{value}</div>
    </div>
  );
}
