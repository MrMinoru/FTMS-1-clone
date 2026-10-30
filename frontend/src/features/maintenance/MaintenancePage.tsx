import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import { useAuth } from "../../contexts/AuthContext";
import { hasCapability } from "../../services/auth";
import { getVehicles, type Vehicle, type VehiclePage } from "../../services/vehicles";
import {
  createMaintenanceRecord,
  getMaintenanceRecords,
  transitionMaintenanceRecord,
  type MaintenancePage as RecordsPage,
  type MaintenanceRecord,
  type MaintenanceStatus,
} from "./api";
import {
  Wrench,
  Truck,
  Car,
  AlertTriangle,
  ClipboardCheck,
  Search,
  X,
  Calendar,
  Clock,
  User,
  Plus,
  CheckCircle2,
  FilterX,
  Info,
  Sparkles,
  ClipboardList,
  Eye,
  Check,
  Tag,
  Hash,
  Activity,
  Settings2,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  FileText,
  StickyNote,
  CalendarClock,
  Play,
  XCircle,
  Loader2,
  Layers,
  Gauge,
  Cpu,
  Radio,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Disc,
  Droplet,
  RotateCw,
  Zap,
  type LucideIcon,
} from "lucide-react";

const label = (value: string) => value.replaceAll("_", " ");
const activeStatuses = new Set<MaintenanceStatus>(["OPEN", "SCHEDULED", "IN_PROGRESS"]);

const statusTones: Record<
  MaintenanceStatus,
  { tone: string; bg: string; color: string; border: string; icon: typeof Clock }
> = {
  OPEN: {
    tone: "#b88635",
    bg: "#fef7ea",
    color: "#8b5800",
    border: "#f2dfb8",
    icon: Clock,
  },
  SCHEDULED: {
    tone: "#2b6cb0",
    bg: "#ebf5ff",
    color: "#1e4e8c",
    border: "#bee3f8",
    icon: CalendarClock,
  },
  IN_PROGRESS: {
    tone: "#6b46c1",
    bg: "#f3e8ff",
    color: "#553c9a",
    border: "#d6bcfa",
    icon: Wrench,
  },
  COMPLETED: {
    tone: "#276749",
    bg: "#f0fff4",
    color: "#22543d",
    border: "#9ae6b4",
    icon: CheckCircle2,
  },
  CANCELLED: {
    tone: "#718096",
    bg: "#f7fafc",
    color: "#4a5568",
    border: "#e2e8f0",
    icon: XCircle,
  },
};

type DropdownOption = { value: string; label: string };

/** Animated replacement for native <select> using FTMS drivers dropdown styling & animations.
 * Always opens downward into the table area with a thin scrollbar.
 */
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
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | null>(null);
  const selected = options.find((option) => option.value === current);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === current),
  );

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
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

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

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
      className={`drv-dd${open ? " is-open" : ""} ${className}`}
    >
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        className="drv-dd__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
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

function FilterField({
  label,
  icon: Icon,
  className = "",
  children,
}: {
  label: string;
  icon: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`drivers-field ${className}`}>
      <span className="drivers-field__label">
        <Icon size={12} aria-hidden="true" />
        <span>{label}</span>
      </span>
      {children}
    </div>
  );
}

