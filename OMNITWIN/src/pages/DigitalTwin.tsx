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
} from "react-icons/fa";
import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import Scene from "../components/DigitalTwin/Scene";
import BearingInfo from "../components/DigitalTwin/BearingInfo";
import { useAnalysis } from "../context/AnalysisContext";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const DigitalTwin = () => {
  const { latestAnalysis } = useAnalysis();
  const [showQuickControls, setShowQuickControls] = useState(false);

  // Live 3D Viewport Controls State
  const [rotationSpeed, setRotationSpeed] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_rotation_speed") || "1.0");
  });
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

  // Sync settings when modified from quick controls
  const updateSetting = (key: string, value: string) => {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event("omnitwin_settings_updated"));
  };

  useEffect(() => {
    const handleSync = () => {
      setRotationSpeed(parseFloat(localStorage.getItem("setting_rotation_speed") || "1.0"));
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

  const drive = latestAnalysis?.bearings?.driveEnd || {
    status: "Healthy" as const,
    faultType: "Normal Baseline (No Active Dataset)",
    confidence: 95.0,
  };

  const fan = latestAnalysis?.bearings?.fanEnd || {
    status: "Healthy" as const,
    faultType: "Normal Baseline (No Active Dataset)",
    confidence: 95.0,
  };

  const statusColor = (s: string) =>
    s === "Healthy" ? "#22c55e" : s === "Warning" ? "#f59e0b" : "#ef4444";
  const statusBadgeCls = (s: string) =>
    s === "Healthy" ? "upload-badge--success" : s === "Warning" ? "upload-badge--warning" : "upload-badge--error";

  return (
    <div className="dashboard" style={{ minHeight: "100vh" }}>
      <Sidebar />

      {/* Main area — uses dashboard-main class so it automatically offsets & scales for the sidebar */}
      <div
        className="dashboard-main"
        style={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}
      >
        <Navbar />

        <div className="digital-twin-header-bar">
          {/* ── Page Heading matching Analysis & Reports ── */}
          <div className="page-heading" style={{ marginBottom: "14px" }}>
            <div>
              <div className="page-eyebrow">Predictive Maintenance &amp; 3D Simulation</div>
              <h1 className="page-title">3D Digital Twin Simulation</h1>
              <p className="page-description">
                Interactive 3D bearing telemetry visualization and spatial anomaly inspection for{" "}
                <strong style={{ color: "#93c5fd" }}>{latestAnalysis ? latestAnalysis.filename : "Baseline Model"}</strong>.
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

          {/* Slim status strip */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b" }}>
              <FaCube style={{ color: "#38bdf8" }} />
              <span>
                {latestAnalysis
                  ? <>Telemetry Source: <strong>{latestAnalysis.filename}</strong> ({latestAnalysis.timestamp})</>
                  : "3D Model Standby — Showing Nominal Baseline Dynamics"}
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

        {/* 3D Scene Viewport */}
        <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>

          {/* Canvas absolutely fills its container */}
          <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
            <Scene driveStatus={drive.status} fanStatus={fan.status} />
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

              {/* Speed Slider */}
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#94a3b8", marginBottom: "4px" }}>
                  <span>Rotation Speed:</span>
                  <strong style={{ color: "#38bdf8" }}>{rotationSpeed.toFixed(1)}x</strong>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="4.0"
                  step="0.1"
                  value={rotationSpeed}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setRotationSpeed(val);
                    updateSetting("setting_rotation_speed", String(val));
                  }}
                  style={{ width: "100%", accentColor: "#38bdf8" }}
                />
              </div>

              {/* Color Scheme Select */}
              <div style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "#94a3b8", marginBottom: "4px" }}>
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
                    background: "rgba(30, 41, 59, 0.8)",
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    color: "#f8fafc",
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
                <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "#94a3b8", marginBottom: "4px" }}>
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
                    background: "rgba(30, 41, 59, 0.8)",
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    color: "#f8fafc",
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
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "8px", borderTop: "1px solid rgba(148, 163, 184, 0.1)" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: "#cbd5e1", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={enableParticles}
                    onChange={(e) => {
                      setEnableParticles(e.target.checked);
                      updateSetting("setting_particles", String(e.target.checked));
                    }}
                    style={{ accentColor: "#38bdf8" }}
                  />
                  <span>Ambient Vibration Particles</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: "#cbd5e1", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={enableWireframe}
                    onChange={(e) => {
                      setEnableWireframe(e.target.checked);
                      updateSetting("setting_wireframe", String(e.target.checked));
                    }}
                    style={{ accentColor: "#38bdf8" }}
                  />
                  <span>Wireframe Inspection Mode</span>
                </label>
              </div>
            </div>
          )}

          {/* Drive End Bearing Overlay — anchored to BOTTOM-LEFT */}
          <div style={{ position: "absolute", bottom: 24, left: 28, zIndex: 10, pointerEvents: "none" }}>
            <BearingInfo
              name="Drive End Bearing"
              status={drive.status}
              faultType={drive.faultType}
              confidence={drive.confidence}
            />
          </div>

          {/* Fan End Bearing Overlay — anchored to BOTTOM-RIGHT */}
          <div style={{ position: "absolute", bottom: 24, right: 28, zIndex: 10, pointerEvents: "none" }}>
            <BearingInfo
              name="Fan End Bearing"
              status={fan.status}
              faultType={fan.faultType}
              confidence={fan.confidence}
            />
          </div>

        </div>
      </div>
    </div>
  );
};

export default DigitalTwin;