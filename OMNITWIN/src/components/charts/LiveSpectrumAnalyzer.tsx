import React, { useEffect, useRef } from "react";
import type { LiveFFTSpectrumData, LiveFaultFrequencies } from "../../context/LiveStreamContext";
import { useTheme } from "../../context/ThemeContext";

interface LiveSpectrumAnalyzerProps {
  data?: LiveFFTSpectrumData | null;
  faultFreqs?: LiveFaultFrequencies | null;
  channel: "drive_end" | "fan_end";
  title: string;
  color?: string;
}

export const LiveSpectrumAnalyzer: React.FC<LiveSpectrumAnalyzerProps> = ({
  data,
  faultFreqs,
  channel,
  title,
  color,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const isLight = theme === "light";

  const effectiveColor =
    color || (channel === "drive_end" ? (isLight ? "#0284c7" : "#38bdf8") : (isLight ? "#d97706" : "#a855f7"));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = isLight ? "#ffffff" : "rgba(10, 15, 30, 0.95)";
    ctx.fillRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = isLight ? "rgba(14, 165, 233, 0.12)" : "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;

    for (let y = 0; y <= height; y += height / 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const freqs = data ? data.frequencies : [];
    const magnitudes = data ? data[channel] : [];

    if (!freqs || freqs.length < 2 || !magnitudes || magnitudes.length < 2) {
      ctx.fillStyle = isLight ? "#475569" : "rgba(148, 163, 184, 0.5)";
      ctx.font = "bold 11px Inter, sans-serif";
      ctx.fillText("Awaiting dynamic spectral telemetry...", 20, height / 2);
      return;
    }

    const maxFreq = 2000.0;
    const maxMag = Math.max(0.015, Math.max(...magnitudes) * 1.2);

    // Fill Spectrum Area Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `${effectiveColor}bb`);
    gradient.addColorStop(1, `${effectiveColor}08`);

    ctx.beginPath();
    ctx.moveTo(0, height);

    magnitudes.forEach((mag, i) => {
      const f = freqs[i];
      if (f > maxFreq) return;
      const x = (f / maxFreq) * width;
      const y = height - (mag / maxMag) * (height - 20) - 10;
      ctx.lineTo(x, y);
    });

    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw Outline
    ctx.beginPath();
    magnitudes.forEach((mag, i) => {
      const f = freqs[i];
      if (f > maxFreq) return;
      const x = (f / maxFreq) * width;
      const y = height - (mag / maxMag) * (height - 20) - 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = effectiveColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw Fault Frequency Vertical Markers (BPFO, BPFI, fr)
    if (faultFreqs) {
      const markers = [
        { label: "1X", f: faultFreqs.fr, c: isLight ? "#475569" : "#94a3b8" },
        { label: "BPFO", f: faultFreqs.bpfo, c: "#ef4444" },
        { label: "BPFI", f: faultFreqs.bpfi, c: isLight ? "#d97706" : "#a855f7" },
      ];

      markers.forEach(({ label, f, c }) => {
        if (f <= maxFreq) {
          const x = (f / maxFreq) * width;
          ctx.strokeStyle = `${c}aa`;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = c;
          ctx.font = "bold 9.5px Inter, monospace";
          ctx.fillText(`${label} (${f.toFixed(0)}Hz)`, x + 3, 12);
        }
      });
    }

    // Freq Axis Labels
    ctx.fillStyle = isLight ? "#334155" : "rgba(148, 163, 184, 0.6)";
    ctx.font = "bold 9.5px Inter, monospace";
    ctx.fillText("0 Hz", 4, height - 4);
    ctx.fillText("1000 Hz", width / 2 - 20, height - 4);
    ctx.fillText("2000 Hz", width - 52, height - 4);
  }, [data, faultFreqs, channel, effectiveColor, isLight]);

  const dominantFreq =
    channel === "drive_end"
      ? data?.dominant_frequency_de || 0
      : data?.dominant_frequency_fe || 0;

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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: "13px", fontWeight: 800, color: isLight ? "#0f172a" : "#f8fafc" }}>
            {title}
          </div>
          <div style={{ fontSize: "11px", color: isLight ? "#334155" : "#64748b", fontWeight: 600 }}>
            Dominant Frequency:{" "}
            <strong style={{ color: isLight ? "#0284c7" : "#a855f7" }}>
              {dominantFreq.toFixed(1)} Hz
            </strong>
          </div>
        </div>

        <div
          style={{
            fontSize: "11px",
            color: isLight ? "#0369a1" : "#60a5fa",
            background: isLight ? "rgba(2, 132, 199, 0.1)" : "rgba(96, 165, 250, 0.12)",
            border: isLight ? "1px solid rgba(2, 132, 199, 0.25)" : "1px solid rgba(96, 165, 250, 0.3)",
            padding: "3px 8px",
            borderRadius: "6px",
            fontWeight: 700,
          }}
        >
          FFT Spectrum (0 - 2 kHz)
        </div>
      </div>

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
      </div>
    </div>
  );
};
