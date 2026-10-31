import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  CheckSquare,
  Lock,
  LayoutGrid,
  Info,
  LayoutDashboard,
  Send,
  CalendarClock,
  MapPin,
  Users,
  Award,
  Truck,
  ClipboardCheck,
  AlertTriangle,
  Fuel,
  Wrench,
  BarChart3,
  Cpu,
  Sliders,
  Layers,
  Search,
  X,
  Eye,
  Plus,
  Edit3,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Ban,
  Sparkles,
  UserCheck,
  Navigation,
  Check,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import { ApiError } from "../../services/api";
import type { ManagedRole } from "../users/api";
import UsersAccessLayout from "../users/UsersAccessLayout";
import { getRolePermissions, replaceRolePermissions, type PermissionMatrix } from "./permissionsApi";

const roleLabels: Record<ManagedRole, string> = {
  FLEET_MANAGER: "Fleet Manager",
  DISPATCHER: "Dispatcher",
  FLEET_STAFF: "Fleet Staff",
};

interface RoleMeta {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  badge: string;
  color: string;
}

const ROLE_META: Record<ManagedRole, RoleMeta> = {
  FLEET_MANAGER: {
    title: "Fleet Manager",
    subtitle: "Full operational authority, approvals, dispatch & scheduling",
    icon: ShieldCheck,
    badge: "Operations Leader",
    color: "#8f1d35",
  },
  DISPATCHER: {
    title: "Dispatcher",
    subtitle: "Trip routing, driver assignments & live dispatch monitoring",
    icon: Navigation,
    badge: "Route Coordinator",
    color: "#b45309",
  },
  FLEET_STAFF: {
    title: "Fleet Staff",
    subtitle: "Day-to-day fleet support, inspections & read-only access",
    icon: Users,
    badge: "Field Support",
    color: "#059669",
  },
};

const moduleLabels: Record<string, string> = {
  DASHBOARD: "Dashboard",
  TRANSPORT_REQUESTS: "Transport Requests",
  DISPATCH_BOARD: "Dispatch Board",
  LIVE_MAP: "Live Map",
  DRIVERS: "Drivers",
  DRIVER_SAFETY: "Driver Safety",
  VEHICLES: "Vehicles",
  INSPECTIONS: "Inspections",
  ALERTS_SOS: "Alerts & SOS",
  FUEL_ANALYTICS: "Fleet Fuel Analytics",
  MAINTENANCE: "Maintenance & Predictions",
  REPORTS: "Reports",
  DEVICES: "Devices",
  SYSTEM_SETTINGS: "System Rules & Settings",
  USERS_ACCESS: "Users & Access",
};

interface ModuleMeta {
  label: string;
  icon: LucideIcon;
  category: string;
  tone: string;
}

const MODULE_META: Record<string, ModuleMeta> = {
  DASHBOARD: { label: "Dashboard", icon: LayoutDashboard, category: "Overview", tone: "#1d4ed8" },
  TRANSPORT_REQUESTS: { label: "Transport Requests", icon: Send, category: "Operations", tone: "#b45309" },
  DISPATCH_BOARD: { label: "Dispatch Board", icon: CalendarClock, category: "Operations", tone: "#6d28d9" },
  LIVE_MAP: { label: "Live Map", icon: MapPin, category: "Tracking", tone: "#0284c7" },
  DRIVERS: { label: "Drivers", icon: Users, category: "Fleet Assets", tone: "#059669" },
  DRIVER_SAFETY: { label: "Driver Safety", icon: Award, category: "Fleet Assets", tone: "#d97706" },
  VEHICLES: { label: "Vehicles", icon: Truck, category: "Fleet Assets", tone: "#7c3aed" },
  INSPECTIONS: { label: "Inspections", icon: ClipboardCheck, category: "Maintenance", tone: "#0d9488" },
  ALERTS_SOS: { label: "Alerts & SOS", icon: AlertTriangle, category: "Safety", tone: "#dc2626" },
  FUEL_ANALYTICS: { label: "Fleet Fuel Analytics", icon: Fuel, category: "Analytics", tone: "#0891b2" },
  MAINTENANCE: { label: "Maintenance & Predictions", icon: Wrench, category: "Maintenance", tone: "#ea580c" },
  REPORTS: { label: "Reports", icon: BarChart3, category: "Analytics", tone: "#4338ca" },
  DEVICES: { label: "Devices", icon: Cpu, category: "Hardware", tone: "#475569" },
  SYSTEM_SETTINGS: { label: "System Rules & Settings", icon: Sliders, category: "System", tone: "#4f46e5" },
  USERS_ACCESS: { label: "Users & Access", icon: ShieldCheck, category: "Administration", tone: "#8f1d35" },
};

