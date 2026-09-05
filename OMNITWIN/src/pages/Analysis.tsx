import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaHeartbeat,
  FaShieldAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaCube,
  FaFilePdf,
  FaLightbulb,
  FaClock,
  FaTools,
  FaExclamationCircle,
  FaHourglassHalf,
} from "react-icons/fa";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { useAnalysis } from "../context/AnalysisContext";
import { useLiveStream } from "../context/LiveStreamContext";
import { LiveStreamControlBar } from "../components/live/LiveStreamControlBar";
import { AcousticPlayer } from "../components/charts/AcousticPlayer";
import { WorkOrderModal } from "../components/cards/WorkOrderModal";
import type { BearingAnalysis, AnalysisRecord } from "../context/AnalysisContext";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Helper to generate explicit engineering error diagnostic items from XAI and statistical features
function getDetailedErrors(bearing: BearingAnalysis) {
  const errors: {
    title: string;
    status: "critical" | "warning" | "nominal";
    description: string;
    metric: string;
  }[] = [];

  const { rms, kurtosis, crestFactor, highFreqRatio } = bearing.features;

  // 1. Primary Fault Type Assessment
  if (bearing.status === "Fault") {
    errors.push({
      title: `Critical Fault: ${bearing.faultType}`,
      status: "critical",
      description: `Severe localized damage identified on the bearing raceway. Rolling elements are triggering repeated impact harmonics exceeding structural tolerance limits.`,
      metric: `Confidence: ${bearing.confidence}%`,
    });
  } else if (bearing.status === "Warning") {
    errors.push({
      title: `Early Wear Anomaly: ${bearing.faultType}`,
      status: "warning",
      description: `Micro-surface degradation or mechanical loosening detected. Early-stage defect frequencies are emerging above standard baseline thresholds.`,
      metric: `Confidence: ${bearing.confidence}%`,
    });
  } else {
    errors.push({
      title: "Nominal Baseline Operation",
      status: "nominal",
      description: "No raceway, ball element, or cage defects detected. Vibrational signature aligns with healthy baseline operating envelope.",
      metric: `Confidence: ${bearing.confidence}%`,
    });
  }

  // 2. Shock Impulses & Kurtosis Error
  if (kurtosis > 3.5 || crestFactor > 4.5) {
    errors.push({
      title: "Shock Impulse Amplification (Kurtosis Elevated)",
      status: kurtosis > 4.5 ? "critical" : "warning",
      description: `Peaked impact spikes detected. Indicates sharp transient collisions as rolling balls pass over surface micro-spalls or pit defects.`,
      metric: `Kurtosis: ${kurtosis.toFixed(2)} (Nominal < 3.0)`,
    });
  } else {
    errors.push({
      title: "Impulse Damping Profile Normal",
      status: "nominal",
      description: "No sharp shock spikes detected. The load distribution across the bearing raceway remains smooth and uniform.",
      metric: `Kurtosis: ${kurtosis.toFixed(2)} (Nominal)`,
    });
  }

  // 3. High-Frequency Friction & Lubrication Error
  if (highFreqRatio > 0.35) {
    errors.push({
      title: "High-Frequency Friction & Pitting Error",
      status: highFreqRatio > 0.5 ? "critical" : "warning",
      description: `Elevated energy concentration in the upper frequency spectrum (>3 kHz). Suggests localized metal-to-metal friction, insufficient grease film, or micro-abrasion.`,
      metric: `HF Energy: ${(highFreqRatio * 100).toFixed(1)}% (Threshold: 35%)`,
    });
  } else {
    errors.push({
      title: "Lubrication & Tribological Interface Normal",
      status: "nominal",
      description: "High-frequency energy is contained within standard dissipation boundaries. No metal-to-metal starvation observed.",
      metric: `HF Energy: ${(highFreqRatio * 100).toFixed(1)}% (Nominal)`,
    });
  }

  // 4. Overall Vibrational Energy Error
  if (rms > 0.2) {
    errors.push({
      title: "Overall Vibration Energy Exceeded",
      status: rms > 0.4 ? "critical" : "warning",
      description: `Mean root-mean-square vibration level is elevated. Indicates severe unbalance, misalignment, or substantial mechanical deterioration.`,
      metric: `RMS: ${rms.toFixed(4)} g (Limit: 0.20 g)`,
    });
  }

  return errors;
}

