import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DegradationParams, DiffMode, ProjectFile, ROI, ROIShape } from "./types";
import { DEFAULT_PARAMS } from "./types";
import { LeftSidebar } from "./components/LeftSidebar";
import { RightSidebar } from "./components/RightSidebar";
import { Workspace } from "./components/Workspace";
import { BottomPanel } from "./components/BottomPanel";
import { useImageDegradation } from "./hooks/useImageDegradation";
import { useHistory } from "./hooks/useHistory";
import { buildDifferenceMap } from "./canvas/diffMap";
import { buildMaskFromROIs } from "./canvas/roiMask";
import { loadImageFromFile, imageToImageData, imageDataToDataURL, dataURLToImageData } from "./utils/imageUtils";
import {
  downloadImageDataAsPNG,
  buildCSVRow,
  downloadCSV,
  generatePDFReport,
} from "./utils/exporters";
import { PRESETS } from "./utils/presets";
import "./App.css";

interface EditableState {
  params: DegradationParams;
  roiList: ROI[];
}

export default function App() {
  const { present, commit, undo, redo, canUndo, canRedo, reset } = useHistory<EditableState>({
    params: DEFAULT_PARAMS,
    roiList: [],
  });

  const [activeTool, setActiveTool] = useState<ROIShape | "select">("rectangle");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("parameters");
  const [diffMode, setDiffMode] = useState<DiffMode>("heatmap");
  const [presetId, setPresetId] = useState("");

  const {
    sourceImage,
    setSourceImage,
    degradedImage,
    metrics,
    isProcessing,
    logs,
    lastProcessMs,
    process,
  } = useImageDegradation();

  const diffImage = useMemo(() => {
    if (sourceImage && degradedImage) {
      return buildDifferenceMap(sourceImage, degradedImage, diffMode);
    }
    return null;
  }, [sourceImage, degradedImage, diffMode]);

  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const degradedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      const img = await loadImageFromFile(file);
      const imageData = imageToImageData(img, 5000);
      setSourceImage(imageData);
      reset({ params: DEFAULT_PARAMS, roiList: [] });
      setSelectedId(null);
    },
    [setSourceImage, reset]
  );

  const handleRoiListChange = useCallback(
    (rois: ROI[]) => commit({ ...present, roiList: rois }),
    [present, commit]
  );

  const handleParamsChange = useCallback(
    (params: DegradationParams) => commit({ ...present, params }),
    [present, commit]
  );

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    commit({ ...present, roiList: present.roiList.filter((r) => r.id !== selectedId) });
    setSelectedId(null);
  }, [selectedId, present, commit]);

  const handleRun = useCallback(() => {
    process(present.roiList, present.params);
  }, [process, present]);

  const handlePresetChange = useCallback(
    (id: string) => {
      setPresetId(id);
      const preset = PRESETS.find((p) => p.id === id);
      if (preset) commit({ ...present, params: preset.params });
    },
    [present, commit]
  );

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo, Enter run.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (e.key === "Delete" && selectedId) {
        handleDeleteSelected();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo, selectedId, handleDeleteSelected]);

  const handleSaveProject = useCallback(() => {
    if (!sourceImage) return;
    const project: ProjectFile = {
      version: 1,
      params: present.params,
      roiList: present.roiList,
      imageDataUrl: imageDataToDataURL(sourceImage),
    };
    const blob = new Blob([JSON.stringify(project)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aquasmear-project-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [sourceImage, present]);

  const handleLoadProjectFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      const project = JSON.parse(text) as ProjectFile;
      if (project.imageDataUrl) {
        const imageData = await dataURLToImageData(project.imageDataUrl);
        setSourceImage(imageData);
      }
      reset({ params: project.params, roiList: project.roiList });
    },
    [setSourceImage, reset]
  );

  const handleExportPNG = (getter: () => ImageData | null, filename: string) => {
    const data = getter();
    if (data) downloadImageDataAsPNG(data, filename);
  };

  const handleExportCSV = () => {
    if (!metrics) return;
    downloadCSV([buildCSVRow(present.params, metrics)], `aquasmear-metrics-${Date.now()}.csv`);
  };

  const handleExportPDF = () => {
    if (!originalCanvasRef.current || !degradedCanvasRef.current || !diffCanvasRef.current || !metrics)
      return;
    generatePDFReport(
      originalCanvasRef.current,
      degradedCanvasRef.current,
      diffCanvasRef.current,
      present.params,
      metrics
    );
  };

  const handleExportMask = () => {
    if (!sourceImage) return;
    const mask = buildMaskFromROIs(present.roiList, sourceImage.width, sourceImage.height);
    const rgba = new Uint8ClampedArray(sourceImage.width * sourceImage.height * 4);
    for (let i = 0; i < mask.length; i++) {
      const v = mask[i] * 255;
      rgba[i * 4] = v;
      rgba[i * 4 + 1] = v;
      rgba[i * 4 + 2] = v;
      rgba[i * 4 + 3] = 255;
    }
    downloadImageDataAsPNG(
      new ImageData(rgba, sourceImage.width, sourceImage.height),
      `roi-mask-${Date.now()}.png`
    );
  };

  return (
    <div className="app">
      <LeftSidebar
        activeTool={activeTool}
        onToolChange={setActiveTool}
        onUpload={handleUpload}
        onDeleteSelected={handleDeleteSelected}
        hasSelection={!!selectedId}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      <main className="app__main">
        <div className="app__topbar glass">
          <div className="app__topbar-left">
            <button className="app__icon-btn" disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)">
              ↺
            </button>
            <button className="app__icon-btn" disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Y)">
              ↻
            </button>
            <select
              className="app__preset-select"
              value={presetId}
              onChange={(e) => handlePresetChange(e.target.value)}
            >
              <option value="">Parameter Presets…</option>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="app__topbar-right">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleLoadProjectFile(f);
              }}
            />
            <span className="app__hint">
              Drag &amp; drop an image anywhere, or use the sidebar to upload.
            </span>
          </div>
        </div>

        <div
          className="app__workspace-wrap"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleUpload(f);
          }}
        >
          <Workspace
            sourceImage={sourceImage}
            degradedImage={degradedImage}
            diffImage={diffImage}
            roiList={present.roiList}
            onRoiListChange={handleRoiListChange}
            activeTool={activeTool}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
            diffMode={diffMode}
            onDiffModeChange={setDiffMode}
            onOriginalCanvasReady={(c) => (originalCanvasRef.current = c)}
            onDegradedCanvasReady={(c) => (degradedCanvasRef.current = c)}
            onDiffCanvasReady={(c) => (diffCanvasRef.current = c)}
          />
        </div>

        <BottomPanel logs={logs} lastProcessMs={lastProcessMs} params={present.params} />
      </main>

      <RightSidebar
        params={present.params}
        onParamsChange={handleParamsChange}
        metrics={metrics}
        isProcessing={isProcessing}
        onRun={handleRun}
        onExportOriginal={() => handleExportPNG(() => sourceImage, `original-${Date.now()}.png`)}
        onExportMask={handleExportMask}
        onExportDegraded={() => handleExportPNG(() => degradedImage, `degraded-${Date.now()}.png`)}
        onExportDiff={() => handleExportPNG(() => diffImage, `diff-${Date.now()}.png`)}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
        onSaveProject={handleSaveProject}
        onLoadProject={() => fileInputRef.current?.click()}
      />
    </div>
  );
}