const keyOf = (module: string, action: string) => `${module}:${action}`;
const actionLabels: Record<string, string> = {
  MANAGE_PRICES: "Manage Fuel Prices",
};
const labelOf = (identifier: string) =>
  actionLabels[identifier] ??
  identifier
    .toLowerCase()
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");

const getModuleMeta = (module: string): ModuleMeta =>
  MODULE_META[module] ?? {
    label: moduleLabels[module] ?? labelOf(module),
    icon: Layers,
    category: "Custom",
    tone: "#64748b",
  };

const getActionIcon = (action: string): LucideIcon => {
  switch (action) {
    case "VIEW":
    case "VIEW_USERS":
      return Eye;
    case "CREATE":
    case "CREATE_USER":
      return Plus;
    case "EDIT":
      return Edit3;
    case "APPROVE":
      return CheckCircle2;
    case "REJECT":
      return XCircle;
    case "REQUEST_MORE_DETAILS":
      return HelpCircle;
    case "PREPARE_DISPATCH":
      return Clock;
    case "CANCEL":
      return Ban;
    case "GENERATE_RECOMMENDATION":
      return Sparkles;
    case "ASSIGN":
      return UserCheck;
    case "DISPATCH":
      return Navigation;
    default:
      return Check;
  }
};

const grantsFor = (matrix: PermissionMatrix, role: ManagedRole) =>
  new Set(
    Object.entries(matrix.roles[role] ?? {}).flatMap(([module, actions]) =>
      actions.map((action) => keyOf(module, action)),
    ),
  );
const sameSet = (left: Set<string>, right: Set<string>) =>
  left.size === right.size && [...left].every((item) => right.has(item));

function messageFor(reason: unknown) {
  if (
    reason instanceof ApiError &&
    reason.body &&
    typeof reason.body === "object" &&
    "detail" in reason.body &&
    typeof reason.body.detail === "string"
  )
    return reason.body.detail;
  return "Permission settings could not be saved. Please try again.";
}

function MasterCheckbox({
  checked,
  partial,
  onChange,
  label,
}: {
  checked: boolean;
  partial: boolean;
  onChange: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = partial;
  }, [partial]);
  return (
    <label
      className={`permissions-master-chip ${
        checked ? "is-all" : partial ? "is-partial" : ""
      }`}
      title={checked ? "Revoke all actions for this module" : "Grant all actions for this module"}
    >
      <input
        ref={ref}
        type="checkbox"
        className="permissions-master-input"
        checked={checked}
        onChange={onChange}
        aria-label={label}
      />
      <span className="permissions-master-box" aria-hidden="true">
        {checked ? (
          <Check size={11} strokeWidth={3} />
        ) : partial ? (
          <span className="permissions-master-dash" />
        ) : null}
      </span>
      <span>Master</span>
    </label>
  );
}