// Recommended Action Guidance
function getMaintenanceAction(status: "Healthy" | "Warning" | "Fault") {
  if (status === "Fault") {
    return {
      severity: "URGENT INTERVENTION REQUIRED",
      color: "#ef4444",
      bg: "rgba(239, 68, 68, 0.1)",
      border: "rgba(239, 68, 68, 0.3)",
      steps: [
        "Schedule immediate controlled machine shutdown within 12–24 operating hours.",
        "Inspect drive/fan end bearing raceway and rolling elements for spalling/cracking.",
        "Replace affected bearing assembly and verify shaft alignment before restart.",
      ],
    };
  }
  if (status === "Warning") {
    return {
      severity: "PREVENTATIVE INSPECTION ADVISED",
      color: "#f59e0b",
      bg: "rgba(245, 158, 11, 0.1)",
      border: "rgba(245, 158, 11, 0.3)",
      steps: [
        "Check bearing lubrication quality and replenish grease/oil levels.",
        "Perform follow-up vibration telemetry check in 48 operating hours.",
        "Monitor temperature sensor and acoustic emission trends for escalation.",
      ],
    };
  }
  return {
    severity: "STANDARD MONITORING CYCLE",
    color: "#22c55e",
    bg: "rgba(34, 197, 94, 0.1)",
    border: "rgba(34, 197, 94, 0.3)",
    steps: [
      "No immediate mechanical intervention required.",
      "Continue standard telemetry logging and periodic baseline verification.",
      "Next routine scheduled service in 500 operating hours.",
    ],
  };
}

