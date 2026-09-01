import { useState, useEffect } from "react";
import {
  FaUsers,
  FaUserPlus,
  FaSearch,
  FaCheckCircle,
  FaSyncAlt,
  FaTimes,
} from "react-icons/fa";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import "../styles/dashboard.css";
import "../styles/upload.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

interface UserRecord {
  id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login?: string | null;
}

const Users = () => {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("engineer");
  const [modalError, setModalError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successBanner, setSuccessBanner] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");

    if (!newEmail || !newName || !newPassword) {
      setModalError("All fields are required.");
      return;
    }
    if (newPassword.length < 6) {
      setModalError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail.trim(),
          full_name: newName.trim(),
          password: newPassword,
          role: newRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.detail || "Failed to create user.");
        return;
      }

      setIsModalOpen(false);
      setNewEmail("");
      setNewName("");
      setNewPassword("");
      setSuccessBanner(`User "${newName}" registered successfully in MS SQL Server.`);
      setTimeout(() => setSuccessBanner(""), 4000);
      fetchUsers();
    } catch (err) {
      setModalError("Server connection error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === "ALL" || u.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="dashboard-main">
        <Navbar />

        <div className="dashboard-content">
          {/* Header Section */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <div>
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
                <FaUsers style={{ color: "#7c3aed" }} />
                User &amp; Role Management
              </h1>
              <p style={{ opacity: 0.75, fontSize: "14px", marginTop: "4px", margin: 0 }}>
                Manage team accounts, access privileges, and security roles stored in MS SQL Server.
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={fetchUsers}
                disabled={isLoading}
                className="upload-button"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "9px 14px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <FaSyncAlt className={isLoading ? "animate-spin" : ""} />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="upload-button"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "9px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <FaUserPlus />
                Add Team Member
              </button>
            </div>
          </div>

          {/* Success Banner */}
          {successBanner && (
            <div
              style={{
                padding: "12px 18px",
                background: "rgba(34, 197, 94, 0.12)",
                border: "1px solid rgba(34, 197, 94, 0.3)",
                borderRadius: "8px",
                color: "#22c55e",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              <FaCheckCircle />
              {successBanner}
            </div>
          )}

          {/* Filter & Search Bar */}
          <div
            className="dashboard-panel"
            style={{
              padding: "14px 18px",
              marginBottom: "20px",
              display: "flex",
              flexWrap: "wrap",
              gap: "14px",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {/* Search Input */}
            <div className="filter-search-box" style={{ flex: 1, minWidth: "260px" }}>
              <FaSearch
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="filter-search-input"
                style={{ width: "100%" }}
              />
            </div>

            {/* Role Filter */}
            <div style={{ display: "flex", gap: "8px" }}>
              {["ALL", "admin", "engineer", "operator"].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    cursor: "pointer",
                    border: "1px solid",
                    borderColor: roleFilter === role ? "#7c3aed" : "rgba(148, 163, 184, 0.2)",
                    background: roleFilter === role ? "rgba(124, 58, 237, 0.12)" : "rgba(148, 163, 184, 0.08)",
                    color: roleFilter === role ? "#7c3aed" : "inherit",
                    fontWeight: 600,
                    textTransform: "capitalize",
                  }}
                >
                  {role === "ALL" ? `All Roles (${users.length})` : role}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table */}
          <div className="dashboard-panel" style={{ padding: 0, overflow: "hidden" }}>
            <div className="analytics-table-container">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th style={{ padding: "14px 16px" }}>User</th>
                    <th style={{ padding: "14px 16px" }}>Email</th>
                    <th style={{ padding: "14px 16px" }}>Role</th>
                    <th style={{ padding: "14px 16px" }}>Status</th>
                    <th style={{ padding: "14px 16px" }}>Created At</th>
                    <th style={{ padding: "14px 16px" }}>Last Login</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "40px 16px", textAlign: "center", color: "#64748b" }}>
                        <FaUsers size={32} style={{ margin: "0 auto 12px", opacity: 0.4 }} />
                        <div style={{ fontSize: "15px", fontWeight: 600 }}>No users found</div>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div
                              style={{
                                width: "32px",
                                height: "32px",
                                borderRadius: "50%",
                                background: u.role === "admin" ? "linear-gradient(135deg, #ec4899, #8b5cf6)" : "linear-gradient(135deg, #7c3aed, #3b82f6)",
                                display: "flex",
                                alignItems: "center",
                                justifySelf: "center",
                                justifyContent: "center",
                                color: "#ffffff",
                                fontWeight: 700,
                                fontSize: "13px",
                              }}
                            >
                              {u.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                          </div>
                        </td>

                        <td style={{ padding: "14px 16px", opacity: 0.9 }}>{u.email}</td>

                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              padding: "4px 9px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              background: u.role === "admin" ? "rgba(236, 72, 153, 0.12)" : "rgba(124, 58, 237, 0.12)",
                              color: u.role === "admin" ? "#ec4899" : "#7c3aed",
                              border: `1px solid ${u.role === "admin" ? "rgba(236, 72, 153, 0.3)" : "rgba(124, 58, 237, 0.3)"}`,
                            }}
                          >
                            {u.role}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#22c55e", fontSize: "12px", fontWeight: 600 }}>
                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#22c55e" }} />
                            Active
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px", opacity: 0.75, fontSize: "12px" }}>
                          {u.created_at || "—"}
                        </td>

                        <td style={{ padding: "14px 16px", opacity: 0.75, fontSize: "12px" }}>
                          {u.last_login || "Never"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add User Modal */}
          {isModalOpen && (
            <div className="theme-modal-backdrop">
              <div className="theme-modal-content">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <h3 className="theme-modal-title" style={{ fontSize: "18px", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                    <FaUserPlus color="#7c3aed" /> Add Team Member
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: "16px" }}
                  >
                    <FaTimes />
                  </button>
                </div>

                {modalError && (
                  <div
                    style={{
                      padding: "10px 14px",
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      borderRadius: "6px",
                      color: "#ef4444",
                      fontSize: "12px",
                      marginBottom: "16px",
                      fontWeight: 600,
                    }}
                  >
                    {modalError}
                  </div>
                )}

                <form onSubmit={handleCreateUser} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div>
                    <label style={{ fontSize: "12px", opacity: 0.8, display: "block", marginBottom: "6px", fontWeight: 600 }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Jane Doe"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", opacity: 0.8, display: "block", marginBottom: "6px", fontWeight: 600 }}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="jane.doe@company.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", opacity: 0.8, display: "block", marginBottom: "6px", fontWeight: 600 }}>
                      Password (min 6 characters)
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", opacity: 0.8, display: "block", marginBottom: "6px", fontWeight: 600 }}>
                      System Role
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    >
                      <option value="engineer">Engineer (Diagnostic &amp; Model Access)</option>
                      <option value="operator">Operator (Monitoring Only)</option>
                      <option value="admin">Administrator (Full Access)</option>
                    </select>
                  </div>

                  <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      style={{
                        flex: 1,
                        padding: "9px",
                        background: "rgba(148, 163, 184, 0.12)",
                        border: "1px solid rgba(148, 163, 184, 0.2)",
                        borderRadius: "6px",
                        color: "inherit",
                        fontSize: "13px",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="upload-button"
                      style={{
                        flex: 1,
                        padding: "9px",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {isSubmitting ? "Creating..." : "Save to Database"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Users;