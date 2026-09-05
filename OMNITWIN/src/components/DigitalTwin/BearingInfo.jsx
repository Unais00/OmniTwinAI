import { useTheme } from "../../context/ThemeContext";

export default function BearingInfo({
  name,
  status = "Healthy",
  faultType = "No fault detected",
  confidence = 0,
  features,
  healthIndex,
}) {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const textColor = isLight ? "#0f172a" : "#f8fafc";
  const subTextColor = isLight ? "#334155" : "#94a3b8";
  const mutedColor = isLight ? "#64748b" : "#64748b";
  const subBg = isLight ? "#f1f5f9" : "rgba(30, 41, 59, 0.5)";
  const dividerBorder = isLight ? "1px solid rgba(14, 165, 233, 0.18)" : "1px solid rgba(148, 163, 184, 0.1)";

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
        padding: "16px",
        borderRadius: "12px",
        background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
        border: isLight ? `1px solid rgba(14, 165, 233, 0.28)` : `1px solid ${statusColor}44`,
        boxShadow: isLight
          ? "0 4px 18px rgba(14, 165, 233, 0.08)"
          : `0 8px 24px rgba(0, 0, 0, 0.3), 0 0 16px ${statusColor}10`,
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        height: "100%",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 700, letterSpacing: "0.2px", color: textColor }}>
          {name}
        </h3>
        <span
          style={{
            padding: "3px 8px",
            borderRadius: "6px",
            fontSize: "10.5px",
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

      <div>
        <span style={{ textTransform: "uppercase", fontSize: "9.5px", fontWeight: 700, color: mutedColor }}>
          Diagnosed Condition:
        </span>
        <div style={{ fontWeight: 600, fontSize: "12.5px", color: textColor, marginTop: "2px" }}>
          {faultType}
        </div>
      </div>

      {healthIndex !== undefined && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10.5px", color: subTextColor, marginBottom: "3px" }}>
            <span>Health Index:</span>
            <strong style={{ color: statusColor }}>{healthIndex.toFixed(1)}%</strong>
          </div>
          <div style={{ width: "100%", height: "5px", background: isLight ? "#e2e8f0" : "rgba(30, 41, 59, 0.8)", borderRadius: "3px", overflow: "hidden" }}>
            <div
              style={{
                width: `${Math.max(4, Math.min(100, healthIndex))}%`,
                height: "100%",
                background: statusColor,
                borderRadius: "3px",
              }}
            />
          </div>
        </div>
      )}

      {features && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", paddingTop: "8px", borderTop: dividerBorder }}>
          <div style={{ padding: "6px 8px", background: subBg, borderRadius: "6px", border: isLight ? "1px solid rgba(14, 165, 233, 0.15)" : "none" }}>
            <div style={{ fontSize: "9px", color: mutedColor, fontWeight: 700 }}>RMS VIBRATION</div>
            <div style={{ fontSize: "11.5px", fontWeight: 700, color: textColor }}>{features.rms?.toFixed(4) || "0.0720"} g</div>
          </div>
          <div style={{ padding: "6px 8px", background: subBg, borderRadius: "6px", border: isLight ? "1px solid rgba(14, 165, 233, 0.15)" : "none" }}>
            <div style={{ fontSize: "9px", color: mutedColor, fontWeight: 700 }}>KURTOSIS</div>
            <div style={{ fontSize: "11.5px", fontWeight: 700, color: textColor }}>{features.kurtosis?.toFixed(2) || "2.90"}</div>
          </div>
        </div>
      )}

      <div style={{ fontSize: "11.5px", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: "8px", borderTop: dividerBorder }}>
        <span style={{ fontSize: "10.5px", fontWeight: 600, color: subTextColor }}>Diagnostic Confidence:</span>
        <strong style={{ fontSize: "13px", fontWeight: 700, color: statusColor }}>{confidence}%</strong>
      </div>
    </div>
  );
}