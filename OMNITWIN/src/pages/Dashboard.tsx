import {
  FaServer,
  FaChartLine,
  FaExclamationTriangle,
  FaClock,
  FaWaveSquare,
  FaProjectDiagram,
  FaLightbulb,
  FaBroadcastTower,
  FaHourglassHalf,
} from "react-icons/fa";
import { useState } from "react";
import { Link } from "react-router-dom";

import "../styles/dashboard.css";
import "../styles/upload.css";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { useAnalysis } from "../context/AnalysisContext";
import { useLiveStream } from "../context/LiveStreamContext";
import { LiveStreamControlBar } from "../components/live/LiveStreamControlBar";
import { LiveOscilloscope } from "../components/charts/LiveOscilloscope";
import { LiveSpectrumAnalyzer } from "../components/charts/LiveSpectrumAnalyzer";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const Dashboard = () => {
  const { latestAnalysis, datasetPreview } = useAnalysis();
  const { isLiveMode, latestPacket } = useLiveStream();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Determine active source data
  const isLive = isLiveMode && !!latestPacket;
  const isAnalyzed = isLive ? true : !!latestAnalysis;
  const hasPreview = !isLive && !!datasetPreview;

  const deStatus = isLive
    ? latestPacket.bearings.driveEnd.status
    : latestAnalysis?.bearings?.driveEnd?.status || "Awaiting Data";

  const feStatus = isLive
    ? latestPacket.bearings.fanEnd.status
    : latestAnalysis?.bearings?.fanEnd?.status || "Awaiting Data";

  const hasFault = deStatus === "Fault" || feStatus === "Fault";
  const hasWarning = deStatus === "Warning" || feStatus === "Warning";

  const machineOverallStatus = !isAnalyzed
    ? "Standby"
    : hasFault
    ? "Fault Detected"
    : hasWarning
    ? "Warning"
    : "Operational";

  const machineOverallColor = !isAnalyzed
    ? "#94a3b8"
    : hasFault
    ? "#ef4444"
    : hasWarning
    ? "#f59e0b"
    : "#22c55e";

  const activeFilename = isLive
    ? `🔴 Live Sensor Stream (12 kHz · ${latestPacket.rpm} RPM · ${latestPacket.effective_scenario.toUpperCase()})`
    : latestAnalysis?.filename || "No dataset loaded";

  const anomalyPct = isLive
    ? latestPacket.bearings.driveEnd.anomalyPercentage
    : latestAnalysis?.bearings?.driveEnd?.anomalyPercentage || 0;

  const timestampDisplay = isLive
    ? latestPacket.timestamp.split(" ")[1] || latestPacket.timestamp
    : latestAnalysis
    ? latestAnalysis.timestamp.split(" ")[1]
    : "—";

  const dateDisplay = isLive
    ? latestPacket.timestamp.split(" ")[0] || "Real-Time Telemetry"
    : latestAnalysis
    ? latestAnalysis.timestamp.split(" ")[0]
    : "No analysis performed";

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <main className="dashboard-content">
          {/* Heading */}
          <div className="page-heading" style={{ marginBottom: "14px" }}>
            <div>
              <div className="page-eyebrow">Machine Monitoring &amp; Telemetry</div>

              <h1 className="page-title">Dashboard</h1>

              <p className="page-description">
                Monitor machine vibration in real-time, analyze equipment condition,
                and track predictive maintenance insights.
              </p>
            </div>
          </div>

          {/* Mode Switcher & Real-Time Fault Injector Bar */}
          <LiveStreamControlBar />

          {/* Fault Alert Banner — shown only when a fault is detected and not dismissed */}
          {isAnalyzed && hasFault && !bannerDismissed && (
            <div className="fault-alert-banner">
              <FaExclamationTriangle className="fault-alert-icon" />
              <div className="fault-alert-text">
                <strong>Critical Fault Detected</strong> — Anomaly detected on{" "}
                {deStatus === "Fault" && feStatus === "Fault"
                  ? "Drive End and Fan End bearings"
                  : deStatus === "Fault"
                  ? "Drive End bearing"
                  : "Fan End bearing"}. Immediate inspection recommended.
              </div>
              <Link to="/analysis" className="fault-alert-link">Inspect →</Link>
              <button
                type="button"
                className="fault-alert-dismiss"
                aria-label="Dismiss fault alert"
                onClick={() => setBannerDismissed(true)}
              >
                ✕
              </button>
            </div>
          )}

          {/* Status Cards */}
          <div className="status-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            <StatusCard
              title="Machine Status"
              value={machineOverallStatus}
              valueColor={machineOverallColor}
              icon={<FaServer />}
              description={isAnalyzed ? `${deStatus} (DE) / ${feStatus} (FE)` : "Waiting for machine data"}
            />

            <StatusCard
              title="Estimated RUL"
              value={
                isAnalyzed
                  ? isLive
                    ? `${latestPacket.bearings.driveEnd.prognostics?.estimatedRulHours || 7200} hrs`
                    : `${latestAnalysis?.bearings?.driveEnd?.prognostics?.estimatedRulHours || 7200} hrs`
                  : "—"
              }
              valueColor={hasFault ? "#ef4444" : hasWarning ? "#f59e0b" : "#22c55e"}
              icon={<FaHourglassHalf />}
              description={
                isAnalyzed
                  ? `Health Index: ${(
                      (isLive
                        ? latestPacket.bearings.driveEnd.prognostics?.healthIndex
                        : latestAnalysis?.bearings?.driveEnd?.prognostics?.healthIndex) || 85.0
                    ).toFixed(1)}%`
                  : "Awaiting telemetry"
              }
            />

            <StatusCard
              title="Telemetry Source"
              value={isLive ? "Live 12 kHz Stream" : isAnalyzed ? "Static Dataset" : "Standby"}
              valueColor={isLive ? "#ef4444" : isAnalyzed ? "#38bdf8" : undefined}
              icon={isLive ? <FaBroadcastTower /> : <FaChartLine />}
              description={isAnalyzed ? activeFilename : "No telemetry source active"}
            />

            <StatusCard
              title="Anomaly Probability"
              value={isAnalyzed ? (hasFault ? "Critical" : hasWarning ? "Elevated" : "Normal") : "—"}
              valueColor={isAnalyzed ? (hasFault ? "#ef4444" : hasWarning ? "#f59e0b" : "#22c55e") : undefined}
              icon={<FaExclamationTriangle />}
              description={isAnalyzed ? `${anomalyPct}% anomalous windows` : "Awaiting telemetry"}
            />

            <StatusCard
              title={isLive ? "Live Telemetry Clock" : "Last Analysis"}
              value={timestampDisplay}
              valueColor={isLive ? "#38bdf8" : undefined}
              icon={<FaClock />}
              description={dateDisplay}
            />
          </div>

          {/* ── LIVE REAL-TIME TELEMETRY CHARTS ── */}
          {isLive && (
            <section className="dashboard-panel vibration-panel" style={{ marginTop: "14px" }}>
              <div className="panel-header">
                <div>
                  <div className="panel-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        width: "10px",
                        height: "10px",
                        borderRadius: "50%",
                        backgroundColor: "#ef4444",
                        boxShadow: "0 0 10px #ef4444",
                      }}
                    />
                    <span>Live Real-Time Vibration Oscilloscopes &amp; Dynamic Spectra</span>
                  </div>

                  <div className="panel-subtitle">
                    Continuous 12 kHz dual-channel bearing telemetry (Drive End &amp; Fan End) with active scenario:{" "}
                    <strong style={{ color: "#38bdf8" }}>{latestPacket.effective_scenario.toUpperCase()}</strong>
                  </div>
                </div>

                <div className="chart-status">
                  <span className="status-dot" style={{ background: "#22c55e" }} />
                  Live WebSocket Stream (400ms Refresh)
                </div>
              </div>

              <div className="panel-content">
                {/* 1. Oscilloscopes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4" style={{ marginBottom: "14px" }}>
                  <LiveOscilloscope
                    data={latestPacket.oscilloscope}
                    channel="drive_end"
                    title="Drive End (DE) — Live Oscilloscope"
                    rms={latestPacket.bearings.driveEnd.features.rms}
                    kurtosis={latestPacket.bearings.driveEnd.features.kurtosis}
                    status={latestPacket.bearings.driveEnd.status}
                    color="#38bdf8"
                  />

                  <LiveOscilloscope
                    data={latestPacket.oscilloscope}
                    channel="fan_end"
                    title="Fan End (FE) — Live Oscilloscope"
                    rms={latestPacket.bearings.fanEnd.features.rms}
                    kurtosis={latestPacket.bearings.fanEnd.features.kurtosis}
                    status={latestPacket.bearings.fanEnd.status}
                    color="#a855f7"
                  />
                </div>

                {/* 2. Live Dynamic FFT Spectrum */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <LiveSpectrumAnalyzer
                    data={latestPacket.fft_spectrum}
                    faultFreqs={latestPacket.fault_frequencies}
                    channel="drive_end"
                    title="Drive End (DE) — Live FFT Spectrum"
                    color="#38bdf8"
                  />

                  <LiveSpectrumAnalyzer
                    data={latestPacket.fft_spectrum}
                    faultFreqs={latestPacket.fault_frequencies}
                    channel="fan_end"
                    title="Fan End (FE) — Live FFT Spectrum"
                    color="#a855f7"
                  />
                </div>
              </div>
            </section>
          )}

          {/* ── STATIC DATASET VIBRATION PLOTS (When not in live mode) ── */}
          {!isLive && latestAnalysis && (
            <section className="dashboard-panel vibration-panel" style={{ marginTop: "14px" }}>
              <div className="panel-header">
                <div>
                  <div className="panel-title">Vibration Telemetry (Static Dataset)</div>
                  <div className="panel-subtitle">
                    Current signal telemetry for {latestAnalysis.filename}
                  </div>
                </div>

                <div className="chart-status">
                  <span className="status-dot" style={{ background: "#22c55e" }} />
                  Data Loaded (12 kHz)
                </div>
              </div>

              <div className="panel-content">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                      <span>Drive End Bearing Waveform</span>
                      <span className={`upload-badge ${deStatus === "Healthy" ? "upload-badge--success" : "upload-badge--error"}`}>
                        {deStatus}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mb-3">
                      RMS: {latestAnalysis.bearings.driveEnd.features.rms.toFixed(4)} g · Kurtosis: {latestAnalysis.bearings.driveEnd.features.kurtosis.toFixed(2)}
                    </p>
                    <img
                      src={`${API_URL}/generated/plots/${latestAnalysis.dataset_id}_DE_plot.png`}
                      alt="Drive End Waveform"
                      className="w-full rounded-lg border border-slate-800"
                    />
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                      <span>Fan End Bearing Waveform</span>
                      <span className={`upload-badge ${feStatus === "Healthy" ? "upload-badge--success" : "upload-badge--error"}`}>
                        {feStatus}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mb-3">
                      RMS: {latestAnalysis.bearings.fanEnd.features.rms.toFixed(4)} g · Kurtosis: {latestAnalysis.bearings.fanEnd.features.kurtosis.toFixed(2)}
                    </p>
                    <img
                      src={`${API_URL}/generated/plots/${latestAnalysis.dataset_id}_FE_plot.png`}
                      alt="Fan End Waveform"
                      className="w-full rounded-lg border border-slate-800"
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ── Signal Preview Panel (shown after validation, before AI analysis) ── */}
          {!isLive && !latestAnalysis && hasPreview && (
            <section className="dashboard-panel vibration-panel" style={{ marginTop: "14px" }}>
              <div className="panel-header">
                <div>
                  <div className="panel-title">Signal Preview</div>
                  <div className="panel-subtitle">
                    Raw waveform &amp; FFT spectrum for <strong>{datasetPreview.filename}</strong>
                    &nbsp;— run AI analysis to get bearing diagnostics
                  </div>
                </div>
                <div className="chart-status">
                  <span className="status-dot" style={{ background: "#f59e0b" }} />
                  Validated — Awaiting AI Analysis
                </div>
              </div>

              <div className="panel-content">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {datasetPreview.signals.driveEnd && (
                    <>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span>DE — Waveform</span>
                          <span className="upload-badge upload-badge--warning" style={{ color: "#f59e0b" }}>Unanalysed</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3">
                          {datasetPreview.signals.driveEnd.samples.toLocaleString()} samples
                        </p>
                        <img
                          src={`${API_URL}${datasetPreview.signals.driveEnd.plot}`}
                          alt="Drive End Waveform"
                          className="w-full rounded-lg border border-slate-800"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span>DE — FFT Spectrum</span>
                          <span className="upload-badge upload-badge--info" style={{ color: "#60a5fa" }}>
                            {datasetPreview.signals.driveEnd.fftSummary.dominantFrequencyHz.toFixed(1)} Hz
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3">
                          Dominant: {datasetPreview.signals.driveEnd.fftSummary.dominantFrequencyHz.toFixed(1)} Hz
                          &nbsp;· Amplitude: {datasetPreview.signals.driveEnd.fftSummary.dominantAmplitude.toFixed(4)}
                        </p>
                        <img
                          src={`${API_URL}${datasetPreview.signals.driveEnd.fftPlot}`}
                          alt="Drive End FFT"
                          className="w-full rounded-lg border border-slate-800"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Analysis Pipeline Status */}
          <div style={{ marginTop: 14 }}>
            <section className="dashboard-panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">Analysis Pipeline</div>
                  <div className="panel-subtitle">Current processing &amp; evaluation status</div>
                </div>
                {isLive && (
                  <div style={{ fontSize: "11.5px", color: "#38bdf8", fontWeight: 600 }}>
                    Live Isolation Forest Pipeline Active
                  </div>
                )}
              </div>

              <div className="panel-content">
                <div className="pipeline-list">
                  <PipelineItem
                    icon={<FaWaveSquare />}
                    name="FFT Spectrum Processing"
                    value={isAnalyzed ? "Extracted (12 kHz)" : "—"}
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaProjectDiagram />}
                    name="Sliding Feature Extraction"
                    value={isAnalyzed ? "10 Features Mapped" : "—"}
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaExclamationTriangle />}
                    name="Isolation Forest Anomaly Model"
                    value={
                      isLive
                        ? `${latestPacket.bearings.driveEnd.anomalyScore.toFixed(3)} Score`
                        : latestAnalysis
                        ? `${latestAnalysis.bearings.driveEnd.anomalyScore.toFixed(3)} Score`
                        : "—"
                    }
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaLightbulb />}
                    name="XAI SHAP Attribution"
                    value={isAnalyzed ? "Attribution Ready" : "—"}
                    active={isAnalyzed}
                  />
                </div>
              </div>
            </section>
          </div>

          <footer className="dashboard-footer">
            OmniTwin AI · Predictive Maintenance Platform
          </footer>
        </main>
      </div>
    </div>
  );
};

