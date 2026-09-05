import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FaFileAlt,
  FaDownload,
  FaClock,
  FaHeartbeat,
  FaSyncAlt,
  FaShieldAlt,
  FaCheckCircle,
  FaDatabase,
  FaFilePdf,
  FaTools,
  FaSearch,
} from "react-icons/fa";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { WorkOrderModal } from "../components/cards/WorkOrderModal";
import { useAnalysis, type AnalysisRecord } from "../context/AnalysisContext";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const Reports = () => {
  const { history, fetchHistory, isLoadingHistory, setLatestAnalysis } = useAnalysis();
  const [selectedReport, setSelectedReport] = useState<AnalysisRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showWorkOrderModal, setShowWorkOrderModal] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (history.length > 0 && !selectedReport) {
      setSelectedReport(history[0]);
    }
  }, [history, selectedReport]);

  const totalReports = history.length;
  const faultReports = history.filter(
    (r) => r.bearings?.driveEnd?.status === "Fault" || r.bearings?.fanEnd?.status === "Fault"
  ).length;
  const warningReports = history.filter(
    (r) =>
      (r.bearings?.driveEnd?.status === "Warning" || r.bearings?.fanEnd?.status === "Warning") &&
      r.bearings?.driveEnd?.status !== "Fault" &&
      r.bearings?.fanEnd?.status !== "Fault"
  ).length;
  const healthyReports = totalReports - faultReports - warningReports;

  // Filtered reports
  const filteredReports = useMemo(() => {
    return history.filter((r) => {
      return (
        r.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.analysis_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.bearings?.driveEnd?.faultType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.bearings?.fanEnd?.faultType?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [history, searchTerm]);

  const getStatusColor = (status: string) => {
    if (status === "Healthy") return "#22c55e";
    if (status === "Warning") return "#f59e0b";
    return "#ef4444";
  };

  const getStatusBg = (status: string) => {
    if (status === "Healthy") return "rgba(34, 197, 94, 0.12)";
    if (status === "Warning") return "rgba(245, 158, 11, 0.12)";
    return "rgba(239, 68, 68, 0.12)";
  };

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <main className="dashboard-content">

          {/* ── Page Heading ── */}
          <div className="page-heading">
            <div>
              <div className="page-eyebrow">Diagnostic Documentation &amp; Compliance</div>
              <h1 className="page-title">Maintenance Reports &amp; Docs</h1>
              <p className="page-description">
                Official diagnostic reports, ISO 10816 vibration compliance documentation, and exportable PDF maintenance work orders.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setShowWorkOrderModal(true)}
                className="upload-button"
                style={{
                  background: "linear-gradient(135deg, #2563eb, #38bdf8)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  border: "none",
                  boxShadow: "0 2px 10px rgba(37, 99, 235, 0.4)",
                }}
              >
                <FaTools />
                <span>Work Orders Dispatch</span>
              </button>

              <button
                type="button"
                onClick={() => fetchHistory()}
                className="upload-button"
                style={{
                  background: "rgba(148, 163, 184, 0.12)",
                  color: "#cbd5e1",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <FaSyncAlt
                  style={{
                    transform: isLoadingHistory ? "rotate(360deg)" : "none",
                    transition: "transform 0.5s ease",
                  }}
                />
                <span>Refresh Archive</span>
              </button>

              <Link
                to="/upload"
                className="upload-button"
                style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
              >
                <FaDatabase />
                <span>New Dataset Upload</span>
              </Link>
            </div>
          </div>

          {/* ── Summary KPI Metric Cards ── */}
          <div className="status-grid">
            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Generated PDF Reports</div>
                  <div className="status-value" style={{ color: "#38bdf8", fontSize: "20px" }}>
                    {totalReports}
                  </div>
                  <div className="status-description">Archived diagnostic records</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(56, 189, 248, 0.1)", color: "#38bdf8" }}>
                  <FaFilePdf />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Open Work Orders</div>
                  <div
                    className="status-value"
                    style={{ color: faultReports > 0 ? "#ef4444" : "#22c55e", fontSize: "20px" }}
                  >
                    {faultReports + warningReports}
                  </div>
                  <div className="status-description">
                    {faultReports > 0
                      ? `${faultReports} critical overhaul required`
                      : warningReports > 0
                      ? `${warningReports} inspection recommendations`
                      : "Zero active maintenance tickets"}
                  </div>
                </div>
                <div
                  className="status-icon"
                  style={{
                    background: faultReports > 0 ? "rgba(239, 68, 68, 0.1)" : "rgba(34, 197, 94, 0.1)",
                    color: faultReports > 0 ? "#ef4444" : "#22c55e",
                  }}
                >
                  <FaTools />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">ISO 10816 Standard Compliance</div>
                  <div className="status-value" style={{ color: faultReports > 0 ? "#ef4444" : "#22c55e", fontSize: "20px" }}>
                    {faultReports > 0 ? "Zone D (Critical)" : warningReports > 0 ? "Zone C (Warning)" : "Zone A (Good)"}
                  </div>
                  <div className="status-description">Industrial Machine Rating</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" }}>
                  <FaShieldAlt />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Healthy Baseline Records</div>
                  <div className="status-value" style={{ color: "#22c55e", fontSize: "20px" }}>
                    {healthyReports}
                  </div>
                  <div className="status-description">Confirmed nominal operating signatures</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(34, 197, 94, 0.1)", color: "#22c55e" }}>
                  <FaCheckCircle />
                </div>
              </div>
            </div>
          </div>

          {/* ── Featured Report Inspection & Maintenance Checklist ── */}
          {selectedReport && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "16px", marginTop: "16px" }}>

              {/* Selected Report Dossier Card */}
              <section className="dashboard-panel">
                <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div className="panel-title">Selected Report Dossier</div>
                    <div className="panel-subtitle">
                      #{selectedReport.analysis_id.slice(0, 16)} &middot; {selectedReport.timestamp}
                    </div>
                  </div>

                  <a
                    href={`${API_URL}/api/reports/pdf/${selectedReport.analysis_id}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      background: "linear-gradient(135deg, #0284c7, #0ea5e9)",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 8px rgba(14, 165, 233, 0.3)",
                    }}
                  >
                    <FaDownload />
                    <span>Download Official PDF</span>
                  </a>
                </div>

                <div className="panel-content">
                  <div className="dossier-hero">
                    <div>
                      <div style={{ fontSize: "10px", opacity: 0.7, textTransform: "uppercase", fontWeight: 700 }}>
                        Dataset Source
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: 700, marginTop: "2px" }} className="dossier-hero-title">
                        {selectedReport.filename}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "10px", opacity: 0.7, textTransform: "uppercase", fontWeight: 700 }}>
                        Machine Overall
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color:
                            selectedReport.bearings?.driveEnd?.status === "Fault" || selectedReport.bearings?.fanEnd?.status === "Fault"
                              ? "#ef4444"
                              : selectedReport.bearings?.driveEnd?.status === "Warning" || selectedReport.bearings?.fanEnd?.status === "Warning"
                              ? "#f59e0b"
                              : "#22c55e",
                          marginTop: "2px",
                        }}
                      >
                        {selectedReport.bearings?.driveEnd?.status === "Fault" || selectedReport.bearings?.fanEnd?.status === "Fault"
                          ? "CRITICAL FAULT"
                          : selectedReport.bearings?.driveEnd?.status === "Warning" || selectedReport.bearings?.fanEnd?.status === "Warning"
                          ? "WARNING (EARLY WEAR)"
                          : "NOMINAL BASELINE"}
                      </div>
                    </div>
                  </div>

                  {/* Component Breakdown in Dossier */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                    <div className="dossier-sub-card">
                      <div style={{ fontSize: "11px", fontWeight: 700 }} className="dossier-sub-card-title">Drive End Bearing</div>
                      <div style={{ fontSize: "10px", color: getStatusColor(selectedReport.bearings?.driveEnd?.status || "Healthy"), fontWeight: 700, marginTop: "2px" }}>
                        {selectedReport.bearings?.driveEnd?.status} ({selectedReport.bearings?.driveEnd?.confidence}%)
                      </div>
                      <div style={{ fontSize: "10px", opacity: 0.8, marginTop: "4px" }}>
                        {selectedReport.bearings?.driveEnd?.faultType}
                      </div>
                    </div>

                    <div className="dossier-sub-card">
                      <div style={{ fontSize: "11px", fontWeight: 700 }} className="dossier-sub-card-title">Fan End Bearing</div>
                      <div style={{ fontSize: "10px", color: getStatusColor(selectedReport.bearings?.fanEnd?.status || "Healthy"), fontWeight: 700, marginTop: "2px" }}>
                        {selectedReport.bearings?.fanEnd?.status} ({selectedReport.bearings?.fanEnd?.confidence}%)
                      </div>
                      <div style={{ fontSize: "10px", opacity: 0.8, marginTop: "4px" }}>
                        {selectedReport.bearings?.fanEnd?.faultType}
                      </div>
                    </div>
                  </div>

                  {/* Threat explanation summary */}
                  <div className="dossier-sub-card" style={{ fontSize: "11px", lineHeight: 1.5 }}>
                    <strong>XAI Threat Summary:</strong> {selectedReport.bearings?.driveEnd?.threatExplanation}
                  </div>
                </div>
              </section>

              {/* Maintenance Work Order & Action Checklist */}
              <section className="dashboard-panel">
                <div className="panel-header">
                  <div>
                    <div className="panel-title">Maintenance Action Checklist &amp; ISO Matrix</div>
                    <div className="panel-subtitle">Actionable engineering procedures for plant technicians</div>
                  </div>
                </div>

                <div className="panel-content">
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: "6px",
                        background:
                          selectedReport.bearings?.driveEnd?.status === "Fault"
                            ? "rgba(239, 68, 68, 0.1)"
                            : "rgba(34, 197, 94, 0.08)",
                        border: `1px solid ${
                          selectedReport.bearings?.driveEnd?.status === "Fault"
                            ? "rgba(239, 68, 68, 0.25)"
                            : "rgba(34, 197, 94, 0.2)"
                        }`,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                      }}
                    >
                      <FaTools style={{ color: selectedReport.bearings?.driveEnd?.status === "Fault" ? "#ef4444" : "#22c55e", marginTop: "2px" }} />
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 700 }}>
                          {selectedReport.bearings?.driveEnd?.status === "Fault"
                            ? "Work Order #WO-9941: Bearing Component Overhaul"
                            : "Routine Maintenance: Lubrication & Vibration Inspection"}
                        </div>
                        <div style={{ fontSize: "11px", opacity: 0.8, marginTop: "3px" }}>
                          {selectedReport.bearings?.driveEnd?.status === "Fault"
                            ? "Replace drive-end raceway assembly. Measure shaft runout and re-grease seals prior to restart."
                            : "All vibration parameters are within healthy nominal limits. Continue routine 12 kHz telemetry monitoring."}
                        </div>
                      </div>
                    </div>

                    {/* ISO Standard Table */}
                    <div className="iso-matrix-container">
                      <div style={{ fontSize: "10px", fontWeight: 700, opacity: 0.8, textTransform: "uppercase", marginBottom: "6px" }}>
                        ISO 10816-3 Machine Vibration Severity Bands
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "6px", fontSize: "10px", textAlign: "center" }}>
                        <div style={{ padding: "6px", borderRadius: "4px", background: "rgba(34, 197, 94, 0.15)", color: "#22c55e", fontWeight: 700 }}>
                          Zone A (&lt;0.11g)<br /><span style={{ fontSize: "9px", fontWeight: 400 }}>Good</span>
                        </div>
                        <div style={{ padding: "6px", borderRadius: "4px", background: "rgba(59, 130, 246, 0.15)", color: "#60a5fa", fontWeight: 700 }}>
                          Zone B (0.11-0.20g)<br /><span style={{ fontSize: "9px", fontWeight: 400 }}>Satisfactory</span>
                        </div>
                        <div style={{ padding: "6px", borderRadius: "4px", background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b", fontWeight: 700 }}>
                          Zone C (0.20-0.45g)<br /><span style={{ fontSize: "9px", fontWeight: 400 }}>Unrestricted Alert</span>
                        </div>
                        <div style={{ padding: "6px", borderRadius: "4px", background: "rgba(239, 68, 68, 0.15)", color: "#ef4444", fontWeight: 700 }}>
                          Zone D (&gt;0.45g)<br /><span style={{ fontSize: "9px", fontWeight: 400 }}>Unacceptable</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

            </div>
          )}

          {/* ── Generated Reports Archive Table ── */}
          <section className="dashboard-panel" style={{ marginTop: "16px" }}>
            <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div>
                <div className="panel-title">Certified Maintenance Report Archive</div>
                <div className="panel-subtitle">
                  {filteredReports.length} {filteredReports.length === 1 ? "report document" : "report documents"} available
                </div>
              </div>

              {/* Search */}
              <div className="filter-search-box">
                <FaSearch
                  style={{
                    position: "absolute",
                    left: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#64748b",
                    fontSize: "11px",
                  }}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search report archive..."
                  className="filter-search-input"
                />
              </div>
            </div>

            <div className="panel-content" style={{ padding: "0" }}>
              {filteredReports.length === 0 ? (
                <div className="empty-reports" style={{ padding: "60px 20px" }}>
                  <FaFileAlt className="empty-reports-icon" style={{ fontSize: "36px", color: "#3b82f6" }} />
                  <div className="empty-reports-text" style={{ fontSize: "14px", fontWeight: 600, marginTop: "12px" }}>
                    No Matching Reports Found
                  </div>
                  <p style={{ color: "#64748b", fontSize: "11px", maxWidth: "400px", textAlign: "center", marginTop: "6px" }}>
                    Upload and validate a CWRU vibration dataset to generate AI anomaly diagnostics and view archived PDF reports.
                  </p>
                  <Link
                    to="/upload"
                    className="upload-button"
                    style={{ marginTop: "18px", padding: "10px 22px", fontSize: "11px", textDecoration: "none" }}
                  >
                    Go to Dataset Upload
                  </Link>
                </div>
              ) : (
                <div className="analytics-table-container">
                  <table className="analytics-table">
                    <thead>
                      <tr>
                        <th style={{ padding: "14px 18px" }}>Report Reference &amp; Date</th>
                        <th style={{ padding: "14px 18px" }}>Dataset</th>
                        <th style={{ padding: "14px 18px" }}>Drive End Condition</th>
                        <th style={{ padding: "14px 18px" }}>Fan End Condition</th>
                        <th style={{ padding: "14px 18px" }}>Diagnosed Summary</th>
                        <th style={{ padding: "14px 18px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map((record) => {
                        const de = record.bearings?.driveEnd;
                        const fe = record.bearings?.fanEnd;
                        const isSelected = selectedReport?.analysis_id === record.analysis_id;

                        return (
                          <tr
                            key={record.analysis_id}
                            style={{
                              background: isSelected ? "rgba(124, 58, 237, 0.08)" : undefined,
                            }}
                          >
                            <td style={{ padding: "14px 18px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
                                <FaClock style={{ color: "#7c3aed", fontSize: "11px" }} />
                                <span>{record.timestamp}</span>
                              </div>
                              <div style={{ fontSize: "10px", opacity: 0.65, fontFamily: "monospace", marginTop: "3px" }}>
                                DOC-#{record.analysis_id.slice(0, 10).toUpperCase()}
                              </div>
                            </td>

                            <td style={{ padding: "14px 18px", fontWeight: 600 }} className="analytics-table-title">
                              {record.filename}
                            </td>

                            <td style={{ padding: "14px 18px" }}>
                              <span
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: getStatusColor(de?.status || "Healthy"),
                                  background: getStatusBg(de?.status || "Healthy"),
                                  border: `1px solid ${getStatusColor(de?.status || "Healthy")}33`,
                                  display: "inline-block",
                                }}
                              >
                                {de?.status} ({de?.confidence}%)
                              </span>
                            </td>

                            <td style={{ padding: "14px 18px" }}>
                              <span
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: getStatusColor(fe?.status || "Healthy"),
                                  background: getStatusBg(fe?.status || "Healthy"),
                                  border: `1px solid ${getStatusColor(fe?.status || "Healthy")}33`,
                                  display: "inline-block",
                                }}
                              >
                                {fe?.status} ({fe?.confidence}%)
                              </span>
                            </td>

                            <td style={{ padding: "14px 18px", maxWidth: "240px", opacity: 0.9 }}>
                              {de?.status === "Healthy" && fe?.status === "Healthy"
                                ? "Normal Baseline Envelope"
                                : `${de?.status !== "Healthy" ? `DE: ${de?.faultType}` : ""} ${
                                    fe?.status !== "Healthy" ? `FE: ${fe?.faultType}` : ""
                                  }`}
                            </td>

                            <td style={{ padding: "14px 18px", textAlign: "right" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedReport(record)}
                                  style={{
                                    padding: "6px 10px",
                                    borderRadius: "6px",
                                    background: isSelected ? "rgba(124, 58, 237, 0.2)" : "rgba(148, 163, 184, 0.12)",
                                    color: isSelected ? "#7c3aed" : "inherit",
                                    border: "1px solid rgba(148, 163, 184, 0.2)",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  Preview Dossier
                                </button>

                                <Link
                                  to="/analysis"
                                  onClick={() => setLatestAnalysis(record)}
                                  style={{
                                    padding: "6px 10px",
                                    borderRadius: "6px",
                                    background: "rgba(59, 130, 246, 0.12)",
                                    color: "#3b82f6",
                                    border: "1px solid rgba(59, 130, 246, 0.25)",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <FaHeartbeat />
                                  <span>Analyze</span>
                                </Link>

                                <a
                                  href={`${API_URL}/api/reports/pdf/${record.analysis_id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    background: "rgba(20, 184, 166, 0.12)",
                                    color: "#0d9488",
                                    border: "1px solid rgba(20, 184, 166, 0.25)",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <FaDownload />
                                  <span>PDF</span>
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <footer className="dashboard-footer" style={{ marginTop: "24px" }}>
            OmniTwin AI · Industrial Maintenance &amp; Diagnostic Compliance Documentation
          </footer>

        </main>
      </div>

      {/* Work Order Modal */}
      <WorkOrderModal
        isOpen={showWorkOrderModal}
        onClose={() => setShowWorkOrderModal(false)}
        defaultAnalysisId={selectedReport?.analysis_id}
        defaultTitle={`Maintenance: ${selectedReport?.filename || "Industrial Motor Rig"}`}
        defaultComponent={`${selectedReport?.filename || "CWRU Rig"} - Bearings`}
      />
    </div>
  );
};

export default Reports;