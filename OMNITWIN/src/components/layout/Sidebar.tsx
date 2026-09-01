import { useState } from "react";
import {
  FaChartLine,
  FaCube,
  FaDatabase,
  FaFileAlt,
  FaCog,
  FaQuestionCircle,
  FaHeartbeat,
  FaChevronLeft,
  FaUsers,
} from "react-icons/fa";

import { NavLink } from "react-router-dom";

const COLLAPSED_KEY = "omnitwin_sidebar_collapsed";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(COLLAPSED_KEY, String(next)); } catch {}
      return next;
    });
  };

  const mainNavigation = [
    { name: "Dashboard",         path: "/dashboard",    icon: <FaChartLine /> },
    { name: "Machine Analysis",  path: "/analysis",     icon: <FaHeartbeat /> },
    { name: "Digital Twin",      path: "/digital-twin", icon: <FaCube /> },
    { name: "Dataset Upload",    path: "/upload",       icon: <FaDatabase /> },
  ];

  const insightNavigation = [
    { name: "Reports & Docs",    path: "/reports",   icon: <FaFileAlt /> },
    { name: "Anomaly Analytics", path: "/anomalies", icon: <FaChartLine /> },
  ];

  const systemNavigation = [
    { name: "Users",          path: "/users",    icon: <FaUsers /> },
    { name: "Settings",       path: "/settings", icon: <FaCog /> },
    { name: "Help & Support", path: "/help",     icon: <FaQuestionCircle /> },
  ];

  return (
    <aside className={`dashboard-sidebar${collapsed ? " sidebar--collapsed" : ""}`}>

      {/* BRAND */}
      <div className="brand">

        <div className="brand-mark">OT</div>

        <div className="brand-text">
          <div className="brand-name">OmniTwin AI</div>
          <div className="brand-subtitle">Industrial Intelligence</div>
        </div>

        <button
          type="button"
          className="sidebar-toggle"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={toggleCollapsed}
        >
          <FaChevronLeft size={10} />
        </button>

      </div>


      {/* NAVIGATION */}
      <div className="sidebar-navigation">
        <NavigationSection title="Main"     items={mainNavigation}    collapsed={collapsed} />
        <NavigationSection title="Insights" items={insightNavigation} collapsed={collapsed} />
        <NavigationSection title="System"   items={systemNavigation}  collapsed={collapsed} />
      </div>


      {/* SYSTEM STATUS */}
      <div className="sidebar-status">
        <div className="sidebar-status-indicator"><span /></div>
        <div>
          <div className="sidebar-status-title">System Online</div>
          <div className="sidebar-status-subtitle">All services operational</div>
        </div>
      </div>

    </aside>
  );
};


/* =========================================================
   Navigation Section
   ========================================================= */

interface NavigationItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

interface NavigationSectionProps {
  title: string;
  items: NavigationItem[];
  collapsed: boolean;
}

const NavigationSection = ({ title, items, collapsed }: NavigationSectionProps) => {
  return (
    <div className="navigation-section">

      <div className="navigation-label">{title}</div>

      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          data-label={item.name}
          className={({ isActive }) => `navigation-item ${isActive ? "active" : ""}`}
          title={collapsed ? item.name : undefined}
        >
          <span className="navigation-icon">{item.icon}</span>
          <span className="navigation-text">{item.name}</span>
        </NavLink>
      ))}

    </div>
  );
};

export default Sidebar;