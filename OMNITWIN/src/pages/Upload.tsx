import { useState, useRef } from "react";
import type { ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FaCloudUploadAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaDownload,
  FaWaveSquare,
  FaShieldAlt,
  FaArrowRight,
} from "react-icons/fa";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { useAnalysis } from "../context/AnalysisContext";
import { LiveStreamControlBar } from "../components/live/LiveStreamControlBar";
import type { DatasetPreview } from "../context/AnalysisContext";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

type Signal = {
  matVariable: string;
  samples: number;
  csvFile: string;
  plot: string;
  fftPlot: string;
  fftSummary: {
    dominantFrequencyHz: number;
    dominantAmplitude: number;
  };
};

type ApiResponse = {
  message?: string;
  datasetId?: string;
  detail?: string | { message?: string };
  validation?: {
    status: "success" | "failed";
    issues?: string[];
  };
  signals?: {
    driveEnd?: Signal;
    fanEnd?: Signal;
  };
};

type UploadResult = {
  type: "success" | "warning" | "error";
  message: string;
  datasetId?: string;
  details?: ApiResponse;
  issues?: string[];
};

const Upload = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setLatestAnalysis, fetchHistory, setDatasetPreview } = useAnalysis();

  const [matFile, setMatFile] = useState<File | null>(() => {
    const state = location.state as { file?: File } | null;
    return state?.file ?? null;
  });
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(-1); // -1 = not started
  const dragCounter = useRef(0);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;
    setMatFile(selectedFile);
    setResult(null);
    setAnalysisError(null);
    setActiveStep(-1);
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragCounter.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0] ?? null;
    if (droppedFile && droppedFile.name.toLowerCase().endsWith(".mat")) {
      setMatFile(droppedFile);
      setResult(null);
      setAnalysisError(null);
      setActiveStep(-1);
    }
  };

  const validateDataset = async () => {
    if (!matFile) {
      setResult({ type: "error", message: "Please select a .mat file first." });
      return;
    }

    setLoading(true);
    setResult(null);
    setAnalysisError(null);
    setActiveStep(0); // Step 0: Uploading

    try {
      const formData = new FormData();
      formData.append("file", matFile);

      const response = await fetch(`${API_URL}/api/dataset/process-mat`, {
        method: "POST",
        body: formData,
      });
      const queued = (await response.json()) as {
        job_id?: string;
        detail?: string;
      };

      if (!response.ok) {
        throw new Error(queued.detail || "Dataset processing failed.");
      }

      if (!queued.job_id) {
        throw new Error("The processing server did not return a job ID.");
      }

      setActiveStep(1); // Step 1: Extracting FFT
      let data: ApiResponse | null = null;

      for (let attempt = 0; attempt < 180; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const statusResponse = await fetch(
          `${API_URL}/api/dataset/status/${queued.job_id}`
        );
        const status = (await statusResponse.json()) as {
          status?: string;
          result?: ApiResponse;
          error?: string;
          detail?: string;
        };

        if (!statusResponse.ok) {
          throw new Error(status.detail || "Unable to read processing status.");
        }
        if (status.status === "failed") {
          throw new Error(status.error || "Dataset processing failed.");
        }
        if (status.status === "completed") {
          data = status.result || null;
          setActiveStep(2); // Step 2: Done (FFT completed)
          break;
        }
      }

      if (!data) {
        throw new Error("Dataset processing timed out. Please try again.");
      }

      const validation = data.validation;
      if (!validation) {
        throw new Error("Invalid server response: validation data is missing.");
      }

      setResult({
        type: validation.status === "success" ? "success" : "warning",
        message: data.message || "Dataset processed.",
        datasetId: data.datasetId || queued.job_id,
        details: data,
        issues: validation.issues || [],
      });

      // Save FFT plots to context so Dashboard can show them immediately
      if (validation.status === "success" && data.signals && (data.datasetId || queued.job_id)) {
        const preview: DatasetPreview = {
          filename: matFile.name,
          datasetId: (data.datasetId || queued.job_id) as string,
          signals: {
            driveEnd: data.signals.driveEnd
              ? {
                  plot: data.signals.driveEnd.plot,
                  fftPlot: data.signals.driveEnd.fftPlot,
                  samples: data.signals.driveEnd.samples,
                  fftSummary: data.signals.driveEnd.fftSummary,
                }
              : undefined,
            fanEnd: data.signals.fanEnd
              ? {
                  plot: data.signals.fanEnd.plot,
                  fftPlot: data.signals.fanEnd.fftPlot,
                  samples: data.signals.fanEnd.samples,
                  fftSummary: data.signals.fanEnd.fftSummary,
                }
              : undefined,
          },
        };
        setDatasetPreview(preview);
      }
    } catch (error) {
      setResult({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to the dataset processing server.",
      });
    } finally {
      setLoading(false);
    }
  };

  const runAnomalyDetection = async () => {
    const datasetId = result?.datasetId;
    if (!datasetId) {
      setAnalysisError("Dataset ID not available for analysis.");
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);
    setActiveStep(2); // Step 2: Running model

    try {
      const res = await fetch(`${API_URL}/api/analysis/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataset_id: datasetId }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.detail || "Failed to trigger anomaly detection.");
      }

      const queued = await res.json();
      const analysisId = queued.analysis_id;

      // Poll analysis job
      let record = null;
      for (let i = 0; i < 90; i++) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const statusRes = await fetch(`${API_URL}/api/analysis/status/${analysisId}`);
        if (!statusRes.ok) continue;

        const statusData = await statusRes.json();
        if (statusData.status === "completed") {
          record = statusData.result;
          break;
        } else if (statusData.status === "failed") {
          throw new Error(statusData.error || "Anomaly detection failed.");
        }
      }

      if (!record) {
        throw new Error("Anomaly detection analysis timed out.");
      }

      setActiveStep(3); // Step 3: Complete
      setLatestAnalysis(record);
      await fetchHistory();

      // Automatically navigate to Machine Analysis view
      navigate("/analysis");
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <main className="dashboard-content">

          {/* ── Page heading ── */}
          <div className="page-heading" style={{ marginBottom: "14px" }}>
            <div>
              <div className="page-eyebrow">Dataset Management &amp; Sensor Telemetry</div>
              <h1 className="page-title">Upload &amp; Live Telemetry</h1>
              <p className="page-description">
                Upload a CWRU MATLAB dataset or connect to the <strong>Live Real-Time Sensor Stream</strong> for continuous vibration monitoring and AI Anomaly Detection.
              </p>
            </div>
          </div>

          {/* Mode Switcher & Real-Time Fault Injector Bar */}
          <LiveStreamControlBar />

          {/* ── Upload zone panel ── */}
          <section className="dashboard-panel">

            <div className="panel-header">
              <div>
                <div className="panel-title">CWRU Dataset File</div>
                <div className="panel-subtitle">Accepts .mat MATLAB files</div>
              </div>

              {matFile && (
                <span className="upload-badge upload-badge--file">
                  {matFile.name}
                </span>
              )}
            </div>

            <div className="panel-content">

              {/* Drop zone */}
              <div
                className={`upload-dropzone${
                  isDragging
                    ? " upload-dropzone--dragging"
                    : matFile
                    ? " upload-dropzone--selected"
                    : ""
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="upload-icon">
                  <FaCloudUploadAlt />
                </div>

                <div className="upload-dropzone-title">
                  {matFile ? matFile.name : "Drag & drop your .mat file here"}
                </div>

                <div className="upload-dropzone-sub">
                  {matFile
                    ? `${(matFile.size / 1024 / 1024).toFixed(2)} MB · MATLAB .mat`
                    : "or click Browse to select a file"}
                </div>

                <label className="upload-browse-btn" htmlFor="mat-file-input">
                  {matFile ? "Change file" : "Browse Files"}
                  <input
                    id="mat-file-input"
                    type="file"
                    accept=".mat"
                    onChange={handleFileChange}
                    style={{ display: "none" }}
                  />
                </label>
              </div>

              {/* Animated Process Stepper — shown during loading or analyzing */}
              {(loading || analyzing || activeStep >= 0) && (
                <UploadStepper activeStep={activeStep} />
              )}

              {/* Process button */}
              <button
                type="button"
                onClick={validateDataset}
                disabled={!matFile || loading}
                className="upload-process-btn"
              >
                {loading ? (
                  <>
                    <span className="upload-spinner" />
                    Validating Signal &amp; Extracting FFT Spectrum…
                  </>
                ) : (
                  "Validate Vibration Signal & Extract FFT Features"
                )}
              </button>

            </div>
          </section>


          {/* ── Status / Result panel ── */}
          {result && (
            <section className="dashboard-panel" style={{ marginTop: "14px" }}>

              <div className="panel-header">
                <div>
                  <div className="panel-title">Validation Result</div>
                  <div className="panel-subtitle">
                    Signal analysis &amp; FFT frequency spectrum extraction
                  </div>
                </div>

                <StatusBadge type={result.type} />
              </div>

              <div className="panel-content">

                {/* Status message */}
                <div className={`upload-status-bar upload-status-bar--${result.type}`}>
                  <StatusIcon type={result.type} />
                  <span>{result.message}</span>
                </div>

                {/* Action card for Anomaly Detection & XAI */}
                {result.type === "success" && (
                  <div className="xai-action-card">
                    <div>
                      <div className="xai-action-header">
                        <span className="xai-action-pulse" />
                        <FaShieldAlt style={{ color: "#38bdf8", fontSize: "14px" }} />
                        <span>Ready for AI Anomaly Detection &amp; Explainable AI (XAI)</span>
                      </div>

                      <p className="xai-action-desc">
                        Evaluate sliding-window vibration features against the calibrated CWRU Normal Baseline. Computes Isolation Forest anomaly indicators and generates Explainable AI (SHAP) feature attributions.
                      </p>

                      <div className="xai-action-badges">
                        <span className="xai-tag">Isolation Forest</span>
                        <span className="xai-tag">Normal Baseline Calibrated</span>
                        <span className="xai-tag">SHAP Attributions</span>
                        <span className="xai-tag">12 kHz Multi-Window</span>
                      </div>

                      {analysisError && (
                        <p style={{ color: "#f87171", fontSize: "11px", fontWeight: 600, marginTop: "8px" }}>
                          {analysisError}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={runAnomalyDetection}
                      disabled={analyzing}
                      className="xai-action-btn"
                    >
                      {analyzing ? (
                        <>
                          <span className="upload-spinner" />
                          <span>Running Isolation Forest &amp; XAI…</span>
                        </>
                      ) : (
                        <>
                          <span>Run Anomaly Detection &amp; XAI</span>
                          <FaArrowRight />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Validation issues */}
                {result.issues && result.issues.length > 0 && (
                  <div className="upload-issues">
                    {result.issues.map((issue, i) => (
                      <div key={i} className="upload-issue-item">
                        <FaExclamationTriangle className="upload-issue-icon" />
                        {issue}
                      </div>
                    ))}
                  </div>
                )}

                {/* Signal results */}
                {result.details?.signals && (
                  <div className="upload-signals">
                    {(["driveEnd", "fanEnd"] as const).map((key) => {
                      const signal = result.details?.signals?.[key];
                      if (!signal) return null;

                      const label =
                        key === "driveEnd" ? "Drive End Signal" : "Fan End Signal";

                      return (
                        <div key={key} className="upload-signal-card">

                          {/* Signal header */}
                          <div className="upload-signal-header">
                            <div className="pipeline-icon" style={{ color: "#3b82f6" }}>
                              <FaWaveSquare />
                            </div>

                            <div>
                              <div className="panel-title">{label}</div>
                              <div className="panel-subtitle">
                                {signal.matVariable} &middot;{" "}
                                {signal.samples.toLocaleString()} samples
                              </div>
                            </div>

                            <a
                              href={`${API_URL}${signal.csvFile}`}
                              target="_blank"
                              rel="noreferrer"
                              className="upload-csv-link"
                            >
                              <FaDownload />
                              CSV
                            </a>
                          </div>

                          {/* FFT summary */}
                          <div className="upload-fft-summary">
                            <div className="upload-fft-metric">
                              <span className="upload-fft-label">Dominant Frequency</span>
                              <span className="upload-fft-value">
                                {signal.fftSummary.dominantFrequencyHz.toFixed(2)} Hz
                              </span>
                            </div>
                            <div className="upload-fft-metric">
                              <span className="upload-fft-label">Peak Amplitude</span>
                              <span className="upload-fft-value">
                                {signal.fftSummary.dominantAmplitude.toFixed(4)}
                              </span>
                            </div>
                          </div>

                          {/* Plots */}
                          <div className="upload-plots">
                            <div className="upload-plot-block">
                              <div className="upload-plot-label">Time-Domain Waveform</div>
                              <img
                                src={`${API_URL}${signal.plot}`}
                                alt={`${label} time-domain waveform`}
                                className="upload-plot-img"
                              />
                            </div>

                            <div className="upload-plot-block">
                              <div className="upload-plot-label">Frequency Spectrum (FFT)</div>
                              <img
                                src={`${API_URL}${signal.fftPlot}`}
                                alt={`${label} FFT spectrum`}
                                className="upload-plot-img"
                              />
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            </section>
          )}

          <footer className="dashboard-footer">
            OmniTwin AI · Predictive Maintenance Platform
          </footer>

        </main>
      </div>
    </div>
  );
};


/* ── Small helpers ── */

function StatusBadge({ type }: { type: "success" | "warning" | "error" }) {
  const map = {
    success: { label: "Valid", cls: "upload-badge--success" },
    warning: { cls: "upload-badge--warning", label: "Issues found" },
    error:   { cls: "upload-badge--error",   label: "Error" },
  };
  const { label, cls } = map[type];
  return <span className={`upload-badge ${cls}`}>{label}</span>;
}

function StatusIcon({ type }: { type: "success" | "warning" | "error" }) {
  if (type === "success") return <FaCheckCircle className="upload-status-icon" />;
  if (type === "warning") return <FaExclamationTriangle className="upload-status-icon" />;
  return <FaTimesCircle className="upload-status-icon" />;
}

/* ── Upload Stepper ── */

const STEPS = [
  { label: "Uploading File" },
  { label: "Extracting FFT" },
  { label: "Running AI Model" },
  { label: "Complete" },
];

function UploadStepper({ activeStep }: { activeStep: number }) {
  return (
    <div className="upload-stepper">
      {STEPS.map((step, i) => {
        const isDone   = i < activeStep;
        const isActive = i === activeStep;
        return (
          <div
            key={step.label}
            className={`upload-step${isDone ? " upload-step--done" : ""}${isActive ? " upload-step--active" : ""}`}
          >
            <div className="upload-step-dot">
              {isDone ? "✓" : i + 1}
            </div>
            <div className="upload-step-label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export default Upload;