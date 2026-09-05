import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCog,
  FaDatabase,
  FaSlidersH,
  FaCube,
  FaUserShield,
  FaCheckCircle,
  FaTimesCircle,
  FaSyncAlt,
  FaSave,
  FaSignOutAlt,
  FaSun,
  FaMoon,
} from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

type SettingsTab = "database" | "thresholds" | "visualization" | "profile";

const Settings = () => {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<SettingsTab>("database");

  // Database status state
  const [dbStatus, setDbStatus] = useState<{
    status: string;
    db_type: string;
    server: string;
    database: string;
    driver: string;
    error?: string | null;
  } | null>(null);
  const [isCheckingDb, setIsCheckingDb] = useState(false);
  const [dbSuccessMessage, setDbSuccessMessage] = useState("");

  // Thresholds state
  const [rmsWarning, setRmsWarning] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_rms_warning") || "0.45");
  });
  const [rmsFault, setRmsFault] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_rms_fault") || "0.85");
  });
  const [kurtosisThreshold, setKurtosisThreshold] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_kurtosis_threshold") || "4.5");
  });
  const [contaminationRate, setContaminationRate] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_contamination") || "0.05");
  });

  // Visualization state
  const [rotationSpeed] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_rotation_speed") || "1.0");
  });
  const [enableParticles, setEnableParticles] = useState<boolean>(() => {
    return localStorage.getItem("setting_particles") !== "false";
  });
  const [colorScheme, setColorScheme] = useState<string>(() => {
    return localStorage.getItem("setting_color_scheme") || "electric";
  });
  const [environmentPreset, setEnvironmentPreset] = useState<string>(() => {
    return localStorage.getItem("setting_environment") || "city";
  });
  const [vibrationIntensity, setVibrationIntensity] = useState<number>(() => {
    return parseFloat(localStorage.getItem("setting_vibration_intensity") || "1.0");
  });
  const [enableWireframe, setEnableWireframe] = useState<boolean>(() => {
    return localStorage.getItem("setting_wireframe") === "true";
  });
  const [viewportBg, setViewportBg] = useState<string>(() => {
    return localStorage.getItem("setting_viewport_bg") || "navy";
  });

  // User Profile
  const [currentUser, setCurrentUser] = useState<{
    id?: number;
    email?: string;
    full_name?: string;
    role?: string;
  } | null>(null);

  // Save banner
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    // Load current user from storage
    try {
      const stored = localStorage.getItem("omnitwin_user");
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      } else {
        setCurrentUser({
          email: "admin@omnitwin.ai",
          full_name: "System Administrator",
          role: "admin",
        });
      }
    } catch {
      // default fallback
    }

    checkDbStatus();
  }, []);

  const checkDbStatus = async () => {
    setIsCheckingDb(true);
    setDbSuccessMessage("");
    try {
      const res = await fetch(`${API_URL}/api/db/status`);
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
        if (data.status === "connected") {
          setDbSuccessMessage("Database connection verified and active.");
        }
      } else {
        setDbStatus({
          status: "disconnected",
          db_type: "mssql",
          server: "localhost",
          database: "OmniTwinDB",
          driver: "ODBC Driver 18",
          error: "API returned status error.",
        });
      }
    } catch (e: any) {
      setDbStatus({
        status: "disconnected",
        db_type: "mssql",
        server: "localhost",
        database: "OmniTwinDB",
        driver: "ODBC Driver 18",
        error: e.message || "Failed to reach backend server.",
      });
    } finally {
      setIsCheckingDb(false);
    }
  };

  const handleSaveSettings = () => {
    try {
      localStorage.setItem("setting_rms_warning", String(rmsWarning));
      localStorage.setItem("setting_rms_fault", String(rmsFault));
      localStorage.setItem("setting_kurtosis_threshold", String(kurtosisThreshold));
      localStorage.setItem("setting_contamination", String(contaminationRate));
      localStorage.setItem("setting_rotation_speed", String(rotationSpeed));
      localStorage.setItem("setting_particles", String(enableParticles));
      localStorage.setItem("setting_color_scheme", colorScheme);
      localStorage.setItem("setting_environment", environmentPreset);
      localStorage.setItem("setting_vibration_intensity", String(vibrationIntensity));
      localStorage.setItem("setting_wireframe", String(enableWireframe));
      localStorage.setItem("setting_viewport_bg", viewportBg);

      // Trigger instantaneous real-time sync across any mounted 3D scenes
      window.dispatchEvent(new Event("omnitwin_settings_updated"));

      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("omnitwin_user");
      localStorage.removeItem("omnitwin_token");
    } catch {}
    navigate("/login");
  };

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <div className="dashboard-content">
          {/* Header Section */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  color: "#f8fafc",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  margin: 0,
                }}
              >
                <FaCog style={{ color: "#38bdf8" }} />
                System Settings & Configuration
              </h1>
              <p style={{ color: "#94a3b8", fontSize: "14px", marginTop: "4px", margin: 0 }}>
                Manage Microsoft SQL Server infrastructure, AI detection thresholds, and 3D visualization preferences.
              </p>
            </div>

            <button
              onClick={handleSaveSettings}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 18px",
                background: "linear-gradient(135deg, #0284c7, #2563eb)",
                border: "none",
                borderRadius: "8px",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)",
              }}
            >
              <FaSave />
              Save Configuration
            </button>
          </div>

          {/* Success Banner */}
          {savedBanner && (
            <div
              style={{
                padding: "12px 18px",
                background: "rgba(34, 197, 94, 0.15)",
                border: "1px solid rgba(34, 197, 94, 0.3)",
                borderRadius: "8px",
                color: "#22c55e",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "13px",
                fontWeight: 500,
              }}
            >
              <FaCheckCircle />
              Settings saved successfully to local runtime environment.
            </div>
          )}

          {/* ── Settings Navigation Tabs ── */}
          <div className="settings-tabs-nav">
            <button
              type="button"
              onClick={() => setActiveTab("database")}
              className={`settings-tab-btn ${activeTab === "database" ? "active" : ""}`}
            >
              <FaDatabase />
              <span>Database &amp; MSSQL</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("thresholds")}
              className={`settings-tab-btn ${activeTab === "thresholds" ? "active" : ""}`}
            >
              <FaSlidersH />
              <span>Detection Thresholds</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("visualization")}
              className={`settings-tab-btn ${activeTab === "visualization" ? "active" : ""}`}
            >
              <FaCube />
              <span>Digital Twin 3D</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`settings-tab-btn ${activeTab === "profile" ? "active" : ""}`}
            >
              <FaUserShield />
              <span>User Profile &amp; Security</span>
            </button>
          </div>

          {/* TAB 1: DATABASE & MSSQL */}
          {activeTab === "database" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div className="dashboard-panel" style={{ padding: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>
                      SQL Server Connection Status
                    </h3>
                    <p style={{ fontSize: "13px", opacity: 0.75, margin: "4px 0 0" }}>
                      Real-time telemetry and health diagnostics sync with your Microsoft SQL Server instance.
                    </p>
                  </div>

                  <button
                    onClick={checkDbStatus}
                    disabled={isCheckingDb}
                    className="upload-button"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    <FaSyncAlt className={isCheckingDb ? "animate-spin" : ""} />
                    Test Connection
                  </button>
                </div>

                {/* Status Indicator */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "16px",
                    marginBottom: "20px",
                  }}
                >
                  <div className="settings-sub-card">
                    <div style={{ fontSize: "12px", opacity: 0.7 }}>CONNECTION STATE</div>
                    <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
                      {dbStatus?.status === "connected" ? (
                        <>
                          <FaCheckCircle color="#22c55e" />
                          <span style={{ color: "#22c55e" }}>CONNECTED (ONLINE)</span>
                        </>
                      ) : (
                        <>
                          <FaTimesCircle color="#ef4444" />
                          <span style={{ color: "#ef4444" }}>DISCONNECTED</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="settings-sub-card">
                    <div style={{ fontSize: "12px", opacity: 0.7 }}>DATABASE INSTANCE</div>
                    <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "6px" }} className="settings-sub-card-title">
                      {dbStatus?.database || "OmniTwinDB"}
                    </div>
                  </div>

                  <div className="settings-sub-card">
                    <div style={{ fontSize: "12px", opacity: 0.7 }}>SERVER HOST</div>
                    <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "6px" }} className="settings-sub-card-title">
                      {dbStatus?.server || "localhost"}
                    </div>
                  </div>

                  <div className="settings-sub-card">
                    <div style={{ fontSize: "12px", opacity: 0.7 }}>ODBC DRIVER</div>
                    <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "6px" }} className="settings-sub-card-title">
                      {dbStatus?.driver || "ODBC Driver 18 for SQL Server"}
                    </div>
                  </div>
                </div>

                {dbSuccessMessage && (
                  <div style={{ fontSize: "13px", color: "#22c55e", display: "flex", alignItems: "center", gap: "6px" }}>
                    <FaCheckCircle size={12} /> {dbSuccessMessage}
                  </div>
                )}
                {dbStatus?.error && (
                  <div style={{ fontSize: "13px", color: "#ef4444", display: "flex", alignItems: "center", gap: "6px" }}>
                    <FaTimesCircle size={12} /> {dbStatus.error}
                  </div>
                )}
              </div>

              {/* Table Schema Reference */}
              <div className="dashboard-panel" style={{ padding: "24px" }}>
                <h3 style={{ fontSize: "16px", fontWeight: 600, margin: "0 0 16px" }}>
                  Active SQL Server Tables
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
                  {[
                    { name: "users", desc: "User accounts, roles, and cryptographic hashes", records: "Active" },
                    { name: "assets", desc: "Monitored machinery, test rigs, and bearing specs", records: "Active" },
                    { name: "datasets", desc: "Uploaded MAT vibration files and FFT spectra", records: "Active" },
                    { name: "analysis_records", desc: "Diagnostic health status and severity levels", records: "Active" },
                    { name: "bearing_features", desc: "Vibration metrics (RMS, Kurtosis) & SHAP explainability", records: "Active" },
                    { name: "reports", desc: "Generated diagnostic PDF documentation", records: "Active" },
                  ].map((t) => (
                    <div key={t.name} className="settings-sub-card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontFamily: "monospace", color: "#7c3aed", fontWeight: 600, fontSize: "13px" }}>
                          dbo.{t.name}
                        </span>
                        <span style={{ fontSize: "11px", background: "rgba(34, 197, 94, 0.15)", color: "#22c55e", padding: "2px 6px", borderRadius: "4px" }}>
                          {t.records}
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>
                        {t.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DETECTION THRESHOLDS */}
          {activeTab === "thresholds" && (
            <div className="dashboard-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>
                  Vibration &amp; Anomaly Thresholds
                </h3>
                <p style={{ fontSize: "13px", opacity: 0.75, margin: "4px 0 0" }}>
                  Fine-tune alarm trigger sensitivity for machine degradation warnings and critical fault events.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
                {/* RMS Warning */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    RMS Warning Level (g): <strong style={{ color: "#f59e0b" }}>{rmsWarning.toFixed(2)} g</strong>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="1.5"
                    step="0.05"
                    value={rmsWarning}
                    onChange={(e) => setRmsWarning(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#f59e0b" }}
                  />
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Standard baseline warning is typically 0.45 g.
                  </div>
                </div>

                {/* RMS Fault */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    RMS Fault Critical Level (g): <strong style={{ color: "#ef4444" }}>{rmsFault.toFixed(2)} g</strong>
                  </label>
                  <input
                    type="range"
                    min="0.4"
                    max="3.0"
                    step="0.05"
                    value={rmsFault}
                    onChange={(e) => setRmsFault(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#ef4444" }}
                  />
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Critical shutdown alarm triggers above 0.85 g.
                  </div>
                </div>

                {/* Kurtosis */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Kurtosis Peak Alert: <strong style={{ color: "#38bdf8" }}>{kurtosisThreshold.toFixed(1)}</strong>
                  </label>
                  <input
                    type="range"
                    min="3.0"
                    max="10.0"
                    step="0.5"
                    value={kurtosisThreshold}
                    onChange={(e) => setKurtosisThreshold(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#38bdf8" }}
                  />
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Normal Gaussian vibration is ~3.0; spiky impacts elevate Kurtosis &gt; 4.5.
                  </div>
                </div>

                {/* Isolation Forest Contamination */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Isolation Forest Contamination: <strong style={{ color: "#7c3aed" }}>{(contaminationRate * 100).toFixed(0)}%</strong>
                  </label>
                  <input
                    type="range"
                    min="0.01"
                    max="0.20"
                    step="0.01"
                    value={contaminationRate}
                    onChange={(e) => setContaminationRate(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#7c3aed" }}
                  />
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Estimated proportion of anomalous windows in baseline time-series.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DIGITAL TWIN 3D */}
          {activeTab === "visualization" && (
            <div className="dashboard-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>
                  Digital Twin 3D Visualization Preferences
                </h3>
                <p style={{ fontSize: "13px", opacity: 0.75, margin: "4px 0 0" }}>
                  Configure Three.js rendering speeds, color palettes, lighting presets, particle effects, and dynamic telemetry overlays.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
                {/* Global App Interface Theme */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Application UI Theme Mode
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => setTheme("dark")}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: theme === "dark" ? "1px solid #38bdf8" : "1px solid rgba(148, 163, 184, 0.2)",
                        background: theme === "dark" ? "rgba(56, 189, 248, 0.15)" : "rgba(148, 163, 184, 0.08)",
                        color: theme === "dark" ? "#38bdf8" : "inherit",
                        fontWeight: 600,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <FaMoon size={11} />
                      <span>Dark Cyber</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTheme("light")}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: theme === "light" ? "1px solid #7c3aed" : "1px solid rgba(148, 163, 184, 0.2)",
                        background: theme === "light" ? "rgba(124, 58, 237, 0.15)" : "rgba(148, 163, 184, 0.08)",
                        color: theme === "light" ? "#7c3aed" : "inherit",
                        fontWeight: 600,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <FaSun size={11} color="#eab308" />
                      <span>Light Purple</span>
                    </button>
                  </div>
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Toggle between Dark Mode and Light Mode with vibrant purple elements &amp; accents.
                  </div>
                </div>

                {/* Rotation Speed (RPM Governed) */}
                <div className="settings-sub-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <label style={{ fontSize: "13px", fontWeight: 600 }}>
                      3D Bearing Rotation (Physical RPM Synchronized)
                    </label>
                    <span style={{ fontSize: "10px", padding: "2px 6px", borderRadius: "4px", background: "rgba(34, 197, 94, 0.15)", color: "#22c55e", fontWeight: 700 }}>
                      LOCKED TO RPM
                    </span>
                  </div>
                  <div style={{ padding: "8px 12px", borderRadius: "6px", background: "rgba(124, 58, 237, 0.08)", border: "1px solid rgba(124, 58, 237, 0.2)", fontSize: "12px" }}>
                    Visual angular velocity is calculated directly from the live shaft RPM (e.g. 1797 RPM = 1.0x baseline velocity) to guarantee physical fidelity and prevent arbitrary rotator manipulation.
                  </div>
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Synchronized automatically to real-time CWRU telemetry &amp; fault injection testbed.
                  </div>
                </div>

                {/* Color Scheme */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Visual Color Theme &amp; Accent
                  </label>
                  <select
                    value={colorScheme}
                    onChange={(e) => setColorScheme(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "13px",
                    }}
                  >
                    <option value="electric">Electric Cyber Cyan (Default)</option>
                    <option value="emerald">Emerald Industrial Green</option>
                    <option value="amber">High-Contrast Thermal Amber</option>
                    <option value="crimson">Industrial Ruby Crimson</option>
                    <option value="titanium">Titanium Monochrome / Steel</option>
                  </select>
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Sets metallic material finishes, particle colors, and lighting tints.
                  </div>
                </div>

                {/* Environment Preset */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Environment HDRI Lighting Preset
                  </label>
                  <select
                    value={environmentPreset}
                    onChange={(e) => setEnvironmentPreset(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "13px",
                    }}
                  >
                    <option value="city">City Studio (Default)</option>
                    <option value="warehouse">Industrial Warehouse</option>
                    <option value="sunset">Warm Sunset Studio</option>
                    <option value="dawn">Cool Dawn Ambient</option>
                    <option value="night">Dark Neon Night</option>
                    <option value="studio">High-Gloss Photo Studio</option>
                  </select>
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Configures realistic Three.js HDRI light reflection environment.
                  </div>
                </div>

                {/* Vibration Oscillation Intensity */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    Fault Vibration Oscillation Intensity: <strong style={{ color: "#ef4444" }}>{vibrationIntensity.toFixed(1)}x</strong>
                  </label>
                  <input
                    type="range"
                    min="0.0"
                    max="3.0"
                    step="0.1"
                    value={vibrationIntensity}
                    onChange={(e) => setVibrationIntensity(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#ef4444" }}
                  />
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Amplifies 3D mechanical vibration shake when anomalous vibration is diagnosed.
                  </div>
                </div>

                {/* 3D Viewport Background Atmosphere */}
                <div className="settings-sub-card">
                  <label style={{ fontSize: "13px", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                    3D Viewport Background Atmosphere
                  </label>
                  <select
                    value={viewportBg}
                    onChange={(e) => setViewportBg(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "13px",
                    }}
                  >
                    <option value="navy">Deep Navy Industrial Void (#0b1329)</option>
                    <option value="black">Pure Pitch Black OLED (#030712)</option>
                    <option value="slate">Slate Engineering Studio (#0f172a)</option>
                    <option value="cyber">Cyber Cyan Matrix (#05192d)</option>
                  </select>
                  <div style={{ fontSize: "11px", opacity: 0.7, marginTop: "6px" }}>
                    Sets background backdrop tone in 3D scene.
                  </div>
                </div>

                {/* Toggles */}
                <div className="settings-sub-card" style={{ display: "flex", flexDirection: "column", gap: "14px", justifyContent: "center" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={enableParticles}
                      onChange={(e) => setEnableParticles(e.target.checked)}
                      style={{ width: "16px", height: "16px", accentColor: "#7c3aed" }}
                    />
                    <span>Enable Ambient Heatmap Telemetry Sparkles</span>
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px", fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={enableWireframe}
                      onChange={(e) => setEnableWireframe(e.target.checked)}
                      style={{ width: "16px", height: "16px", accentColor: "#7c3aed" }}
                    />
                    <span>Holographic Wireframe Inspection Mode</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: USER PROFILE */}
          {activeTab === "profile" && (
            <div className="dashboard-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "24px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 600, margin: 0 }}>
                  Active Account &amp; Security
                </h3>
                <p style={{ fontSize: "13px", opacity: 0.75, margin: "4px 0 0" }}>
                  Authenticated user credentials stored in SQL Server `users` table.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
                <div className="settings-sub-card">
                  <div style={{ fontSize: "12px", opacity: 0.7 }}>FULL NAME</div>
                  <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "4px" }} className="settings-sub-card-title">
                    {currentUser?.full_name || "System Administrator"}
                  </div>
                </div>

                <div className="settings-sub-card">
                  <div style={{ fontSize: "12px", opacity: 0.7 }}>EMAIL ADDRESS</div>
                  <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "4px" }} className="settings-sub-card-title">
                    {currentUser?.email || "admin@omnitwin.ai"}
                  </div>
                </div>

                <div className="settings-sub-card">
                  <div style={{ fontSize: "12px", opacity: 0.7 }}>SECURITY ROLE</div>
                  <div style={{ fontSize: "15px", fontWeight: 700, color: "#7c3aed", marginTop: "4px", textTransform: "uppercase" }}>
                    {currentUser?.role || "admin"}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: "1px solid rgba(148, 163, 184, 0.15)", paddingTop: "20px" }}>
                <button
                  onClick={handleLogout}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "9px 18px",
                    background: "rgba(239, 68, 68, 0.12)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: "8px",
                    color: "#ef4444",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <FaSignOutAlt />
                  Sign Out of OmniTwin
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;