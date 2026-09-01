export default function BearingInfo({
  name,
  status = "Healthy",
  faultType = "No fault detected",
  confidence = 0,
}) {
  const statusColor =
    status === "Healthy"
      ? "#22c55e"
      : status === "Warning"
      ? "#f59e0b"
      : "#ef4444";

  const statusBg =
    status === "Healthy"
      ? "rgba(34, 197, 94, 0.12)"
      : status === "Warning"
      ? "rgba(245, 158, 11, 0.12)"
      : "rgba(239, 68, 68, 0.12)";

  return (
    <div
      className="bearing-info-card"
      style={{
        border: `1px solid ${statusColor}44`,
        boxShadow: `0 12px 36px rgba(0, 0, 0, 0.3), 0 0 20px ${statusColor}15`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, letterSpacing: "0.2px" }}>
          {name}
        </h3>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 800,
            color: statusColor,
            background: statusBg,
            border: `1px solid ${statusColor}55`,
            letterSpacing: "0.5px",
          }}
        >
          {status.toUpperCase()}
        </span>
      </div>

      <div style={{ fontSize: "11px", marginBottom: "8px" }}>
        <span style={{ textTransform: "uppercase", fontSize: "9.5px", fontWeight: 700, opacity: 0.7 }}>
          Diagnosed Condition:
        </span>
        <div style={{ fontWeight: 600, fontSize: "13px", marginTop: "2px" }}>
          {faultType}
        </div>
      </div>

      <div style={{ fontSize: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(148, 163, 184, 0.15)" }}>
        <span style={{ fontSize: "11px", fontWeight: 600, opacity: 0.8 }}>Diagnostic Confidence:</span>
        <strong style={{ fontSize: "14px", fontWeight: 700, color: statusColor }}>{confidence}%</strong>
      </div>
    </div>
  );
}