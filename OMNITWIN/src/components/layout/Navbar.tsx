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
} from "react-icons/fa";
import { useTheme } from "../../context/ThemeContext";

interface UserProfile {
  id?: number;
  email?: string;
  full_name?: string;
  role?: string;
}

const Navbar = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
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

        {/* Notifications */}
        <button
          type="button"
          className="header-icon notification-button"
          onClick={() => navigate("/anomalies")}
          title="View recent anomalies"
        >
          <FaBell size={13} />
          <span className="notification-dot" />
        </button>

        {/* Divider */}
        <div className="header-divider" />

        {/* User Dropdown */}
        <div style={{ position: "relative" }} ref={dropdownRef}>
          <div
            className="user-info"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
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
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 8px)",
                width: "210px",
                background: "#0f172a",
                border: "1px solid rgba(148, 163, 184, 0.2)",
                borderRadius: "10px",
                padding: "6px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
                zIndex: 100,
                display: "flex",
                flexDirection: "column",
                gap: "2px",
              }}
            >
              <div
                style={{
                  padding: "8px 12px",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
                  marginBottom: "4px",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 600, color: "#f8fafc" }}>
                  {user?.full_name}
                </div>
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>{user?.email || "admin@omnitwin.ai"}</div>
              </div>

              <Link
                to="/settings"
                onClick={() => setIsDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  color: "#cbd5e1",
                  fontSize: "12px",
                  textDecoration: "none",
                  borderRadius: "6px",
                }}
                className="hover:bg-slate-800"
              >
                <FaCog size={12} color="#38bdf8" />
                Settings & Database
              </Link>

              <Link
                to="/users"
                onClick={() => setIsDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  color: "#cbd5e1",
                  fontSize: "12px",
                  textDecoration: "none",
                  borderRadius: "6px",
                }}
                className="hover:bg-slate-800"
              >
                <FaUsers size={12} color="#a855f7" />
                User Management
              </Link>

              <Link
                to="/help"
                onClick={() => setIsDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  color: "#cbd5e1",
                  fontSize: "12px",
                  textDecoration: "none",
                  borderRadius: "6px",
                }}
                className="hover:bg-slate-800"
              >
                <FaQuestionCircle size={12} color="#22c55e" />
                Help & Formulas
              </Link>

              <div style={{ borderTop: "1px solid rgba(148, 163, 184, 0.1)", margin: "4px 0" }} />

              <button
                onClick={handleLogout}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  color: "#ef4444",
                  fontSize: "12px",
                  background: "transparent",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  textAlign: "left",
                  width: "100%",
                }}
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