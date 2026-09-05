import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaBell,
  FaSearch,
  FaChevronDown,
  FaCog,
  FaUsers,
  FaSignOutAlt,
  FaQuestionCircle,
  FaSun,
  FaMoon,
  FaExclamationTriangle,
  FaInfoCircle,
  FaArrowRight,
} from "react-icons/fa";
import { useTheme } from "../../context/ThemeContext";
import { useAnalysis } from "../../context/AnalysisContext";
import { useLiveStream } from "../../context/LiveStreamContext";

interface UserProfile {
  id?: number;
  email?: string;
  full_name?: string;
  role?: string;
}

const Navbar = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { latestAnalysis } = useAnalysis();
  const { isLiveMode, latestPacket } = useLiveStream();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("omnitwin_read_notifications") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("omnitwin_user");
      if (stored) {
        setUser(JSON.parse(stored));
      } else {
        setUser({
          full_name: "Administrator",
          role: "admin",
          email: "admin@omnitwin.ai",
        });
      }
    } catch {
      setUser({ full_name: "Administrator", role: "admin" });
    }
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("omnitwin_user");
      localStorage.removeItem("omnitwin_token");
    } catch {}
    navigate("/login");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/anomalies`);
    }
  };

  // Assemble dynamic notifications from telemetry and analysis
  const notifications = [
    ...(isLiveMode && latestPacket?.bearings?.driveEnd?.status === "Fault"
      ? [
          {
            id: "live-de-fault",
            type: "critical" as const,
            title: "Live Stream: Drive End Fault",
            desc: `Critical vibration detected (${latestPacket.rpm} RPM · ${latestPacket.effective_scenario.toUpperCase()}).`,
            time: "Just now",
            path: "/dashboard",
          },
        ]
      : []),
    ...(isLiveMode && latestPacket?.bearings?.fanEnd?.status === "Fault"
      ? [
          {
            id: "live-fe-fault",
            type: "critical" as const,
            title: "Live Stream: Fan End Fault",
            desc: `Critical fault detected on Fan End bearing.`,
            time: "Just now",
            path: "/dashboard",
          },
        ]
      : []),
    ...(latestAnalysis?.bearings?.driveEnd?.status === "Fault"
      ? [
          {
            id: `analysis-${latestAnalysis.analysis_id || "de"}`,
            type: "critical" as const,
            title: `Critical Fault: ${latestAnalysis.bearings.driveEnd.faultType}`,
            desc: `Dataset ${latestAnalysis.filename} indicates structural damage (${latestAnalysis.bearings.driveEnd.confidence}% confidence).`,
            time: "Recent Analysis",
            path: "/analysis",
          },
        ]
      : []),
    ...(latestAnalysis?.bearings?.driveEnd?.status === "Warning"
      ? [
          {
            id: `analysis-warn-${latestAnalysis.analysis_id || "de"}`,
            type: "warning" as const,
            title: `Incipient Wear: ${latestAnalysis.bearings.driveEnd.faultType}`,
            desc: `Elevated vibration baseline detected in ${latestAnalysis.filename}.`,
            time: "Recent Analysis",
            path: "/analysis",
          },
        ]
      : []),
    {
      id: "sys-telemetry",
      type: "info" as const,
      title: "12 kHz High-Speed Telemetry Active",
      desc: "Simulated CWRU sensor feed and real-time FFT pipeline operational.",
      time: "10m ago",
      path: "/digital-twin",
    },
    {
      id: "sys-calibration",
      type: "info" as const,
      title: "ISO 10816 Baseline Calibrated",
      desc: "Mechanical vibration thresholds and isolation forest parameters active.",
      time: "1h ago",
      path: "/settings",
    },
  ];

  const unreadCount = notifications.filter((n) => !readNotificationIds.includes(n.id)).length;

  const markAllRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allIds = notifications.map((n) => n.id);
    setReadNotificationIds(allIds);
    try {
      localStorage.setItem("omnitwin_read_notifications", JSON.stringify(allIds));
    } catch {}
  };

  const handleNotificationClick = (item: { id: string; path: string }) => {
    if (!readNotificationIds.includes(item.id)) {
      const next = [...readNotificationIds, item.id];
      setReadNotificationIds(next);
      try {
        localStorage.setItem("omnitwin_read_notifications", JSON.stringify(next));
      } catch {}
    }
    setIsNotificationOpen(false);
    navigate(item.path);
  };

  const avatarInitial = (user?.full_name || "A").charAt(0).toUpperCase();

  return (
    <header className="dashboard-header">
      {/* LEFT */}
      <div>
        <div className="header-path">Machine Monitoring / Overview</div>
        <div className="header-title">OmniTwin AI</div>
      </div>

      {/* RIGHT */}
      <div className="header-right">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="search-box">
          <FaSearch size={11} />
          <input
            type="text"
            placeholder="Search diagnostics, assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span className="search-shortcut">/</span>
        </form>

        {/* Theme Mode Switcher Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn"
          title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === "dark" ? (
            <>
              <FaSun className="theme-toggle-icon theme-sun" size={13} />
              <span className="theme-toggle-text">Light</span>
            </>
          ) : (
            <>
              <FaMoon className="theme-toggle-icon theme-moon" size={13} />
              <span className="theme-toggle-text">Dark</span>
            </>
          )}
        </button>

        {/* Notifications Bell Dropdown */}
        <div style={{ position: "relative" }} ref={notificationRef}>
          <button
            type="button"
            className="header-icon notification-button"
            onClick={() => {
              setIsNotificationOpen(!isNotificationOpen);
              if (isDropdownOpen) setIsDropdownOpen(false);
            }}
            title="View system alerts and notifications"
            aria-label="Notifications"
          >
            <FaBell size={13} />
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>

          {/* Notification Popover Dropdown */}
          {isNotificationOpen && (
            <div className="notification-dropdown-menu">
              <div className="notification-dropdown-header">
                <div className="notification-dropdown-title">
                  <span>System Notifications</span>
                  {unreadCount > 0 && (
                    <span className="notification-count-badge">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="notification-mark-read"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="notification-dropdown-list">
                {notifications.map((n) => {
                  const isUnread = !readNotificationIds.includes(n.id);
                  const isCrit = n.type === "critical";
                  const isWarn = n.type === "warning";
                  return (
                    <div
                      key={n.id}
                      className={`notification-item ${isUnread ? "unread" : ""}`}
                      onClick={() => handleNotificationClick(n)}
                    >
                      <div
                        className="notification-icon-wrap"
                        style={{
                          background: isCrit
                            ? "rgba(239, 68, 68, 0.15)"
                            : isWarn
                            ? "rgba(245, 158, 11, 0.15)"
                            : "rgba(56, 189, 248, 0.15)",
                          color: isCrit
                            ? "#ef4444"
                            : isWarn
                            ? "#f59e0b"
                            : "#38bdf8",
                        }}
                      >
                        {isCrit ? (
                          <FaExclamationTriangle />
                        ) : isWarn ? (
                          <FaExclamationTriangle />
                        ) : (
                          <FaInfoCircle />
                        )}
                      </div>

                      <div className="notification-content">
                        <div className="notification-item-title">
                          <span>{n.title}</span>
                          <span className="notification-time">{n.time}</span>
                        </div>
                        <p className="notification-desc">{n.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="notification-dropdown-footer">
                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationOpen(false);
                    navigate("/anomalies");
                  }}
                  className="notification-view-all-btn"
                >
                  <span>View All in Anomaly Analytics</span>
                  <FaArrowRight size={10} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="header-divider" />

        {/* User Dropdown */}
        <div style={{ position: "relative" }} ref={dropdownRef}>
          <div
            className="user-info"
            onClick={() => {
              setIsDropdownOpen(!isDropdownOpen);
              if (isNotificationOpen) setIsNotificationOpen(false);
            }}
            style={{ cursor: "pointer", userSelect: "none" }}
          >
            <div className="user-avatar">{avatarInitial}</div>

            <div className="user-details">
              <div className="user-name">{user?.full_name || "Administrator"}</div>
              <div className="user-role" style={{ textTransform: "capitalize" }}>
                {user?.role || "System Operator"}
              </div>
            </div>

            <FaChevronDown
              className="user-chevron"
              size={9}
              style={{
                transform: isDropdownOpen ? "rotate(180deg)" : "rotate(0)",
                transition: "transform 0.2s ease",
              }}
            />
          </div>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="user-dropdown-menu">
              <div className="user-dropdown-header">
                <div className="user-dropdown-header-name">
                  {user?.full_name}
                </div>
                <div className="user-dropdown-header-email">{user?.email || "admin@omnitwin.ai"}</div>
              </div>

              <Link
                to="/settings"
                onClick={() => setIsDropdownOpen(false)}
                className="user-dropdown-link"
              >
                <FaCog size={12} color="#38bdf8" />
                Settings &amp; Database
              </Link>

              <Link
                to="/users"
                onClick={() => setIsDropdownOpen(false)}
                className="user-dropdown-link"
              >
                <FaUsers size={12} color="#a855f7" />
                User Management
              </Link>

              <Link
                to="/help"
                onClick={() => setIsDropdownOpen(false)}
                className="user-dropdown-link"
              >
                <FaQuestionCircle size={12} color="#22c55e" />
                Help &amp; Formulas
              </Link>

              <div className="user-dropdown-divider" />

              <button
                onClick={handleLogout}
                className="user-dropdown-signout"
              >
                <FaSignOutAlt size={12} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;