import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  X,
  Eye,
  Edit2,
  Send,
  Power,
  Filter,
  UserCheck,
  UserX,
  Shield,
  UserRound,
  User,
  AtSign,
  Mail,
  ShieldCheck,
  KeyRound,
  ChevronDown,
  Check,
  FilterX,
  CalendarDays,
  Loader2,
  Lock,
  Activity,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { ApiError } from "../../services/api";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  createStaff,
  listStaff,
  resendStaffInvitation,
  updateStaffRole,
  updateStaffStatus,
  type CreateStaffInput,
  type ManagedRole,
  type StaffRecord,
} from "./api";
import UsersAccessLayout from "./UsersAccessLayout";

type DropdownOption = { value: string; label: string };

/** Animated replacement for native <select> matching Drivers and Vehicles modules. */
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
    setUp(!!rect && window.innerHeight - rect.bottom < 280 && rect.top > 280);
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
      {/* Hidden native select for accessible form integration and automated test querying */}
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
        {Icon && <Icon size={15} className="drv-dd__icon" aria-hidden="true" />}
        <span className="drv-dd__value">{selected?.label ?? ""}</span>
        <ChevronDown size={15} className="drv-dd__chevron" aria-hidden="true" />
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
              className={`drv-dd__option${index === active ? " is-active" : ""}${option.value === current ? " is-selected" : ""}`}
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

/** Hook to clear the sidebar so backdrops never cover the sidebar. */
function useContentLeft(active: boolean, anchor: RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!active) return;
    const host = anchor.current?.closest(".content") as HTMLElement | null;
    if (!host) return;
    const update = () => setLeft(Math.max(0, Math.round(host.getBoundingClientRect().left)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [active, anchor]);
  return left;
}

function Field({
  label,
  icon: FieldIcon,
  custom = false,
  children,
}: {
  label: string;
  icon: LucideIcon;
  custom?: boolean;
  children: ReactNode;
}) {
  const body = (
    <>
      <span className="driver-field__label">{label}</span>
      <span className="driver-field__control">
        {!custom && <FieldIcon size={14} />}
        {children}
      </span>
    </>
  );
  return custom ? (
    <div className="form-label driver-field">{body}</div>
  ) : (
    <label className="form-label driver-field">{body}</label>
  );
}

const roleFilterOptions: DropdownOption[] = [
  { value: "", label: "All Roles" },
  { value: "FLEET_MANAGER", label: "Fleet Manager" },
  { value: "DISPATCHER", label: "Dispatcher" },
  { value: "FLEET_STAFF", label: "Fleet Staff" },
];

const statusFilterOptions: DropdownOption[] = [
  { value: "", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "pending", label: "Pending" },
];

const drawerRoleOptions: DropdownOption[] = [
  { value: "FLEET_MANAGER", label: "Fleet Manager" },
  { value: "DISPATCHER", label: "Dispatcher" },
  { value: "FLEET_STAFF", label: "Fleet Staff" },
];

const roleLabels: Record<ManagedRole, string> = {
  FLEET_MANAGER: "Fleet Manager",
  DISPATCHER: "Dispatcher",
  FLEET_STAFF: "Fleet Staff",
};

const emptyForm: CreateStaffInput = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  role: "FLEET_MANAGER",
};

function errorMessage(reason: unknown) {
  if (reason instanceof ApiError && reason.body && typeof reason.body === "object") {
    const body = reason.body as Record<string, unknown>;
    if (typeof body.detail === "string") return body.detail;
    const messages = Object.values(body).flatMap((value) =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [],
    );
    if (messages.length) return messages.join(" ");
  }
  return "The request could not be completed. Please try again.";
}