const Analysis = () => {
  const { latestAnalysis } = useAnalysis();
  const { isLiveMode, latestPacket, toAnalysisRecord } = useLiveStream();
  const [selectedBearing, setSelectedBearing] = useState<"driveEnd" | "fanEnd">("driveEnd");
  const [showWorkOrderModal, setShowWorkOrderModal] = useState<boolean>(false);

  const isLive = isLiveMode && !!latestPacket;
  const activeRecord: AnalysisRecord | null = isLive ? toAnalysisRecord() : latestAnalysis;

  const getStatusColor = (status: string) => {
    if (status === "Healthy") return "#22c55e";
    if (status === "Warning") return "#f59e0b";
    return "#ef4444";
  };

  const getStatusBg = (status: string) => {
    if (status === "Healthy") return "rgba(34, 197, 94, 0.1)";
    if (status === "Warning") return "rgba(245, 158, 11, 0.1)";
    return "rgba(239, 68, 68, 0.1)";
  };

  if (!activeRecord) {
    return (
      <div className="dashboard">
        <Sidebar />
        <div className="dashboard-main">
          <Navbar />
          <main className="dashboard-content">
            <div className="page-heading">
              <div>
                <div className="page-eyebrow">Predictive Maintenance</div>
                <h1 className="page-title">Machine Analysis &amp; XAI</h1>
                <p className="page-description">
                  Explainable AI anomaly diagnostics and feature attribution.
                </p>
              </div>
            </div>

            <LiveStreamControlBar />

            <section className="dashboard-panel">
              <div className="panel-content">
                <div className="empty-reports" style={{ padding: "60px 20px" }}>
                  <FaHeartbeat className="empty-reports-icon" style={{ fontSize: "36px", color: "#3b82f6" }} />
                  <div className="empty-reports-text" style={{ fontSize: "14px", fontWeight: 600, color: "#cbd5e1", marginTop: "12px" }}>
                    No Machine Analysis Available
                  </div>
                  <p style={{ color: "#64748b", fontSize: "11px", maxWidth: "400px", textAlign: "center", marginTop: "6px" }}>
                    Toggle <strong>LIVE Real-Time Stream</strong> above or upload a CWRU dataset to view Isolation Forest anomaly detector &amp; SHAP explainability insights.
                  </p>
                  <Link
                    to="/upload"
                    className="upload-button"
                    style={{ marginTop: "18px", padding: "10px 22px", fontSize: "11px" }}
                  >
                    Go to Dataset Upload
                  </Link>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    );
  }

  const drive = activeRecord.bearings.driveEnd;
  const fan = activeRecord.bearings.fanEnd;
  const current = activeRecord.bearings[selectedBearing];
  const detailedErrors = getDetailedErrors(current);
  const maintenance = getMaintenanceAction(current.status);

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <main className="dashboard-content">
          {/* ── Page Heading ── */}
          <div className="page-heading" style={{ marginBottom: "14px" }}>
            <div>
              <div className="page-eyebrow">Predictive Maintenance &amp; XAI</div>
              <h1 className="page-title">Machine Diagnostics &amp; Explainable AI</h1>
              <p className="page-description">
                AI fault breakdown, identified mechanical errors, and feature attributions for{" "}
                <strong style={{ color: "#93c5fd" }}>{activeRecord.filename}</strong>.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {activeRecord.analysis_id && !isLive && (
                <a
                  href={`${API_URL}/api/reports/pdf/${activeRecord.analysis_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="upload-button"
                  style={{ background: "#0f766e", display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
                >
                  <FaFilePdf />
                  <span>Export PDF Report</span>
                </a>
              )}

              <Link
                to="/digital-twin"
                className="upload-button"
                style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
              >
                <FaCube />
                <span>3D Digital Twin</span>
              </Link>
            </div>
          </div>

          {/* Mode Switcher & Real-Time Injector Bar */}
          <LiveStreamControlBar />

          {/* ── Status Metric Cards ── */}
          <div className="status-grid">
            <div className={`status-card${drive.status === "Fault" ? " status-card--fault" : drive.status === "Warning" ? " status-card--warning" : ""}`}>
              <div className="status-card-top">
                <div>
                  <div className="status-label">Drive End Bearing</div>
                  <div
                    className="status-value"
                    style={{ color: getStatusColor(drive.status), fontSize: "20px" }}
                  >
                    {drive.status}
                  </div>
                  <div className="status-description">
                    {drive.confidence}% confidence · {drive.faultType}
                  </div>
                </div>
                <div
                  className="status-icon"
                  style={{
                    background: getStatusBg(drive.status),
                    color: getStatusColor(drive.status),
                  }}
                >
                  {drive.status === "Healthy" ? <FaCheckCircle /> : <FaExclamationTriangle />}
                </div>
              </div>
            </div>

            <div className={`status-card${fan.status === "Fault" ? " status-card--fault" : fan.status === "Warning" ? " status-card--warning" : ""}`}>
              <div className="status-card-top">
                <div>
                  <div className="status-label">Fan End Bearing</div>
                  <div
                    className="status-value"
                    style={{ color: getStatusColor(fan.status), fontSize: "20px" }}
                  >
                    {fan.status}
                  </div>
                  <div className="status-description">
                    {fan.confidence}% confidence · {fan.faultType}
                  </div>
                </div>
                <div
                  className="status-icon"
                  style={{
                    background: getStatusBg(fan.status),
                    color: getStatusColor(fan.status),
                  }}
                >
                  {fan.status === "Healthy" ? <FaCheckCircle /> : <FaExclamationTriangle />}
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Anomaly Score (Avg)</div>
                  <div className="status-value" style={{ color: "#38bdf8", fontSize: "20px" }}>
                    {current.anomalyScore > 0 ? `+${current.anomalyScore.toFixed(3)}` : current.anomalyScore.toFixed(3)}
                  </div>
                  <div className="status-description">
                    {current.anomalyPercentage}% anomalous time windows
                  </div>
                </div>
                <div className="status-icon" style={{ background: "rgba(56, 189, 248, 0.1)", color: "#38bdf8" }}>
                  <FaShieldAlt />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Telemetry Timestamp</div>
                  <div className="status-value" style={{ fontSize: "16px", marginTop: "14px" }}>
                    {activeRecord.timestamp.split(" ")[1] || "Live"}
                  </div>
                  <div className="status-description">
                    {activeRecord.timestamp.split(" ")[0]}
                  </div>
                </div>
                <div className="status-icon" style={{ background: "rgba(148, 163, 184, 0.1)", color: "#94a3b8" }}>
                  <FaClock />
                </div>
              </div>
            </div>
          </div>

          {/* ── Predictive Prognostics & Remaining Useful Life (RUL) Panel ── */}
          <section className="dashboard-panel prognostics-panel" style={{ marginTop: "16px" }}>
            <div className="panel-header" style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.15)" }}>
              <div>
                <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <FaHourglassHalf style={{ color: "#38bdf8" }} />
                  <span>Predictive Prognostics &amp; Remaining Useful Life (RUL)</span>
                </div>
                <div className="panel-subtitle">
                  Degradation trajectory curve and machine lifespan forecasting based on ISO 10816-3 standards
                </div>
              </div>
              <span
                className="prognostics-iso-badge"
                style={{
                  padding: "4px 12px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: current.prognostics?.isoSeverityZone.includes("Zone A") ? "#22c55e" : current.prognostics?.isoSeverityZone.includes("Zone B") ? "#38bdf8" : current.prognostics?.isoSeverityZone.includes("Zone C") ? "#f59e0b" : "#ef4444",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                }}
              >
                {current.prognostics?.isoSeverityZone || "ISO Zone A (Good)"}
              </span>
            </div>

            <div className="panel-content" style={{ display: "flex", flexDirection: "column", gap: "16px", paddingTop: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
                {/* Health Index Gauge Card */}
                <div className="prognostics-subcard" style={{ padding: "14px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", display: "flex", justifyContent: "space-between" }}>
                    <span>Bearing Health Index</span>
                    <strong style={{ color: (current.prognostics?.healthIndex ?? 95) > 75 ? "#22c55e" : (current.prognostics?.healthIndex ?? 95) > 40 ? "#f59e0b" : "#ef4444" }}>
                      {(current.prognostics?.healthIndex ?? 95).toFixed(1)}%
                    </strong>
                  </div>
                  <div style={{ height: "10px", width: "100%", borderRadius: "999px", background: "rgba(30, 41, 59, 0.8)", marginTop: "8px", overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        borderRadius: "999px",
                        background: (current.prognostics?.healthIndex ?? 95) > 75 ? "linear-gradient(90deg, #22c55e, #38bdf8)" : (current.prognostics?.healthIndex ?? 95) > 40 ? "linear-gradient(90deg, #f59e0b, #eab308)" : "linear-gradient(90deg, #ef4444, #f87171)",
                        width: `${Math.max(5, current.prognostics?.healthIndex ?? 95)}%`,
                        transition: "width 0.5s ease",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "6px" }}>
                    {current.prognostics?.degradationStage || "Stage 1: Normal Operation"}
                  </div>
                </div>

                {/* Estimated RUL Hours */}
                <div className="prognostics-subcard" style={{ padding: "14px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase" }}>Estimated RUL</div>
                  <div style={{ fontSize: "22px", fontWeight: 800, color: (current.prognostics?.estimatedRulHours ?? 7200) > 1000 ? "#38bdf8" : (current.prognostics?.estimatedRulHours ?? 7200) > 200 ? "#f59e0b" : "#ef4444", marginTop: "4px" }}>
                    {(current.prognostics?.estimatedRulHours ?? 7200).toFixed(0)} <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 600 }}>hrs</span>
                  </div>
                  <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "4px" }}>
                    ~{((current.prognostics?.estimatedRulHours ?? 7200) / 24).toFixed(0)} operating days remaining
                  </div>
                </div>

                {/* 90% Confidence Interval */}
                <div className="prognostics-subcard" style={{ padding: "14px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700, textTransform: "uppercase" }}>90% RUL Confidence Interval</div>
                  <div style={{ fontSize: "15px", fontWeight: 700, marginTop: "6px" }}>
                    [{(current.prognostics?.rulConfidenceLower ?? 5500).toFixed(0)}h – {(current.prognostics?.rulConfidenceUpper ?? 9000).toFixed(0)}h]
                  </div>
                  <div style={{ fontSize: "10.5px", color: "#64748b", marginTop: "4px" }}>
                    Weibull hazard rate variance bounds
                  </div>
                </div>
              </div>

              {/* Projected Degradation Trajectory Timeline */}
              {current.prognostics?.trajectory && current.prognostics.trajectory.length > 0 && (
                <div className="prognostics-trajectory-card" style={{ marginTop: "4px", padding: "12px 14px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "#94a3b8", marginBottom: "8px", display: "flex", justifyContent: "space-between" }}>
                    <span>Projected Degradation Trajectory Forecast</span>
                    <span style={{ color: "#38bdf8", fontWeight: 600 }}>T₀ (Now) ➔ T+{(current.prognostics.estimatedRulHours).toFixed(0)}h (Failure Horizon)</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${current.prognostics.trajectory.length}, 1fr)`, gap: "6px" }}>
                    {current.prognostics.trajectory.map((pt, i) => (
                      <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                        <div
                          style={{
                            height: "36px",
                            width: "100%",
                            borderRadius: "4px",
                            background: pt.projected_health_index > 75 ? "#22c55e" : pt.projected_health_index > 45 ? "#38bdf8" : pt.projected_health_index > 20 ? "#f59e0b" : "#ef4444",
                            opacity: 0.25 + (pt.projected_health_index / 100) * 0.75,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "10px",
                            fontWeight: 700,
                            color: "#ffffff",
                          }}
                        >
                          {pt.projected_health_index.toFixed(0)}%
                        </div>
                        <span style={{ fontSize: "9px", color: "#64748b" }}>+{pt.projected_hours.toFixed(0)}h</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ── Acoustic Vibration Sonification Widget ── */}
          <div style={{ marginTop: "14px" }}>
            <AcousticPlayer
              status={current.status}
              faultType={current.faultType}
              rpm={1772.0}
              rms={current.features.rms}
              kurtosis={current.features.kurtosis}
            />
          </div>

          {/* ── Component Switcher Tabs ── */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "20px", marginBottom: "16px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Select Bearing Diagnostic:
            </span>
            <button
              type="button"
              onClick={() => setSelectedBearing("driveEnd")}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                border: selectedBearing === "driveEnd" ? "1px solid #3b82f6" : "1px solid rgba(148, 163, 184, 0.15)",
                background: selectedBearing === "driveEnd" ? "rgba(59, 130, 246, 0.2)" : "rgba(15, 23, 42, 0.6)",
                color: selectedBearing === "driveEnd" ? "#60a5fa" : "#94a3b8",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s ease",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: getStatusColor(drive.status),
                }}
              />
              Drive End Bearing ({drive.status})
            </button>

            <button
              type="button"
              onClick={() => setSelectedBearing("fanEnd")}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                border: selectedBearing === "fanEnd" ? "1px solid #3b82f6" : "1px solid rgba(148, 163, 184, 0.15)",
                background: selectedBearing === "fanEnd" ? "rgba(59, 130, 246, 0.2)" : "rgba(15, 23, 42, 0.6)",
                color: selectedBearing === "fanEnd" ? "#60a5fa" : "#94a3b8",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s ease",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: getStatusColor(fan.status),
                }}
              />
              Fan End Bearing ({fan.status})
            </button>
          </div>

          {/* ── XAI Diagnostics & Errors Breakdown Section ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px" }}>
            {/* Left Column: Explicit Identified Mechanical Errors & Threat Intelligence */}
            <section className="dashboard-panel" style={{ display: "flex", flexDirection: "column" }}>
              <div className="panel-header">
                <div>
                  <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <FaExclamationCircle style={{ color: getStatusColor(current.status) }} />
                    Explainable AI Error Breakdown
                  </div>
                  <div className="panel-subtitle">
                    Identified mechanical defects and root-cause fault signatures for {selectedBearing === "driveEnd" ? "Drive End" : "Fan End"}
                  </div>
                </div>
                <span
                  style={{
                    padding: "4px 10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: getStatusColor(current.status),
                    background: getStatusBg(current.status),
                    border: `1px solid ${getStatusColor(current.status)}40`,
                  }}
                >
                  {current.status.toUpperCase()}
                </span>
              </div>

              <div className="panel-content" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {/* Explicit Error Cards List */}
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {detailedErrors.map((err, idx) => {
                    const itemColor =
                      err.status === "critical" ? "#ef4444" : err.status === "warning" ? "#f59e0b" : "#22c55e";
                    const itemBg =
                      err.status === "critical"
                        ? "rgba(239, 68, 68, 0.08)"
                        : err.status === "warning"
                        ? "rgba(245, 158, 11, 0.08)"
                        : "rgba(34, 197, 94, 0.08)";
                    const itemBorder =
                      err.status === "critical"
                        ? "rgba(239, 68, 68, 0.25)"
                        : err.status === "warning"
                        ? "rgba(245, 158, 11, 0.25)"
                        : "rgba(34, 197, 94, 0.2)";

                    return (
                      <div
                        key={idx}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "8px",
                          background: itemBg,
                          border: `1px solid ${itemBorder}`,
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: itemColor, display: "flex", alignItems: "center", gap: "6px" }}>
                            <span>{err.status === "critical" ? "✖" : err.status === "warning" ? "⚠" : "✔"}</span>
                            {err.title}
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: 600, color: "#94a3b8", background: "rgba(15, 23, 42, 0.6)", padding: "2px 8px", borderRadius: "4px" }}>
                            {err.metric}
                          </span>
                        </div>
                        <p style={{ fontSize: "11.5px", color: "#cbd5e1", lineHeight: "1.5", margin: 0 }}>
                          {err.description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Threat Intelligence Box */}
                <div
                  className="threat-intel-box"
                  style={{
                    marginTop: "6px",
                    padding: "14px",
                    borderRadius: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: "#fbbf24", marginBottom: "6px" }}>
                    <FaLightbulb />
                    <span>AI Model Explanation &amp; Attribution</span>
                  </div>
                  <p style={{ fontSize: "11.5px", color: "#94a3b8", lineHeight: "1.6", margin: 0 }}>
                    {current.threatExplanation}
                  </p>
                </div>

                {/* Prescriptive Maintenance Guidance */}
                <div
                  style={{
                    padding: "14px",
                    borderRadius: "10px",
                    background: maintenance.bg,
                    border: `1px solid ${maintenance.border}`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", flexWrap: "wrap", gap: "6px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: maintenance.color }}>
                      <FaTools />
                      <span>Recommended Maintenance Action: {maintenance.severity}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowWorkOrderModal(true)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        border: "none",
                        background: maintenance.color,
                        color: "#ffffff",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        boxShadow: `0 2px 8px ${maintenance.color}40`,
                      }}
                    >
                      <FaTools size={10} />
                      <span>Dispatch Work Order</span>
                    </button>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "11.5px", color: "#e2e8f0", display: "flex", flexDirection: "column", gap: "4px" }}>
                    {maintenance.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Right Column: SHAP Feature Attribution Gauges & Physical Metrics */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* SHAP Feature Contribution Bars */}
              <section className="dashboard-panel">
                <div className="panel-header">
                  <div>
                    <div className="panel-title">Feature Attribution (SHAP)</div>
                    <div className="panel-subtitle">
                      Relative feature influence on anomaly decision
                    </div>
                  </div>
                  <span className="upload-badge upload-badge--file">Attribution Profile</span>
                </div>

                <div className="panel-content">
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {Object.entries(current.shapValues).map(([feat, pct]) => (
                      <div key={feat} style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                          <span style={{ color: "#cbd5e1", fontWeight: 600 }}>{feat}</span>
                          <span style={{ color: "#38bdf8", fontWeight: 700 }}>{pct}% influence</span>
                        </div>
                        <div style={{ height: "6px", width: "100%", borderRadius: "999px", background: "rgba(30, 41, 59, 0.8)", overflow: "hidden" }}>
                          <div
                            style={{
                              height: "100%",
                              borderRadius: "999px",
                              background: pct > 15 ? "linear-gradient(90deg, #3b82f6, #ec4899)" : "linear-gradient(90deg, #3b82f6, #06b6d4)",
                              width: `${Math.min(100, Math.max(6, pct))}%`,
                              transition: "width 0.4s ease",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Physical Vibration Feature Cards */}
              <section className="dashboard-panel">
                <div className="panel-header">
                  <div>
                    <div className="panel-title">Extracted Vibration Metrics</div>
                    <div className="panel-subtitle">Physical measurements compared to baselines</div>
                  </div>
                </div>

                <div className="panel-content">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div className="feature-metric-subcard" style={{ padding: "12px", borderRadius: "8px" }}>
                      <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Vibration RMS</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
                        {current.features.rms.toFixed(4)} <span style={{ fontSize: "11px", color: "#94a3b8" }}>g</span>
                      </div>
                      <div style={{ fontSize: "10px", color: current.features.rms > 0.2 ? "#f59e0b" : "#22c55e", marginTop: "2px" }}>
                        {current.features.rms > 0.2 ? "Elevated (>0.2g)" : "Normal (<0.2g)"}
                      </div>
                    </div>

                    <div className="feature-metric-subcard" style={{ padding: "12px", borderRadius: "8px" }}>
                      <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Kurtosis</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
                        {current.features.kurtosis.toFixed(3)}
                      </div>
                      <div style={{ fontSize: "10px", color: current.features.kurtosis > 3.5 ? "#ef4444" : "#22c55e", marginTop: "2px" }}>
                        {current.features.kurtosis > 3.5 ? "Shock Spikes (>3.5)" : "Gaussian Profile (≤3.0)"}
                      </div>
                    </div>

                    <div className="feature-metric-subcard" style={{ padding: "12px", borderRadius: "8px" }}>
                      <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Crest Factor</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
                        {current.features.crestFactor.toFixed(3)}
                      </div>
                      <div style={{ fontSize: "10px", color: current.features.crestFactor > 4.5 ? "#f59e0b" : "#22c55e", marginTop: "2px" }}>
                        {current.features.crestFactor > 4.5 ? "Peaked Waveform" : "Standard Envelope"}
                      </div>
                    </div>

                    <div className="feature-metric-subcard" style={{ padding: "12px", borderRadius: "8px" }}>
                      <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>High Freq Energy</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
                        {(current.features.highFreqRatio * 100).toFixed(1)}%
                      </div>
                      <div style={{ fontSize: "10px", color: current.features.highFreqRatio > 0.35 ? "#ef4444" : "#22c55e", marginTop: "2px" }}>
                        {current.features.highFreqRatio > 0.35 ? "Friction Spikes" : "Within Baseline (<35%)"}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>

          <footer className="dashboard-footer" style={{ marginTop: "24px" }}>
            OmniTwin AI · Industrial Predictive Maintenance Platform
          </footer>
        </main>
      </div>

      {/* Work Order Dispatch Modal */}
      <WorkOrderModal
        isOpen={showWorkOrderModal}
        onClose={() => setShowWorkOrderModal(false)}
        defaultAnalysisId={activeRecord?.analysis_id}
        defaultTitle={`Maintenance: ${selectedBearing === "driveEnd" ? "Drive End" : "Fan End"} (${current.status})`}
        defaultPriority={current.status === "Fault" ? "CRITICAL" : current.status === "Warning" ? "HIGH" : "MEDIUM"}
        defaultComponent={`${activeRecord?.filename || "CWRU Motor Rig"} - ${selectedBearing === "driveEnd" ? "Drive End" : "Fan End"} Bearing`}
      />
    </div>
  );
};

export default Analysis;