/** Positions drawers to the right of the sidebar (same approach as Vehicles & Drivers). */
function useContentLeft(active: boolean, anchor: RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(() => {
    if (typeof document === "undefined") return 0;
    const host = document.querySelector(".content");
    return host ? Math.max(0, Math.round(host.getBoundingClientRect().left)) : 0;
  });
  useEffect(() => {
    if (!active) return;
    const host = anchor.current?.closest(".content") as HTMLElement | null;
    if (!host) return;
    const update = () =>
      setLeft(Math.max(0, Math.round(host.getBoundingClientRect().left)));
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

const PRESET_OPTIONS: { text: string; icon: LucideIcon }[] = [
  { text: "10,000 km Routine PMS", icon: Wrench },
  { text: "Brake Pad Replacement", icon: Disc },
  { text: "Engine Oil & Filter Change", icon: Droplet },
  { text: "Tire Rotation & Alignment", icon: RotateCw },
  { text: "Battery & Electrical Service", icon: Zap },
  { text: "Suspension & Steering Check", icon: Activity },
];

export default function MaintenancePage() {
  const { user } = useAuth();
  const pageRef = useRef<HTMLElement>(null);
  const [vehiclesPage, setVehiclesPage] = useState<VehiclePage | null>(null);
  const [recordsPage, setRecordsPage] = useState<RecordsPage | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [tab, setTab] = useState<"overview" | "review" | "predictions">("overview");

  // Overview Filters & Pagination
  const [search, setSearch] = useState("");
  const [inspectionFilter, setInspectionFilter] = useState("ALL");
  const [registryFilter, setRegistryFilter] = useState("ALL");
  const [pageNumber, setPageNumber] = useState(1);
  const MAINTENANCE_PAGE_SIZE = 15;

  // Review Filters
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Create Maintenance State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [inspectionId, setInspectionId] = useState("");

  const [schedules, setSchedules] = useState<Record<number, string>>({});
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);

  const drawerLeft = useContentLeft(isCreateOpen, pageRef);

  // Close drawer on Escape key
  useEffect(() => {
    if (!isCreateOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCreateOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCreateOpen]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setState("loading");
        const vehicleQuery = new URLSearchParams({
          page: String(pageNumber),
          page_size: String(MAINTENANCE_PAGE_SIZE),
        });
        if (search.trim()) vehicleQuery.set("search", search.trim());
        if (registryFilter === "ACTIVE") vehicleQuery.set("is_active", "true");
        if (registryFilter === "INACTIVE") vehicleQuery.set("is_active", "false");

        const [vehicles, records] = await Promise.all([
          getVehicles(vehicleQuery.toString(), signal),
          getMaintenanceRecords(filter, signal),
        ]);
        setVehiclesPage(vehicles);
        setRecordsPage(records);
        setVehicleId((current) => current || vehicles.results[0]?.device_id || "");
        setState("ready");
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setState("error");
      }
    },
    [filter, search, pageNumber, registryFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  const vehicles = vehiclesPage?.results ?? [];
  const records = recordsPage?.results ?? [];
  const selectedVehicle = vehicles.find((vehicle) => vehicle.device_id === vehicleId);
  const totalVehiclesCount = vehiclesPage?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalVehiclesCount / MAINTENANCE_PAGE_SIZE));

  // Filtered vehicles for Overview tab
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (registryFilter === "ACTIVE" && !v.is_active) return false;
      if (registryFilter === "INACTIVE" && v.is_active) return false;
      if (inspectionFilter !== "ALL") {
        const result = v.latest_inspection?.result;
        if (inspectionFilter === "NONE" && result) return false;
        if (inspectionFilter !== "NONE" && result !== inspectionFilter) return false;
      }
      return true;
    });
  }, [vehicles, registryFilter, inspectionFilter]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      await createMaintenanceRecord({
        vehicle_device_id: vehicleId,
        title,
        notes,
        ...(inspectionId ? { inspection_id: Number(inspectionId) } : {}),
      });
      setTitle("");
      setNotes("");
      setInspectionId("");
      setIsCreateOpen(false);
      setMessage({ text: "Maintenance record created successfully.", type: "success" });
      await load();
    } catch {
      setMessage({ text: "Maintenance record could not be created.", type: "error" });
    } finally {
      setPending(false);
    }
  }

  async function transition(record: MaintenanceRecord, status: MaintenanceStatus) {
    if (pending) return;
    const scheduledAt = schedules[record.id];
    if (status === "SCHEDULED" && !scheduledAt) {
      setMessage({ text: "Choose a scheduled date and time first.", type: "error" });
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      await transitionMaintenanceRecord(record.id, {
        status,
        ...(status === "SCHEDULED"
          ? { scheduled_at: new Date(scheduledAt).toISOString() }
          : {}),
      });
      setMessage({
        text: `Maintenance record status updated to ${label(status)}.`,
        type: "success",
      });
      await load();
    } catch {
      setMessage({ text: "Maintenance status could not be updated.", type: "error" });
    } finally {
      setPending(false);
    }
  }

  const activeCount = useMemo(
    () => records.filter((record) => activeStatuses.has(record.status)).length,
    [records],
  );

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      return true;
    });
  }, [records, statusFilter]);

  const canCreate = hasCapability(user, "MAINTENANCE", "CREATE");

  const openAddDrawerForVehicle = (device_id?: string) => {
    if (device_id) {
      setVehicleId(device_id);
      const v = vehicles.find((item) => item.device_id === device_id);
      if (v?.latest_inspection?.id) {
        setInspectionId(String(v.latest_inspection.id));
      } else {
        setInspectionId("");
      }
    } else if (!vehicleId && vehicles[0]?.device_id) {
      setVehicleId(vehicles[0].device_id);
    }
    setMessage(null);
    setIsCreateOpen(true);
  };

  const inspectionOptions: DropdownOption[] = [
    { value: "ALL", label: "All Inspections" },
    { value: "PASSED", label: "Passed" },
    { value: "NEEDS_ATTENTION", label: "Needs Attention" },
    { value: "FAILED", label: "Failed" },
    { value: "NONE", label: "No Inspection" },
  ];

  const registryOptions: DropdownOption[] = [
    { value: "ALL", label: "All Statuses" },
    { value: "ACTIVE", label: "Active Only" },
    { value: "INACTIVE", label: "Inactive Only" },
  ];

  const vehicleOptions: DropdownOption[] = [
    { value: "", label: `All Vehicles (${records.length})` },
    ...vehicles.map((v) => ({
      value: v.device_id,
      label: `${v.display_name} · ${v.plate_number || v.device_id}`,
    })),
  ];

  const statusOptions: DropdownOption[] = [
    { value: "", label: "All Statuses" },
    { value: "OPEN", label: "Open" },
    { value: "SCHEDULED", label: "Scheduled" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

  return (
    <main className="maintenance-page" ref={pageRef}>
      {/* Sticky Top Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Wrench size={22} aria-hidden="true" />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Fleet &amp; Safety / Maintenance</p>
              <h1 className="page-banner__title">Maintenance &amp; Predictions</h1>
            </div>
            {canCreate && (
              <button
                type="button"
                className="btn btn-primary drivers-add-btn maintenance-add-btn"
                onClick={() => openAddDrawerForVehicle()}
              >
                + New Maintenance Record
              </button>
            )}
          </header>
        </div>
      </div>

      {/* KPI Cards Strip matching Alerts page (.maintenance-kpis) */}
      <section
        className="maintenance-kpis"
        aria-label="Maintenance status summary"
      >
        <article style={{ "--tone": "#8f1d35" } as React.CSSProperties}>
          <span className="maintenance-kpi-icon">
            <Truck aria-hidden="true" />
          </span>
          <span className="maintenance-kpi-body">
            <strong>{vehiclesPage?.count ?? 0}</strong>
            <span>Fleet Vehicles</span>
          </span>
        </article>

        <article style={{ "--tone": "#b88635" } as React.CSSProperties}>
          <span className="maintenance-kpi-icon">
            <AlertTriangle aria-hidden="true" />
          </span>
          <span className="maintenance-kpi-body">
            <strong>{activeCount}</strong>
            <span>Active Maintenance</span>
          </span>
        </article>

        <article style={{ "--tone": "#3e7961" } as React.CSSProperties}>
          <span className="maintenance-kpi-icon">
            <ClipboardCheck aria-hidden="true" />
          </span>
          <span className="maintenance-kpi-body">
            <strong>{recordsPage?.count ?? 0}</strong>
            <span>Recorded Jobs</span>
          </span>
        </article>

        <article style={{ "--tone": "#247ba0" } as React.CSSProperties}>
          <span className="maintenance-kpi-icon">
            <Sparkles aria-hidden="true" />
          </span>
          <span className="maintenance-kpi-body">
            <strong>Candidate</strong>
            <span>ML Predictions</span>
          </span>
        </article>
      </section>

      {/* Main Workspace Frame */}
      <section className="maintenance-workspace">
        {/* Navigation Tabs Header */}
        <div className="maintenance-tabs-bar">
          <nav
            className="nav nav-tabs maintenance-tabs"
            role="tablist"
            aria-label="Maintenance views"
          >
            <button
              type="button"
              role="tab"
              aria-label="Overview"
              aria-selected={tab === "overview"}
              className={`nav-link${tab === "overview" ? " active" : ""}`}
              onClick={() => setTab("overview")}
            >
              <Truck className="tab-icon" size={16} aria-hidden="true" />
              <span>Overview</span>
              {vehiclesPage && <span className="tab-pill">{vehiclesPage.count}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-label="Maintenance Review"
              aria-selected={tab === "review"}
              className={`nav-link${tab === "review" ? " active" : ""}`}
              onClick={() => setTab("review")}
            >
              <ClipboardList className="tab-icon" size={16} aria-hidden="true" />
              <span>Maintenance Review</span>
              {records.length > 0 && <span className="tab-pill">{records.length}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-label="Predictions"
              aria-selected={tab === "predictions"}
              className={`nav-link${tab === "predictions" ? " active" : ""}`}
              onClick={() => setTab("predictions")}
            >
              <Sparkles className="tab-icon" size={16} aria-hidden="true" />
              <span>Predictions</span>
              <span className="tab-pill tab-pill--accent">Candidate</span>
            </button>
          </nav>
        </div>

        {message && (
          <div
            className={`maintenance-alert maintenance-alert--${message.type}`}
            role="alert"
          >
            {message.type === "success" ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertTriangle size={16} aria-hidden="true" />
            )}
            <span className="maintenance-alert__text">{message.text}</span>
            <button
              type="button"
              className="maintenance-alert__close"
              aria-label="Dismiss message"
              onClick={() => setMessage(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Tab 1: Overview */}
        {tab === "overview" && (
          <div className="maintenance-panel">
            {/* Drivers-styled Toolbar with Animated Dropdowns */}
            <div className="drivers-toolbar maintenance-toolbar">
              <FilterField label="Search" icon={Search} className="drivers-search">
                <span className="drivers-control">
                  <Search size={15} aria-hidden="true" />
                  <input
                    className="form-control"
                    aria-label="Search vehicles"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPageNumber(1);
                    }}
                    placeholder="Search by vehicle name or device ID…"
                  />
                  {search && (
                    <button
                      type="button"
                      className="drivers-control__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch("");
                        setPageNumber(1);
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
              </FilterField>

              <FilterField label="Inspection" icon={ShieldCheck}>
                <Dropdown
                  ariaLabel="Inspection status"
                  icon={ShieldCheck}
                  options={inspectionOptions}
                  value={inspectionFilter}
                  onChange={(v) => {
                    setInspectionFilter(v);
                    setPageNumber(1);
                  }}
                />
              </FilterField>

              <FilterField label="Registry" icon={Activity}>
                <Dropdown
                  ariaLabel="Registry status"
                  icon={Activity}
                  options={registryOptions}
                  value={registryFilter}
                  onChange={(v) => {
                    setRegistryFilter(v);
                    setPageNumber(1);
                  }}
                />
              </FilterField>

              {(search || inspectionFilter !== "ALL" || registryFilter !== "ALL") && (
                <button
                  type="button"
                  className="drivers-reset"
                  onClick={() => {
                    setSearch("");
                    setInspectionFilter("ALL");
                    setRegistryFilter("ALL");
                    setPageNumber(1);
                  }}
                >
                  <FilterX size={14} aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}

              <div className="maintenance-count-badge">
                <Layers size={13} aria-hidden="true" />
                <span>
                  Showing {filteredVehicles.length} of {totalVehiclesCount}
                </span>
              </div>
            </div>

            <div className="maintenance-table-wrap table-responsive">
              {state === "loading" ? (
                <div className="maintenance-state-wrap">
                  <LoadingIndicator variant="card" message="Loading fleet maintenance records…" />
                </div>
              ) : state === "error" ? (
                <div className="maintenance-state-wrap" role="alert">
                  <div className="maintenance-error-card">
                    <AlertTriangle className="error-icon" size={32} />
                    <div>
                      <h3>Fleet maintenance records unavailable</h3>
                      <p>Vehicle and maintenance data could not be loaded. Please try again later.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => void load()}>
                      <RotateCcw size={15} />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              ) : (
                <table className="table maintenance-table">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Truck className="th-ic" size={14} aria-hidden="true" />
                        <span>Vehicle</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Hash className="th-ic" size={14} aria-hidden="true" />
                        <span>Plate Number</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Activity className="th-ic" size={14} aria-hidden="true" />
                        <span>Registry Status</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <ClipboardCheck className="th-ic" size={14} aria-hidden="true" />
                        <span>Latest Inspection</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Wrench className="th-ic" size={14} aria-hidden="true" />
                        <span>Maintenance State</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Settings2 className="th-ic" size={14} aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVehicles.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="maintenance-empty-cell">
                        <div className="empty-cell-content">
                          <Truck size={36} className="text-muted" aria-hidden="true" />
                          <p>
                            No fleet vehicles matched your search or filter criteria.
                          </p>
                          {(search || inspectionFilter !== "ALL" || registryFilter !== "ALL") && (
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() => {
                                setSearch("");
                                setInspectionFilter("ALL");
                                setRegistryFilter("ALL");
                              }}
                            >
                              <FilterX size={13} />
                              <span>Clear filters</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredVehicles.map((vehicle) => {
                      const inspectionResult = vehicle.latest_inspection?.result;
                      const vehicleRecords = records.filter(
                        (r) => r.vehicle.device_id === vehicle.device_id,
                      );
                      const hasOpenRecords = vehicleRecords.some((r) =>
                        activeStatuses.has(r.status),
                      );

                      return (
                        <tr key={vehicle.device_id} className="maintenance-row">
                          <td>
                            <div className="maintenance-vehicle-cell">
                              <span className="vehicle-avatar">
                                <Car size={16} aria-hidden="true" />
                              </span>
                              <div className="maintenance-vehicle-info">
                                <strong className="vehicle-name">
                                  {vehicle.display_name}
                                </strong>
                                <small className="vehicle-id">
                                  {vehicle.device_id}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="maintenance-plate">
                              <Tag size={11} className="plate-ic" aria-hidden="true" />
                              <span>{vehicle.plate_number || "No Plate"}</span>
                            </span>
                          </td>
                          <td>
                            <span
                              className={`maintenance-pill maintenance-pill--${
                                vehicle.is_active ? "active" : "inactive"
                              }`}
                            >
                              {vehicle.is_active ? (
                                <CheckCircle2 size={11} aria-hidden="true" />
                              ) : (
                                <AlertCircle size={11} aria-hidden="true" />
                              )}
                              <span>{vehicle.is_active ? "Active" : "Inactive"}</span>
                            </span>
                          </td>
                          <td>
                            {inspectionResult ? (
                              <span
                                className={`maintenance-pill maintenance-pill--inspection-${inspectionResult.toLowerCase()}`}
                              >
                                {inspectionResult === "PASSED" ? (
                                  <ShieldCheck size={12} aria-hidden="true" />
                                ) : inspectionResult === "FAILED" ? (
                                  <ShieldAlert size={12} aria-hidden="true" />
                                ) : (
                                  <AlertTriangle size={12} aria-hidden="true" />
                                )}
                                <span>{label(inspectionResult)}</span>
                              </span>
                            ) : (
                              <span className="maintenance-text-muted">
                                <Clock size={11} aria-hidden="true" />
                                <span>Not inspected</span>
                              </span>
                            )}
                          </td>
                          <td>
                            {hasOpenRecords ? (
                              <span className="maintenance-state-badge maintenance-state-badge--active">
                                <span className="active-dot-ping" />
                                <AlertTriangle size={12} aria-hidden="true" />
                                <span>Active Job</span>
                              </span>
                            ) : (
                              <span className="maintenance-state-badge maintenance-state-badge--clear">
                                <Check size={12} aria-hidden="true" />
                                <span>Healthy</span>
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="maintenance-row-actions">
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm maintenance-action-btn"
                                onClick={() => {
                                  setFilter(vehicle.device_id);
                                  setTab("review");
                                }}
                              >
                                <Eye size={13} className="btn-ic" aria-hidden="true" />
                                <span>View History</span>
                                {hasOpenRecords && (
                                  <span
                                    className="badge-active-dot"
                                    title="Active maintenance in progress"
                                  />
                                )}
                              </button>
                              {canCreate && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm maintenance-action-btn maintenance-action-btn--primary"
                                  title={`Log maintenance for ${vehicle.display_name}`}
                                  onClick={() => openAddDrawerForVehicle(vehicle.device_id)}
                                >
                                  <Plus size={13} className="btn-ic" aria-hidden="true" />
                                  <span>Log PMS</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              )}
            </div>

            {/* Pagination matching Drivers module */}
            {state === "ready" && totalVehiclesCount > 0 && (
              <nav
                className="request-pagination driver-pagination maintenance-pagination"
                aria-label="Vehicle pages"
              >
              <span className="driver-pagination__info">
                Showing {totalVehiclesCount ? (pageNumber - 1) * MAINTENANCE_PAGE_SIZE + 1 : 0}–
                {Math.min(pageNumber * MAINTENANCE_PAGE_SIZE, totalVehiclesCount)} of {totalVehiclesCount}
              </span>
              <div>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={!vehiclesPage?.previous || pageNumber <= 1}
                  onClick={() => setPageNumber((value) => Math.max(1, value - 1))}
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <span className="driver-pagination__page">
                  Page {pageNumber} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={!vehiclesPage?.next || pageNumber >= totalPages}
                  onClick={() => setPageNumber((value) => value + 1)}
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </nav>
            )}
          </div>
        )}

        {/* Tab 2: Maintenance Review */}
        {tab === "review" && (
          <div className="maintenance-panel">
            {/* Drivers-styled Toolbar with Animated Dropdowns */}
            <div className="drivers-toolbar maintenance-toolbar maintenance-toolbar--review">
              <FilterField label="Vehicle" icon={Truck} className="drivers-search">
                <Dropdown
                  ariaLabel="Filter by vehicle"
                  icon={Truck}
                  options={vehicleOptions}
                  value={filter}
                  onChange={(v) => setFilter(v)}
                />
              </FilterField>

              <FilterField label="Status" icon={Wrench}>
                <Dropdown
                  ariaLabel="Filter by status"
                  icon={Wrench}
                  options={statusOptions}
                  value={statusFilter}
                  onChange={(v) => setStatusFilter(v)}
                />
              </FilterField>

              {(filter || statusFilter) && (
                <button
                  type="button"
                  className="drivers-reset"
                  onClick={() => {
                    setFilter("");
                    setStatusFilter("");
                  }}
                >
                  <FilterX size={14} aria-hidden="true" />
                  <span>Clear Filters</span>
                </button>
              )}

              {canCreate && (
                <button
                  type="button"
                  className="btn btn-primary drivers-add-btn maintenance-toolbar-add"
                  onClick={() => openAddDrawerForVehicle()}
                >
                  + New Maintenance Record
                </button>
              )}
            </div>

            {/* List of maintenance records */}
            <div className="maintenance-cards-list">
              {state === "loading" ? (
                <div className="maintenance-state-wrap">
                  <LoadingIndicator variant="card" message="Loading maintenance review records…" />
                </div>
              ) : state === "error" ? (
                <div className="maintenance-state-wrap" role="alert">
                  <div className="maintenance-error-card">
                    <AlertTriangle className="error-icon" size={32} />
                    <div>
                      <h3>Fleet maintenance records unavailable</h3>
                      <p>Maintenance review data could not be loaded. Please try again later.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => void load()}>
                      <RotateCcw size={15} />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="maintenance-empty-records">
                  <div className="empty-records-icon">
                    <ClipboardList size={40} aria-hidden="true" />
                  </div>
                  <h4>No maintenance records found</h4>
                  <p>
                    {filter || statusFilter
                      ? "No records match your selected vehicle or status filters."
                      : "No maintenance events have been created for this fleet yet."}
                  </p>
                  {canCreate && (
                    <button
                      type="button"
                      className="btn btn-primary drivers-add-btn mt-3"
                      onClick={() => openAddDrawerForVehicle()}
                    >
                      + Create first record
                    </button>
                  )}
                </div>
              ) : (
                filteredRecords.map((record) => {
                  const allowed = (status: MaintenanceStatus) =>
                    hasCapability(
                      user,
                      "MAINTENANCE",
                      (
                        {
                          SCHEDULED: "SCHEDULE",
                          IN_PROGRESS: "START",
                          COMPLETED: "COMPLETE",
                          CANCELLED: "CANCEL",
                          OPEN: "CREATE",
                        } as const
                      )[status],
                    );
                  const transitions = record.allowed_transitions.filter(allowed);
                  const toneConfig = statusTones[record.status] ?? statusTones.OPEN;
                  const StatusIcon = toneConfig.icon;

                  return (
                    <article className="maintenance-job-card" key={record.id}>
                      <div className="maintenance-job-card__header">
                        <div className="maintenance-job-card__title-group">
                          <span
                            className="maintenance-job-card__status"
                            style={{
                              backgroundColor: toneConfig.bg,
                              color: toneConfig.color,
                              borderColor: toneConfig.border,
                            }}
                          >
                            <StatusIcon size={12} aria-hidden="true" />
                            <span>{label(record.status)}</span>
                          </span>
                          <h4 className="maintenance-job-card__title">
                            <FileText size={16} className="title-ic" aria-hidden="true" />
                            <span>{record.title}</span>
                          </h4>
                        </div>
                        <div className="maintenance-job-card__vehicle-badge">
                          <Truck size={14} aria-hidden="true" />
                          <strong>{record.vehicle.display_name}</strong>
                          <span className="plate">
                            <Tag size={10} aria-hidden="true" />
                            <span>{record.vehicle.plate_number || record.vehicle.device_id}</span>
                          </span>
                        </div>
                      </div>

                      {record.notes && (
                        <div className="maintenance-job-card__notes">
                          <StickyNote size={14} className="notes-ic" aria-hidden="true" />
                          <p>{record.notes}</p>
                        </div>
                      )}

                      <div className="maintenance-job-card__meta">
                        <span title="Created timestamp">
                          <Clock size={13} aria-hidden="true" />
                          <span>Created: {new Date(record.created_at).toLocaleString()}</span>
                        </span>
                        <span title="Created by">
                          <User size={13} aria-hidden="true" />
                          <span>By: {record.created_by_name}</span>
                        </span>
                        {record.scheduled_at && (
                          <span className="scheduled-badge" title="Scheduled time">
                            <Calendar size={13} aria-hidden="true" />
                            <span>Scheduled: {new Date(record.scheduled_at).toLocaleString()}</span>
                          </span>
                        )}
                        {record.inspection && (
                          <span className="inspection-badge" title="Linked inspection">
                            <ClipboardCheck size={13} aria-hidden="true" />
                            <span>
                              Inspection #{record.inspection.id} ({label(record.inspection.result)})
                            </span>
                          </span>
                        )}
                      </div>

                      {transitions.length > 0 && (
                        <div className="maintenance-job-card__actions">
                          {transitions.includes("SCHEDULED") && (
                            <div className="maintenance-schedule-picker">
                              <label>
                                <Calendar size={13} aria-hidden="true" />
                                <span>Schedule date &amp; time:</span>
                              </label>
                              <input
                                className="form-control"
                                aria-label={`Schedule ${record.title}`}
                                type="datetime-local"
                                value={schedules[record.id] ?? ""}
                                onChange={(event) =>
                                  setSchedules((current) => ({
                                    ...current,
                                    [record.id]: event.target.value,
                                  }))
                                }
                              />
                            </div>
                          )}

                          <div className="maintenance-buttons-row">
                            {transitions.map((status) => (
                              <button
                                key={status}
                                className={`btn btn-sm ${
                                  status === "COMPLETED"
                                    ? "btn-success"
                                    : status === "CANCELLED"
                                    ? "btn-outline-danger"
                                    : status === "IN_PROGRESS"
                                    ? "btn-primary"
                                    : "btn-outline-secondary"
                                }`}
                                type="button"
                                disabled={pending}
                                onClick={() => void transition(record, status)}
                              >
                                {status === "SCHEDULED" ? (
                                  <>
                                    <Calendar size={13} aria-hidden="true" />
                                    <span>Schedule Record</span>
                                  </>
                                ) : status === "IN_PROGRESS" ? (
                                  <>
                                    <Play size={13} aria-hidden="true" />
                                    <span>{label(status)}</span>
                                  </>
                                ) : status === "COMPLETED" ? (
                                  <>
                                    <CheckCircle2 size={13} aria-hidden="true" />
                                    <span>{label(status)}</span>
                                  </>
                                ) : status === "CANCELLED" ? (
                                  <>
                                    <XCircle size={13} aria-hidden="true" />
                                    <span>{label(status)}</span>
                                  </>
                                ) : (
                                  label(status)
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Predictions Candidate Info - Fully scrollable, not cut off */}
        {tab === "predictions" && (
          <div className="maintenance-panel maintenance-panel--predictions">
            <div className="maintenance-candidate-card">
              <div className="candidate-header">
                <div className="candidate-icon">
                  <Sparkles size={28} aria-hidden="true" />
                </div>
                <div className="candidate-heading">
                  <span className="candidate-tag">
                    <Radio size={12} className="pulse-tag-icon" aria-hidden="true" />
                    <span>Sprint Boundary Evaluation</span>
                  </span>
                  <h3>ML Predictive Maintenance Status</h3>
                  <p>
                    The XGBoost predictive failure model remains a research and evaluation
                    candidate. In accordance with the project sprint boundaries, all maintenance jobs
                    in this module are human-managed and authoritative.
                  </p>
                </div>
              </div>

              <div className="candidate-features-grid">
                <div className="candidate-feature-box">
                  <Gauge size={20} className="feature-icon" aria-hidden="true" />
                  <strong>Direct Telemetry Intake</strong>
                  <p>Engine rpm, cooling temperature, oil pressure, and OBD-II trouble codes.</p>
                </div>
                <div className="candidate-feature-box">
                  <Clock size={20} className="feature-icon" aria-hidden="true" />
                  <strong>Operating Hours &amp; Mileage</strong>
                  <p>Threshold monitoring against manufacturer preventive service cycles.</p>
                </div>
                <div className="candidate-feature-box">
                  <Cpu size={20} className="feature-icon" aria-hidden="true" />
                  <strong>XGBoost Anomaly Classification</strong>
                  <p>Probability scoring for wear and tear anomalies prior to critical failure.</p>
                </div>
              </div>

              <div className="candidate-body">
                <h4 className="candidate-checklist-title">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>Authority &amp; System Integrity</span>
                </h4>
                <div className="candidate-checklist">
                  <div className="checklist-item">
                    <Check size={16} className="text-success" aria-hidden="true" />
                    <span>Human-managed PM records, work orders &amp; scheduling enabled</span>
                  </div>
                  <div className="checklist-item">
                    <Check size={16} className="text-success" aria-hidden="true" />
                    <span>Pre-trip and post-trip vehicle inspection links authoritatively active</span>
                  </div>
                  <div className="checklist-item">
                    <Info size={16} className="text-primary" aria-hidden="true" />
                    <span>
                      Automated XGBoost failure prediction is isolated as a candidate artifact
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add Maintenance Drawer (Styled matching dispatch-drawer design) */}
      {isCreateOpen && canCreate && (
        <div
          className="maintenance-backdrop"
          style={{ left: drawerLeft }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsCreateOpen(false);
          }}
        >
          <aside
            className="dispatch-drawer maintenance-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Create Maintenance Record"
          >
            <header className="dispatch-drawer__header">
              <div className="dispatch-title">
                <span className="dispatch-title-icon" aria-hidden="true">
                  <Wrench size={20} color="#fffaf4" />
                </span>
                <div className="dispatch-title-text">
                  <h2>Create Maintenance Record</h2>
                  <small>Record a repair work order or routine fleet preventive service.</small>
                </div>
              </div>
              <div className="dispatch-drawer__nav">
                <button
                  type="button"
                  className="btn btn-outline-secondary dispatch-icon-btn"
                  aria-label="Close form"
                  onClick={() => setIsCreateOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="dispatch-detail-body maintenance-drawer__body">
              <form className="maintenance-drawer__form" onSubmit={create}>
                {/* Section 1: Vehicle Assignment */}
                <div className="maintenance-drawer-section">
                  <div className="maintenance-drawer-section__header">
                    <span className="section-header-badge">
                      <Truck size={14} className="section-ic" aria-hidden="true" />
                      <span>Vehicle Assignment</span>
                    </span>
                  </div>

                  <div className="form-group mb-3 maintenance-field">
                    <label className="form-label maintenance-field__label" htmlFor="maintenance-vehicle-select">
                      <span className="label-with-icon">
                        <Car size={13} aria-hidden="true" />
                        <span>Select Target Vehicle</span>
                      </span>
                    </label>
                    <div className="maintenance-field__control">
                      <Car size={15} className="control-icon" aria-hidden="true" />
                      <select
                        id="maintenance-vehicle-select"
                        className="form-select has-icon"
                        aria-label="Vehicle"
                        value={vehicleId}
                        onChange={(event) => {
                          setVehicleId(event.target.value);
                          const v = vehicles.find((item) => item.device_id === event.target.value);
                          setInspectionId(
                            v?.latest_inspection?.id ? String(v.latest_inspection.id) : "",
                          );
                        }}
                        required
                      >
                        {vehicles.map((v) => (
                          <option key={v.device_id} value={v.device_id}>
                            {v.display_name} · {v.plate_number || v.device_id}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedVehicle && (
                    <div className="maintenance-drawer-vehicle-preview">
                      <div className="preview-avatar">
                        <Car size={20} aria-hidden="true" />
                      </div>
                      <div className="preview-info">
                        <strong>{selectedVehicle.display_name}</strong>
                        <div className="preview-badges">
                          <span className="preview-plate">
                            <Tag size={11} aria-hidden="true" />
                            <span>
                              {selectedVehicle.plate_number || selectedVehicle.device_id}
                            </span>
                          </span>
                          <span
                            className={`preview-status preview-status--${
                              selectedVehicle.is_active ? "active" : "inactive"
                            }`}
                          >
                            {selectedVehicle.is_active ? (
                              <CheckCircle2 size={11} aria-hidden="true" />
                            ) : (
                              <AlertCircle size={11} aria-hidden="true" />
                            )}
                            <span>
                              {selectedVehicle.is_active ? "Active Asset" : "Inactive Asset"}
                            </span>
                          </span>
                          {selectedVehicle.latest_inspection && (
                            <span
                              className={`preview-inspection preview-inspection--${selectedVehicle.latest_inspection.result.toLowerCase()}`}
                            >
                              <ShieldCheck size={11} aria-hidden="true" />
                              <span>
                                {label(selectedVehicle.latest_inspection.result)}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedVehicle?.latest_inspection && (
                    <div className="form-group mt-3 maintenance-field">
                      <label className="form-label maintenance-field__label" htmlFor="maintenance-inspection-origin">
                        <span className="label-with-icon">
                          <ClipboardCheck size={13} aria-hidden="true" />
                          <span>Linked Inspection Origin (Optional)</span>
                        </span>
                      </label>
                      <div className="maintenance-field__control">
                        <ClipboardCheck size={15} className="control-icon" aria-hidden="true" />
                        <select
                          id="maintenance-inspection-origin"
                          className="form-select has-icon"
                          aria-label="Linked inspection"
                          value={inspectionId}
                          onChange={(event) => setInspectionId(event.target.value)}
                        >
                          <option value="">General / Unlinked Service Record</option>
                          <option value={selectedVehicle.latest_inspection.id}>
                            Inspection #{selectedVehicle.latest_inspection.id} ·{" "}
                            {label(selectedVehicle.latest_inspection.result)} (
                            {selectedVehicle.latest_inspection.inspection_date})
                          </option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 2: Work Order Details */}
                <div className="maintenance-drawer-section">
                  <div className="maintenance-drawer-section__header">
                    <span className="section-header-badge">
                      <FileText size={14} className="section-ic" aria-hidden="true" />
                      <span>Work Order Details</span>
                    </span>
                  </div>

                  <div className="form-group mb-3 maintenance-field">
                    <label className="form-label maintenance-field__label" htmlFor="maintenance-summary-input">
                      <span className="label-with-icon">
                        <Tag size={13} aria-hidden="true" />
                        <span>Summary</span>
                      </span>
                    </label>
                    <div className="maintenance-field__control">
                      <Tag size={15} className="control-icon" aria-hidden="true" />
                      <input
                        id="maintenance-summary-input"
                        className="form-control has-icon"
                        aria-label="Summary"
                        placeholder="e.g. Brake pad replacement, 10,000 km routine PMS"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={160}
                        required
                      />
                    </div>
                  </div>

                  {/* Quick Preset Templates */}
                  <div className="maintenance-presets">
                    <span className="presets-label">
                      <Sparkles size={12} aria-hidden="true" />
                      <span>Quick presets:</span>
                    </span>
                    <div className="presets-list">
                      {PRESET_OPTIONS.map(({ text: preset, icon: PresetIcon }) => (
                        <button
                          key={preset}
                          type="button"
                          className="preset-chip"
                          onClick={() => setTitle(preset)}
                        >
                          <PresetIcon size={12} aria-hidden="true" />
                          <span>{preset}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section 3: Diagnostic Notes */}
                <div className="maintenance-drawer-section">
                  <div className="maintenance-drawer-section__header">
                    <span className="section-header-badge">
                      <StickyNote size={14} className="section-ic" aria-hidden="true" />
                      <span>Observations &amp; Findings</span>
                    </span>
                  </div>

                  <div className="form-group maintenance-field">
                    <label className="form-label maintenance-field__label" htmlFor="maintenance-notes-input">
                      <span className="label-with-icon">
                        <FileText size={13} aria-hidden="true" />
                        <span>Technician Findings, Parts Required, or Mechanic Observations</span>
                      </span>
                    </label>
                    <div className="maintenance-field__control maintenance-field__control--textarea">
                      <StickyNote size={15} className="control-icon control-icon--textarea" aria-hidden="true" />
                      <textarea
                        id="maintenance-notes-input"
                        className="form-control has-icon"
                        aria-label="Notes & Observations"
                        placeholder="Enter detailed description, symptoms observed, replacement parts needed, or mechanic findings…"
                        rows={4}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer in dispatch-actions-bar style */}
                <footer className="dispatch-drawer__footer maintenance-drawer__footer">
                  <div className="dispatch-actions-bar">
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setIsCreateOpen(false)}
                    >
                      <X size={15} aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={pending || !vehicleId}
                    >
                      {pending ? (
                        <>
                          <Loader2 className="animate-spin" size={15} aria-hidden="true" />
                          <span>Creating…</span>
                        </>
                      ) : (
                        <>
                          <Plus size={15} aria-hidden="true" />
                          <span>Create Open Record</span>
                        </>
                      )}
                    </button>
                  </div>
                </footer>
              </form>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