/* Small reusable components */
interface StatusCardProps {
  title: string;
  value?: string;
  valueColor?: string;
  description: string;
  icon: React.ReactNode;
}

const StatusCard = ({
  title,
  value = "—",
  valueColor,
  description,
  icon,
}: StatusCardProps) => {
  return (
    <div className="status-card">
      <div className="status-card-top">
        <div>
          <div className="status-label">{title}</div>
          <div className="status-value" style={{ color: valueColor }}>
            {value}
          </div>
          <div className="status-description">{description}</div>
        </div>
        <div className="status-icon">{icon}</div>
      </div>
    </div>
  );
};

interface PipelineItemProps {
  icon: React.ReactNode;
  name: string;
  value?: string;
  active?: boolean;
}

const PipelineItem = ({
  icon,
  name,
  value = "—",
  active = false,
}: PipelineItemProps) => {
  return (
    <div className="pipeline-item">
      <div className="pipeline-left">
        <div
          className="pipeline-icon"
          style={{
            color: active ? "#38bdf8" : undefined,
            background: active ? "rgba(56, 189, 248, 0.1)" : undefined,
          }}
        >
          {icon}
        </div>
        <span className="pipeline-name">{name}</span>
      </div>
      <span className={`pipeline-value ${active ? "text-emerald-400 font-semibold" : ""}`}>
        {value}
      </span>
    </div>
  );
};

export default Dashboard;