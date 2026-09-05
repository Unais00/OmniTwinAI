import React, { useEffect, useRef } from "react";
import type { LiveOscilloscopeData } from "../../context/LiveStreamContext";
import { useTheme } from "../../context/ThemeContext";

interface LiveOscilloscopeProps {
  data?: LiveOscilloscopeData | null;
  channel: "drive_end" | "fan_end";
  title: string;
  rms: number;
  kurtosis: number;
  status: "Healthy" | "Warning" | "Fault";
  color?: string;
}

export const LiveOscilloscope: React.FC<LiveOscilloscopeProps> = ({
  data,
  channel,
  title,
  rms,
  kurtosis,
  status,
  color,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const isLight = theme === "light";

  const effectiveColor =
    color || (channel === "drive_end" ? (isLight ? "#0284c7" : "#38bdf8") : (isLight ? "#d97706" : "#a855f7"));

  const statusColor =
    status === "Healthy" ? "#22c55e" : status === "Warning" ? "#f59e0b" : "#ef4444";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // 1. Background
    ctx.fillStyle = isLight ? "#ffffff" : "rgba(10, 15, 30, 0.95)";
    ctx.fillRect(0, 0, width, height);

    // Grid Lines
    ctx.strokeStyle = isLight ? "rgba(14, 165, 233, 0.12)" : "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;

    // Horizontal grid
    for (let y = 0; y <= height; y += height / 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Vertical grid
    for (let x = 0; x <= width; x += width / 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Center Zero Line
    ctx.strokeStyle = isLight ? "rgba(14, 165, 233, 0.35)" : "rgba(148, 163, 184, 0.25)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Plot Waveform
    const signal = data ? data[channel] : [];
    if (!signal || signal.length < 2) {
      // Draw standby line
      ctx.strokeStyle = isLight ? "rgba(2, 132, 199, 0.4)" : "rgba(56, 189, 248, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();
      return;
    }

    // Compute dynamic auto-scale based on signal amplitude
    const maxVal = Math.max(0.5, Math.max(...signal.map((v) => Math.abs(v))) * 1.25);
    const step = width / (signal.length - 1);

    // Waveform stroke
    ctx.shadowBlur = isLight ? 2 : 8;
    ctx.shadowColor = effectiveColor;
    ctx.strokeStyle = effectiveColor;
    ctx.lineWidth = 2;

    ctx.beginPath();
    signal.forEach((val, i) => {
      const x = i * step;
      const y = height / 2 - (val / maxVal) * (height / 2.3);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
    ctx.shadowBlur = 0; // reset shadow

    // 3. Draw Peak Envelope Markers
    const peak = Math.max(...signal.map((v) => Math.abs(v)));
    ctx.fillStyle = isLight ? "#1e293b" : "rgba(148, 163, 184, 0.7)";
    ctx.font = "bold 10px Inter, monospace";
    ctx.fillText(`+${maxVal.toFixed(2)}g`, 6, 14);
    ctx.fillText(`-${maxVal.toFixed(2)}g`, 6, height - 6);
    ctx.fillText(`Peak: ${peak.toFixed(3)}g`, width - 80, 14);
  }, [data, channel, effectiveColor, isLight]);

  return (
    <div
      style={{
        borderRadius: "12px",
        border: isLight ? "1px solid rgba(14, 165, 233, 0.22)" : "1px solid rgba(148, 163, 184, 0.15)",
        background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
        boxShadow: isLight ? "0 4px 18px rgba(2, 132, 199, 0.06)" : "none",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: "13px", fontWeight: 800, color: isLight ? "#0f172a" : "#f8fafc" }}>
            {title}
          </div>
          <div style={{ fontSize: "11px", color: isLight ? "#334155" : "#64748b", fontWeight: 600 }}>
            RMS: <strong style={{ color: isLight ? "#0284c7" : "#38bdf8" }}>{rms.toFixed(4)} g</strong> · Kurtosis:{" "}
            <strong style={{ color: isLight ? "#0284c7" : "#38bdf8" }}>{kurtosis.toFixed(2)}</strong>
          </div>
        </div>

        <div
          style={{
            fontSize: "11px",
            fontWeight: 800,
            color: statusColor,
            background: `${statusColor}18`,
            border: `1px solid ${statusColor}44`,
            padding: "3px 9px",
            borderRadius: "6px",
          }}
        >
          {status.toUpperCase()}
        </div>
      </div>

      {/* Canvas Oscilloscope */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "140px",
          borderRadius: "8px",
          overflow: "hidden",
          border: isLight ? "1px solid rgba(14, 165, 233, 0.15)" : "none",
        }}
      >
        <canvas
          ref={canvasRef}
          width={480}
          height={140}
          style={{ width: "100%", height: "100%", display: "block" }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "4px",
            right: "8px",
            fontSize: "9.5px",
            color: isLight ? "rgba(30, 41, 59, 0.6)" : "rgba(148, 163, 184, 0.5)",
            fontWeight: 600,
            fontFamily: "monospace",
          }}
        >
          12 kHz Real-Time Rolling Frame (100ms)
        </div>
      </div>
    </div>
  );
};
