import { useEffect, useRef } from "react";
import type { DegradationParams, SimulationLogEntry } from "../types";
import "./BottomPanel.css";

interface BottomPanelProps {
  logs: SimulationLogEntry[];
  lastProcessMs: number;
  params: DegradationParams;
}

export function BottomPanel({ logs, lastProcessMs, params }: BottomPanelProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ block: "end" });
  }, [logs]);

  return (
    <div className="bottom-panel glass">
      <div className="bottom-panel__col bottom-panel__col--log">
        <div className="bottom-panel__title">Simulation Log</div>
        <div className="bottom-panel__log">
          {logs.length === 0 && <div className="bottom-panel__log-empty">No activity yet.</div>}
          {logs.map((l) => (
            <div key={l.id} className="bottom-panel__log-line">
              <span className="bottom-panel__log-time">
                {new Date(l.timestamp).toLocaleTimeString()}
              </span>
              <span>{l.message}</span>
              {l.durationMs !== undefined && (
                <span className="bottom-panel__log-duration">{l.durationMs.toFixed(2)} ms</span>
              )}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      <div className="bottom-panel__col">
        <div className="bottom-panel__title">Processing Time</div>
        <div className="bottom-panel__big-stat">
          {lastProcessMs > 0 ? `${lastProcessMs.toFixed(1)} ms` : "—"}
        </div>
        <div className="bottom-panel__sub-stat">
          Target: &lt; 5000 ms · {lastProcessMs > 0 && lastProcessMs < 5000 ? "✓ within budget" : ""}
        </div>
      </div>

      <div className="bottom-panel__col bottom-panel__col--params">
        <div className="bottom-panel__title">Current Parameters</div>
        <div className="bottom-panel__param-chips">
          <Chip label="W" value={params.waterIntensity.toFixed(2)} />
          <Chip label="T" value={`${params.exposureTime}m`} />
          <Chip label="θ" value={`${params.smearDirection}°`} />
          <Chip label="B" value={`${params.blurStrength}px`} />
          <Chip label="R" value={`${params.diffusionRadius}px`} />
          <Chip label="I" value={`${params.inkLoss}%`} />
          <Chip label="C" value={`${params.contrastLoss}%`} />
        </div>
      </div>
    </div>
  );
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <div className="bottom-panel__chip">
      <span className="bottom-panel__chip-label">{label}</span>
      <span className="bottom-panel__chip-value">{value}</span>
    </div>
  );
}
