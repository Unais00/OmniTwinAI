import React, { useState, useEffect, useRef } from "react";
import { FaPlay, FaPause, FaVolumeUp, FaVolumeMute, FaHeadphones } from "react-icons/fa";

type AcousticPlayerProps = {
  status?: "Healthy" | "Warning" | "Fault";
  faultType?: string;
  rpm?: number;
  rms?: number;
  kurtosis?: number;
  compact?: boolean;
};

export const AcousticPlayer: React.FC<AcousticPlayerProps> = ({
  status = "Healthy",
  faultType = "Normal Baseline",
  rpm = 1772.0,
  rms = 0.072,
  kurtosis = 2.9,
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [filterMode, setFilterMode] = useState<"full" | "bandpass" | "highpass">("full");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const generateVibrationAudioBuffer = (ctx: AudioContext): AudioBuffer => {
    const sampleRate = ctx.sampleRate; // typically 44.1k or 48k
    const duration = 4.0; // 4 second looping buffer
    const numSamples = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, numSamples, sampleRate);
    const data = buffer.getChannelData(0);

    const fr = rpm / 60.0; // e.g. ~29.5 Hz shaft rotational frequency
    const bpfo = 3.585 * fr; // ~106 Hz
    const bpfi = 5.415 * fr; // ~160 Hz
    const amplitudeFactor = Math.min(1.5, Math.max(0.6, rms / 0.072));

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;

      // Base shaft rotation hum (1X, 2X, 3X)
      let sample =
        0.18 * Math.sin(2 * Math.PI * fr * t) +
        0.08 * Math.sin(2 * Math.PI * 2 * fr * t + 0.5) +
        0.04 * Math.sin(2 * Math.PI * 3 * fr * t + 1.2);

      // Background mechanical hiss
      sample += (Math.random() * 2 - 1) * 0.06;

      if (status === "Warning") {
        // Intermittent surface micro-spall clicks
        const impactPulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * bpfo * t)), 24);
        const resonance = Math.sin(2 * Math.PI * 2800 * t);
        sample += impactPulse * resonance * 0.35;
      } else if (status === "Fault") {
        // Severe defect shock train with high-frequency ringing
        const isInner = faultType.toLowerCase().includes("inner") || kurtosis > 4.5;
        const targetFreq = isInner ? bpfi : bpfo;
        const impactPulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * targetFreq * t)), 28);
        const shaftMod = isInner ? 1.0 + 0.6 * Math.cos(2 * Math.PI * fr * t) : 1.0;
        const structuralRinging =
          Math.sin(2 * Math.PI * 3200 * t) * 0.6 +
          Math.sin(2 * Math.PI * 4600 * t) * 0.4;

        sample += impactPulse * shaftMod * structuralRinging * 0.85;
      }

      // Clamp between -1.0 and 1.0
      data[i] = Math.max(-1.0, Math.min(1.0, sample * amplitudeFactor * 0.9));
    }

    return buffer;
  };

  const startAudio = async () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return;

      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtxClass();
      }

      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }

      const ctx = audioCtxRef.current;

      // Gain Node
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(isMuted ? 0 : volume, ctx.currentTime);
      gainNodeRef.current = gainNode;

      // Filter Node
      const filterNode = ctx.createBiquadFilter();
      if (filterMode === "bandpass") {
        filterNode.type = "bandpass";
        filterNode.frequency.setValueAtTime(3200, ctx.currentTime);
        filterNode.Q.setValueAtTime(4.0, ctx.currentTime);
      } else if (filterMode === "highpass") {
        filterNode.type = "highpass";
        filterNode.frequency.setValueAtTime(1200, ctx.currentTime);
      } else {
        filterNode.type = "allpass";
      }
      filterNodeRef.current = filterNode;

      // Buffer Source
      const buffer = generateVibrationAudioBuffer(ctx);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      source.connect(filterNode);
      filterNode.connect(gainNode);
      gainNode.connect(ctx.destination);

      source.start(0);
      sourceNodeRef.current = source;
      setIsPlaying(true);

      startVisualizer();
    } catch (err) {
      console.error("[AcousticPlayer] Audio start failed:", err);
    }
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      startAudio();
    }
  };

  // Update volume
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(isMuted ? 0 : newVol, audioCtxRef.current.currentTime);
    }
  };

  // Update filter mode
  const handleFilterChange = (mode: "full" | "bandpass" | "highpass") => {
    setFilterMode(mode);
    if (filterNodeRef.current && audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      if (mode === "bandpass") {
        filterNodeRef.current.type = "bandpass";
        filterNodeRef.current.frequency.setValueAtTime(3200, ctx.currentTime);
        filterNodeRef.current.Q.setValueAtTime(4.0, ctx.currentTime);
      } else if (mode === "highpass") {
        filterNodeRef.current.type = "highpass";
        filterNodeRef.current.frequency.setValueAtTime(1200, ctx.currentTime);
      } else {
        filterNodeRef.current.type = "allpass";
      }
    }
  };

  // Visualizer animation loop
  const startVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let tick = 0;
    const render = () => {
      tick += 0.15;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const numBars = 24;
      const barWidth = (w - (numBars - 1) * 3) / numBars;

      for (let i = 0; i < numBars; i++) {
        const factor = Math.sin(tick + i * 0.4) * 0.5 + 0.5;
        let barHeight = factor * (h * 0.85);

        if (status === "Fault") {
          barHeight = Math.min(h, barHeight * 1.35 + (Math.random() * h * 0.25));
        }

        const x = i * (barWidth + 3);
        const y = h - barHeight;

        const grad = ctx.createLinearGradient(0, h, 0, 0);
        if (status === "Fault") {
          grad.addColorStop(0, "#ef4444");
          grad.addColorStop(1, "#f59e0b");
        } else if (status === "Warning") {
          grad.addColorStop(0, "#f59e0b");
          grad.addColorStop(1, "#38bdf8");
        } else {
          grad.addColorStop(0, "#22c55e");
          grad.addColorStop(1, "#38bdf8");
        }

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();
  };

  const statusColor = status === "Fault" ? "#ef4444" : status === "Warning" ? "#f59e0b" : "#22c55e";

  return (
    <div
      className="acoustic-player-card"
      style={{
        padding: compact ? "10px 14px" : "14px 18px",
        borderRadius: "12px",
        border: `1px solid ${isPlaying ? statusColor : "rgba(56, 189, 248, 0.25)"}`,
        boxShadow: isPlaying ? `0 0 16px ${statusColor}30` : "none",
        transition: "all 0.3s ease",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        height: "100%",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <FaHeadphones style={{ color: statusColor, fontSize: "14px" }} />
          <div>
            <div className="acoustic-title" style={{ fontSize: "13px", fontWeight: 700 }}>
              Acoustic Vibration Sonification
            </div>
            <div className="acoustic-subtitle" style={{ fontSize: "10.5px" }}>
              Audible 12 kHz bearing noise playback &amp; defect listening
            </div>
          </div>
        </div>

        <span
          className="acoustic-badge"
          style={{
            padding: "2px 8px",
            borderRadius: "4px",
            fontSize: "10px",
            fontWeight: 700,
            color: isPlaying ? statusColor : undefined,
            border: `1px solid ${isPlaying ? statusColor : "transparent"}`,
          }}
        >
          {isPlaying ? "AUDIO STREAMING" : "STANDBY"}
        </span>
      </div>

      {/* Controls Strip */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginTop: "auto" }}>
        {/* Play/Pause Button */}
        <button
          type="button"
          onClick={togglePlay}
          className="acoustic-play-btn"
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "7px",
            border: "none",
            background: isPlaying ? statusColor : "linear-gradient(135deg, #0284c7, #2563eb)",
            color: "#ffffff",
            boxShadow: isPlaying ? `0 0 12px ${statusColor}` : "0 2px 8px rgba(2, 132, 199, 0.4)",
            transition: "all 0.2s ease",
          }}
        >
          {isPlaying ? <FaPause size={11} /> : <FaPlay size={11} />}
          <span>{isPlaying ? "Stop Audio" : "Listen to Bearing"}</span>
        </button>

        {/* Filter Presets */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            onClick={() => handleFilterChange("full")}
            className={`acoustic-filter-btn ${filterMode === "full" ? "active" : ""}`}
          >
            Raw Audio
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange("bandpass")}
            className={`acoustic-filter-btn ${filterMode === "bandpass" ? "active" : ""}`}
          >
            Resonance (3.2 kHz)
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange("highpass")}
            className={`acoustic-filter-btn ${filterMode === "highpass" ? "active" : ""}`}
          >
            HF Friction (&gt;1.2 kHz)
          </button>
        </div>

        {/* Volume Slider */}
        <div className="acoustic-volume-wrap" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="acoustic-mute-btn"
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex" }}
          >
            {isMuted || volume === 0 ? <FaVolumeMute /> : <FaVolumeUp />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            style={{ width: "70px", accentColor: "#0284c7" }}
          />
        </div>
      </div>

      {/* Visualizer Canvas */}
      <canvas
        ref={canvasRef}
        width={360}
        height={34}
        className="acoustic-canvas"
        style={{
          width: "100%",
          height: "34px",
          borderRadius: "6px",
          display: isPlaying ? "block" : "none",
        }}
      />
    </div>
  );
};

