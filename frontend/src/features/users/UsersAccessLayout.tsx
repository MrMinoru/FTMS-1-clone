import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Users, ShieldCheck, History } from "lucide-react";

export default function UsersAccessLayout({ children }: { children: ReactNode }) {
  return (
    <main className="users-access-layout">
      {/* Sticky Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Users />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Administration / Users &amp; Access</p>
              <h1 className="page-banner__title">Users Roles &amp; Audit Logs</h1>
            </div>
          </header>
        </div>
      </div>

      {/* Unified Segmented Navigation Tabs */}
      <nav className="nav nav-tabs users-access-tabs" aria-label="Users Roles and Audit Logs">
        <NavLink to="/users" exact className="nav-link" activeClassName="active">
          <Users size={16} className="tab-icon" aria-hidden="true" />
          Staff Users
        </NavLink>
        <NavLink to="/users/roles-permissions" exact className="nav-link" activeClassName="active">
          <ShieldCheck size={16} className="tab-icon" aria-hidden="true" />
          Roles &amp; Permissions
        </NavLink>
        <NavLink to="/users/audit-logs" exact className="nav-link" activeClassName="active">
          <History size={16} className="tab-icon" aria-hidden="true" />
          Audit Logs
        </NavLink>
      </nav>

      <div className="users-access-content">{children}</div>
    </main>
  );
}
