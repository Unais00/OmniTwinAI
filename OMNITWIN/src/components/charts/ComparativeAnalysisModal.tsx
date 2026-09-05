import React, { useState } from "react";
import { FaChartBar, FaTimes, FaExchangeAlt, FaCheckSquare, FaSquare, FaArrowUp, FaArrowDown, FaMinus } from "react-icons/fa";
import type { AnalysisRecord } from "../../context/AnalysisContext";
import { useTheme } from "../../context/ThemeContext";

type ComparisonItem = {
  analysis_id: string;
  filename: string;
  timestamp: string;
  drive_status: string;
  fan_status: string;
  drive_fault: string;
  health_index: number;
  estimated_rul_hours: number;
  iso_severity_zone: string;
  degradation_stage: string;
  rms: number;
  kurtosis: number;
  crest_factor: number;
  high_freq_ratio: number;
  anomaly_score: number;
};

type ComparisonDelta = {
  target_analysis_id: string;
  target_filename: string;
  health_index_delta: number;
  rul_hours_delta: number;
  rms_delta_pct: number;
  kurtosis_delta: number;
  status_change: string;
};

type ComparativeResponse = {
  count: number;
  items: ComparisonItem[];
  reference_baseline: string;
  deltas_vs_reference: ComparisonDelta[];
};

