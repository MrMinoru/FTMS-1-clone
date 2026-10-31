import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  AlertCircle,
  Ban,
  Bot,
  CheckCircle2,
  Clock,
  Gauge,
  HelpCircle,
  Link2,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from "lucide-react";

export type SettingsStatusValue =
  | "Available"
  | "Configured"
  | "Disabled"
  | "Blocked"
  | "Planned"
  | "Not configured"
  | "Status unavailable";

export function SettingsStatus({ value }: { value: SettingsStatusValue }) {
  const getIcon = () => {
    switch (value) {
      case "Available":
      case "Configured":
        return <CheckCircle2 size={12} className="settings-status-icon" aria-hidden="true" />;
      case "Planned":
        return <Clock size={12} className="settings-status-icon" aria-hidden="true" />;
      case "Not configured":
        return <AlertCircle size={12} className="settings-status-icon" aria-hidden="true" />;
      case "Status unavailable":
        return <HelpCircle size={12} className="settings-status-icon" aria-hidden="true" />;
      case "Disabled":
        return <Ban size={12} className="settings-status-icon" aria-hidden="true" />;
      case "Blocked":
        return <ShieldAlert size={12} className="settings-status-icon" aria-hidden="true" />;
      default:
        return null;
    }
  };

  return (
    <span
      className={`settings-status settings-status--${value
        .toLowerCase()
        .replaceAll(" ", "-")}`}
    >
      <span className="settings-status-dot" aria-hidden="true" />
      {getIcon()}
      <span>{value}</span>
    </span>
  );
}

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <main className="settings-page">
      {/* Sticky Top Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Sliders size={22} />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Administration / System Settings</p>
              <h1 className="page-banner__title">System Rules &amp; Configuration</h1>
            </div>
          </header>
        </div>
      </div>

      {/* Unified Horizontal Segmented Navigation Tabs */}
      <nav className="nav nav-tabs settings-tabs" aria-label="System Rules and Settings">
        <NavLink exact to="/settings" className="nav-link" activeClassName="active" aria-label="Overview">
          <Gauge aria-hidden="true" size={16} />
          <span>Overview</span>
        </NavLink>
        <NavLink exact to="/settings/security" className="nav-link" activeClassName="active" aria-label="Security">
          <ShieldCheck aria-hidden="true" size={16} />
          <span>Security</span>
        </NavLink>
        <NavLink
          exact
          to="/settings/operational-rules"
          className="nav-link"
          activeClassName="active"
          aria-label="Operational Rules"
        >
          <Settings2 aria-hidden="true" size={16} />
          <span>Operational Rules</span>
        </NavLink>
        <NavLink
          exact
          to="/settings/integrations"
          className="nav-link"
          activeClassName="active"
          aria-label="Integrations"
        >
          <Link2 aria-hidden="true" size={16} />
          <span>Integrations</span>
        </NavLink>
        <NavLink
          exact
          to="/settings/ai-models"
          className="nav-link"
          activeClassName="active"
          aria-label="AI / ML Models"
        >
          <Bot aria-hidden="true" size={16} />
          <span>AI / ML Models</span>
        </NavLink>
      </nav>

      <div className="settings-content">{children}</div>
    </main>
  );
}
