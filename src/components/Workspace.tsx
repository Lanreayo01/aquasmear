import type { DiffMode, ROI, ROIShape } from "../types";
import { ROIStage } from "./ROIStage";
import { CanvasPanel } from "./CanvasPanel";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import "./Workspace.css";

interface WorkspaceProps {
  sourceImage: ImageData | null;
  degradedImage: ImageData | null;
  diffImage: ImageData | null;
  roiList: ROI[];
  onRoiListChange: (rois: ROI[]) => void;
  activeTool: ROIShape | "select";
  selectedId: string | null;
  onSelectedIdChange: (id: string | null) => void;
  diffMode: DiffMode;
  onDiffModeChange: (mode: DiffMode) => void;
  onOriginalCanvasReady: (c: HTMLCanvasElement | null) => void;
  onDegradedCanvasReady: (c: HTMLCanvasElement | null) => void;
  onDiffCanvasReady: (c: HTMLCanvasElement | null) => void;
}

export function Workspace({
  sourceImage,
  degradedImage,
  diffImage,
  roiList,
  onRoiListChange,
  activeTool,
  selectedId,
  onSelectedIdChange,
  diffMode,
  onDiffModeChange,
  onOriginalCanvasReady,
  onDegradedCanvasReady,
  onDiffCanvasReady,
}: WorkspaceProps) {
  return (
    <div className="workspace">
      <div className="workspace__panel workspace__panel--roi">
        <div className="workspace__panel-label">Original + ROI Selection</div>
        <div className="workspace__roi-wrap">
          <ROIStage
            imageData={sourceImage}
            roiList={roiList}
            onRoiListChange={onRoiListChange}
            activeTool={activeTool}
            selectedId={selectedId}
            onSelectedIdChange={onSelectedIdChange}
            displayWidth={520}
            displayHeight={420}
          />
        </div>
      </div>

      <div className="workspace__panel">
        <CanvasPanel
          title="Generated (Degraded) Output"
          imageData={degradedImage}
          emptyHint="Run the simulation to see degraded output"
          onCanvasReady={onDegradedCanvasReady}
        />
      </div>

      <div className="workspace__panel">
        <div className="workspace__diff-toolbar">
          {(["absolute", "heatmap", "overlay"] as DiffMode[]).map((m) => (
            <button
              key={m}
              className={`workspace__diff-btn ${diffMode === m ? "workspace__diff-btn--active" : ""}`}
              onClick={() => onDiffModeChange(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <CanvasPanel
          title={`Difference Map (${diffMode})`}
          imageData={diffImage}
          emptyHint="Difference map appears after simulation"
          onCanvasReady={onDiffCanvasReady}
        />
      </div>

      <div className="workspace__panel">
        <BeforeAfterSlider before={sourceImage} after={degradedImage} />
      </div>

      <div className="workspace__panel" style={{ display: "none" }}>
        {/* hidden canvas to keep an original-only render available for export/report */}
        <CanvasPanel title="Original" imageData={sourceImage} onCanvasReady={onOriginalCanvasReady} />
      </div>
    </div>
  );
}
