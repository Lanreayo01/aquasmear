import { useEffect, useRef, useState } from "react";
import "./CanvasPanel.css";

interface CanvasPanelProps {
  title: string;
  imageData: ImageData | null;
  emptyHint?: string;
  badge?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export function CanvasPanel({ title, imageData, emptyHint, badge, onCanvasReady }: CanvasPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(
    null
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!imageData) {
      onCanvasReady?.(null);
      return;
    }
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext("2d");
    ctx?.putImageData(imageData, 0, 0);
    onCanvasReady?.(canvas);
  }, [imageData, onCanvasReady]);

  const handleWheel: React.WheelEventHandler = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) => Math.min(6, Math.max(0.2, z + delta)));
  };

  const handlePointerDown: React.PointerEventHandler = (e) => {
    dragState.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  };
  const handlePointerMove: React.PointerEventHandler = (e) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setOffset({ x: dragState.current.ox + dx, y: dragState.current.oy + dy });
  };
  const handlePointerUp = () => {
    dragState.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div className="canvas-panel glass">
      <div className="canvas-panel__header">
        <span>{title}</span>
        <div className="canvas-panel__header-right">
          {badge && <span className="canvas-panel__badge">{badge}</span>}
          <button className="canvas-panel__zoom-btn" onClick={resetView} title="Reset zoom/pan">
            ⤾
          </button>
        </div>
      </div>
      <div
        ref={containerRef}
        className="canvas-panel__viewport"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {imageData ? (
          <canvas
            ref={canvasRef}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            }}
          />
        ) : (
          <div className="canvas-panel__empty">{emptyHint ?? "No data yet"}</div>
        )}
      </div>
    </div>
  );
}
