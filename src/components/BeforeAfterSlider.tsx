import { useRef, useState } from "react";
import "./BeforeAfterSlider.css";

interface BeforeAfterSliderProps {
  before: ImageData | null;
  after: ImageData | null;
}

export function BeforeAfterSlider({ before, after }: BeforeAfterSliderProps) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!before || !after) {
    return (
      <div className="ba-slider ba-slider--empty glass">
        <span>Before / After appears once a simulation runs</span>
      </div>
    );
  }

  const beforeUrl = toDataUrl(before);
  const afterUrl = toDataUrl(after);

  const handleDrag = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  };

  return (
    <div className="ba-slider glass">
      <div className="ba-slider__header">Before / After</div>
      <div
        ref={containerRef}
        className="ba-slider__viewport"
        onPointerDown={(e) => {
          handleDrag(e.clientX);
          const move = (ev: PointerEvent) => handleDrag(ev.clientX);
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        }}
      >
        <img src={beforeUrl} alt="Original" className="ba-slider__img" />
        <div className="ba-slider__after" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <img src={afterUrl} alt="Degraded" className="ba-slider__img" />
        </div>
        <div className="ba-slider__handle" style={{ left: `${pos}%` }} />
      </div>
    </div>
  );
}

function toDataUrl(imageData: ImageData): string {
  const canvas = document.createElement("canvas");
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext("2d");
  ctx?.putImageData(imageData, 0, 0);
  return canvas.toDataURL();
}
