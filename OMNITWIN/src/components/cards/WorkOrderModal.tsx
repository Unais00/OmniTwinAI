import React, { useState, useEffect } from "react";
import { FaTools, FaPlus, FaCheckCircle, FaTimes, FaUserCheck, FaBoxOpen } from "react-icons/fa";
import { useTheme } from "../../context/ThemeContext";

export type WorkOrder = {
  work_order_id: string;
  analysis_id?: string;
  title: string;
  description: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "ROUTINE";
  status: "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  assigned_technician: string;
  recommended_parts: string;
  target_component: string;
  due_date?: string;
  created_at?: string;
  updated_at?: string;
};

type WorkOrderModalProps = {
  isOpen: boolean;
  onClose: () => void;
  defaultAnalysisId?: string;
  defaultTitle?: string;
  defaultPriority?: "CRITICAL" | "HIGH" | "MEDIUM" | "ROUTINE";
  defaultComponent?: string;
};

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const WorkOrderModal: React.FC<WorkOrderModalProps> = ({
  isOpen,
  onClose,
  defaultAnalysisId,
  defaultTitle = "Bearing Maintenance Dispatch",
  defaultPriority = "MEDIUM",
  defaultComponent = "Drive End Bearing Assembly",
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const textColor = isLight ? "#0f172a" : "#f8fafc";
  const subTextColor = isLight ? "#334155" : "#cbd5e1";
  const labelColor = isLight ? "#475569" : "#94a3b8";
  const modalBg = isLight ? "#ffffff" : "#0b1329";
  const headerBg = isLight ? "rgba(240, 249, 255, 0.95)" : "rgba(15, 23, 42, 0.8)";
  const cardBg = isLight ? "#ffffff" : "rgba(15, 23, 42, 0.75)";
  const inputBg = isLight ? "#ffffff" : "rgba(15, 23, 42, 0.7)";
  const inputBorder = isLight ? "1px solid rgba(14, 165, 233, 0.3)" : "1px solid rgba(148, 163, 184, 0.2)";
  const tabBg = isLight ? "rgba(240, 249, 255, 0.7)" : "rgba(15, 23, 42, 0.5)";
  const tabBorder = isLight ? "1px solid rgba(14, 165, 233, 0.18)" : "1px solid rgba(148, 163, 184, 0.12)";

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [activeTab, setActiveTab] = useState<"list" | "create">("list");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  // Form State
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "ROUTINE">(defaultPriority);
  const [technician, setTechnician] = useState("Lead Reliability Engineer");
  const [parts, setParts] = useState("SKF 6205-2RS Bearing, Mobil Polyrex EM Grease");
  const [targetComponent, setTargetComponent] = useState(defaultComponent);
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    if (isOpen) {
      fetchWorkOrders();
      setTitle(defaultTitle);
      setPriority(defaultPriority);
      setTargetComponent(defaultComponent);
      setSuccessMsg("");
    }
  }, [isOpen, defaultTitle, defaultPriority, defaultComponent]);

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/work-orders`);
      if (res.ok) {
        const data = await res.json();
        setWorkOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch work orders:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/work-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          priority,
          assigned_technician: technician,
          recommended_parts: parts,
          target_component: targetComponent,
          analysis_id: defaultAnalysisId,
          due_date: dueDate,
        }),
      });

      if (res.ok) {
        setSuccessMsg("Work Order dispatched successfully!");
        fetchWorkOrders();
        setTimeout(() => {
          setActiveTab("list");
          setSuccessMsg("");
        }, 1200);
      }
    } catch (err) {
      console.error("Create work order failed:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (woId: string, newStatus: string) => {
    try {
      const res = await fetch(`${API_URL}/api/work-orders/${woId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchWorkOrders();
      }
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  if (!isOpen) return null;

  const priorityColor = (p: string) =>
    p === "CRITICAL" ? "#ef4444" : p === "HIGH" ? "#f59e0b" : p === "MEDIUM" ? "#38bdf8" : "#22c55e";

  const statusColor = (s: string) =>
    s === "COMPLETED" ? "#22c55e" : s === "IN_PROGRESS" ? "#38bdf8" : s === "CANCELLED" ? "#64748b" : "#f59e0b";

  return (
    <div
      className="theme-modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(3, 7, 18, 0.82)",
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
          maxWidth: "720px",
          maxHeight: "90vh",
          backgroundColor: modalBg,
          border: isLight ? "1px solid rgba(14, 165, 233, 0.3)" : "1px solid rgba(56, 189, 248, 0.3)",
          borderRadius: "14px",
          boxShadow: isLight
            ? "0 25px 50px -12px rgba(14, 165, 233, 0.2)"
            : "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: isLight ? "1px solid rgba(14, 165, 233, 0.2)" : "1px solid rgba(148, 163, 184, 0.15)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: headerBg,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FaTools style={{ color: isLight ? "#0284c7" : "#38bdf8", fontSize: "16px" }} />
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: textColor, margin: 0 }}>
                Maintenance Work Order Dispatch
              </h2>
              <p style={{ fontSize: "11px", color: labelColor, margin: 0 }}>
                Automated predictive maintenance task dispatch &amp; tracking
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

        {/* Tab switcher */}
        <div style={{ display: "flex", borderBottom: tabBorder, background: tabBg }}>
          <button
            type="button"
            onClick={() => setActiveTab("list")}
            style={{
              flex: 1,
              padding: "10px",
              fontSize: "12px",
              fontWeight: activeTab === "list" ? 700 : 600,
              cursor: "pointer",
              border: "none",
              borderBottom: activeTab === "list" ? (isLight ? "2px solid #0284c7" : "2px solid #38bdf8") : "2px solid transparent",
              background: "none",
              color: activeTab === "list" ? (isLight ? "#0284c7" : "#38bdf8") : labelColor,
            }}
          >
            Active Work Orders ({workOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            style={{
              flex: 1,
              padding: "10px",
              fontSize: "12px",
              fontWeight: activeTab === "create" ? 700 : 600,
              cursor: "pointer",
              border: "none",
              borderBottom: activeTab === "create" ? (isLight ? "2px solid #0284c7" : "2px solid #38bdf8") : "2px solid transparent",
              background: "none",
              color: activeTab === "create" ? (isLight ? "#0284c7" : "#38bdf8") : labelColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <FaPlus size={10} />
            <span>Create New Work Order</span>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px" }}>
          {activeTab === "list" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {isLoading ? (
                <div style={{ textAlign: "center", padding: "30px", color: labelColor, fontSize: "12px" }}>
                  Loading work orders...
                </div>
              ) : workOrders.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px", color: labelColor, fontSize: "12px" }}>
                  No work orders dispatched yet. Click "Create New Work Order" to dispatch maintenance.
                </div>
              ) : (
                workOrders.map((wo) => (
                  <div
                    key={wo.work_order_id}
                    style={{
                      padding: "14px",
                      borderRadius: "10px",
                      background: cardBg,
                      border: isLight ? `1px solid rgba(14, 165, 233, 0.2)` : `1px solid ${priorityColor(wo.priority)}30`,
                      boxShadow: isLight ? "0 2px 8px rgba(0,0,0,0.04)" : "none",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: "4px",
                              fontSize: "10px",
                              fontWeight: 800,
                              color: priorityColor(wo.priority),
                              background: `${priorityColor(wo.priority)}18`,
                              border: `1px solid ${priorityColor(wo.priority)}40`,
                            }}
                          >
                            {wo.priority}
                          </span>
                          <strong style={{ fontSize: "13px", color: textColor }}>{wo.title}</strong>
                        </div>
                        <span style={{ fontSize: "10px", color: labelColor, marginTop: "2px", display: "inline-block" }}>
                          ID: {wo.work_order_id} · Component: {wo.target_component}
                        </span>
                      </div>

                      {/* Status Selector */}
                      <select
                        value={wo.status}
                        onChange={(e) => handleStatusUpdate(wo.work_order_id, e.target.value)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.9)",
                          border: `1px solid ${statusColor(wo.status)}`,
                          color: statusColor(wo.status),
                          outline: "none",
                          cursor: "pointer",
                        }}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>

                    {wo.description && (
                      <p style={{ fontSize: "11.5px", color: subTextColor, margin: 0, lineHeight: "1.5" }}>
                        {wo.description}
                      </p>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10.5px", color: labelColor, paddingTop: "6px", borderTop: isLight ? "1px solid rgba(14, 165, 233, 0.15)" : "1px solid rgba(148, 163, 184, 0.1)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <FaUserCheck style={{ color: isLight ? "#0284c7" : "#38bdf8" }} />
                        <span>Assigned: <strong style={{ color: textColor }}>{wo.assigned_technician}</strong></span>
                      </div>
                      {wo.recommended_parts && (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <FaBoxOpen style={{ color: "#f59e0b" }} />
                          <span>Parts: <strong style={{ color: textColor }}>{wo.recommended_parts}</strong></span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <form onSubmit={handleCreateWorkOrder} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {successMsg && (
                <div style={{ padding: "10px", borderRadius: "8px", background: "rgba(34, 197, 94, 0.15)", border: "1px solid #22c55e", color: "#22c55e", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <FaCheckCircle />
                  <span>{successMsg}</span>
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                  Work Order Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    background: inputBg,
                    border: inputBorder,
                    color: textColor,
                    fontSize: "12px",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                    Priority Level
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "ROUTINE")}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: inputBg,
                      border: inputBorder,
                      color: priorityColor(priority),
                      fontSize: "12px",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  >
                    <option value="CRITICAL">CRITICAL (Overhaul in 24h)</option>
                    <option value="HIGH">HIGH (Action in 48-72h)</option>
                    <option value="MEDIUM">MEDIUM (Next Scheduled Outage)</option>
                    <option value="ROUTINE">ROUTINE (Standard Inspection)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                    Assigned Technician
                  </label>
                  <input
                    type="text"
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: inputBg,
                      border: inputBorder,
                      color: textColor,
                      fontSize: "12px",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                    Target Component / Rig
                  </label>
                  <input
                    type="text"
                    value={targetComponent}
                    onChange={(e) => setTargetComponent(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: inputBg,
                      border: inputBorder,
                      color: textColor,
                      fontSize: "12px",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background: inputBg,
                      border: inputBorder,
                      color: textColor,
                      fontSize: "12px",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                  Recommended Parts &amp; Lubricant Specs
                </label>
                <input
                  type="text"
                  value={parts}
                  onChange={(e) => setParts(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    background: inputBg,
                    border: inputBorder,
                    color: textColor,
                    fontSize: "12px",
                    outline: "none",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: labelColor, marginBottom: "4px" }}>
                  Prescriptive Action Instructions
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter detailed maintenance steps and inspection checkpoints..."
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    background: inputBg,
                    border: inputBorder,
                    color: textColor,
                    fontSize: "12px",
                    outline: "none",
                    resize: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("list")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    background: isLight ? "#f1f5f9" : "rgba(30, 41, 59, 0.6)",
                    border: isLight ? "1px solid rgba(14, 165, 233, 0.25)" : "1px solid rgba(148, 163, 184, 0.2)",
                    color: subTextColor,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: "8px 20px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: "linear-gradient(135deg, #2563eb, #38bdf8)",
                    color: "#ffffff",
                    boxShadow: "0 2px 10px rgba(37, 99, 235, 0.4)",
                  }}
                >
                  {isSubmitting ? "Dispatching..." : "Dispatch Work Order"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
