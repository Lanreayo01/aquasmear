import { useId } from "react";
import "./Slider.css";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  disabled = false,
}: SliderProps) {
  const id = useId();
  const fillPct = ((value - min) / (max - min)) * 100;

  return (
    <div className={`slider-row ${disabled ? "slider-row--disabled" : ""}`}>
      <div className="slider-row__label-line">
        <label htmlFor={id}>{label}</label>
        <span className="slider-row__value">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--fill": `${fillPct}%` } as React.CSSProperties}
      />
    </div>
  );
}
