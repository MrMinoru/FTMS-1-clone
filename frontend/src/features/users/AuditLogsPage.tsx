import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ShieldAlert,
  Search,
  FilterX,
  History,
  Clock,
  User,
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  Calendar,
  Filter,
  Target,
  TrendingUp,
  LogIn,
  LogOut,
  Power,
  KeyRound,
  ShieldCheck,
  UserPlus,
  Shield,
  Sliders,
  ChevronDown,
  Check,
  Server,
  Globe,
  Monitor,
  FileText,
  GitCompare,
  Database,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import UsersAccessLayout from "./UsersAccessLayout";
import { listAuditLogs, type AuditEvent, type AuditLogFilters } from "./api";

const actionLabels: Record<string, string> = {
  LOGIN_SUCCESS: "Signed in",
  LOGIN_FAILURE: "Sign-in failed",
  ACCOUNT_LOCKED: "Account temporarily locked",
  ACCOUNT_LOCK_EXPIRED: "Account lock expired",
  LOGOUT: "Signed out",
  SESSION_REVOKED: "Session revoked",
  PASSWORD_CHANGED: "Password changed",
  PASSWORD_RESET_COMPLETED: "Password reset completed",
  MFA_ENABLED: "MFA enabled",
  MFA_DISABLED: "MFA disabled",
  MFA_DISABLE_REJECTED: "MFA disable rejected",
  RECOVERY_CODE_USED: "Recovery code used",
  STAFF_CREATED: "Staff created",
  STAFF_INVITED: "Staff invited",
  STAFF_ROLE_CHANGED: "Staff role changed",
  STAFF_STATUS_CHANGED: "Staff status changed",
  ROLE_PERMISSIONS_REPLACED: "Role permissions updated",
};

const actionOptions = Object.keys(actionLabels);
const outcomeOptions = ["SUCCESS", "FAILURE", "DENIED"];

type DropdownOption = { value: string; label: string };

const actionFilterOptions: DropdownOption[] = [
  { value: "", label: "All Actions" },
  ...actionOptions.map((act) => ({
    value: act,
    label: actionLabels[act] ?? act,
  })),
];

const outcomeFilterOptions: DropdownOption[] = [
  { value: "", label: "All Results" },
  ...outcomeOptions.map((out) => ({
    value: out,
    label: out,
  })),
];

function getActionMeta(action: string): { icon: LucideIcon; tone: string } {
  switch (action) {
    case "LOGIN_SUCCESS":
      return { icon: LogIn, tone: "#15803d" };
    case "LOGIN_FAILURE":
    case "ACCOUNT_LOCKED":
    case "ACCOUNT_LOCK_EXPIRED":
      return { icon: ShieldAlert, tone: "#b91c1c" };
    case "LOGOUT":
      return { icon: LogOut, tone: "#64748b" };
    case "SESSION_REVOKED":
      return { icon: Power, tone: "#dc2626" };
    case "PASSWORD_CHANGED":
    case "PASSWORD_RESET_COMPLETED":
      return { icon: KeyRound, tone: "#7c3aed" };
    case "MFA_ENABLED":
    case "MFA_DISABLED":
    case "MFA_DISABLE_REJECTED":
    case "RECOVERY_CODE_USED":
      return { icon: ShieldCheck, tone: "#0284c7" };
    case "STAFF_CREATED":
    case "STAFF_INVITED":
      return { icon: UserPlus, tone: "#2563eb" };
    case "STAFF_ROLE_CHANGED":
      return { icon: Shield, tone: "#8f1d35" };
    case "STAFF_STATUS_CHANGED":
      return { icon: Activity, tone: "#d97706" };
    case "ROLE_PERMISSIONS_REPLACED":
      return { icon: Sliders, tone: "#9333ea" };
    default:
      return { icon: Activity, tone: "#475569" };
  }
}

