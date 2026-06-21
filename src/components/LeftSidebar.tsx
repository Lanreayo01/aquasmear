import { useRef } from "react";
import type { ROIShape } from "../types";
import "./LeftSidebar.css";

interface LeftSidebarProps {
  activeTool: ROIShape | "select";
  onToolChange: (tool: ROIShape | "select") => void;
  onUpload: (file: File) => void;
  onDeleteSelected: () => void;
  hasSelection: boolean;
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const SECTIONS = [
  { id: "upload", label: "Upload Image", icon: "⤒" },
  { id: "roi", label: "ROI Tools", icon: "▢" },
  { id: "parameters", label: "Parameters", icon: "≋" },
  { id: "metrics", label: "Metrics", icon: "Σ" },
  { id: "export", label: "Export", icon: "⤓" },
];

export function LeftSidebar({
  activeTool,
  onToolChange,
  onUpload,
  onDeleteSelected,
  hasSelection,
  activeSection,
  onSectionChange,
}: LeftSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="left-sidebar glass">
      <div className="left-sidebar__brand">
        <span className="left-sidebar__brand-mark">⌬</span>
        <div>
          <div className="left-sidebar__brand-name">AquaSmearLab</div>
          <div className="left-sidebar__brand-sub">Document Degradation Studio</div>
        </div>
      </div>

      <nav className="left-sidebar__nav">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className={`left-sidebar__nav-item ${
              activeSection === s.id ? "left-sidebar__nav-item--active" : ""
            }`}
            onClick={() => onSectionChange(s.id)}
          >
            <span className="left-sidebar__nav-icon">{s.icon}</span>
            {s.label}
          </button>
        ))}
      </nav>

      <div className="left-sidebar__divider" />

      <div className="left-sidebar__block">
        <div className="left-sidebar__block-title">Upload</div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
          }}
        />
        <button className="left-sidebar__primary-btn" onClick={() => fileInputRef.current?.click()}>
          Choose Image
        </button>
        <p className="left-sidebar__hint">PNG / JPG / JPEG, up to 5000×5000</p>
      </div>

      <div className="left-sidebar__block">
        <div className="left-sidebar__block-title">ROI Tools</div>
        <div className="left-sidebar__tool-grid">
          <button
            className={`left-sidebar__tool ${activeTool === "select" ? "left-sidebar__tool--active" : ""}`}
            onClick={() => onToolChange("select")}
          >
            ↖ Select
          </button>
          <button
            className={`left-sidebar__tool ${activeTool === "rectangle" ? "left-sidebar__tool--active" : ""}`}
            onClick={() => onToolChange("rectangle")}
          >
            ▭ Rect
          </button>
          <button
            className={`left-sidebar__tool ${activeTool === "circle" ? "left-sidebar__tool--active" : ""}`}
            onClick={() => onToolChange("circle")}
          >
            ◯ Circle
          </button>
          <button
            className={`left-sidebar__tool ${activeTool === "polygon" ? "left-sidebar__tool--active" : ""}`}
            onClick={() => onToolChange("polygon")}
          >
            ⬠ Polygon
          </button>
        </div>
        <button
          className="left-sidebar__danger-btn"
          disabled={!hasSelection}
          onClick={onDeleteSelected}
        >
          Delete Selected ROI
        </button>
      </div>
    </aside>
  );
}
