import {
  FaServer,
  FaChartLine,
  FaExclamationTriangle,
  FaClock,
  FaWaveSquare,
  FaProjectDiagram,
  FaLightbulb,
} from "react-icons/fa";
import { useState } from "react";
import { Link } from "react-router-dom";

import "../styles/dashboard.css";
import "../styles/upload.css";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { useAnalysis } from "../context/AnalysisContext";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const Dashboard = () => {
  const { latestAnalysis, datasetPreview } = useAnalysis();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const isAnalyzed = !!latestAnalysis;
  const hasPreview = !!datasetPreview;
  const deStatus = latestAnalysis?.bearings?.driveEnd?.status || "Awaiting Data";
  const feStatus = latestAnalysis?.bearings?.fanEnd?.status || "Awaiting Data";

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

  return (
    <div className="dashboard">

      <Sidebar />

      <div className="dashboard-main">

        <Navbar />

        <main className="dashboard-content">

          {/* Heading */}
          <div className="page-heading">

            <div>
              <div className="page-eyebrow">
                Machine Monitoring
              </div>

              <h1 className="page-title">
                Dashboard
              </h1>

              <p className="page-description">
                Monitor machine vibration, analyze equipment condition,
                and track predictive maintenance insights.
              </p>
            </div>

          </div>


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
          <div className="status-grid">

            <StatusCard
              title="Machine Status"
              value={machineOverallStatus}
              valueColor={machineOverallColor}
              icon={<FaServer />}
              description={isAnalyzed ? `${deStatus} (DE) / ${feStatus} (FE)` : "Waiting for machine data"}
            />

            <StatusCard
              title="Analysis Status"
              value={isAnalyzed ? "Completed" : "Standby"}
              valueColor={isAnalyzed ? "#38bdf8" : undefined}
              icon={<FaChartLine />}
              description={isAnalyzed ? `Target: ${latestAnalysis.filename}` : "No analysis performed"}
            />

            <StatusCard
              title="Anomalies Detected"
              value={isAnalyzed ? (hasFault ? "Critical" : hasWarning ? "Elevated" : "Zero") : "—"}
              valueColor={isAnalyzed ? (hasFault ? "#ef4444" : hasWarning ? "#f59e0b" : "#22c55e") : undefined}
              icon={<FaExclamationTriangle />}
              description={isAnalyzed ? `${latestAnalysis.bearings.driveEnd.anomalyPercentage}% anomalous windows` : "Awaiting analysis"}
            />

            <StatusCard
              title="Last Analysis"
              value={isAnalyzed ? latestAnalysis.timestamp.split(" ")[1] : "—"}
              icon={<FaClock />}
              description={isAnalyzed ? latestAnalysis.timestamp.split(" ")[0] : "No analysis performed"}
            />

          </div>


          {/* Vibration Monitoring Banner / Preview - Displayed only after upload/analysis */}
          {isAnalyzed && (
            <section className="dashboard-panel vibration-panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">
                    Vibration Telemetry
                  </div>

                  <div className="panel-subtitle">
                    Current signal telemetry for {latestAnalysis.filename}
                  </div>
                </div>

                <div className="chart-status">
                  <span
                    className="status-dot"
                    style={{ background: "#22c55e" }}
                  />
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


          {/* ── Signal Preview Panel — shown after validation, before AI analysis ── */}
          {!isAnalyzed && hasPreview && (
            <section className="dashboard-panel vibration-panel">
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

                  {/* Drive End Signal */}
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

                  {/* Fan End Signal */}
                  {datasetPreview.signals.fanEnd && (
                    <>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span>FE — Waveform</span>
                          <span className="upload-badge upload-badge--warning" style={{ color: "#f59e0b" }}>Unanalysed</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3">
                          {datasetPreview.signals.fanEnd.samples.toLocaleString()} samples
                        </p>
                        <img
                          src={`${API_URL}${datasetPreview.signals.fanEnd.plot}`}
                          alt="Fan End Waveform"
                          className="w-full rounded-lg border border-slate-800"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <div className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span>FE — FFT Spectrum</span>
                          <span className="upload-badge upload-badge--info" style={{ color: "#60a5fa" }}>
                            {datasetPreview.signals.fanEnd.fftSummary.dominantFrequencyHz.toFixed(1)} Hz
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-3">
                          Dominant: {datasetPreview.signals.fanEnd.fftSummary.dominantFrequencyHz.toFixed(1)} Hz
                          &nbsp;· Amplitude: {datasetPreview.signals.fanEnd.fftSummary.dominantAmplitude.toFixed(4)}
                        </p>
                        <img
                          src={`${API_URL}${datasetPreview.signals.fanEnd.fftPlot}`}
                          alt="Fan End FFT"
                          className="w-full rounded-lg border border-slate-800"
                        />
                      </div>
                    </>
                  )}

                </div>
              </div>
            </section>
          )}
          <div style={{ marginTop: 14 }}>

            {/* Analysis Pipeline Status */}
            <section className="dashboard-panel">

              <div className="panel-header">

                <div>
                  <div className="panel-title">
                    Analysis Pipeline
                  </div>

                  <div className="panel-subtitle">
                    Current processing status
                  </div>
                </div>

              </div>

              <div className="panel-content">

                <div className="pipeline-list">

                  <PipelineItem
                    icon={<FaWaveSquare />}
                    name="FFT Processing"
                    value={isAnalyzed ? "Extracted (12 kHz)" : "—"}
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaProjectDiagram />}
                    name="Feature Extraction"
                    value={isAnalyzed ? "10 Features Mapped" : "—"}
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaExclamationTriangle />}
                    name="Anomaly Detection"
                    value={isAnalyzed ? `${latestAnalysis.bearings.driveEnd.anomalyScore.toFixed(3)} Score` : "—"}
                    active={isAnalyzed}
                  />

                  <PipelineItem
                    icon={<FaLightbulb />}
                    name="XAI Explanation"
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


/*  Small reusable components */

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

          <div className="status-label">
            {title}
          </div>

          <div className="status-value" style={{ color: valueColor }}>
            {value}
          </div>

          <div className="status-description">
            {description}
          </div>

        </div>

        <div className="status-icon">
          {icon}
        </div>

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

        <span className="pipeline-name">
          {name}
        </span>

      </div>

      <span className={`pipeline-value ${active ? "text-emerald-400 font-semibold" : ""}`}>
        {value}
      </span>

    </div>
  );
};


export default Dashboard;