/** Animated dropdown matching Users and Drivers modules */
function Dropdown({
  options,
  value,
  defaultValue = "",
  onChange,
  icon: Icon,
  name,
  ariaLabel,
  className = "",
}: {
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  icon?: LucideIcon;
  name?: string;
  ariaLabel: string;
  className?: string;
}) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | null>(null);
  const selected = options.find((option) => option.value === current);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === current));

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    const rect = rootRef.current?.getBoundingClientRect();
    setUp(!!rect && window.innerHeight - rect.bottom < 260 && rect.top > 260);
    setActive(selectedIndex);
    setClosing(false);
    setOpen(true);
  };

  const closeMenu = () => {
    if (!open) return;
    setOpen(false);
    setClosing(true);
    timer.current = window.setTimeout(() => setClosing(false), 140);
  };

  const choose = (next: string) => {
    setInner(next);
    onChange?.(next);
    closeMenu();
  };

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeMenu();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(options.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (options[active]) choose(options[active].value);
    } else if (event.key === "Tab") {
      closeMenu();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`drv-dd${open ? " is-open" : ""}${up ? " drv-dd--up" : ""} ${className}`}
    >
      {name && <input type="hidden" name={name} value={current} />}
      {/* Hidden native select for accessible automated test querying */}
      <select
        aria-label={ariaLabel}
        name={name}
        value={current}
        onChange={(e) => choose(e.target.value)}
        tabIndex={-1}
        style={{
          position: "absolute",
          width: "1px",
          height: "1px",
          padding: 0,
          margin: "-1px",
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        {options.map((option) => (
          <option key={option.value || "__all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="drv-dd__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
      >
        {Icon && <Icon size={14} className="drv-dd__icon" aria-hidden="true" />}
        <span className="drv-dd__value">{selected?.label ?? ""}</span>
        <ChevronDown size={14} className="drv-dd__chevron" aria-hidden="true" />
      </button>
      {(open || closing) && (
        <ul
          ref={menuRef}
          className={`drv-dd__menu${closing ? " is-closing" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option, index) => (
            <li
              key={option.value || "__all"}
              role="option"
              aria-selected={option.value === current}
              className={`drv-dd__option${index === active ? " is-active" : ""}${
                option.value === current ? " is-selected" : ""
              }`}
              style={{ animationDelay: `${Math.min(index, 8) * 14}ms` }}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option.value)}
            >
              <span>{option.label}</span>
              {option.value === current && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function valueText(value: unknown): string {
  if (value === null || value === undefined || value === "") return "None";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function Changes({ changes }: { changes: Record<string, unknown> }) {
  const entries = Object.entries(changes);
  if (!entries.length) return <p className="audit-empty-sub">No changed fields recorded.</p>;
  return (
    <dl className="audit-details-list">
      {entries.map(([field, value]) => {
        const pair =
          value && typeof value === "object" && !Array.isArray(value)
            ? (value as { old?: unknown; new?: unknown })
            : null;
        return (
          <div key={field}>
            <dt>{field}</dt>
            <dd>
              {pair && ("old" in pair || "new" in pair)
                ? `${valueText(pair.old)} -> ${valueText(pair.new)}`
                : valueText(value)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Metadata({ metadata }: { metadata: Record<string, unknown> }) {
  const entries = Object.entries(metadata);
  if (!entries.length) return <p className="audit-empty-sub">No metadata recorded.</p>;
  return (
    <dl className="audit-details-list">
      {entries.map(([field, value]) => (
        <div key={field}>
          <dt>{field}</dt>
          <dd>{valueText(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AuditLogsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [selected, setSelected] = useState<AuditEvent | null>(null);

  const load = useMemo(
    () =>
      (signal?: AbortSignal) => {
        setState("loading");
        listAuditLogs(filters, signal)
          .then((result) => {
            setEvents(result.results);
            setState("ready");
          })
          .catch((error) => {
            if (!(error instanceof DOMException && error.name === "AbortError")) setState("error");
          });
      },
    [filters],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // Client-side live filter across actor, action, target, IP
  const displayedEvents = useMemo(() => {
    if (!searchQuery.trim()) return events;
    const q = searchQuery.toLowerCase().trim();
    return events.filter((ev) => {
      const act = (actionLabels[ev.action] ?? ev.action).toLowerCase();
      const actor = (ev.actor_display || String(ev.actor || "")).toLowerCase();
      const target = (ev.target_label || ev.target_type || "").toLowerCase();
      const outcome = ev.outcome.toLowerCase();
      const ip = (ev.ip_address || "").toLowerCase();
      return (
        act.includes(q) ||
        actor.includes(q) ||
        target.includes(q) ||
        outcome.includes(q) ||
        ip.includes(q)
      );
    });
  }, [events, searchQuery]);

  if (user?.role !== "FLEET_ADMIN") {
    return (
      <main className="users-page users-access-denied">
        <ShieldAlert size={28} />
        <h1>Access denied</h1>
        <p>Only a Fleet Admin can access administrative activity.</p>
      </main>
    );
  }

  const hasActiveFilters = Object.values(filters).some(Boolean) || Boolean(searchQuery);

  return (
    <UsersAccessLayout>
      <section className="users-audit-log">
        <div className="audit-toolbar">
          {/* Quick Search Bar */}
          <div className="audit-field audit-field--search">
            <span className="audit-field__label">
              <Search size={11} aria-hidden="true" /> Search Logs
            </span>
            <div className="audit-control">
              <Search size={14} aria-hidden="true" />
              <input
                className="form-control"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search actor, action, target, IP..."
                aria-label="Search audit logs"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="audit-control__clear"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Date From */}
          <div className="audit-field audit-field--date">
            <span className="audit-field__label">
              <Calendar size={11} aria-hidden="true" /> Date From
            </span>
            <div className="audit-control">
              <Calendar size={13} aria-hidden="true" />
              <input
                className="form-control"
                type="datetime-local"
                value={filters.occurred_after ?? ""}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    occurred_after: event.target.value || undefined,
                  }))
                }
                aria-label="Date From"
              />
            </div>
          </div>

          {/* Date To */}
          <div className="audit-field audit-field--date">
            <span className="audit-field__label">
              <Calendar size={11} aria-hidden="true" /> Date To
            </span>
            <div className="audit-control">
              <Calendar size={13} aria-hidden="true" />
              <input
                className="form-control"
                type="datetime-local"
                value={filters.occurred_before ?? ""}
                onChange={(event) =>
                  setFilters((prev) => ({
                    ...prev,
                    occurred_before: event.target.value || undefined,
                  }))
                }
                aria-label="Date To"
              />
            </div>
          </div>

          {/* Action (Animated Dropdown) */}
          <div className="audit-field audit-field--dropdown">
            <span className="audit-field__label">
              <Activity size={11} aria-hidden="true" /> Action
            </span>
            <Dropdown
              ariaLabel="Action"
              icon={Activity}
              options={actionFilterOptions}
              value={filters.action ?? ""}
              onChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  action: value || undefined,
                }))
              }
            />
          </div>

          {/* Result (Animated Dropdown) */}
          <div className="audit-field audit-field--dropdown">
            <span className="audit-field__label">
              <TrendingUp size={11} aria-hidden="true" /> Result
            </span>
            <Dropdown
              ariaLabel="Result"
              icon={TrendingUp}
              options={outcomeFilterOptions}
              value={filters.outcome ?? ""}
              onChange={(value) =>
                setFilters((prev) => ({
                  ...prev,
                  outcome: value || undefined,
                }))
              }
            />
          </div>

          {hasActiveFilters && (
            <div className="audit-toolbar-actions">
              <button
                type="button"
                className="audit-reset-btn"
                onClick={() => {
                  setFilters({});
                  setSearchQuery("");
                }}
              >
                <FilterX size={14} /> Clear
              </button>
            </div>
          )}
        </div>

        {state === "loading" && (
          <div className="audit-state-wrap">
            <LoadingIndicator variant="card" message="Loading audit logs..." />
          </div>
        )}

        {state === "error" && (
          <div className="audit-state-wrap" role="alert">
            <div className="audit-error-card">
              <ShieldAlert size={32} className="text-danger" />
              <p>Audit logs could not be loaded.</p>
              <button className="btn btn-primary btn-sm" type="button" onClick={() => load()}>
                Retry
              </button>
            </div>
          </div>
        )}

        {state === "ready" && (
          <div className="audit-table-wrap table-responsive">
            <table className="audit-table table">
              <thead>
                <tr>
                  <th>
                    <Clock size={13} className="th-ic" aria-hidden="true" /> Date / Time
                  </th>
                  <th>
                    <User size={13} className="th-ic" aria-hidden="true" /> Actor
                  </th>
                  <th>
                    <Activity size={13} className="th-ic" aria-hidden="true" /> Event Action
                  </th>
                  <th>
                    <Target size={13} className="th-ic" aria-hidden="true" /> Target Entity
                  </th>
                  <th>
                    <TrendingUp size={13} className="th-ic" aria-hidden="true" /> Result
                  </th>
                  <th style={{ textAlign: "right" }}>
                    <Eye size={13} className="th-ic" aria-hidden="true" /> Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {displayedEvents.map((event) => {
                  const actionMeta = getActionMeta(event.action);
                  const ActionIcon = actionMeta.icon;
                  return (
                    <tr
                      key={event.id}
                      className={selected?.id === event.id ? "selected" : ""}
                      onClick={() => setSelected(event)}
                    >
                      <td>
                        <div className="audit-date-cell">
                          <Calendar size={13} className="audit-cell-icon" aria-hidden="true" />
                          <span className="audit-time">{formatDate(event.occurred_at)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="audit-actor-cell">
                          <div className="audit-actor-avatar">
                            {(event.actor_display || event.actor_type || "U").charAt(0).toUpperCase()}
                          </div>
                          <div className="audit-actor-meta">
                            <strong>{event.actor_display || event.actor_type}</strong>
                            {event.actor_type && <span className="audit-actor-badge">{event.actor_type}</span>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className="audit-action-chip"
                          style={{ "--action-tone": actionMeta.tone } as React.CSSProperties}
                        >
                          <ActionIcon size={13} className="audit-action-icon" aria-hidden="true" />
                          <span>{actionLabels[event.action] ?? event.action}</span>
                        </span>
                      </td>
                      <td>
                        <div className="audit-target-cell">
                          <Target size={13} className="audit-target-icon" aria-hidden="true" />
                          <span className="audit-target">
                            {event.target_label || event.target_type || "None"}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`audit-outcome audit-outcome--${event.outcome.toLowerCase()}`}
                        >
                          {event.outcome === "SUCCESS" && (
                            <CheckCircle2 size={11} style={{ marginRight: "4px" }} aria-hidden="true" />
                          )}
                          {event.outcome === "FAILURE" && (
                            <XCircle size={11} style={{ marginRight: "4px" }} aria-hidden="true" />
                          )}
                          {event.outcome === "DENIED" && (
                            <AlertTriangle size={11} style={{ marginRight: "4px" }} aria-hidden="true" />
                          )}
                          <span>{event.outcome}</span>
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm audit-details-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(event);
                          }}
                        >
                          <Eye size={13} style={{ marginRight: "4px" }} aria-hidden="true" /> Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!displayedEvents.length && (
                  <tr>
                    <td colSpan={6} className="audit-empty-row">
                      <div className="audit-empty-content">
                        <History size={32} />
                        <span>
                          {searchQuery
                            ? `No audit events matching "${searchQuery}".`
                            : hasActiveFilters
                            ? "No audit events found matching the selected filters."
                            : "No audit events recorded yet."}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Enhanced Drawer Details Matching Users Drawer */}
        {selected && (
          <div
            className="audit-drawer-backdrop"
            role="presentation"
            onClick={() => setSelected(null)}
          >
            <aside
              className="audit-drawer"
              role="dialog"
              aria-label="Audit log details"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="audit-drawer-header">
                <div className="audit-drawer-header-icon">
                  {(() => {
                    const ActionIcon = getActionMeta(selected.action).icon;
                    return <ActionIcon size={20} aria-hidden="true" />;
                  })()}
                </div>
                <div className="audit-drawer-header-text">
                  <span className="eyebrow">Audit Event Record</span>
                  <h3>{actionLabels[selected.action] ?? selected.action}</h3>
                </div>
                <button
                  className="audit-drawer-close"
                  type="button"
                  aria-label="Close details"
                  onClick={() => setSelected(null)}
                >
                  <X size={18} />
                </button>
              </header>

              <div className="audit-drawer-body">
                {/* Hero Summary Badge */}
                <div className="audit-drawer-hero">
                  <div className="audit-drawer-hero__item">
                    <Clock size={14} className="audit-hero-icon" aria-hidden="true" />
                    <span>{formatDate(selected.occurred_at)}</span>
                  </div>
                  <div className="audit-drawer-hero__divider" aria-hidden="true">•</div>
                  <span
                    className={`audit-outcome audit-outcome--${selected.outcome.toLowerCase()}`}
                  >
                    {selected.outcome === "SUCCESS" && <CheckCircle2 size={11} aria-hidden="true" />}
                    {selected.outcome === "FAILURE" && <XCircle size={11} aria-hidden="true" />}
                    {selected.outcome === "DENIED" && <AlertTriangle size={11} aria-hidden="true" />}
                    <span>{selected.outcome}</span>
                  </span>
                </div>

                {/* Section 1: Event Overview */}
                <section className="audit-drawer-section">
                  <h4>
                    <FileText size={14} aria-hidden="true" />
                    <span>Event Overview</span>
                  </h4>
                  <dl className="audit-details-list">
                    <div>
                      <dt>
                        <Clock size={12} aria-hidden="true" />
                        <span>Timestamp</span>
                      </dt>
                      <dd>{formatDate(selected.occurred_at)}</dd>
                    </div>
                    <div>
                      <dt>
                        <User size={12} aria-hidden="true" />
                        <span>Actor</span>
                      </dt>
                      <dd>
                        <strong>{selected.actor_display}</strong>
                        {selected.actor_type && <span className="audit-actor-sub"> ({selected.actor_type})</span>}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Target size={12} aria-hidden="true" />
                        <span>Target Entity</span>
                      </dt>
                      <dd>{selected.target_label || selected.target_type || "None"}</dd>
                    </div>
                    <div>
                      <dt>
                        <TrendingUp size={12} aria-hidden="true" />
                        <span>Outcome</span>
                      </dt>
                      <dd>
                        <span
                          className={`audit-outcome audit-outcome--${selected.outcome.toLowerCase()}`}
                        >
                          {selected.outcome}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Server size={12} aria-hidden="true" />
                        <span>Event Source</span>
                      </dt>
                      <dd className="audit-source-pill">{selected.source}</dd>
                    </div>
                    {selected.ip_address && (
                      <div>
                        <dt>
                          <Globe size={12} aria-hidden="true" />
                          <span>IP Address</span>
                        </dt>
                        <dd className="font-mono">{selected.ip_address}</dd>
                      </div>
                    )}
                    {selected.user_agent && (
                      <div>
                        <dt>
                          <Monitor size={12} aria-hidden="true" />
                          <span>User Agent</span>
                        </dt>
                        <dd className="font-mono audit-ua-text">{selected.user_agent}</dd>
                      </div>
                    )}
                  </dl>
                </section>

                {/* Section 2: Changed Fields */}
                <section className="audit-drawer-section">
                  <h4>
                    <GitCompare size={14} aria-hidden="true" />
                    <span>Changed Fields</span>
                  </h4>
                  <Changes changes={selected.changes} />
                </section>

                {/* Section 3: Context Metadata */}
                <section className="audit-drawer-section">
                  <h4>
                    <Database size={14} aria-hidden="true" />
                    <span>Context Metadata</span>
                  </h4>
                  <Metadata metadata={selected.metadata} />
                </section>
              </div>
            </aside>
          </div>
        )}
      </section>
    </UsersAccessLayout>
  );
}