function MatrixManager() {
  const [matrix, setMatrix] = useState<PermissionMatrix | null>(null);
  const [role, setRole] = useState<ManagedRole>("FLEET_MANAGER");
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [search, setSearch] = useState("");
  const { confirm, ConfirmModalComponent } = useConfirmModal();

  useEffect(() => {
    const controller = new AbortController();
    getRolePermissions(controller.signal)
      .then((result) => {
        setMatrix(result);
        setDraft(grantsFor(result, "FLEET_MANAGER"));
        setState("ready");
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setState("error");
      });
    return () => controller.abort();
  }, []);

  const serverGrants = useMemo(
    () => (matrix ? grantsFor(matrix, role) : new Set<string>()),
    [matrix, role],
  );
  const dirty = !sameSet(draft, serverGrants);

  const toggle = (module: string, action: string) =>
    setDraft((current) => {
      const next = new Set(current);
      const key = keyOf(module, action);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const toggleModule = (module: string, actions: string[]) =>
    setDraft((current) => {
      const next = new Set(current);
      const keys = actions.map((action) => keyOf(module, action));
      const allSelected = keys.every((key) => next.has(key));
      keys.forEach((key) => (allSelected ? next.delete(key) : next.add(key)));
      return next;
    });

  const grantAll = () => {
    if (!matrix) return;
    setDraft(
      new Set(
        Object.entries(matrix.definitions).flatMap(([module, actions]) =>
          actions.map((action) => keyOf(module, action)),
        ),
      ),
    );
  };

  const revokeAll = () => {
    setDraft(new Set());
  };

  const switchRole = async (nextRole: ManagedRole) => {
    if (nextRole === role || !matrix) return;
    if (
      dirty &&
      !(await confirm({
        title: "Discard unsaved changes?",
        message: "Switching roles will discard the permission changes you have not saved.",
        variant: "warning",
        confirmText: "Discard & Switch",
      }))
    )
      return;
    setRole(nextRole);
    setDraft(grantsFor(matrix, nextRole));
    setNotice(null);
  };

  const save = async () => {
    if (!matrix || !dirty) return;
    const accepted = await confirm({
      title: `Save permission changes for ${roleLabels[role]}?`,
      message:
        "These policies control future module access as permission enforcement is applied separately.",
      variant: "primary",
      confirmText: "Save Changes",
    });
    if (!accepted) return;
    setSaving(true);
    setNotice(null);
    const permissions = Object.entries(matrix.definitions).flatMap(([module, actions]) =>
      actions
        .filter((action) => draft.has(keyOf(module, action)))
        .map((action) => ({ module, action })),
    );
    try {
      const updated = await replaceRolePermissions(role, permissions);
      setMatrix(updated);
      setDraft(grantsFor(updated, role));
      setNotice({ kind: "success", text: `${roleLabels[role]} permissions saved.` });
    } catch (reason) {
      setNotice({ kind: "error", text: messageFor(reason) });
    } finally {
      setSaving(false);
    }
  };

  if (state === "loading")
    return (
      <div className="permissions-page">
        <LoadingIndicator
          variant="card"
          className="permissions-state"
          message="Loading roles and permissions..."
          ariaLabel=""
        />
      </div>
    );
  if (state === "error" || !matrix)
    return (
      <div className="permissions-page">
        <div className="permissions-state permissions-state--error" role="alert">
          Roles and permissions could not be loaded.
        </div>
      </div>
    );

  const grantedCount = draft.size;
  const totalCount = Object.values(matrix.definitions).flat().length;
  const coveragePct = totalCount > 0 ? Math.round((grantedCount / totalCount) * 100) : 0;

  // Filter definitions by search query
  const searchNeedle = search.trim().toLowerCase();
  const filteredDefinitions = Object.entries(matrix.definitions).filter(([module, actions]) => {
    if (!searchNeedle) return true;
    const meta = getModuleMeta(module);
    if (meta.label.toLowerCase().includes(searchNeedle)) return true;
    if (module.toLowerCase().includes(searchNeedle)) return true;
    if (meta.category.toLowerCase().includes(searchNeedle)) return true;
    return actions.some(
      (act) =>
        labelOf(act).toLowerCase().includes(searchNeedle) ||
        act.toLowerCase().includes(searchNeedle),
    );
  });

  const rolesList: ManagedRole[] = ["FLEET_MANAGER", "DISPATCHER", "FLEET_STAFF"];

  return (
    <div className="permissions-page">
      {/* Compact Access Control Subbar */}
      <div className="permissions-subbar">
        <div className="permissions-subbar__meta">
          <div className="permissions-subbar__badge">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Access Control Matrix</span>
          </div>
          <span className="permissions-subbar__divider" aria-hidden="true">•</span>
          <span className="permissions-subbar__hint">Configure module actions and granular feature permissions per role</span>
        </div>
        <div className="permissions-subbar__stats">
          <span className="permissions-stat">
            <CheckSquare size={13} aria-hidden="true" />
            <span>
              <strong>{grantedCount}</strong> / {totalCount} permissions granted
            </span>
            <span className="permissions-stat-coverage">{coveragePct}%</span>
          </span>
        </div>
      </div>

      {/* Role Selection Compact Cards */}
      <section className="permissions-role-cards" aria-label="Managed roles selection">
        {rolesList.map((roleId) => {
          const meta = ROLE_META[roleId];
          const isCurrent = roleId === role;
          const roleGrantsCount = isCurrent ? draft.size : grantsFor(matrix, roleId).size;
          const pct = totalCount > 0 ? Math.round((roleGrantsCount / totalCount) * 100) : 0;
          const RoleIcon = meta.icon;

          return (
            <button
              key={roleId}
              type="button"
              className={`permissions-role-card${isCurrent ? " is-active" : ""}`}
              onClick={() => void switchRole(roleId)}
            >
              <div
                className="permissions-role-card__icon"
                style={{ "--role-color": meta.color } as CSSProperties}
              >
                <RoleIcon size={16} aria-hidden="true" />
              </div>
              <div className="permissions-role-card__body">
                <div className="permissions-role-card__header">
                  <strong className="permissions-role-card__title">{meta.title}</strong>
                  {isCurrent ? (
                    <span className="permissions-role-card__active-pill">Configuring</span>
                  ) : (
                    <span className="permissions-role-card__badge">{meta.badge}</span>
                  )}
                </div>
                <div className="permissions-role-card__meta">
                  <div className="permissions-role-card__progress-bar">
                    <span style={{ width: `${pct}%`, background: meta.color }} />
                  </div>
                  <span className="permissions-role-card__progress-text">
                    <strong>{roleGrantsCount}</strong>/{totalCount} ({pct}%)
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      <section className="permissions-workspace">
        {/* Enhanced Toolbar */}
        <div className="permissions-toolbar">
          <div className="permissions-toolbar-left">
            <div className="permissions-field permissions-field--role">
              <label htmlFor="permissions-role-select" className="permissions-field__label">
                <Lock size={11} aria-hidden="true" /> Role / User Type
              </label>
              <div className="permissions-select-wrap">
                <select
                  id="permissions-role-select"
                  className="permissions-role-select"
                  aria-label="Role / User Type"
                  value={role}
                  onChange={(event) => void switchRole(event.target.value as ManagedRole)}
                >
                  <option value="FLEET_MANAGER">Fleet Manager</option>
                  <option value="DISPATCHER">Dispatcher</option>
                  <option value="FLEET_STAFF">Fleet Staff</option>
                </select>
                <ChevronDown size={14} className="permissions-select-icon" aria-hidden="true" />
              </div>
            </div>

            <div className="permissions-field permissions-field--search">
              <label htmlFor="permissions-search-input" className="permissions-field__label">
                <Search size={11} aria-hidden="true" /> Search Matrix
              </label>
              <div className="permissions-search-wrap">
                <Search size={14} className="permissions-search-icon" aria-hidden="true" />
                <input
                  id="permissions-search-input"
                  className="permissions-search-input"
                  placeholder="Filter by module or action (e.g. approve, fuel, live)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="permissions-search-clear"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="permissions-bulk-actions">
            <button
              type="button"
              className="permissions-bulk-btn permissions-bulk-btn--grant"
              onClick={grantAll}
              title="Grant all actions across all modules for this role"
            >
              <CheckSquare size={13} /> Grant All
            </button>
            <button
              type="button"
              className="permissions-bulk-btn permissions-bulk-btn--revoke"
              onClick={revokeAll}
              title="Revoke all actions across all modules for this role"
            >
              <Ban size={13} /> Revoke All
            </button>
          </div>
        </div>

        {/* Info & Admin Scope Banner */}
        <div className="permissions-info">
          <div className="permissions-info__policy">
            <Info size={13} style={{ marginRight: "6px", verticalAlign: "-2px" }} aria-hidden="true" />
            <span>Permission policies configured here are enforced by protected backend modules and actions.</span>
          </div>
          <div className="permissions-toolbar-note">
            <Lock size={12} style={{ marginRight: "5px", verticalAlign: "-2px" }} aria-hidden="true" />
            <span>Fleet Admin has full administrative access within FTMS and is not managed through this matrix.</span>
          </div>
        </div>

        {notice && (
          <div
            className={`permissions-notice permissions-notice--${notice.kind}`}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.text}
          </div>
        )}

        {/* Matrix Table */}
        <div
          className="permissions-matrix"
          role="table"
          aria-label={`${roleLabels[role]} permission matrix`}
        >
          <div className="permissions-matrix-head" role="row">
            <span role="columnheader">
              <LayoutGrid size={12} style={{ marginRight: "5px", verticalAlign: "-1px" }} aria-hidden="true" />
              Module
            </span>
            <span role="columnheader">
              <CheckSquare size={12} style={{ marginRight: "5px", verticalAlign: "-1px" }} aria-hidden="true" />
              Valid Actions
            </span>
            <span role="columnheader">Master</span>
          </div>

          {filteredDefinitions.length === 0 ? (
            <div className="permissions-empty">
              <Search size={32} />
              <h4>No modules or actions match "{search}"</h4>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setSearch("")}
              >
                Clear Search Filter
              </button>
            </div>
          ) : (
            filteredDefinitions.map(([module, actions]) => {
              const meta = getModuleMeta(module);
              const ModuleIcon = meta.icon;
              const selectedCount = actions.filter((action) => draft.has(keyOf(module, action))).length;

              return (
                <div className="permissions-row" role="row" key={module}>
                  <div className="permissions-module" role="rowheader">
                    <div
                      className="permissions-module-icon"
                      style={{ "--mod-tone": meta.tone } as CSSProperties}
                    >
                      <ModuleIcon size={16} aria-hidden="true" />
                    </div>
                    <div className="permissions-module-meta">
                      <div className="permissions-module-title-row">
                        <strong>{meta.label}</strong>
                        <span
                          className={`permissions-module-badge ${
                            selectedCount === actions.length
                              ? "is-full"
                              : selectedCount > 0
                              ? "is-partial"
                              : "is-none"
                          }`}
                        >
                          {selectedCount === actions.length
                            ? "All Granted"
                            : selectedCount === 0
                            ? "No Access"
                            : `${selectedCount}/${actions.length}`}
                        </span>
                      </div>
                      <div className="permissions-module-sub">
                        <small className="permissions-module-code">{module}</small>
                        <span className="permissions-module-category">{meta.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="permissions-actions" role="cell">
                    {actions.map((action) => {
                      const isGranted = draft.has(keyOf(module, action));
                      const ActionIcon = getActionIcon(action);

                      return (
                        <label
                          className={`permissions-action-chip${isGranted ? " is-granted" : ""}`}
                          key={action}
                          title={`${meta.label}: ${labelOf(action)}`}
                        >
                          <input
                            type="checkbox"
                            className="permissions-action-input"
                            checked={isGranted}
                            onChange={() => toggle(module, action)}
                            aria-label={`${meta.label}: ${labelOf(action)}`}
                          />
                          <span className="permissions-action-box" aria-hidden="true">
                            {isGranted ? <Check size={11} strokeWidth={3} /> : null}
                          </span>
                          <ActionIcon size={12} className="permissions-action-icon" aria-hidden="true" />
                          <span className="permissions-action-label">{labelOf(action)}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div role="cell" className="permissions-master-col">
                    <MasterCheckbox
                      checked={selectedCount === actions.length}
                      partial={selectedCount > 0 && selectedCount < actions.length}
                      onChange={() => toggleModule(module, actions)}
                      label={`Master permissions for ${meta.label}`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <footer className="permissions-savebar">
          <div className="permissions-savebar-status">
            {dirty ? (
              <span className="permissions-dirty">
                <span className="permissions-dirty-dot" />
                Unsaved changes
              </span>
            ) : (
              <span className="permissions-saved">
                <CheckCircle2 size={14} className="permissions-saved-icon" />
                All changes saved
              </span>
            )}
          </div>
          <div className="permissions-savebar-actions">
            <button
              className="btn btn-outline-secondary permissions-btn-reset"
              type="button"
              onClick={() => setDraft(serverGrants)}
              disabled={!dirty || saving}
            >
              <RotateCcw size={14} style={{ marginRight: "5px" }} />
              Reset
            </button>
            <button
              type="button"
              className="btn btn-primary permissions-save"
              onClick={() => void save()}
              disabled={!dirty || saving}
            >
              <Save size={14} style={{ marginRight: "5px" }} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </footer>
      </section>
      {ConfirmModalComponent}
    </div>
  );
}

export default function RolesPermissionsPage() {
  const { user } = useAuth();
  if (user?.role !== "FLEET_ADMIN")
    return (
      <main className="permissions-page permissions-denied">
        <ShieldAlert size={28} />
        <h1>Access denied</h1>
        <p>Only a Fleet Admin can manage role permissions.</p>
      </main>
    );
  return (
    <UsersAccessLayout>
      <MatrixManager />
    </UsersAccessLayout>
  );
}
