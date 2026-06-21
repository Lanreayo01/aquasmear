import { useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Rect, Circle, Line, Transformer } from "react-konva";
import type Konva from "konva";
import type { ROI, ROIShape } from "../types";
import "./ROIStage.css";

interface ROIStageProps {
  imageData: ImageData | null;
  roiList: ROI[];
  onRoiListChange: (rois: ROI[]) => void;
  activeTool: ROIShape | "select";
  selectedId: string | null;
  onSelectedIdChange: (id: string | null) => void;
  displayWidth: number;
  displayHeight: number;
}

let roiCounter = 0;
function nextId(): string {
  roiCounter += 1;
  return `roi-${roiCounter}-${Date.now()}`;
}

export function ROIStage({
  imageData,
  roiList,
  onRoiListChange,
  activeTool,
  selectedId,
  onSelectedIdChange,
  displayWidth,
  displayHeight,
}: ROIStageProps) {
  const canvasEl = useMemo(() => {
    if (!imageData) return null;
    const c = document.createElement("canvas");
    c.width = imageData.width;
    c.height = imageData.height;
    const ctx = c.getContext("2d");
    ctx?.putImageData(imageData, 0, 0);
    return c;
  }, [imageData]);
  const drawingRef = useRef<{ startX: number; startY: number } | null>(null);
  const [draftPolygon, setDraftPolygon] = useState<number[]>([]);
  const shapeRefs = useRef<Map<string, Konva.Node>>(new Map());
  const trRef = useRef<Konva.Transformer>(null);

  const scaleX = imageData ? displayWidth / imageData.width : 1;
  const scaleY = imageData ? displayHeight / imageData.height : 1;
  const scale = Math.min(scaleX, scaleY) || 1;

  useEffect(() => {
    if (!trRef.current) return;
    if (selectedId) {
      const node = shapeRefs.current.get(selectedId);
      if (node) {
        trRef.current.nodes([node]);
        trRef.current.getLayer()?.batchDraw();
        return;
      }
    }
    trRef.current.nodes([]);
  }, [selectedId, roiList]);

  if (!imageData) {
    return (
      <div className="roi-stage roi-stage--empty glass">
        <p>Upload an image to begin ROI selection.</p>
      </div>
    );
  }

  const stageW = imageData.width * scale;
  const stageH = imageData.height * scale;

  const toImageCoords = (x: number, y: number): [number, number] => [x / scale, y / scale];

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (activeTool === "select") {
      if (e.target === e.target.getStage()) onSelectedIdChange(null);
      return;
    }
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!pos) return;
    const [ix, iy] = toImageCoords(pos.x, pos.y);

    if (activeTool === "polygon") {
      setDraftPolygon((prev) => [...prev, ix, iy]);
      return;
    }
    drawingRef.current = { startX: ix, startY: iy };
  };

  const handleMouseUp = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (activeTool === "polygon" || !drawingRef.current) return;
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!pos) {
      drawingRef.current = null;
      return;
    }
    const [ix, iy] = toImageCoords(pos.x, pos.y);
    const { startX, startY } = drawingRef.current;
    drawingRef.current = null;

    if (activeTool === "rectangle") {
      const width = Math.abs(ix - startX);
      const height = Math.abs(iy - startY);
      if (width < 5 || height < 5) return;
      const roi: ROI = {
        id: nextId(),
        shape: "rectangle",
        x: Math.min(ix, startX),
        y: Math.min(iy, startY),
        width,
        height,
        rotation: 0,
      };
      onRoiListChange([...roiList, roi]);
      onSelectedIdChange(roi.id);
    } else if (activeTool === "circle") {
      const radius = Math.hypot(ix - startX, iy - startY);
      if (radius < 5) return;
      const roi: ROI = { id: nextId(), shape: "circle", x: startX, y: startY, radius };
      onRoiListChange([...roiList, roi]);
      onSelectedIdChange(roi.id);
    }
  };

  const finishPolygon = () => {
    if (draftPolygon.length >= 6) {
      const roi: ROI = { id: nextId(), shape: "polygon", points: draftPolygon };
      onRoiListChange([...roiList, roi]);
      onSelectedIdChange(roi.id);
    }
    setDraftPolygon([]);
  };

  const updateRoi = (id: string, patch: Partial<ROI>) => {
    onRoiListChange(
      roiList.map((r) => (r.id === id ? ({ ...r, ...patch } as ROI) : r))
    );
  };

  return (
    <div className="roi-stage glass">
      {activeTool === "polygon" && draftPolygon.length >= 6 && (
        <button className="roi-stage__finish-btn" onClick={finishPolygon}>
          Finish Polygon ✓
        </button>
      )}
      <Stage
        width={stageW}
        height={stageH}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onDblClick={() => activeTool === "polygon" && finishPolygon()}
      >
        <Layer>
          {canvasEl && <KonvaImage image={canvasEl} width={stageW} height={stageH} />}
        </Layer>
        <Layer>
          {roiList.map((roi) => {
            const isSelected = roi.id === selectedId;
            const common = {
              key: roi.id,
              stroke: isSelected ? "#7ef0f5" : "#4fd6e0",
              strokeWidth: 2,
              dash: [6, 4],
              fill: "rgba(79,214,224,0.12)",
              draggable: activeTool === "select",
              ref: (node: Konva.Node | null) => {
                if (node) shapeRefs.current.set(roi.id, node);
                else shapeRefs.current.delete(roi.id);
              },
              onClick: () => onSelectedIdChange(roi.id),
              onTap: () => onSelectedIdChange(roi.id),
            };

            if (roi.shape === "rectangle") {
              return (
                <Rect
                  {...common}
                  x={roi.x * scale}
                  y={roi.y * scale}
                  width={roi.width * scale}
                  height={roi.height * scale}
                  rotation={roi.rotation}
                  onDragEnd={(e) =>
                    updateRoi(roi.id, {
                      x: e.target.x() / scale,
                      y: e.target.y() / scale,
                    })
                  }
                  onTransformEnd={(e) => {
                    const node = e.target as Konva.Rect;
                    updateRoi(roi.id, {
                      x: node.x() / scale,
                      y: node.y() / scale,
                      width: (node.width() * node.scaleX()) / scale,
                      height: (node.height() * node.scaleY()) / scale,
                      rotation: node.rotation(),
                    });
                    node.scaleX(1);
                    node.scaleY(1);
                  }}
                />
              );
            }
            if (roi.shape === "circle") {
              return (
                <Circle
                  {...common}
                  x={roi.x * scale}
                  y={roi.y * scale}
                  radius={roi.radius * scale}
                  onDragEnd={(e) =>
                    updateRoi(roi.id, {
                      x: e.target.x() / scale,
                      y: e.target.y() / scale,
                    })
                  }
                  onTransformEnd={(e) => {
                    const node = e.target as Konva.Circle;
                    updateRoi(roi.id, {
                      x: node.x() / scale,
                      y: node.y() / scale,
                      radius: (node.radius() * node.scaleX()) / scale,
                    });
                    node.scaleX(1);
                    node.scaleY(1);
                  }}
                />
              );
            }
            return (
              <Line
                {...common}
                points={roi.points.map((p) => p * scale)}
                closed
                onDragEnd={(e) => {
                  const dx = e.target.x();
                  const dy = e.target.y();
                  const newPoints = roi.points.map((p, i) =>
                    i % 2 === 0 ? p + dx / scale : p + dy / scale
                  );
                  e.target.position({ x: 0, y: 0 });
                  updateRoi(roi.id, { points: newPoints });
                }}
              />
            );
          })}

          {draftPolygon.length >= 2 && (
            <Line
              points={draftPolygon.map((p) => p * scale)}
              stroke="#e0b34f"
              strokeWidth={2}
              dash={[4, 4]}
            />
          )}

          <Transformer ref={trRef} rotateEnabled />
        </Layer>
      </Stage>
    </div>
  );
}