function StaffUsersManager() {
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filterRole, setFilterRole] = useState<ManagedRole | "">("");
  const [filterStatus, setFilterStatus] = useState<"" | "active" | "inactive" | "pending">("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<CreateStaffInput>(emptyForm);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [detailsUser, setDetailsUser] = useState<StaffRecord | null>(null);
  const [roleUser, setRoleUser] = useState<StaffRecord | null>(null);
  const [roleDraft, setRoleDraft] = useState<ManagedRole>("FLEET_MANAGER");
  const [busyKey, setBusyKey] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "warning" | "error"; text: string } | null>(null);
  const { confirm, ConfirmModalComponent } = useConfirmModal();
  const pageRef = useRef<HTMLDivElement>(null);
  const isAnyDrawerOpen = showCreate || detailsUser !== null || roleUser !== null;
  const drawerLeft = useContentLeft(isAnyDrawerOpen, pageRef);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError("");
    try {
      const results = await listStaff(signal);
      setStaff(results);
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) {
        setLoadError(errorMessage(reason));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listStaff(controller.signal)
      .then(setStaff)
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setLoadError(errorMessage(reason));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (openMenuId === null) return;
    const closeOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest("[data-user-menu]")) setOpenMenuId(null);
    };
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [openMenuId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 10_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return staff.filter((item) => {
      if (needle) {
        const match = [item.first_name, item.last_name, item.username, item.email, roleLabels[item.role]]
          .join(" ")
          .toLowerCase()
          .includes(needle);
        if (!match) return false;
      }
      if (filterRole && item.role !== filterRole) return false;
      if (filterStatus === "active" && !item.is_active) return false;
      if (filterStatus === "inactive" && item.is_active) return false;
      if (filterStatus === "pending" && item.setup_status !== "pending") return false;
      return true;
    });
  }, [query, staff, filterRole, filterStatus]);

  const hasActiveFilters = Boolean(filterRole || filterStatus);

  const replaceRecord = (record: StaffRecord) => {
    setStaff((current) => current.map((item) => (item.id === record.id ? record : item)));
    setDetailsUser((current) => (current?.id === record.id ? record : current));
  };

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    setBusyKey("create");
    setNotice(null);
    try {
      const created = await createStaff(form);
      await load();
      setForm(emptyForm);
      setShowCreate(false);
      setNotice(
        created.invitation_delivery === "SENT"
          ? { kind: "success", text: "Account created and setup invitation sent." }
          : {
              kind: "warning",
              text: "Account created, but invitation delivery failed. You can resend the invitation.",
            },
      );
    } catch (reason) {
      setNotice({ kind: "error", text: errorMessage(reason) });
    } finally {
      setBusyKey("");
    }
  };

  const saveRole = async (item: StaffRecord) => {
    setBusyKey(`role-${item.id}`);
    setNotice(null);
    try {
      replaceRecord(await updateStaffRole(item.id, roleDraft));
      setRoleUser(null);
      setNotice({ kind: "success", text: `${item.username}'s role was updated.` });
    } catch (reason) {
      setNotice({ kind: "error", text: errorMessage(reason) });
    } finally {
      setBusyKey("");
    }
  };

  const changeStatus = async (item: StaffRecord) => {
    if (item.is_active) {
      const accepted = await confirm({
        title: `Deactivate ${item.username}?`,
        message:
          "Deactivated users cannot sign in. Already-issued sessions are not guaranteed to end immediately.",
        variant: "danger",
        confirmText: "Deactivate",
      });
      if (!accepted) return;
    }
    setBusyKey(`status-${item.id}`);
    setNotice(null);
    try {
      replaceRecord(await updateStaffStatus(item.id, !item.is_active));
      setNotice({
        kind: "success",
        text: `${item.username} was ${item.is_active ? "deactivated" : "activated"}.`,
      });
    } catch (reason) {
      setNotice({ kind: "error", text: errorMessage(reason) });
    } finally {
      setBusyKey("");
    }
  };

  const resend = async (item: StaffRecord) => {
    setBusyKey(`resend-${item.id}`);
    setNotice(null);
    try {
      await resendStaffInvitation(item.id);
      setNotice({ kind: "success", text: "Setup invitation sent." });
    } catch (reason) {
      setNotice({
        kind: "error",
        text:
          reason instanceof ApiError && reason.status === 503
            ? "Invitation could not be delivered. Try again later."
            : errorMessage(reason),
      });
    } finally {
      setBusyKey("");
    }
  };

  const active = staff.filter((item) => item.is_active).length;
  const pending = staff.filter((item) => item.setup_status === "pending").length;

  return (
    <div className="users-page-content" ref={pageRef}>
      {/* KPI Cards Strip */}
      <section className="users-kpis" aria-label="Staff account summary">
        <article className="users-kpi-card" style={{ "--tone": "#8f1d35" } as React.CSSProperties}>
          <span className="users-kpi-icon">
            <Users aria-hidden="true" />
          </span>
          <span className="users-kpi-body">
            <span>Total Staff</span>
            <strong>{staff.length}</strong>
          </span>
        </article>

        <article className="users-kpi-card" style={{ "--tone": "#276749" } as React.CSSProperties}>
          <span className="users-kpi-icon">
            <CheckCircle2 aria-hidden="true" />
          </span>
          <span className="users-kpi-body">
            <span>Active</span>
            <strong>{active}</strong>
          </span>
        </article>

        <article className="users-kpi-card" style={{ "--tone": "#718096" } as React.CSSProperties}>
          <span className="users-kpi-icon">
            <AlertTriangle aria-hidden="true" />
          </span>
          <span className="users-kpi-body">
            <span>Inactive</span>
            <strong>{staff.length - active}</strong>
          </span>
        </article>

        <article className="users-kpi-card" style={{ "--tone": "#b88635" } as React.CSSProperties}>
          <span className="users-kpi-icon">
            <Clock aria-hidden="true" />
          </span>
          <span className="users-kpi-body">
            <span>Pending Setup</span>
            <strong>{pending}</strong>
          </span>
        </article>
      </section>

      {notice && (
        <div
          className={`users-notice users-notice--${notice.kind}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.kind === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertTriangle size={16} />
          )}
          <span>{notice.text}</span>
          <button
            type="button"
            className="users-notice__close"
            onClick={() => setNotice(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Workspace Panel */}
      <section className="users-workspace" aria-labelledby="staff-table-title">
        <div className="users-toolbar">
          {/* Search Field */}
          <div className="users-field users-search">
            <span className="users-field__label">
              <Search size={12} aria-hidden="true" /> Search Staff
            </span>
            <span className="users-control">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                aria-label="Search staff"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, username, email, or role"
              />
              {query && (
                <button
                  type="button"
                  className="users-control__clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </span>
          </div>

          {/* Role Filter */}
          <div className="users-field">
            <span className="users-field__label">
              <Shield size={12} aria-hidden="true" /> Role
            </span>
            <Dropdown
              ariaLabel="Filter by role"
              icon={Shield}
              options={roleFilterOptions}
              value={filterRole}
              onChange={(v) => setFilterRole(v as ManagedRole | "")}
            />
          </div>

          {/* Status Filter */}
          <div className="users-field">
            <span className="users-field__label">
              <Filter size={12} aria-hidden="true" /> Status
            </span>
            <Dropdown
              ariaLabel="Filter by status"
              icon={Filter}
              options={statusFilterOptions}
              value={filterStatus}
              onChange={(v) => setFilterStatus(v as typeof filterStatus)}
            />
          </div>

          <div className="users-toolbar-actions">
            {hasActiveFilters && (
              <button
                type="button"
                className="users-filter-clear-btn"
                aria-label="Clear filters"
                onClick={() => {
                  setFilterRole("");
                  setFilterStatus("");
                }}
              >
                <FilterX size={13} /> Clear Filters
              </button>
            )}
            <button
              className="btn btn-primary users-add-btn"
              type="button"
              onClick={() => setShowCreate(true)}
            >
              <Plus size={15} aria-hidden="true" />
              Add User
            </button>
          </div>
        </div>

        {loading ? (
          <div className="users-state-wrap">
            <LoadingIndicator variant="card" message="Loading staff users…" />
          </div>
        ) : loadError ? (
          <div className="users-state-wrap" role="alert">
            <div className="users-error-card">
              <ShieldAlert size={32} className="text-danger" />
              <p>{loadError}</p>
              <button className="btn btn-primary btn-sm" onClick={() => void load()}>
                <RefreshCw size={14} className="btn-ic" /> Retry
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="users-empty-wrap">
            <Users size={36} aria-hidden="true" />
            <h4>{staff.length ? "No staff match your search." : "No managed staff accounts found."}</h4>
          </div>
        ) : (
          <div className="users-table-wrap table-responsive">
            <table className="users-table table">
              <thead>
                <tr>
                  <th><Users size={12} className="th-ic" aria-hidden="true" /> User Profile</th>
                  <th>Username</th>
                  <th><Shield size={12} className="th-ic" aria-hidden="true" /> Assigned Role</th>
                  <th><UserCheck size={12} className="th-ic" aria-hidden="true" /> Status</th>
                  <th><Clock size={12} className="th-ic" aria-hidden="true" /> Setup State</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const displayName =
                    [item.first_name, item.last_name].filter(Boolean).join(" ") || item.username;
                  const initials = `${(item.first_name[0] || item.username[0] || "U").toUpperCase()}${(
                    item.last_name[0] || ""
                  ).toUpperCase()}`;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="users-avatar-col">
                          <span className="users-avatar">{initials}</span>
                          <div className="users-avatar-text">
                            <strong>{displayName}</strong>
                            <small>{item.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="users-code">{item.username}</span>
                      </td>
                      <td>
                        <span className={`users-role-pill users-role-pill--${item.role.toLowerCase()}`}>
                          {roleLabels[item.role]}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`users-badge users-badge--${item.is_active ? "active" : "inactive"}`}
                        >
                          {item.is_active ? (
                            <><UserCheck size={10} style={{ marginRight: "4px" }} />Active</>
                          ) : (
                            <><UserX size={10} style={{ marginRight: "4px" }} />Inactive</>
                          )}
                        </span>
                      </td>
                      <td>
                        <span className={`users-badge users-badge--${item.setup_status}`}>
                          {item.setup_status === "pending" ? "Pending Setup" : "Ready"}
                        </span>
                      </td>
                      <td>
                        <span className="users-last-login">
                          {item.last_login ? new Date(item.last_login).toLocaleString() : "Never"}
                        </span>
                      </td>
                      <td>
                        <div className="users-action-menu" data-user-menu>
                          <button
                            type="button"
                            className="btn btn-outline-secondary users-action-trigger"
                            aria-label={`Actions for ${item.username}`}
                            aria-haspopup="menu"
                            aria-expanded={openMenuId === item.id}
                            onClick={() =>
                              setOpenMenuId((current) => (current === item.id ? null : item.id))
                            }
                          >
                            <MoreVertical size={16} />
                          </button>
                          {openMenuId === item.id && (
                            <div className="users-action-popover" role="menu">
                              <button
                                className="users-popover-item"
                                role="menuitem"
                                onClick={() => {
                                  setDetailsUser(item);
                                  setOpenMenuId(null);
                                }}
                              >
                                <Eye size={13} /> View Details
                              </button>
                              <button
                                className="users-popover-item"
                                role="menuitem"
                                onClick={() => {
                                  setRoleUser(item);
                                  setRoleDraft(item.role);
                                  setOpenMenuId(null);
                                }}
                              >
                                <Edit2 size={13} /> Change Role
                              </button>
                              {item.setup_status === "pending" && item.is_active && (
                                <button
                                  className="users-popover-item"
                                  role="menuitem"
                                  disabled={Boolean(busyKey)}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void resend(item);
                                  }}
                                >
                                  <Send size={13} /> Resend Invitation
                                </button>
                              )}
                              <button
                                role="menuitem"
                                className={`users-popover-item ${
                                  item.is_active ? "users-danger" : "users-activate"
                                }`}
                                disabled={Boolean(busyKey)}
                                onClick={() => {
                                  setOpenMenuId(null);
                                  void changeStatus(item);
                                }}
                              >
                                <Power size={13} /> {item.is_active ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add User Drawer */}
      {showCreate && (
        <div
          className="users-drawer-backdrop"
          style={{ left: drawerLeft ? `${drawerLeft}px` : "var(--sidebar-width, 62px)" }}
          role="presentation"
          onClick={() => setShowCreate(false)}
        >
          <aside
            className="driver-form-drawer users-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Add Staff User"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <span className="driver-drawer__icon">
                <UserPlus size={20} />
              </span>
              <div className="driver-drawer__title">
                <h2>Add Staff User</h2>
                <small>Create a staff user account and send an setup invitation.</small>
              </div>
              <button
                type="button"
                className="driver-drawer__close"
                aria-label="Close add user form"
                onClick={() => setShowCreate(false)}
              >
                <X size={18} />
              </button>
            </header>
            <form onSubmit={submitCreate} className="driver-form users-drawer-form">
              <fieldset>
                <legend>
                  <UserRound size={14} /> Identity
                </legend>
                <Field label="First Name" icon={User}>
                  <input
                    className="form-control"
                    required
                    value={form.first_name}
                    onChange={(event) => setForm({ ...form, first_name: event.target.value })}
                  />
                </Field>
                <Field label="Last Name" icon={User}>
                  <input
                    className="form-control"
                    required
                    value={form.last_name}
                    onChange={(event) => setForm({ ...form, last_name: event.target.value })}
                  />
                </Field>
                <Field label="Username" icon={AtSign}>
                  <input
                    className="form-control"
                    required
                    autoComplete="username"
                    value={form.username}
                    onChange={(event) => setForm({ ...form, username: event.target.value })}
                  />
                </Field>
                <Field label="Email" icon={Mail}>
                  <input
                    className="form-control"
                    required
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </Field>
              </fieldset>

              <fieldset>
                <legend>
                  <Shield size={14} /> Role &amp; Permissions
                </legend>
                <div style={{ gridColumn: "1 / -1" }}>
                  <Field label="Role" icon={ShieldCheck} custom>
                    <Dropdown
                      ariaLabel="Role"
                      icon={ShieldCheck}
                      options={drawerRoleOptions}
                      value={form.role}
                      onChange={(val) => setForm({ ...form, role: val as ManagedRole })}
                    />
                  </Field>
                </div>
                <p className="driver-form__hint">
                  <KeyRound size={15} />
                  The user will choose their password from the emailed one-time setup invitation.
                </p>
              </fieldset>

              <footer>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowCreate(false)}
                >
                  <X size={14} /> Cancel
                </button>
                <button className="btn btn-primary" type="submit" disabled={busyKey === "create"}>
                  {busyKey === "create" ? (
                    <Loader2 size={14} className="driver-spin" />
                  ) : (
                    <Plus size={14} />
                  )}
                  {busyKey === "create" ? "Creating…" : "Create & Send Invitation"}
                </button>
              </footer>
            </form>
          </aside>
        </div>
      )}

      {/* User Details Drawer */}
      {detailsUser && (
        <div
          className="users-drawer-backdrop"
          style={{ left: drawerLeft ? `${drawerLeft}px` : "var(--sidebar-width, 62px)" }}
          role="presentation"
          onClick={() => setDetailsUser(null)}
        >
          <aside
            className="driver-form-drawer users-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="User Details"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <span className="driver-drawer__icon">
                <Eye size={20} />
              </span>
              <div className="driver-drawer__title">
                <h2>User Details</h2>
                <small>
                  {[detailsUser.first_name, detailsUser.last_name].filter(Boolean).join(" ") ||
                    detailsUser.username}{" "}
                  · @{detailsUser.username}
                </small>
              </div>
              <button
                type="button"
                className="driver-drawer__close"
                aria-label="Close user details"
                onClick={() => setDetailsUser(null)}
              >
                <X size={18} />
              </button>
            </header>

            {/* Profile Hero Banner */}
            <div className="users-hero-banner">
              <div className="users-hero-avatar">
                {detailsUser.first_name && detailsUser.last_name
                  ? `${detailsUser.first_name[0]}${detailsUser.last_name[0]}`.toUpperCase()
                  : detailsUser.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="users-hero-meta">
                <h3>
                  {[detailsUser.first_name, detailsUser.last_name].filter(Boolean).join(" ") ||
                    detailsUser.username}
                </h3>
                <div className="users-hero-badges">
                  <span className="users-hero-badge users-hero-badge--role">
                    <Shield size={11} /> {roleLabels[detailsUser.role]}
                  </span>
                  <span
                    className={`users-hero-badge ${
                      detailsUser.is_active ? "users-hero-badge--active" : "users-hero-badge--inactive"
                    }`}
                  >
                    {detailsUser.is_active ? <UserCheck size={11} /> : <UserX size={11} />}
                    {detailsUser.is_active ? "Active" : "Inactive"}
                  </span>
                  <span
                    className={`users-hero-badge ${
                      detailsUser.setup_status === "complete"
                        ? "users-hero-badge--complete"
                        : "users-hero-badge--pending"
                    }`}
                  >
                    <KeyRound size={11} />
                    {detailsUser.setup_status === "pending" ? "Pending Setup" : "Ready"}
                  </span>
                </div>
              </div>
            </div>

            <div className="driver-form users-drawer-body">
              <section className="driver-data">
                <h3>
                  <span className="driver-data__icon">
                    <UserRound size={14} />
                  </span>
                  Account Information
                </h3>
                <dl>
                  <div>
                    <dt>
                      <User size={11} /> Full Name
                    </dt>
                    <dd>
                      <strong>
                        {[detailsUser.first_name, detailsUser.last_name].filter(Boolean).join(" ") ||
                          detailsUser.username}
                      </strong>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <AtSign size={11} /> Username
                    </dt>
                    <dd className="font-mono">{detailsUser.username}</dd>
                  </div>
                  <div>
                    <dt>
                      <Mail size={11} /> Email
                    </dt>
                    <dd>{detailsUser.email}</dd>
                  </div>
                  <div>
                    <dt>
                      <Shield size={11} /> Role
                    </dt>
                    <dd>{roleLabels[detailsUser.role]}</dd>
                  </div>
                  <div>
                    <dt>
                      <CheckCircle2 size={11} /> Status
                    </dt>
                    <dd>{detailsUser.is_active ? "Active" : "Inactive"}</dd>
                  </div>
                  <div>
                    <dt>
                      <KeyRound size={11} /> Setup Status
                    </dt>
                    <dd>{detailsUser.setup_status === "pending" ? "Pending Setup" : "Ready"}</dd>
                  </div>
                </dl>
              </section>

              <section className="driver-data">
                <h3>
                  <span className="driver-data__icon">
                    <Activity size={14} />
                  </span>
                  Access &amp; Activity
                </h3>
                <dl>
                  <div>
                    <dt>
                      <Clock size={11} /> Last Login
                    </dt>
                    <dd>
                      {detailsUser.last_login
                        ? new Date(detailsUser.last_login).toLocaleString()
                        : "Never"}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <CalendarDays size={11} /> Date Joined
                    </dt>
                    <dd>{new Date(detailsUser.date_joined).toLocaleString()}</dd>
                  </div>
                </dl>
              </section>

              <section className="driver-data">
                <h3>
                  <span className="driver-data__icon">
                    <Lock size={14} />
                  </span>
                  Security
                </h3>
                <div className="driver-form__hint" style={{ gridColumn: "1 / -1" }}>
                  <Lock size={15} />
                  <div>
                    <strong>
                      {detailsUser.setup_status === "complete"
                        ? "Password configured"
                        : "Password not set yet"}
                    </strong>
                    <p style={{ margin: "4px 0 0" }}>
                      {detailsUser.setup_status === "complete"
                        ? "Passwords are securely stored and cannot be viewed."
                        : "The user must complete the secure account setup invitation."}
                    </p>
                    <p style={{ margin: "2px 0 0" }}>Password reset is not yet available from Staff Management.</p>
                  </div>
                </div>
              </section>

              <footer>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setDetailsUser(null)}
                >
                  <X size={14} /> Close
                </button>
              </footer>
            </div>
          </aside>
        </div>
      )}

      {/* Role Editor Drawer */}
      {roleUser && (
        <div
          className="users-drawer-backdrop"
          style={{ left: drawerLeft ? `${drawerLeft}px` : "var(--sidebar-width, 62px)" }}
          role="presentation"
          onClick={() => setRoleUser(null)}
        >
          <aside
            className="driver-form-drawer users-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Change Role"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <span className="driver-drawer__icon">
                <Edit2 size={20} />
              </span>
              <div className="driver-drawer__title">
                <h2>Change Role</h2>
                <small>Editing role for @{roleUser.username}</small>
              </div>
              <button
                type="button"
                className="driver-drawer__close"
                aria-label="Close role editor"
                onClick={() => setRoleUser(null)}
              >
                <X size={18} />
              </button>
            </header>

            {/* Profile Hero Banner */}
            <div className="users-hero-banner">
              <div className="users-hero-avatar">
                {roleUser.first_name && roleUser.last_name
                  ? `${roleUser.first_name[0]}${roleUser.last_name[0]}`.toUpperCase()
                  : roleUser.username.slice(0, 2).toUpperCase()}
              </div>
              <div className="users-hero-meta">
                <h3>
                  {[roleUser.first_name, roleUser.last_name].filter(Boolean).join(" ") ||
                    roleUser.username}
                </h3>
                <div className="users-hero-badges">
                  <span className="users-hero-badge users-hero-badge--role">
                    Current: {roleLabels[roleUser.role]}
                  </span>
                </div>
              </div>
            </div>

            <div className="driver-form users-drawer-form">
              <fieldset>
                <legend>
                  <ShieldCheck size={14} /> Role Assignment
                </legend>
                <div style={{ gridColumn: "1 / -1" }}>
                  <Field label="Select New Role" icon={ShieldCheck} custom>
                    <Dropdown
                      ariaLabel={`New role for ${roleUser.username}`}
                      icon={ShieldCheck}
                      options={drawerRoleOptions}
                      value={roleDraft}
                      onChange={(val) => setRoleDraft(val as ManagedRole)}
                    />
                  </Field>
                </div>
              </fieldset>

              <footer>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setRoleUser(null)}
                >
                  <X size={14} /> Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={roleDraft === roleUser.role || Boolean(busyKey)}
                  onClick={() => void saveRole(roleUser)}
                >
                  {busyKey === `role-${roleUser.id}` ? (
                    <Loader2 size={14} className="driver-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  {busyKey === `role-${roleUser.id}` ? "Saving…" : "Save Role"}
                </button>
              </footer>
            </div>
          </aside>
        </div>
      )}
      {ConfirmModalComponent}
    </div>
  );
}

export default function UsersPage() {
  const { user } = useAuth();
  if (user?.role !== "FLEET_ADMIN") {
    return (
      <main className="users-page users-access-denied">
        <ShieldAlert size={28} />
        <h1>Access denied</h1>
        <p>Only a Fleet Admin can manage staff accounts.</p>
      </main>
    );
  }
  return (
    <UsersAccessLayout>
      <StaffUsersManager />
    </UsersAccessLayout>
  );
}
