import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaChartLine,
  FaSearch,
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimesCircle,
  FaCube,
  FaHeartbeat,
  FaSyncAlt,
  FaWaveSquare,
  FaCalendarAlt,
  FaDatabase,
  FaHistory,
  FaExchangeAlt,
} from "react-icons/fa";
import Plot from "react-plotly.js";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { ComparativeAnalysisModal } from "../components/charts/ComparativeAnalysisModal";
import { useAnalysis, type AnalysisRecord } from "../context/AnalysisContext";
import { useTheme } from "../context/ThemeContext";
import "../styles/dashboard.css";
import "../styles/upload.css";

const AnomalyHistory = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { history, fetchHistory, isLoadingHistory, setLatestAnalysis } = useAnalysis();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "FAULT" | "WARNING" | "HEALTHY">("ALL");
  const [selectedChartMetric, setSelectedChartMetric] = useState<"rms" | "kurtosis" | "crestFactor">("rms");
  const [showCompareModal, setShowCompareModal] = useState<boolean>(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  // Summary Metrics
  const totalAnalyses = history.length;
  const faultCount = history.filter(
    (r) => r.bearings?.driveEnd?.status === "Fault" || r.bearings?.fanEnd?.status === "Fault"
  ).length;
  const warningCount = history.filter(
    (r) =>
      (r.bearings?.driveEnd?.status === "Warning" || r.bearings?.fanEnd?.status === "Warning") &&
      r.bearings?.driveEnd?.status !== "Fault" &&
      r.bearings?.fanEnd?.status !== "Fault"
  ).length;
  const healthyCount = totalAnalyses - faultCount - warningCount;
  const healthRate = totalAnalyses > 0 ? ((healthyCount / totalAnalyses) * 100).toFixed(1) : "100.0";

  // Calculate average RMS and Kurtosis
  const avgRMS = useMemo(() => {
    if (history.length === 0) return 0.072;
    const sum = history.reduce((acc, curr) => acc + (curr.bearings?.driveEnd?.features?.rms || 0.07), 0);
    return (sum / history.length).toFixed(4);
  }, [history]);

  // Fault Types Distribution Count
  const faultDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      "Healthy Baseline": 0,
      "Outer Race Defect": 0,
      "Inner Race Defect": 0,
      "Ball Element Defect": 0,
      "Early Stage Wear": 0,
    };

    history.forEach((rec) => {
      const de = rec.bearings?.driveEnd;
      if (!de) return;
      if (de.status === "Healthy") {
        counts["Healthy Baseline"] += 1;
      } else if (de.status === "Warning") {
        counts["Early Stage Wear"] += 1;
      } else if (de.faultType.toLowerCase().includes("outer")) {
        counts["Outer Race Defect"] += 1;
      } else if (de.faultType.toLowerCase().includes("inner")) {
        counts["Inner Race Defect"] += 1;
      } else {
        counts["Ball Element Defect"] += 1;
      }
    });

    return counts;
  }, [history]);

  // Chronological data for trend charts (oldest to newest)
  const chronologicalData = useMemo(() => {
    return [...history].reverse();
  }, [history]);

  // Trend plot data
  const timestamps = chronologicalData.map((d, i) => `${i + 1}. ${d.filename.slice(0, 10)}`);
  const deMetrics = chronologicalData.map((d) => {
    const f = d.bearings?.driveEnd?.features;
    if (!f) return 0;
    return selectedChartMetric === "rms" ? f.rms : selectedChartMetric === "kurtosis" ? f.kurtosis : f.crestFactor;
  });
  const feMetrics = chronologicalData.map((d) => {
    const f = d.bearings?.fanEnd?.features;
    if (!f) return 0;
    return selectedChartMetric === "rms" ? f.rms : selectedChartMetric === "kurtosis" ? f.kurtosis : f.crestFactor;
  });

  // Filtered dataset
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesSearch =
        item.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.analysis_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.bearings?.driveEnd?.faultType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.bearings?.fanEnd?.faultType?.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      const deStatus = item.bearings?.driveEnd?.status;
      const feStatus = item.bearings?.fanEnd?.status;
      const isFault = deStatus === "Fault" || feStatus === "Fault";
      const isWarning = (deStatus === "Warning" || feStatus === "Warning") && !isFault;
      const isHealthy = deStatus === "Healthy" && feStatus === "Healthy";

      if (statusFilter === "FAULT" && !isFault) return false;
      if (statusFilter === "WARNING" && !isWarning) return false;
      if (statusFilter === "HEALTHY" && !isHealthy) return false;

      return true;
    });
  }, [history, searchTerm, statusFilter]);

  const handleInspectAnalysis = (record: AnalysisRecord) => {
    setLatestAnalysis(record);
    navigate("/analysis");
  };

  const handleInspectTwin = (record: AnalysisRecord) => {
    setLatestAnalysis(record);
    navigate("/digital-twin");
  };

  const getStatusBadge = (status: "Healthy" | "Warning" | "Fault") => {
    if (status === "Healthy") {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "4px 9px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 700,
            background: "rgba(34, 197, 94, 0.12)",
            color: "#22c55e",
            border: "1px solid rgba(34, 197, 94, 0.25)",
          }}
        >
          <FaCheckCircle size={10} /> Normal
        </span>
      );
    }
    if (status === "Warning") {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            padding: "4px 9px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 700,
            background: "rgba(245, 158, 11, 0.12)",
            color: "#f59e0b",
            border: "1px solid rgba(245, 158, 11, 0.25)",
          }}
        >
          <FaExclamationTriangle size={10} /> Warning
        </span>
      );
    }
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          padding: "4px 9px",
          borderRadius: "6px",
          fontSize: "11px",
          fontWeight: 700,
          background: "rgba(239, 68, 68, 0.12)",
          color: "#ef4444",
          border: "1px solid rgba(239, 68, 68, 0.25)",
        }}
      >
        <FaTimesCircle size={10} /> Fault
      </span>
    );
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
              <div className="page-eyebrow">Predictive Intelligence &amp; Trends</div>
              <h1 className="page-title">Anomaly Analytics</h1>
              <p className="page-description">
                Multi-dataset vibration progression, degradation trajectories, and anomaly frequency distribution compared against the learned CWRU baseline.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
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
                <FaExchangeAlt />
                <span>Comparative Benchmark</span>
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
                <span>Refresh Data</span>
              </button>

              <Link
                to="/upload"
                className="upload-button"
                style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}
              >
                <FaDatabase />
                <span>Upload New Dataset</span>
              </Link>
            </div>
          </div>

          {/* ── KPI Metric Cards ── */}
          <div className="status-grid">
            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Total Diagnostics Evaluated</div>
                  <div className="status-value" style={{ color: "#38bdf8", fontSize: "20px" }}>
                    {totalAnalyses}
                  </div>
                  <div className="status-description">Logged machine test runs</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(56, 189, 248, 0.1)", color: "#38bdf8" }}>
                  <FaChartLine />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Baseline Health Compliance</div>
                  <div className="status-value" style={{ color: "#22c55e", fontSize: "20px" }}>
                    {healthRate}%
                  </div>
                  <div className="status-description">Runs within normal envelope</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(34, 197, 94, 0.1)", color: "#22c55e" }}>
                  <FaCheckCircle />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Critical Fault Rate</div>
                  <div
                    className="status-value"
                    style={{ color: faultCount > 0 ? "#ef4444" : "#22c55e", fontSize: "20px" }}
                  >
                    {totalAnalyses > 0 ? ((faultCount / totalAnalyses) * 100).toFixed(1) : 0}%
                  </div>
                  <div className="status-description">
                    {faultCount} {faultCount === 1 ? "fault incident" : "fault incidents"}
                  </div>
                </div>
                <div
                  className="status-icon"
                  style={{
                    background: faultCount > 0 ? "rgba(239, 68, 68, 0.1)" : "rgba(34, 197, 94, 0.1)",
                    color: faultCount > 0 ? "#ef4444" : "#22c55e",
                  }}
                >
                  <FaExclamationTriangle />
                </div>
              </div>
            </div>

            <div className="status-card">
              <div className="status-card-top">
                <div>
                  <div className="status-label">Average Fleet RMS Vibration</div>
                  <div className="status-value" style={{ color: Number(avgRMS) > 0.15 ? "#f59e0b" : "#38bdf8", fontSize: "20px" }}>
                    {avgRMS} g
                  </div>
                  <div className="status-description">Baseline: ~0.072 g RMS</div>
                </div>
                <div className="status-icon" style={{ background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" }}>
                  <FaWaveSquare />
                </div>
              </div>
            </div>
          </div>

          {/* ── Visual Analytics Section ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: "16px", marginTop: "16px" }}>

            {/* Degradation Trend Chart */}
            <div className="dashboard-panel">
              <div className="panel-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div className="panel-title">Vibration Feature Degradation Trajectory</div>
                  <div className="panel-subtitle">Progression across consecutive evaluation sessions</div>
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  {(["rms", "kurtosis", "crestFactor"] as const).map((metric) => (
                    <button
                      key={metric}
                      type="button"
                      onClick={() => setSelectedChartMetric(metric)}
                      style={{
                        padding: "4px 10px",
                        fontSize: "10px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        borderRadius: "6px",
                        border: "none",
                        cursor: "pointer",
                        background: selectedChartMetric === metric ? "#3b82f6" : "rgba(148, 163, 184, 0.15)",
                        color: selectedChartMetric === metric ? "#ffffff" : "#94a3b8",
                      }}
                    >
                      {metric === "rms" ? "RMS (g)" : metric === "kurtosis" ? "Kurtosis" : "Crest Factor"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel-content" style={{ height: "260px" }}>
                {history.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: "12px" }}>
                    No historical runs to chart. Upload datasets to view degradation trends.
                  </div>
                ) : (
                  <Plot
                    data={[
                      {
                        x: timestamps,
                        y: deMetrics,
                        type: "scatter",
                        mode: "lines+markers",
                        name: "Drive End",
                        line: { color: "#3b82f6", width: 2.5 },
                        marker: { size: 6, color: "#60a5fa" },
                      },
                      {
                        x: timestamps,
                        y: feMetrics,
                        type: "scatter",
                        mode: "lines+markers",
                        name: "Fan End",
                        line: { color: "#06b6d4", width: 2, dash: "dot" },
                        marker: { size: 5, color: "#22d3ee" },
                      },
                    ]}
                    layout={{
                      autosize: true,
                      paper_bgcolor: "transparent",
                      plot_bgcolor: theme === "light" ? "rgba(245, 243, 255, 0.6)" : "rgba(15, 23, 42, 0.4)",
                      margin: { l: 45, r: 20, t: 15, b: 40 },
                      legend: { orientation: "h", y: 1.15, font: { color: theme === "light" ? "#6d28d9" : "#94a3b8", size: 10 } },
                      xaxis: {
                        color: theme === "light" ? "#6d28d9" : "#64748b",
                        gridcolor: theme === "light" ? "rgba(139, 92, 246, 0.12)" : "rgba(71, 85, 105, 0.2)",
                        tickfont: { size: 9, color: theme === "light" ? "#475569" : "#94a3b8" },
                      },
                      yaxis: {
                        color: theme === "light" ? "#6d28d9" : "#64748b",
                        gridcolor: theme === "light" ? "rgba(139, 92, 246, 0.12)" : "rgba(71, 85, 105, 0.2)",
                        tickfont: { size: 9, color: theme === "light" ? "#475569" : "#94a3b8" },
                      },
                    }}
                    config={{ responsive: true, displayModeBar: false }}
                    style={{ width: "100%", height: "100%" }}
                    useResizeHandler
                  />
                )}
              </div>
            </div>

            {/* Fault Mode & Severity Distribution */}
            <div className="dashboard-panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">Fault Type &amp; Health Breakdown</div>
                  <div className="panel-subtitle">Diagnosed defect categories across test archive</div>
                </div>
              </div>

              <div className="panel-content" style={{ height: "260px" }}>
                {history.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#64748b", fontSize: "12px" }}>
                    Awaiting anomaly data.
                  </div>
                ) : (
                  <Plot
                    data={[
                      {
                        x: Object.keys(faultDistribution),
                        y: Object.values(faultDistribution),
                        type: "bar",
                        marker: {
                          color: [
                            "#22c55e", // Healthy
                            "#ef4444", // Outer Race
                            "#f97316", // Inner Race
                            "#a855f7", // Ball Defect
                            "#f59e0b", // Early Wear
                          ],
                          opacity: 0.85,
                        },
                      },
                    ]}
                    layout={{
                      autosize: true,
                      paper_bgcolor: "transparent",
                      plot_bgcolor: theme === "light" ? "rgba(245, 243, 255, 0.6)" : "rgba(15, 23, 42, 0.4)",
                      margin: { l: 35, r: 15, t: 15, b: 65 },
                      xaxis: {
                        color: theme === "light" ? "#6d28d9" : "#64748b",
                        gridcolor: "transparent",
                        tickfont: { size: 9, color: theme === "light" ? "#475569" : "#94a3b8" },
                        tickangle: -20,
                      },
                      yaxis: {
                        color: theme === "light" ? "#6d28d9" : "#64748b",
                        gridcolor: theme === "light" ? "rgba(139, 92, 246, 0.12)" : "rgba(71, 85, 105, 0.2)",
                        tickfont: { size: 9, color: theme === "light" ? "#475569" : "#94a3b8" },
                      },
                    }}
                    config={{ responsive: true, displayModeBar: false }}
                    style={{ width: "100%", height: "100%" }}
                    useResizeHandler
                  />
                )}
              </div>
            </div>

          </div>

          {/* ── Interactive Historical Event Audit Log ── */}
          <section className="dashboard-panel" style={{ marginTop: "16px" }}>

            <div className="panel-header" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px" }}>
              <div>
                <div className="panel-title">Anomaly Event Timeline &amp; Session Audit Log</div>
                <div className="panel-subtitle">
                  {filteredHistory.length} of {history.length} evaluation sessions
                </div>
              </div>

              {/* Controls */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                {/* Search */}
                <div className="filter-search-box">
                  <FaSearch
                    style={{
                      position: "absolute",
                      left: "10px",
                      top: "50%",
                      transform: "translateY(-50)",
                      color: "#64748b",
                      fontSize: "11px",
                    }}
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search dataset, ID, or fault..."
                    className="filter-search-input"
                  />
                </div>

                {/* Filter Pills */}
                <div style={{ display: "flex", gap: "4px" }}>
                  {(["ALL", "FAULT", "WARNING", "HEALTHY"] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        fontSize: "10px",
                        fontWeight: 700,
                        cursor: "pointer",
                        border: "none",
                        background:
                          statusFilter === filter
                            ? filter === "FAULT"
                              ? "#ef4444"
                              : filter === "WARNING"
                              ? "#f59e0b"
                              : filter === "HEALTHY"
                              ? "#22c55e"
                              : theme === "light" ? "#7c3aed" : "#3b82f6"
                            : "rgba(148, 163, 184, 0.12)",
                        color: statusFilter === filter ? "#ffffff" : "inherit",
                      }}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel-content" style={{ padding: "0" }}>
              {filteredHistory.length === 0 ? (
                <div className="empty-reports" style={{ padding: "50px 20px" }}>
                  <FaHistory style={{ fontSize: "32px", color: "#64748b" }} />
                  <div style={{ fontSize: "13px", fontWeight: 600, marginTop: "10px" }}>
                    No Matching Anomaly Records
                  </div>
                  <p style={{ color: "#64748b", fontSize: "11px", marginTop: "4px" }}>
                    Try adjusting your search query or status filter.
                  </p>
                </div>
              ) : (
                <div className="analytics-table-container">
                  <table className="analytics-table">
                    <thead>
                      <tr>
                        <th style={{ padding: "12px 16px" }}>Session / Time</th>
                        <th style={{ padding: "12px 16px" }}>Dataset</th>
                        <th style={{ padding: "12px 16px" }}>Drive End Status</th>
                        <th style={{ padding: "12px 16px" }}>Fan End Status</th>
                        <th style={{ padding: "12px 16px" }}>Vibration RMS</th>
                        <th style={{ padding: "12px 16px" }}>Diagnosed Defect Mode</th>
                        <th style={{ padding: "12px 16px", textAlign: "right" }}>Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map((item) => {
                        const de = item.bearings?.driveEnd;
                        const fe = item.bearings?.fanEnd;

                        return (
                          <tr key={item.analysis_id}>
                            <td style={{ padding: "12px 16px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 600 }}>
                                <FaCalendarAlt style={{ color: "#7c3aed", fontSize: "10px" }} />
                                <span>{item.timestamp}</span>
                              </div>
                              <div style={{ fontSize: "10px", opacity: 0.65, fontFamily: "monospace", marginTop: "2px" }}>
                                #{item.analysis_id.slice(0, 8)}
                              </div>
                            </td>

                            <td style={{ padding: "12px 16px", fontWeight: 600 }} className="analytics-table-title">
                              {item.filename}
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              {getStatusBadge(de?.status || "Healthy")}
                              <span style={{ fontSize: "10px", opacity: 0.75, marginLeft: "6px" }}>
                                {de?.confidence}%
                              </span>
                            </td>

                            <td style={{ padding: "12px 16px" }}>
                              {getStatusBadge(fe?.status || "Healthy")}
                              <span style={{ fontSize: "10px", opacity: 0.75, marginLeft: "6px" }}>
                                {fe?.confidence}%
                              </span>
                            </td>

                            <td style={{ padding: "12px 16px", fontFamily: "monospace" }}>
                              {de?.features?.rms ? `${de.features.rms.toFixed(3)}g` : "N/A"}
                            </td>

                            <td style={{ padding: "12px 16px", maxWidth: "240px", opacity: 0.9 }}>
                              {de?.status === "Healthy" && fe?.status === "Healthy"
                                ? "Normal Baseline"
                                : de?.faultType || fe?.faultType || "Anomaly Detected"}
                            </td>

                            <td style={{ padding: "12px 16px", textAlign: "right" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                                <button
                                  type="button"
                                  onClick={() => handleInspectAnalysis(item)}
                                  title="Open Machine Diagnostic Analysis"
                                  style={{
                                    padding: "5px 9px",
                                    borderRadius: "5px",
                                    background: "rgba(59, 130, 246, 0.12)",
                                    color: "#3b82f6",
                                    border: "1px solid rgba(59, 130, 246, 0.25)",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <FaHeartbeat />
                                  <span>Analyze</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleInspectTwin(item)}
                                  title="View on 3D Digital Twin"
                                  style={{
                                    padding: "5px 9px",
                                    borderRadius: "5px",
                                    background: "rgba(168, 85, 247, 0.12)",
                                    color: "#a855f7",
                                    border: "1px solid rgba(168, 85, 247, 0.25)",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <FaCube />
                                  <span>3D Twin</span>
                                </button>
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
            OmniTwin AI · Industrial Predictive Maintenance &amp; Anomaly Intelligence
          </footer>

        </main>
      </div>

      {/* Comparative Benchmark Modal */}
      <ComparativeAnalysisModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        availableRecords={history}
        onSelectRecord={(rec) => {
          setLatestAnalysis(rec);
          setShowCompareModal(false);
          navigate("/analysis");
        }}
      />
    </div>
  );
};

export default AnomalyHistory;
