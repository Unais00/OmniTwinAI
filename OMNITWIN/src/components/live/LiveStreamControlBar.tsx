import React from "react";
import {
  FaBroadcastTower,
  FaFileAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaBolt,
  FaSyncAlt,
  FaCamera,
  FaTachometerAlt,
} from "react-icons/fa";
import { useLiveStream, type LiveScenario } from "../../context/LiveStreamContext";
import { useAnalysis } from "../../context/AnalysisContext";
import { useTheme } from "../../context/ThemeContext";

export const LiveStreamControlBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    isLiveMode,
    toggleLiveMode,
    connectionStatus,
    latestPacket,
    currentScenario,
    rpm,
    loadHp,
    setScenario,
    setRpm,
    reconnect,
    toAnalysisRecord,
  } = useLiveStream();

  const { setLatestAnalysis } = useAnalysis();
  const { theme } = useTheme();
  const isLight = theme === "light";

  const scenarios: { id: LiveScenario; label: string; icon: React.ReactNode; color: string; desc: string }[] = [
    {
      id: "healthy",
      label: "Healthy Baseline",
      icon: <FaCheckCircle />,
      color: "#22c55e",
      desc: "Smooth rotation (0.07g RMS)",
    },
    {
      id: "warning",
      label: "Incipient Wear",
      icon: <FaExclamationTriangle />,
      color: "#f59e0b",
      desc: "Micro-spalling impacts",
    },
    {
      id: "outer_race",
      label: "Outer Race Defect",
      icon: <FaBolt />,
      color: "#ef4444",
      desc: "BPFO ~105 Hz shock series",
    },
    {
      id: "inner_race",
      label: "Inner Race Defect",
      icon: <FaBolt />,
      color: isLight ? "#d97706" : "#a855f7",
      desc: "BPFI ~159 Hz 1X sidebands",
    },
    {
      id: "degradation",
      label: "Degradation Run",
      icon: <FaSyncAlt />,
      color: isLight ? "#0284c7" : "#38bdf8",
      desc: "Continuous wear time-lapse",
    },
  ];

  const handleCaptureSnapshot = () => {
    const record = toAnalysisRecord();
    if (record) {
      setLatestAnalysis(record);
      alert(`Snapshot captured: Analysis record for ${latestPacket?.effective_scenario.toUpperCase()} saved to memory!`);
    }
  };

  const statusColor =
    connectionStatus === "connected"
      ? "#22c55e"
      : connectionStatus === "connecting"
      ? "#f59e0b"
      : "#ef4444";

  return (
    <div
      className="live-control-bar-wrapper"
      style={{
        background: isLight
          ? "#ffffff"
          : isLiveMode
          ? "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.90))"
          : "rgba(15, 23, 42, 0.8)",
        border: isLight
          ? isLiveMode
            ? "1px solid rgba(14, 165, 233, 0.45)"
            : "1px solid rgba(14, 165, 233, 0.22)"
          : isLiveMode
          ? "1px solid rgba(56, 189, 248, 0.4)"
          : "1px solid rgba(148, 163, 184, 0.15)",
        borderRadius: "14px",
        padding: compact ? "10px 14px" : "14px 18px",
        marginBottom: "18px",
        boxShadow: isLight
          ? "0 6px 24px rgba(2, 132, 199, 0.08), 0 2px 6px rgba(0,0,0,0.02)"
          : isLiveMode
          ? "0 8px 32px rgba(56, 189, 248, 0.08)"
          : "0 4px 20px rgba(0,0,0,0.2)",
        transition: "all 0.3s ease",
      }}
    >
      {/* Top row: Mode Switcher & Stream Status */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        {/* Left: Mode Switcher Pill */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              display: "inline-flex",
              padding: "4px",
              borderRadius: "10px",
              background: isLight ? "#f1f5f9" : "rgba(2, 6, 23, 0.6)",
              border: isLight ? "1px solid rgba(14, 165, 233, 0.25)" : "1px solid rgba(148, 163, 184, 0.2)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (isLiveMode) toggleLiveMode();
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "7px",
                fontSize: "12px",
                fontWeight: !isLiveMode ? 700 : 600,
                cursor: "pointer",
                border: "none",
                background: !isLiveMode
                  ? isLight
                    ? "#ffffff"
                    : "rgba(56, 189, 248, 0.2)"
                  : "transparent",
                color: !isLiveMode
                  ? isLight
                    ? "#0284c7"
                    : "#38bdf8"
                  : isLight
                  ? "#334155"
                  : "#94a3b8",
                boxShadow: !isLiveMode && isLight ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
                transition: "all 0.2s ease",
              }}
            >
              <FaFileAlt size={12} />
              <span>Static Dataset (.mat)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isLiveMode) toggleLiveMode();
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                padding: "6px 14px",
                borderRadius: "7px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                background: isLiveMode
                  ? isLight
                    ? "rgba(239, 68, 68, 0.15)"
                    : "linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(220, 38, 38, 0.35))"
                  : "transparent",
                color: isLiveMode
                  ? "#ef4444"
                  : isLight
                  ? "#334155"
                  : "#94a3b8",
                boxShadow: isLiveMode && isLight ? "0 2px 8px rgba(239, 68, 68, 0.12)" : "none",
                transition: "all 0.2s ease",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: isLiveMode ? "#ef4444" : isLight ? "#94a3b8" : "#64748b",
                  boxShadow: isLiveMode ? "0 0 10px #ef4444" : "none",
                  animation: isLiveMode ? "livePulse 1.5s infinite" : "none",
                }}
              />
              <FaBroadcastTower size={12} />
              <span>LIVE Real-Time Stream</span>
            </button>
          </div>

          {/* Connection Status Indicator */}
          {isLiveMode && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11px",
                color: statusColor,
                background: `${statusColor}18`,
                padding: "4px 10px",
                borderRadius: "8px",
                border: `1px solid ${statusColor}33`,
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  backgroundColor: statusColor,
                }}
              />
              <span style={{ textTransform: "capitalize", fontWeight: 700 }}>
                {connectionStatus === "connected"
                  ? `Telemetry Active · 12 kHz (Frame #${latestPacket?.seq || 0})`
                  : connectionStatus}
              </span>
              {connectionStatus === "disconnected" && (
                <button
                  type="button"
                  onClick={reconnect}
                  style={{
                    background: "none",
                    border: "none",
                    color: isLight ? "#0284c7" : "#38bdf8",
                    cursor: "pointer",
                    fontSize: "11px",
                    fontWeight: 700,
                    textDecoration: "underline",
                  }}
                >
                  Reconnect
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Quick Snapshot & Telemetry Meta */}
        {isLiveMode && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ fontSize: "11.5px", color: isLight ? "#1e293b" : "#94a3b8", fontWeight: 600 }}>
              Motor Speed: <strong style={{ color: isLight ? "#0284c7" : "#38bdf8" }}>{rpm} RPM</strong> | Load:{" "}
              <strong style={{ color: isLight ? "#0284c7" : "#38bdf8" }}>{loadHp} HP</strong>
            </div>

            <button
              type="button"
              onClick={handleCaptureSnapshot}
              title="Save current live telemetry snapshot into diagnostic record"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "11.5px",
                fontWeight: 700,
                background: isLight ? "rgba(2, 132, 199, 0.12)" : "rgba(56, 189, 248, 0.15)",
                border: isLight ? "1px solid rgba(2, 132, 199, 0.3)" : "1px solid rgba(56, 189, 248, 0.3)",
                color: isLight ? "#0284c7" : "#38bdf8",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              <FaCamera size={11} />
              <span>Capture Snapshot</span>
            </button>
          </div>
        )}
      </div>

      {/* Expanded Live Telemetry Injector Controls */}
      {isLiveMode && (
        <div
          style={{
            marginTop: "12px",
            paddingTop: "12px",
            borderTop: isLight ? "1px solid rgba(14, 165, 233, 0.15)" : "1px solid rgba(148, 163, 184, 0.12)",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* Fault Scenarios & RPM Bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
            }}
          >
            {/* Scenario Buttons */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "11px", color: isLight ? "#1e293b" : "#94a3b8", fontWeight: 700, marginRight: "4px" }}>
                Inject Fault Mode:
              </span>
              {scenarios.map((sc) => {
                const isSelected = currentScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setScenario(sc.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "5px 11px",
                      borderRadius: "7px",
                      fontSize: "11.5px",
                      fontWeight: isSelected ? 800 : 600,
                      cursor: "pointer",
                      border: isSelected
                        ? `1px solid ${sc.color}`
                        : isLight
                        ? "1px solid rgba(14, 165, 233, 0.22)"
                        : "1px solid rgba(148, 163, 184, 0.15)",
                      background: isSelected
                        ? `${sc.color}22`
                        : isLight
                        ? "#f8fafc"
                        : "rgba(30, 41, 59, 0.5)",
                      color: isSelected
                        ? sc.color
                        : isLight
                        ? "#1e293b"
                        : "#cbd5e1",
                      transition: "all 0.15s ease",
                    }}
                    title={sc.desc}
                  >
                    <span style={{ color: sc.color }}>{sc.icon}</span>
                    <span>{sc.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Motor RPM Slider */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <FaTachometerAlt size={12} color={isLight ? "#0284c7" : "#38bdf8"} />
              <span style={{ fontSize: "11px", color: isLight ? "#1e293b" : "#94a3b8", fontWeight: 700 }}>RPM:</span>
              <input
                type="range"
                min="900"
                max="3600"
                step="50"
                value={rpm}
                onChange={(e) => setRpm(parseFloat(e.target.value))}
                style={{ width: "110px", accentColor: isLight ? "#0284c7" : "#38bdf8", cursor: "pointer" }}
              />
              <span style={{ fontSize: "11.5px", fontWeight: 800, color: isLight ? "#0f172a" : "#f8fafc", minWidth: "55px" }}>
                {rpm} RPM
              </span>
            </div>
          </div>

          {/* Fault Frequency Indicators */}
          {latestPacket?.fault_frequencies && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px",
                fontSize: "11px",
                color: isLight ? "#1e293b" : "#64748b",
                fontWeight: 600,
                background: isLight ? "rgba(240, 249, 255, 0.9)" : "rgba(2, 6, 23, 0.4)",
                border: isLight ? "1px solid rgba(14, 165, 233, 0.22)" : "none",
                padding: "6px 12px",
                borderRadius: "8px",
              }}
            >
              <span>
                Shaft 1X (fr): <strong style={{ color: isLight ? "#0f172a" : "#94a3b8" }}>{latestPacket.fault_frequencies.fr.toFixed(1)} Hz</strong>
              </span>
              <span>
                Outer Race (BPFO): <strong style={{ color: "#ef4444" }}>{latestPacket.fault_frequencies.bpfo.toFixed(1)} Hz</strong>
              </span>
              <span>
                Inner Race (BPFI): <strong style={{ color: isLight ? "#d97706" : "#a855f7" }}>{latestPacket.fault_frequencies.bpfi.toFixed(1)} Hz</strong>
              </span>
              <span>
                Ball Spin (BSF): <strong style={{ color: "#f59e0b" }}>{latestPacket.fault_frequencies.bsf.toFixed(1)} Hz</strong>
              </span>
              <span>
                Cage (FTF): <strong style={{ color: isLight ? "#0284c7" : "#38bdf8" }}>{latestPacket.fault_frequencies.ftf.toFixed(1)} Hz</strong>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
