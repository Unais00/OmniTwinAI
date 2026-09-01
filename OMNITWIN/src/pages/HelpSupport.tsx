import { useState } from "react";
import {
  FaQuestionCircle,
  FaBook,
  FaCalculator,
  FaChevronDown,
  FaChevronUp,
  FaCheckCircle,
  FaTimesCircle,
  FaTools,
} from "react-icons/fa";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const HelpSupport = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);
  const [diagResults, setDiagResults] = useState<{
    api?: "ok" | "fail";
    db?: "ok" | "fail";
    webgl?: "ok" | "fail";
    latencyMs?: number;
  } | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const runSelfDiagnostics = async () => {
    setDiagnosticsRunning(true);
    setDiagResults(null);
    const start = performance.now();

    let apiStatus: "ok" | "fail" = "fail";
    let dbStatus: "ok" | "fail" = "fail";

    try {
      const res = await fetch(`${API_URL}/api/db/status`);
      if (res.ok) {
        apiStatus = "ok";
        const data = await res.json();
        if (data.status === "connected") {
          dbStatus = "ok";
        }
      }
    } catch {
      apiStatus = "fail";
    }

    const end = performance.now();
    const latency = Math.round(end - start);

    // Check WebGL
    let webglStatus: "ok" | "fail" = "ok";
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      webglStatus = gl ? "ok" : "fail";
    } catch {
      webglStatus = "fail";
    }

    setDiagResults({
      api: apiStatus,
      db: dbStatus,
      webgl: webglStatus,
      latencyMs: latency,
    });
    setDiagnosticsRunning(false);
  };

  const faqs = [
    {
      q: "What is the CWRU Bearing Dataset and how is it processed?",
      a: "The Case Western Reserve University (CWRU) Bearing Data Center provides standard benchmark vibration signals collected using accelerometers on deep-groove ball bearings with seeded EDM faults (Inner Race, Ball, and Outer Race). OmniTwin extracts time-domain statistical metrics (RMS, Kurtosis, Crest Factor, Variance) and performs Fast Fourier Transform (FFT) spectral decomposition to identify characteristic fault harmonics.",
    },
    {
      q: "How does Isolation Forest detect vibration anomalies?",
      a: "Isolation Forest partitions multi-dimensional feature space using random decision trees. Normal operational states require more cuts to isolate, whereas severe mechanical faults and degradation patterns stand out in low-density clusters with short path lengths, yielding an anomaly score between 0.0 (Normal) and 1.0 (Critical Anomaly).",
    },
    {
      q: "What do the SHAP (SHapley Additive exPlanations) values mean?",
      a: "SHAP explains machine learning model predictions by computing the game-theoretic Shapley contribution of each vibration feature (e.g. Kurtosis impact, high-frequency ratio, RMS elevation). Features with positive SHAP values push the model towards classifying a defect, giving engineers transparent diagnostic reasoning.",
    },
    {
      q: "How do I configure my local MS SQL Server connection?",
      a: "Open backend/.env and set DB_SERVER=localhost, DB_NAME=OmniTwinDB, and DB_TRUSTED_CONNECTION=yes (for Windows Authentication) or provide DB_USER and DB_PASSWORD. The system uses ODBC Driver 18 to connect and automatically initializes all database schemas on startup.",
    },
    {
      q: "How do I export diagnostic reports?",
      a: "Reports can be viewed on the Reports page or downloaded as formal engineering PDF documents from either the Machine Analysis view, Anomaly History, or Reports section using the download button.",
    },
  ];

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <div className="dashboard-content">
          {/* Header */}
          <div style={{ marginBottom: "24px" }}>
            <h1
              style={{
                fontSize: "24px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: "10px",
                margin: 0,
              }}
            >
              <FaQuestionCircle style={{ color: "#7c3aed" }} />
              Help &amp; Engineering Support Center
            </h1>
            <p style={{ opacity: 0.75, fontSize: "14px", marginTop: "4px", margin: 0 }}>
              Technical documentation, bearing fault vibration formulas, CWRU dataset guide, and system diagnostics.
            </p>
          </div>

          {/* Quick Diagnostics Bar */}
          <div
            className="dashboard-panel"
            style={{
              padding: "20px 24px",
              marginBottom: "24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <div style={{ fontSize: "15px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
                <FaTools color="#7c3aed" /> System Self-Diagnostics
              </div>
              <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "2px" }}>
                Verify FastAPI backend, MS SQL Server health, and 3D WebGL rendering engine.
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              {diagResults && (
                <div style={{ display: "flex", gap: "12px", fontSize: "12px", fontWeight: 600 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", color: diagResults.api === "ok" ? "#22c55e" : "#ef4444" }}>
                    {diagResults.api === "ok" ? <FaCheckCircle /> : <FaTimesCircle />} API ({diagResults.latencyMs}ms)
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", color: diagResults.db === "ok" ? "#22c55e" : "#ef4444" }}>
                    {diagResults.db === "ok" ? <FaCheckCircle /> : <FaTimesCircle />} MSSQL Database
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", color: diagResults.webgl === "ok" ? "#22c55e" : "#ef4444" }}>
                    {diagResults.webgl === "ok" ? <FaCheckCircle /> : <FaTimesCircle />} 3D WebGL
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={runSelfDiagnostics}
                disabled={diagnosticsRunning}
                className="upload-button"
                style={{
                  padding: "8px 16px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {diagnosticsRunning ? "Testing..." : "Run Health Check"}
              </button>
            </div>
          </div>

          {/* Formulas & Physics Section */}
          <div
            className="dashboard-panel"
            style={{
              padding: "24px",
              marginBottom: "24px",
            }}
          >
            <h2
              style={{
                fontSize: "16px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "0 0 16px",
              }}
            >
              <FaCalculator color="#7c3aed" />
              Bearing Characteristic Fault Frequency Equations
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "16px",
              }}
            >
              <div className="equation-card">
                <div style={{ color: "#7c3aed", fontWeight: 700, fontSize: "14px" }}>BPFI (Inner Race)</div>
                <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>Ball Pass Frequency Inner Race</div>
                <div className="equation-code">
                  BPFI = (N/2) * fr * (1 + (d/D) * cosθ)
                </div>
              </div>

              <div className="equation-card">
                <div style={{ color: "#f59e0b", fontWeight: 700, fontSize: "14px" }}>BPFO (Outer Race)</div>
                <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>Ball Pass Frequency Outer Race</div>
                <div className="equation-code">
                  BPFO = (N/2) * fr * (1 - (d/D) * cosθ)
                </div>
              </div>

              <div className="equation-card">
                <div style={{ color: "#ef4444", fontWeight: 700, fontSize: "14px" }}>BSF (Rolling Element)</div>
                <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>Ball Spin Frequency</div>
                <div className="equation-code">
                  BSF = (D/2d) * fr * (1 - ((d/D)*cosθ)²)
                </div>
              </div>

              <div className="equation-card">
                <div style={{ color: "#a855f7", fontWeight: 700, fontSize: "14px" }}>FTF (Cage Train)</div>
                <div style={{ fontSize: "12px", opacity: 0.75, marginTop: "4px" }}>Fundamental Train Frequency</div>
                <div className="equation-code">
                  FTF = (fr/2) * (1 - (d/D) * cosθ)
                </div>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div
            className="dashboard-panel"
            style={{
              padding: "24px",
            }}
          >
            <h2
              style={{
                fontSize: "16px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: "0 0 16px",
              }}
            >
              <FaBook color="#7c3aed" />
              Frequently Asked Questions &amp; Architecture
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="faq-item">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="faq-question-btn"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? <FaChevronUp size={12} color="#7c3aed" /> : <FaChevronDown size={12} style={{ opacity: 0.6 }} />}
                    </button>

                    {isOpen && (
                      <div className="faq-answer">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;
