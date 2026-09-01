import { useState } from "react";
import {
  FaCloudUploadAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaDownload,
  FaWaveSquare,
} from "react-icons/fa";

import "./styles/upload.css";
import "./styles/dashboard.css";

const API_URL = import.meta.env.VITE_API_URL;

export default function DatasetValidator() {
  const [matFile, setMatFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) {
      setMatFile(null);
      setResult(null);
      return;
    }

    setMatFile(selectedFile);
    setResult(null);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0] ?? null;
    if (droppedFile && droppedFile.name.toLowerCase().endsWith(".mat")) {
      setMatFile(droppedFile);
      setResult(null);
    }
  };

  const validateDataset = async () => {
    if (!matFile) {
      setResult({
        type: "error",
        message: "Please upload a MAT file first.",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", matFile);

      const response = await fetch(`${API_URL}/api/dataset/process-mat`, {
        method: "POST",
        body: formData,
      });

      const queued = await response.json();

      if (!response.ok) {
        throw new Error(queued.detail || "Dataset processing failed.");
      }

      if (!queued.job_id) {
        throw new Error("The processing server did not return a job ID.");
      }

      let data = null;
      for (let attempt = 0; attempt < 180; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));

        const statusResponse = await fetch(
          `${API_URL}/api/dataset/status/${queued.job_id}`
        );
        const status = await statusResponse.json();

        if (!statusResponse.ok) {
          throw new Error(status.detail || "Unable to read processing status.");
        }
        if (status.status === "failed") {
          throw new Error(status.error || "Dataset processing failed.");
        }
        if (status.status === "completed") {
          data = status.result;
          break;
        }
      }

      if (!data) {
        throw new Error("Dataset processing timed out. Please try again.");
      }

      const validation = data.validation;

      if (validation.status === "success") {
        setResult({ type: "success", message: data.message, details: data });
      } else {
        setResult({
          type: "warning",
          message: data.message,
          details: data,
          issues: validation.issues,
        });
      }
    } catch (error) {
      console.error(error);
      setResult({
        type: "error",
        message:
          error.message ||
          "Unable to connect to the dataset processing server.",
      });
    } finally {
      setLoading(false);
    }
  };

  /* ─────────────────────────────────────────── */

  return (
    <div style={{ padding: "34px", maxWidth: "1100px", margin: "0 auto" }}>

      {/* ── Page heading ── */}
      <div className="page-heading">
        <div>
          <div className="page-eyebrow">Dataset Management</div>
          <h1 className="page-title" style={{ margin: "6px 0 0" }}>
            Dataset Validator
          </h1>
          <p className="page-description">
            Upload a CWRU MATLAB dataset to validate signals and extract FFT features.
          </p>
        </div>
      </div>

      {/* ── Upload zone panel ── */}
      <section className="dashboard-panel">

        <div className="panel-header">
          <div>
            <div className="panel-title">CWRU Dataset File</div>
            <div className="panel-subtitle">Accepts .mat MATLAB files</div>
          </div>

          {matFile && (
            <span className="upload-badge upload-badge--file">{matFile.name}</span>
          )}
        </div>

        <div className="panel-content">

          {/* Drop zone */}
          <div
            className={`upload-dropzone${matFile ? " upload-dropzone--selected" : ""}`}
            onDragOver={(e) => e.preventDefault()}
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

            <label className="upload-browse-btn" htmlFor="validator-file-input">
              {matFile ? "Change file" : "Browse Files"}
              <input
                id="validator-file-input"
                type="file"
                accept=".mat"
                onChange={handleFileChange}
                style={{ display: "none" }}
              />
            </label>
          </div>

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
              <div className="panel-subtitle">Signal analysis &amp; FFT extraction</div>
            </div>

            <StatusBadge type={result.type} />
          </div>

          <div className="panel-content">

            {/* Status message row */}
            <div className={`upload-status-bar upload-status-bar--${result.type}`}>
              <StatusIcon type={result.type} />
              <span>{result.message}</span>
            </div>

            {/* Validation issues */}
            {result.issues?.length > 0 && (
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
            {result.details && (
              <div className="upload-signals">

                {/* Drive End */}
                {result.details.signals?.driveEnd && (
                  <SignalCard
                    label="Drive End Signal"
                    signal={result.details.signals.driveEnd}
                    apiUrl={API_URL}
                  />
                )}

                {/* Fan End */}
                {result.details.signals?.fanEnd && (
                  <SignalCard
                    label="Fan End Signal"
                    signal={result.details.signals.fanEnd}
                    apiUrl={API_URL}
                  />
                )}

                {/* RPM */}
                {result.details.signals?.rpm && (
                  <div className="upload-signal-card">
                    <div className="upload-signal-header">
                      <div className="pipeline-icon" style={{ color: "#64748b" }}>
                        <FaWaveSquare />
                      </div>
                      <div>
                        <div className="panel-title">RPM Data</div>
                        <div className="panel-subtitle">
                          {result.details.signals.rpm.matVariable}
                        </div>
                      </div>
                      <a
                        href={`${API_URL}${result.details.signals.rpm.csvFile}`}
                        target="_blank"
                        rel="noreferrer"
                        className="upload-csv-link"
                      >
                        <FaDownload /> CSV
                      </a>
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        </section>
      )}

    </div>
  );
}


/* ── Sub-components ── */

function SignalCard({ label, signal, apiUrl }) {
  return (
    <div className="upload-signal-card">

      <div className="upload-signal-header">
        <div className="pipeline-icon" style={{ color: "#3b82f6" }}>
          <FaWaveSquare />
        </div>

        <div>
          <div className="panel-title">{label}</div>
          <div className="panel-subtitle">
            {signal.matVariable} &middot; {signal.samples.toLocaleString()} samples
          </div>
        </div>

        <a
          href={`${apiUrl}${signal.csvFile}`}
          target="_blank"
          rel="noreferrer"
          className="upload-csv-link"
        >
          <FaDownload /> CSV
        </a>
      </div>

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

      <div className="upload-plots">
        <div className="upload-plot-block">
          <div className="upload-plot-label">Time-Domain Waveform</div>
          <img
            src={`${apiUrl}${signal.plot}`}
            alt={`${label} time-domain`}
            className="upload-plot-img"
          />
        </div>

        <div className="upload-plot-block">
          <div className="upload-plot-label">Frequency Spectrum (FFT)</div>
          <img
            src={`${apiUrl}${signal.fftPlot}`}
            alt={`${label} FFT`}
            className="upload-plot-img"
          />
        </div>
      </div>

    </div>
  );
}

function StatusBadge({ type }) {
  const map = {
    success: { label: "Valid",         cls: "upload-badge--success" },
    warning: { label: "Issues found",  cls: "upload-badge--warning" },
    error:   { label: "Error",         cls: "upload-badge--error"   },
  };
  const { label, cls } = map[type] ?? map.error;
  return <span className={`upload-badge ${cls}`}>{label}</span>;
}

function StatusIcon({ type }) {
  if (type === "success") return <FaCheckCircle className="upload-status-icon" />;
  if (type === "warning") return <FaExclamationTriangle className="upload-status-icon" />;
  return <FaTimesCircle className="upload-status-icon" />;
}