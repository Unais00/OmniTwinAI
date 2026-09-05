import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FaCube,
  FaHeartbeat,
  FaFilePdf,
  FaDatabase,
  FaSlidersH,
  FaCog,
  FaSun,
  FaPalette,
  FaTachometerAlt,
  FaLock,
} from "react-icons/fa";
import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import Scene from "../components/DigitalTwin/Scene";
import BearingInfo from "../components/DigitalTwin/BearingInfo";
import { useAnalysis } from "../context/AnalysisContext";
import { useLiveStream } from "../context/LiveStreamContext";
import { useTheme } from "../context/ThemeContext";
import { LiveStreamControlBar } from "../components/live/LiveStreamControlBar";
import { AcousticPlayer } from "../components/charts/AcousticPlayer";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const DigitalTwin = () => {
  const { latestAnalysis } = useAnalysis();
  const { isLiveMode, latestPacket } = useLiveStream();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [showQuickControls, setShowQuickControls] = useState(false);

  // Dynamic RPM coupling: Live Stream RPM or dataset nominal speed (1797 RPM)
  const currentRpm =
    isLiveMode && latestPacket?.rpm
      ? latestPacket.rpm
      : 1797;

  // Angular velocity speed multiplier derived directly from motor RPM (1800 RPM = 1.0x baseline)
  const calculatedSpeed = Math.max(0.1, Number((currentRpm / 1800).toFixed(2)));

  // Live 3D Viewport Controls State
  const [colorScheme, setColorScheme] = useState<string>(() => {
    return localStorage.getItem("setting_color_scheme") || "electric";
  });
  const [environmentPreset, setEnvironmentPreset] = useState<string>(() => {
    return localStorage.getItem("setting_environment") || "city";
  });
  const [enableParticles, setEnableParticles] = useState<boolean>(() => {
    return localStorage.getItem("setting_particles") !== "false";
  });
  const [enableWireframe, setEnableWireframe] = useState<boolean>(() => {
    return localStorage.getItem("setting_wireframe") === "true";
  });
  const [explodedRatio, setExplodedRatio] = useState<number>(0.0);

  // Sync settings when modified from quick controls
  const updateSetting = (key: string, value: string) => {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event("omnitwin_settings_updated"));
  };

  useEffect(() => {
    const handleSync = () => {
      setColorScheme(localStorage.getItem("setting_color_scheme") || "electric");
      setEnvironmentPreset(localStorage.getItem("setting_environment") || "city");
      setEnableParticles(localStorage.getItem("setting_particles") !== "false");
      setEnableWireframe(localStorage.getItem("setting_wireframe") === "true");
    };

    window.addEventListener("omnitwin_settings_updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("omnitwin_settings_updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const isLive = isLiveMode && !!latestPacket;

  const drive = isLive
    ? latestPacket.bearings.driveEnd
    : latestAnalysis?.bearings?.driveEnd || {
        status: "Healthy" as const,
        faultType: "Normal Baseline (No Active Dataset)",
        confidence: 95.0,
        anomalyScore: 0.02,
        anomalyPercentage: 0.0,
        threatExplanation: "Nominal operational baseline",
        features: {
          rms: 0.072,
          kurtosis: 2.95,
          crestFactor: 3.2,
          highFreqRatio: 0.12,
          variance: 0.005,
          spectralCentroidHz: 620.0,
        },
        shapValues: {},
      };

  const fan = isLive
    ? latestPacket.bearings.fanEnd
    : latestAnalysis?.bearings?.fanEnd || {
        status: "Healthy" as const,
        faultType: "Normal Baseline (No Active Dataset)",
        confidence: 95.0,
        anomalyScore: 0.02,
        anomalyPercentage: 0.0,
        threatExplanation: "Nominal operational baseline",
        features: {
          rms: 0.065,
          kurtosis: 2.88,
          crestFactor: 3.1,
          highFreqRatio: 0.10,
          variance: 0.004,
          spectralCentroidHz: 580.0,
        },
        shapValues: {},
      };

  const statusColor = (s: string) =>
    s === "Healthy" ? "#22c55e" : s === "Warning" ? "#f59e0b" : "#ef4444";
  const statusBadgeCls = (s: string) =>
    s === "Healthy" ? "upload-badge--success" : s === "Warning" ? "upload-badge--warning" : "upload-badge--error";

  const activeSourceTitle = isLive
    ? `🔴 Live Sensor Stream (${latestPacket.rpm} RPM · ${latestPacket.effective_scenario.toUpperCase()})`
    : latestAnalysis
    ? latestAnalysis.filename
    : "Baseline Model";

  return (
    <div className="dashboard" style={{ minHeight: "100vh" }}>
      <Sidebar />

      {/* Main area */}
      <div
        className="dashboard-main"
        style={{ display: "flex", flexDirection: "column", minHeight: "100vh", overflowY: "auto" }}
      >
        <Navbar />

        <div className="digital-twin-header-bar" style={{ paddingBottom: "8px" }}>
          {/* Page Heading matching Analysis & Reports */}
          <div className="page-heading" style={{ marginBottom: "10px" }}>
            <div>
              <div className="page-eyebrow">Predictive Maintenance &amp; 3D Simulation</div>
              <h1 className="page-title">3D Digital Twin Simulation</h1>
              <p className="page-description">
                Interactive 3D bearing telemetry visualization and spatial anomaly inspection for{" "}
                <strong style={{ color: "#93c5fd" }}>{activeSourceTitle}</strong>.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setShowQuickControls((prev) => !prev)}
                className="upload-button"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  cursor: "pointer",
                }}
              >
                <FaSlidersH />
                <span>3D Viewport Controls</span>
              </button>

              <Link
                to="/analysis"
                className="upload-button"
                style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
              >
                <FaHeartbeat />
                <span>Machine Diagnostics &amp; XAI</span>
              </Link>

              {latestAnalysis?.analysis_id ? (
                <a
                  href={`${API_URL}/api/reports/pdf/${latestAnalysis.analysis_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="upload-button"
                  style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
                >
                  <FaFilePdf />
                  <span>Export PDF</span>
                </a>
              ) : (
                <Link
                  to="/upload"
                  className="upload-button"
                  style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
                >
                  <FaDatabase />
                  <span>Upload Dataset</span>
                </Link>
              )}
            </div>
          </div>

          {/* Mode Switcher Bar */}
          <LiveStreamControlBar compact />

          {/* Slim status strip */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b" }}>
              <FaCube style={{ color: "#38bdf8" }} />
              <span>
                {isLive ? (
                  <>
                    Telemetry: <strong>LIVE WebSocket Stream</strong> (Frame #{latestPacket.seq} · {latestPacket.timestamp})
                  </>
                ) : latestAnalysis ? (
                  <>
                    Telemetry Source: <strong>{latestAnalysis.filename}</strong> ({latestAnalysis.timestamp})
                  </>
                ) : (
                  "3D Model Standby — Showing Nominal Baseline Dynamics"
                )}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>Active Bearing Status:</span>
              <span
                className={`upload-badge ${statusBadgeCls(drive.status)}`}
                style={{ color: statusColor(drive.status) }}
              >
                DE: {drive.status}
              </span>
              <span
                className={`upload-badge ${statusBadgeCls(fan.status)}`}
                style={{ color: statusColor(fan.status) }}
              >
                FE: {fan.status}
              </span>
            </div>
          </div>
        </div>

        {/* 3D Scene Viewport Container — Clean & Unobstructed */}
        <div
          className="digital-twin-canvas-container"
          style={{
            height: "600px",
            minHeight: "500px",
            position: "relative",
            overflow: "hidden",
            margin: "12px 24px 20px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            background: "#0b1329",
            boxShadow: "0 12px 36px rgba(0, 0, 0, 0.5)",
          }}
        >
          {/* Canvas absolutely fills its container */}
          <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
            <Scene
              driveStatus={drive.status}
              fanStatus={fan.status}
              driveFaultType={drive.faultType}
              fanFaultType={fan.faultType}
              explodedRatio={explodedRatio}
              rpmSpeed={calculatedSpeed}
            />
          </div>

          {/* Viewport interaction guide tag */}
          <div
            style={{
              position: "absolute",
              bottom: 12,
              left: 14,
              zIndex: 5,
              fontSize: "10.5px",
              color: "#64748b",
              background: "rgba(15, 23, 42, 0.75)",
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid rgba(148, 163, 184, 0.15)",
              pointerEvents: "none",
            }}
          >
            🖱️ Left Drag: Rotate · Right Drag: Pan · Scroll: Zoom
          </div>

          {/* Quick 3D Viewport Controls Drawer */}
          {showQuickControls && (
            <div className="digital-twin-controls-drawer">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13px", fontWeight: 700, color: "#38bdf8" }}>
                  <FaSlidersH />
                  <span>3D Viewport Controls</span>
                </div>

                <Link
                  to="/settings"
                  title="Open Full Settings"
                  style={{ color: "#94a3b8", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px", textDecoration: "none" }}
                >
                  <FaCog />
                  <span style={{ fontSize: "10px" }}>Settings</span>
                </Link>
              </div>

              {/* Exploded View Slider */}
              <div style={{ marginBottom: "12px", padding: "8px 10px", borderRadius: "8px", background: "rgba(56, 189, 248, 0.08)", border: "1px solid rgba(56, 189, 248, 0.2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#38bdf8", fontWeight: 700, marginBottom: "4px" }}>
                  <span>Exploded View Inspection:</span>
                  <strong>{(explodedRatio * 100).toFixed(0)}%</strong>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={explodedRatio}
                  onChange={(e) => setExplodedRatio(parseFloat(e.target.value))}
                  style={{ width: "100%", accentColor: "#38bdf8" }}
                />
              </div>

              {/* Locked RPM Rotation Velocity Readout (Tamper-Proof) */}
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8", marginBottom: "4px" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                    <FaTachometerAlt size={10} color="#38bdf8" />
                    <span>Rotation Velocity (RPM-Locked):</span>
                  </span>
                  <strong style={{ color: "#38bdf8", fontFamily: "var(--font-mono, monospace)" }}>
                    {currentRpm} RPM ({calculatedSpeed.toFixed(2)}x)
                  </strong>
                </div>
                <div
                  style={{
                    padding: "7px 10px",
                    borderRadius: "6px",
                    background: "rgba(30, 41, 59, 0.6)",
                    border: "1px solid rgba(148, 163, 184, 0.15)",
                    fontSize: "10.5px",
                    color: "#cbd5e1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <FaLock size={9} style={{ color: "#22c55e" }} />
                    <span>Auto-synced to machine shaft</span>
                  </span>
                  <span
                    style={{
                      fontSize: "9px",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: "rgba(34, 197, 94, 0.15)",
                      color: "#22c55e",
                      border: "1px solid rgba(34, 197, 94, 0.3)",
                      letterSpacing: "0.5px",
                    }}
                  >
                    CALIBRATED
                  </span>
                </div>
              </div>

              {/* Color Scheme Select */}
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: isLight ? "#475569" : "#94a3b8", marginBottom: "4px" }}>
                  <FaPalette size={10} />
                  <span>Theme &amp; Materials:</span>
                </div>
                <select
                  value={colorScheme}
                  onChange={(e) => {
                    setColorScheme(e.target.value);
                    updateSetting("setting_color_scheme", e.target.value);
                  }}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.8)",
                    border: isLight ? "1px solid rgba(14, 165, 233, 0.3)" : "1px solid rgba(148, 163, 184, 0.2)",
                    color: isLight ? "#0f172a" : "#f8fafc",
                    fontSize: "11px",
                    outline: "none",
                  }}
                >
                  <option value="electric">Electric Cyber Cyan</option>
                  <option value="emerald">Emerald Industrial Green</option>
                  <option value="amber">Thermal Amber Gold</option>
                  <option value="crimson">Ruby Crimson Steel</option>
                  <option value="titanium">Titanium Monochrome</option>
                </select>
              </div>

              {/* Environment HDRI */}
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: isLight ? "#475569" : "#94a3b8", marginBottom: "4px" }}>
                  <FaSun size={10} />
                  <span>Lighting Atmosphere:</span>
                </div>
                <select
                  value={environmentPreset}
                  onChange={(e) => {
                    setEnvironmentPreset(e.target.value);
                    updateSetting("setting_environment", e.target.value);
                  }}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.8)",
                    border: isLight ? "1px solid rgba(14, 165, 233, 0.3)" : "1px solid rgba(148, 163, 184, 0.2)",
                    color: isLight ? "#0f172a" : "#f8fafc",
                    fontSize: "11px",
                    outline: "none",
                  }}
                >
                  <option value="city">City Studio</option>
                  <option value="warehouse">Industrial Warehouse</option>
                  <option value="sunset">Sunset Glow</option>
                  <option value="dawn">Cool Dawn</option>
                  <option value="night">Neon Night</option>
                  <option value="studio">High-Gloss Studio</option>
                </select>
              </div>

              {/* Toggles */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "8px", borderTop: isLight ? "1px solid rgba(14, 165, 233, 0.18)" : "1px solid rgba(148, 163, 184, 0.1)" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: isLight ? "#1e293b" : "#cbd5e1", cursor: "pointer", fontWeight: isLight ? 600 : 400 }}>
                  <input
                    type="checkbox"
                    checked={enableParticles}
                    onChange={(e) => {
                      setEnableParticles(e.target.checked);
                      updateSetting("setting_particles", String(e.target.checked));
                    }}
                    style={{ accentColor: isLight ? "#0284c7" : "#38bdf8" }}
                  />
                  <span>Ambient Vibration Particles</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: isLight ? "#1e293b" : "#cbd5e1", cursor: "pointer", fontWeight: isLight ? 600 : 400 }}>
                  <input
                    type="checkbox"
                    checked={enableWireframe}
                    onChange={(e) => {
                      setEnableWireframe(e.target.checked);
                      updateSetting("setting_wireframe", String(e.target.checked));
                    }}
                    style={{ accentColor: isLight ? "#0284c7" : "#38bdf8" }}
                  />
                  <span>Wireframe Inspection Mode</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* ── Diagnostic Telemetry & Acoustic Section (Placed cleanly below 3D Digital Twin) ── */}
        <div style={{ padding: "0 24px 28px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: "10.5px", fontWeight: 700, color: isLight ? "#0284c7" : "#38bdf8", textTransform: "uppercase", letterSpacing: "1px" }}>
                Spatial Telemetry &amp; Sonification
              </div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: isLight ? "#0f172a" : "#f8fafc", margin: "2px 0 0 0" }}>
                Bearing Diagnostic Details &amp; Acoustic Sonification
              </h2>
            </div>
            <span style={{ fontSize: "11px", color: isLight ? "#475569" : "#64748b" }}>
              Component-level physical vibration features &amp; real-time audio playback
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "18px",
              alignItems: "stretch",
            }}
          >
            {/* Drive End Bearing Details (Left) */}
            <div>
              <BearingInfo
                name="Drive End Bearing (DE)"
                status={drive.status}
                faultType={drive.faultType}
                confidence={drive.confidence}
                features={drive.features}
                healthIndex={drive.prognostics?.healthIndex}
              />
            </div>

            {/* Acoustic Vibration Sonification Center */}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <AcousticPlayer
                status={
                  drive.status === "Fault" || fan.status === "Fault"
                    ? "Fault"
                    : drive.status === "Warning" || fan.status === "Warning"
                    ? "Warning"
                    : "Healthy"
                }
                faultType={drive.faultType || fan.faultType}
                rpm={isLive ? latestPacket.rpm : 1772.0}
                rms={drive.features?.rms ?? 0.072}
                kurtosis={drive.features?.kurtosis ?? 2.9}
              />
            </div>

            {/* Fan End Bearing Details (Right) */}
            <div>
              <BearingInfo
                name="Fan End Bearing (FE)"
                status={fan.status}
                faultType={fan.faultType}
                confidence={fan.confidence}
                features={fan.features}
                healthIndex={fan.prognostics?.healthIndex}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="dashboard-footer" style={{ margin: "auto 24px 20px 24px" }}>
          OmniTwin AI · 3D Spatial Digital Twin &amp; Predictive Condition Monitoring
        </footer>
      </div>
    </div>
  );
};

export default DigitalTwin;