type ComparativeAnalysisModalProps = {
  isOpen: boolean;
  onClose: () => void;
  availableRecords: AnalysisRecord[];
  onSelectRecord?: (record: AnalysisRecord) => void;
};

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const ComparativeAnalysisModal: React.FC<ComparativeAnalysisModalProps> = ({
  isOpen,
  onClose,
  availableRecords,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const textColor = isLight ? "#0f172a" : "#f8fafc";
  const labelColor = isLight ? "#475569" : "#94a3b8";
  const modalBg = isLight ? "#ffffff" : "#0b1329";
  const headerBg = isLight ? "rgba(240, 249, 255, 0.95)" : "rgba(15, 23, 42, 0.85)";
  const stripBg = isLight ? "#f8fafc" : "rgba(15, 23, 42, 0.6)";
  const tableHeaderBg = isLight ? "rgba(240, 249, 255, 0.95)" : "rgba(15, 23, 42, 0.9)";
  const cardBg = isLight ? "#ffffff" : "rgba(15, 23, 42, 0.75)";
  const itemBorder = isLight ? "1px solid rgba(14, 165, 233, 0.22)" : "1px solid rgba(148, 163, 184, 0.1)";

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    return availableRecords.slice(0, 2).map((r) => r.analysis_id);
  });
  const [comparisonResult, setComparisonResult] = useState<ComparativeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      } else {
        if (prev.length >= 4) return prev; // max 4 items
        return [...prev, id];
      }
    });
  };

  const handleRunComparison = async () => {
    if (selectedIds.length < 2) {
      setError("Please select at least 2 datasets to compare.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/analysis/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis_ids: selectedIds }),
      });
      if (res.ok) {
        const data = await res.json();
        setComparisonResult(data);
      } else {
        const err = await res.json();
        setError(err.detail || "Comparison failed.");
      }
    } catch (e) {
      setError("Network error connecting to comparative benchmark API.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const statusColor = (s: string) =>
    s === "Healthy" ? "#22c55e" : s === "Warning" ? "#f59e0b" : "#ef4444";

  return (
    <div
      className="theme-modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(3, 7, 18, 0.85)",
        backdropFilter: "blur(6px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        className="theme-modal-content"
        style={{
          width: "100%",
          maxWidth: "960px",
          maxHeight: "92vh",
          backgroundColor: modalBg,
          border: isLight ? "1px solid rgba(14, 165, 233, 0.35)" : "1px solid rgba(56, 189, 248, 0.35)",
          borderRadius: "14px",
          boxShadow: isLight ? "0 25px 50px -12px rgba(14, 165, 233, 0.2)" : "0 25px 50px -12px rgba(0, 0, 0, 0.8)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 22px",
            borderBottom: isLight ? "1px solid rgba(14, 165, 233, 0.2)" : "1px solid rgba(148, 163, 184, 0.15)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: headerBg,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FaExchangeAlt style={{ color: isLight ? "#0284c7" : "#38bdf8", fontSize: "16px" }} />
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: textColor, margin: 0 }}>
                Multi-Dataset Comparative Benchmark
              </h2>
              <p style={{ fontSize: "11px", color: labelColor, margin: 0 }}>
                Side-by-side vibration telemetry &amp; health index divergence comparison
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: labelColor,
              cursor: "pointer",
              fontSize: "16px",
              padding: "4px",
            }}
          >
            <FaTimes />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Dataset Selector Strip */}
          <div style={{ background: stripBg, padding: "14px", borderRadius: "10px", border: isLight ? "1px solid rgba(14, 165, 233, 0.25)" : "1px solid rgba(148, 163, 184, 0.15)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: textColor }}>
                Select Datasets to Compare (Choose 2 - 4):
              </div>
              <button
                type="button"
                onClick={handleRunComparison}
                disabled={selectedIds.length < 2 || isLoading}
                style={{
                  padding: "6px 16px",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  cursor: selectedIds.length >= 2 ? "pointer" : "not-allowed",
                  border: "none",
                  background: selectedIds.length >= 2 ? "linear-gradient(135deg, #2563eb, #38bdf8)" : "rgba(148, 163, 184, 0.2)",
                  color: "#ffffff",
                  opacity: selectedIds.length >= 2 ? 1 : 0.6,
                }}
              >
                {isLoading ? "Benchmarking..." : `Run Benchmark (${selectedIds.length} Selected)`}
              </button>
            </div>

            {error && (
              <div style={{ color: "#ef4444", fontSize: "11.5px", marginBottom: "8px" }}>{error}</div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "8px" }}>
              {availableRecords.slice(0, 12).map((rec) => {
                const isSelected = selectedIds.includes(rec.analysis_id);
                return (
                  <div
                    key={rec.analysis_id}
                    onClick={() => toggleSelect(rec.analysis_id)}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: isSelected
                        ? (isLight ? "rgba(14, 165, 233, 0.15)" : "rgba(56, 189, 248, 0.15)")
                        : (isLight ? "#ffffff" : "rgba(30, 41, 59, 0.4)"),
                      border: `1px solid ${isSelected ? (isLight ? "#0284c7" : "#38bdf8") : (isLight ? "rgba(14, 165, 233, 0.2)" : "rgba(148, 163, 184, 0.12)")}`,
                      boxShadow: isLight ? "0 1px 4px rgba(0,0,0,0.03)" : "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {isSelected ? <FaCheckSquare style={{ color: isLight ? "#0284c7" : "#38bdf8" }} /> : <FaSquare style={{ color: labelColor }} />}
                    <div style={{ overflow: "hidden" }}>
                      <div style={{ fontSize: "11.5px", fontWeight: 600, color: textColor, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                        {rec.filename}
                      </div>
                      <div style={{ fontSize: "9.5px", color: statusColor(rec.bearings.driveEnd.status) }}>
                        DE: {rec.bearings.driveEnd.status} · {rec.timestamp?.split(" ")[0]}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Results View */}
          {comparisonResult && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: isLight ? "#0284c7" : "#38bdf8", display: "flex", alignItems: "center", gap: "6px" }}>
                <FaChartBar />
                <span>Comparative Telemetry Matrix (Reference Baseline: {comparisonResult.reference_baseline})</span>
              </div>

              {/* Side-by-side Table */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11.5px" }}>
                  <thead>
                    <tr style={{ background: tableHeaderBg, borderBottom: isLight ? "2px solid rgba(14, 165, 233, 0.3)" : "2px solid rgba(56, 189, 248, 0.3)" }}>
                      <th style={{ padding: "10px", textAlign: "left", color: labelColor }}>Dataset Metric</th>
                      {comparisonResult.items.map((item, idx) => (
                        <th key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: textColor }}>
                          <div>{item.filename}</div>
                          <span style={{ fontSize: "9.5px", color: idx === 0 ? (isLight ? "#0284c7" : "#38bdf8") : labelColor }}>
                            {idx === 0 ? "[Ref Baseline]" : item.timestamp?.split(" ")[0]}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* Drive Bearing Condition */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>Operating Status</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: "4px",
                              fontWeight: 700,
                              fontSize: "10.5px",
                              color: statusColor(item.drive_status),
                              background: `${statusColor(item.drive_status)}20`,
                              border: `1px solid ${statusColor(item.drive_status)}40`,
                            }}
                          >
                            {item.drive_status}
                          </span>
                        </td>
                      ))}
                    </tr>

                    {/* Health Index */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>Health Index</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center" }}>
                          <div style={{ fontWeight: 800, fontSize: "13px", color: item.health_index > 75 ? "#22c55e" : item.health_index > 45 ? "#f59e0b" : "#ef4444" }}>
                            {item.health_index.toFixed(1)}%
                          </div>
                        </td>
                      ))}
                    </tr>

                    {/* Estimated RUL Hours */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>Estimated RUL</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: textColor, fontWeight: 700 }}>
                          {item.estimated_rul_hours.toFixed(0)} hrs
                        </td>
                      ))}
                    </tr>

                    {/* ISO 10816 Zone */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>ISO 10816-3 Zone</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: labelColor }}>
                          {item.iso_severity_zone}
                        </td>
                      ))}
                    </tr>

                    {/* RMS Vibration */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>RMS Vibration (g)</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: textColor }}>
                          {item.rms.toFixed(4)}
                        </td>
                      ))}
                    </tr>

                    {/* Kurtosis */}
                    <tr style={{ borderBottom: itemBorder }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>Excess Kurtosis</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: textColor }}>
                          {item.kurtosis.toFixed(3)}
                        </td>
                      ))}
                    </tr>

                    {/* High Freq Energy */}
                    <tr>
                      <td style={{ padding: "10px", fontWeight: 600, color: textColor }}>HF Friction Energy</td>
                      {comparisonResult.items.map((item) => (
                        <td key={item.analysis_id} style={{ padding: "10px", textAlign: "center", color: textColor }}>
                          {(item.high_freq_ratio * 100).toFixed(1)}%
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Delta Comparison Cards */}
              {comparisonResult.deltas_vs_reference.length > 0 && (
                <div>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: textColor, marginBottom: "8px" }}>
                    Divergence vs Reference Baseline ({comparisonResult.reference_baseline}):
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
                    {comparisonResult.deltas_vs_reference.map((delta) => (
                      <div
                        key={delta.target_analysis_id}
                        style={{
                          padding: "12px",
                          borderRadius: "8px",
                          background: cardBg,
                          border: isLight ? "1px solid rgba(14, 165, 233, 0.22)" : "1px solid rgba(148, 163, 184, 0.15)",
                          boxShadow: isLight ? "0 2px 8px rgba(0,0,0,0.04)" : "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                          fontSize: "11px",
                        }}
                      >
                        <div style={{ fontWeight: 700, color: isLight ? "#0284c7" : "#38bdf8" }}>{delta.target_filename}</div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ color: labelColor }}>Health Index Delta:</span>
                          <span style={{ color: delta.health_index_delta < 0 ? "#ef4444" : "#22c55e", fontWeight: 700, display: "flex", alignItems: "center", gap: "3px" }}>
                            {delta.health_index_delta < 0 ? <FaArrowDown /> : delta.health_index_delta > 0 ? <FaArrowUp /> : <FaMinus />}
                            {delta.health_index_delta > 0 ? `+${delta.health_index_delta}%` : `${delta.health_index_delta}%`}
                          </span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ color: labelColor }}>RMS Vibration Change:</span>
                          <span style={{ color: delta.rms_delta_pct > 20 ? "#ef4444" : "#22c55e", fontWeight: 700 }}>
                            {delta.rms_delta_pct > 0 ? `+${delta.rms_delta_pct}%` : `${delta.rms_delta_pct}%`}
                          </span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ color: labelColor }}>RUL Hours Delta:</span>
                          <span style={{ color: delta.rul_hours_delta < 0 ? "#ef4444" : "#22c55e", fontWeight: 700 }}>
                            {delta.rul_hours_delta > 0 ? `+${delta.rul_hours_delta}h` : `${delta.rul_hours_delta}h`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
