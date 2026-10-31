import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Link,
  Redirect,
  Route,
  Switch,
  useHistory,
  useParams,
} from "react-router-dom";
import {
  Activity,
  Banknote,
  Building2,
  CalendarClock,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Coins,
  Factory,
  Fuel,
  Gauge,
  Hash,
  Palette,
  Settings2,
  Tag,
  Wrench,
  AlertCircle,
  AlertTriangle,
  Bike,
  Briefcase,
  Bus,
  Car,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Cog,
  Download,
  Eye,
  FileText,
  Fingerprint,
  FilterX,
  History,
  Inbox,
  Info,
  LayoutDashboard,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Power,
  Receipt,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Upload,
  Users,
  Weight,
  X,
  XCircle,
  type LucideIcon,
  Armchair,
  CalendarCheck,
  CalendarX,
  CircleDot,
  Disc,
  Droplets,
  FileUp,
  LifeBuoy,
  Lightbulb,
  Paperclip,
  StickyNote,
} from "lucide-react";
import { createPortal } from "react-dom";
import { useAuth } from "../../contexts/AuthContext";
import LiveVehicleMap from "../../components/LiveVehicleMap";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  StatusBadge,
  vehicleStatusTone,
  freshnessTone,
} from "../../components/common/StatusBadge";
import { useVehicleStatus } from "../../hooks/useVehicleStatus";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import { humanize } from "../../utils/text";
import { ApiError, apiBaseUrl } from "../../services/api";
import type { Role } from "../../services/auth";
import {
  changeVehicleStatus,
  createVehicle,
  createVehicleDocument,
  createVehicleInspection,
  documentTypes,
  editVehicle,
  fuelGradesByType,
  fuelTypes,
  getVehicle,
  getVehicleDocuments,
  getVehicleInspections,
  getVehicles,
  inspectionConditions,
  inspectionResults,
  inspectionTypes,
  ownershipTypes,
  transmissionTypes,
  vehicleTypes,
  type DocumentPage,
  type FuelGrade,
  type FuelType,
  type InspectionPage,
  type Vehicle,
  type VehicleInspection,
} from "../../services/vehicles";

const canEdit = (role: Role) =>
  role === "FLEET_ADMIN" || role === "FLEET_MANAGER";

const vehicleTypeIcon = (type: string): LucideIcon =>
  /truck|pickup|lorry/i.test(type)
    ? Truck
    : /van|bus|shuttle/i.test(type)
      ? Bus
      : /motor|bike/i.test(type)
        ? Bike
        : Car;
const inspectionIcon = (result: string): LucideIcon => {
  const key = result.toLowerCase();
  return key === "passed"
    ? CheckCircle2
    : key === "failed"
      ? XCircle
      : AlertTriangle;
};
const healthIcon = (health: string): LucideIcon => {
  const key = health.toLowerCase();
  return key === "current"
    ? ShieldCheck
    : key === "expiring_soon"
      ? Clock
      : key === "expired"
        ? ShieldAlert
        : Info;
};
const TAB_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  acquisition: Receipt,
  compliance: ShieldCheck,
  inspections: ClipboardCheck,
  documents: FileText,
  activity: Activity,
};
/** Positions drawers to the right of the sidebar (same approach as Drivers). */
function useContentLeft(active: boolean, anchor: RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(0);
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

type DropdownOption = { value: string; label: string };

/** Animated replacement for the native <select> (same behavior as Drivers). */
function Dropdown({
  options,
  value,
  defaultValue = "",
  onChange,
  icon: Icon,
  name,
  ariaLabel,
  disabled = false,
  className = "",
}: {
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  icon?: LucideIcon;
  name?: string;
  ariaLabel: string;
  disabled?: boolean;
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
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === current),
  );

  const openMenu = () => {
    if (disabled) return;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      className={`drv-dd${open ? " is-open" : ""}${up ? " drv-dd--up" : ""}${disabled ? " is-disabled" : ""} ${className}`}
    >
      <select
        aria-label={ariaLabel}
        name={name}
        value={current}
        disabled={disabled}
        onChange={(e) => choose(e.target.value)}
        tabIndex={-1}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="drv-dd__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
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
              onClick={(event) => {
                event.preventDefault();
                choose(option.value);
              }}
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

function VhField({
  label,
  icon: FieldIcon,
  className = "",
  children,
}: {
  label: string;
  icon: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`vh-field ${className}`}>
      <span className="vh-field__label">
        <FieldIcon size={12} aria-hidden="true" />
        {label}
      </span>
      {children}
    </label>
  );
}

function VehicleList() {
  const { user } = useAuth();
  const canInspect = Boolean(user?.capabilities?.includes("INSPECTIONS.CREATE"));
  const [page, setPage] = useState<Awaited<
    ReturnType<typeof getVehicles>
  > | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [drawerMode, setDrawerMode] = useState<
    "overview" | "inspections" | "documents" | "add" | "edit"
  >("overview");
  const [menuDeviceId, setMenuDeviceId] = useState("");
  const [creating, setCreating] = useState(false);
  const pageRef = useRef<HTMLElement>(null);
  const drawerLeft = useContentLeft(
    creating || selectedDeviceId !== "",
    pageRef,
  );
  const [menuPos, setMenuPos] = useState<{
    top?: number;
    bottom?: number;
    right: number;
    up: boolean;
  } | null>(null);
  const [menuClosing, setMenuClosing] = useState(false);
  const menuTimer = useRef<number | null>(null);
  const closeMenu = () => {
    if (!menuDeviceId || menuClosing) return;
    setMenuClosing(true);
    menuTimer.current = window.setTimeout(() => {
      setMenuDeviceId("");
      setMenuClosing(false);
    }, 130);
  };
  const toggleMenu = (
    event: ReactMouseEvent<HTMLButtonElement>,
    deviceId: string,
  ) => {
    if (menuTimer.current) window.clearTimeout(menuTimer.current);
    setMenuClosing(false);
    if (menuDeviceId === deviceId) {
      setMenuDeviceId("");
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const up = window.innerHeight - rect.bottom < 240 && rect.top > 240;
    setMenuPos({
      right: Math.max(8, window.innerWidth - rect.right),
      up,
      ...(up
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
    setMenuDeviceId(deviceId);
  };
  useEffect(
    () => () => {
      if (menuTimer.current) window.clearTimeout(menuTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (!menuDeviceId) return;
    const outside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest(".vh-menu") || target.closest(".vehicle-row-menu-toggle"))
        return;
      closeMenu();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    const dismiss = () => setMenuDeviceId("");
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuDeviceId, menuClosing]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPageError, setNextPageError] = useState(false);
  const [statusBusy, setStatusBusy] = useState("");
  const [statusError, setStatusError] = useState("");
  const { confirm: confirmAction, ConfirmModalComponent } = useConfirmModal();
  const statusController = useRef<AbortController | null>(null);
  const nextPageController = useRef<AbortController | null>(null);
  const requestGeneration = useRef(0);
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const queryRef = useRef(query);
  const lastLiveSearch = useRef(search);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);
  useEffect(() => {
    const generation = ++requestGeneration.current;
    nextPageController.current?.abort();
    nextPageController.current = null;
    const controller = new AbortController();
    getVehicles(query, controller.signal)
      .then((result) => {
        if (generation === requestGeneration.current) setPage(result);
      })
      .catch((reason: unknown) => {
        if (
          generation === requestGeneration.current &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        )
          setError(true);
      });
    return () => controller.abort();
  }, [query]);
  useEffect(() => {
    if (search === lastLiveSearch.current) return;
    lastLiveSearch.current = search;
    const timeout = window.setTimeout(() => {
      const values = new URLSearchParams(queryRef.current);
      const nextSearch = search.trim();
      if (nextSearch) values.set("search", nextSearch);
      else values.delete("search");
      values.delete("page");
      const nextQuery = values.toString();
      if (nextQuery === queryRef.current) return;
      setSelectedDeviceId("");
      setPage(null);
      setError(false);
      setQuery(nextQuery);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);
  useEffect(
    () => () => {
      statusController.current?.abort();
      nextPageController.current?.abort();
    },
    [],
  );
  const updateFilters = (nextActive: string, nextType: string) => {
    setActiveFilter(nextActive);
    setTypeFilter(nextType);
    const values = new URLSearchParams(queryRef.current);
    if (nextActive) values.set("is_active", nextActive);
    else values.delete("is_active");
    if (nextType) values.set("vehicle_type", nextType);
    else values.delete("vehicle_type");
    values.delete("page");
    const nextQuery = values.toString();
    if (nextQuery === queryRef.current) return;
    setSelectedDeviceId("");
    setPage(null);
    setError(false);
    setQuery(nextQuery);
  };
  const toggleStatus = async (vehicle: Vehicle) => {
    const action = vehicle.is_active ? "deactivate" : "reactivate";
    const ok = await confirmAction({
      title: `${action === "deactivate" ? "Deactivate" : "Reactivate"} vehicle`,
      message: `Are you sure you want to ${action} ${vehicle.display_name} (${vehicle.device_id})?`,
      variant: "danger",
      confirmText: action === "deactivate" ? "Deactivate" : "Reactivate",
    });
    if (statusBusy || !ok) return;
    setStatusBusy(vehicle.device_id);
    setStatusError("");
    const controller = new AbortController();
    statusController.current = controller;
    try {
      const updated = await changeVehicleStatus(
        vehicle.device_id,
        !vehicle.is_active,
        controller.signal,
      );
      setPage((current) =>
        current
          ? {
              ...current,
              results: current.results.map((item) =>
                item.device_id === updated.device_id ? updated : item,
              ),
            }
          : current,
      );
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError"))
        setStatusError(`Unable to ${action} ${vehicle.display_name}.`);
    } finally {
      if (statusController.current === controller) {
        statusController.current = null;
        setStatusBusy("");
      }
    }
  };
  const readableType = (value: Vehicle["vehicle_type"]) => humanize(value);
  const makeModel = (vehicle: Vehicle) =>
    [vehicle.manufacturer, vehicle.model].filter(Boolean).join(" ");
  const openDrawer = (
    deviceId: string,
    mode: typeof drawerMode = "overview",
  ) => {
    setSelectedDeviceId(deviceId);
    setDrawerMode(mode);
    setMenuDeviceId("");
  };
  const selectedVehicle =
    page?.results.find((vehicle) => vehicle.device_id === selectedDeviceId) ??
    null;
  const exportLoadedVehicles = () => {
    if (!page?.results.length) return;
    const escape = (value: unknown) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;
    const headings = [
      "Display Name",
      "Device ID",
      "Plate Number",
      "VIN",
      "Vehicle Type",
      "Manufacturer",
      "Model",
      "Model Year",
      "Passenger Capacity",
      "Payload Capacity (kg)",
      "GVWR (kg)",
      "Ownership Type",
      "Supplier",
      "Acquisition Date",
      "Status",
    ];
    const rows = page.results.map((vehicle) => [
      vehicle.display_name,
      vehicle.device_id,
      vehicle.plate_number,
      vehicle.vin,
      vehicle.vehicle_type,
      vehicle.manufacturer,
      vehicle.model,
      vehicle.model_year ?? "",
      vehicle.passenger_capacity ?? "",
      vehicle.payload_capacity_kg ?? "",
      vehicle.gvwr_kg ?? "",
      vehicle.ownership_type,
      vehicle.supplier_name,
      vehicle.acquisition_date ?? "",
      vehicle.is_active ? "Active" : "Inactive",
    ]);
    const blob = new Blob(
      [[headings, ...rows].map((row) => row.map(escape).join(",")).join("\n")],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vehicles-loaded.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  const loadMore = useCallback(() => {
    if (!page?.next || nextPageController.current) return;
    const generation = requestGeneration.current;
    const controller = new AbortController();
    nextPageController.current = controller;
    setLoadingMore(true);
    setNextPageError(false);
    getVehicles(new URL(page.next).search.slice(1), controller.signal)
      .then((nextPage) => {
      if (generation !== requestGeneration.current) return;
        setPage((current) => {
        if (!current) return current;
          const existing = new Set(
            current.results.map((vehicle) => vehicle.device_id),
          );
          return {
            ...current,
            count: nextPage.count,
            next: nextPage.next,
            results: [
              ...current.results,
              ...nextPage.results.filter(
                (vehicle) => !existing.has(vehicle.device_id),
              ),
            ],
          };
      });
      })
      .catch((reason: unknown) => {
        if (
          generation === requestGeneration.current &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        )
          setNextPageError(true);
      })
      .finally(() => {
        if (nextPageController.current === controller) {
          nextPageController.current = null;
          setLoadingMore(false);
        }
    });
  }, [page]);
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !page?.next || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { root: tableWrapRef.current, rootMargin: "0px 0px 120px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore, page?.next]);
  const statusOptions: DropdownOption[] = [
    { value: "", label: "All" },
    { value: "true", label: "Active" },
    { value: "false", label: "Inactive" },
  ];
  const typeOptions: DropdownOption[] = [
    { value: "", label: "All" },
    ...vehicleTypes.map((value) => ({ value, label: readableType(value) })),
  ];
  const menuVehicle = page?.results.find(
    (item) => item.device_id === menuDeviceId,
  );

  return (
    <>
      {ConfirmModalComponent}
      <section
        ref={pageRef}
        className="vehicle-registry-page vehicle-registry-page--workspace vh-page"
      >
        <div className="transport-sticky-header">
          <div className="page-banner-sticky">
            <header className="page-banner">
              <div className="page-banner__icon">
                <Car />
              </div>
              <div className="page-banner__text">
                <p className="page-banner__crumb">Fleet &amp; Safety / Vehicles</p>
                <h1 className="page-banner__title">Vehicles</h1>
              </div>
              {user?.role === "FLEET_ADMIN" && (
                <button
                  type="button"
                  className="btn btn-primary drivers-add-btn"
                  onClick={() => {
                    setSelectedDeviceId("");
                    setCreating(true);
                  }}
                >
                  + Add Vehicle
                </button>
              )}
            </header>
          </div>
        </div>
        <div className="vh-toolbar">
          <VhField label="Search vehicles" icon={Search} className="vh-search">
            <span className="vh-control">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                aria-label="Search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, device ID, plate, VIN, supplier or PO"
              />
              {search && (
                <button
                  type="button"
                  className="vh-control__clear"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <X size={13} />
                </button>
              )}
            </span>
          </VhField>
          <VhField label="Status" icon={Activity}>
            <Dropdown
              ariaLabel="Status"
              icon={Activity}
              options={statusOptions}
              value={activeFilter}
              onChange={(next) => updateFilters(next, typeFilter)}
            />
          </VhField>
          <VhField label="Vehicle Type" icon={Car}>
            <Dropdown
              ariaLabel="Vehicle Type"
              icon={Car}
              options={typeOptions}
              value={typeFilter}
              onChange={(next) => updateFilters(activeFilter, next)}
            />
          </VhField>
          {(search || activeFilter || typeFilter) && (
            <button
              type="button"
              className="vh-reset"
              onClick={() => {
                setSearch("");
                updateFilters("", "");
              }}
            >
              <FilterX size={14} aria-hidden="true" />
              Reset
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary vh-export"
            disabled={!page?.results.length}
            onClick={exportLoadedVehicles}
          >
            <Download size={14} aria-hidden="true" />
            Export Loaded Vehicles
          </button>
        </div>
        {statusError && (
          <p role="alert" className="message message--error vh-alert">
            <AlertCircle size={16} aria-hidden="true" />
            {statusError}
          </p>
        )}
        <div
          className="vehicle-registry-workspace"
        >
          <div className="vehicle-registry-list-panel">
            <div className="vh-list-head">
              <strong>
                <Car size={15} aria-hidden="true" />
                Vehicle registry
              </strong>
              <span>
                <Info size={12} aria-hidden="true" />
                Select a vehicle to open its record
              </span>
            </div>
            <div ref={tableWrapRef} className="vehicle-table-wrap table-responsive">
              <table className="vehicle-table table">
                <thead>
                  <tr>
                    <th scope="col"><span className="vh-th"><Car size={12} aria-hidden="true" />Vehicle</span></th>
                    <th scope="col"><span className="vh-th"><Fingerprint size={12} aria-hidden="true" />Plate</span></th>
                    <th scope="col"><span className="vh-th"><Truck size={12} aria-hidden="true" />Type</span></th>
                    <th scope="col"><span className="vh-th"><Cog size={12} aria-hidden="true" />Make / Model</span></th>
                    <th scope="col"><span className="vh-th"><Users size={12} aria-hidden="true" />Capacity</span></th>
                    <th scope="col"><span className="vh-th"><ClipboardCheck size={12} aria-hidden="true" />Inspection</span></th>
                    <th scope="col"><span className="vh-th"><ShieldCheck size={12} aria-hidden="true" />Compliance Records</span></th>
                    <th scope="col"><span className="vh-th"><FileText size={12} aria-hidden="true" />Documents</span></th>
                    <th scope="col"><span className="vh-th"><Activity size={12} aria-hidden="true" />Status</span></th>
                    <th scope="col"><span className="vh-th"><MoreVertical size={12} aria-hidden="true" />Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {!page && !error && (
                    <tr>
                      <td colSpan={10} className="vehicle-table-state">
                        <LoadingIndicator
                          variant="card"
                          message="Loading vehicles…"
                        />
                      </td>
                    </tr>
                  )}
                  {error && (
                    <tr>
                      <td
                        colSpan={10}
                        className="vehicle-table-state vehicle-table-state--error"
                      >
                        <div className="vh-state vh-state--danger">
                          <span className="vh-state__icon">
                            <AlertCircle size={22} aria-hidden="true" />
                          </span>
                          <strong role="alert">Unable to load vehicles.</strong>
                          <p>Check your connection and try again.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {page?.results.length === 0 && (
                    <tr>
                      <td colSpan={10} className="vehicle-table-state">
                        <div className="vh-state">
                          <span className="vh-state__icon">
                            <Inbox size={22} aria-hidden="true" />
                          </span>
                          <strong>No vehicles match these filters.</strong>
                          <p>Try changing or resetting the filters.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {page?.results.map((vehicle, index) => {
                    const TypeIcon = vehicleTypeIcon(vehicle.vehicle_type);
                    const InspIcon = vehicle.latest_inspection
                      ? inspectionIcon(vehicle.latest_inspection.result)
                      : null;
                    const HealthIcon = healthIcon(vehicle.document_health);
                    return (
                      <tr
                        key={vehicle.device_id}
                        className={`vh-row${selectedDeviceId === vehicle.device_id ? " selected" : ""}`}
                        style={
                          { "--i": Math.min(index, 12) } as CSSProperties
                        }
                      >
                        <td>
                          <div className="vh-vehicle">
                            <span
                              className={`vh-vehicle__icon vh-vehicle__icon--${vehicle.is_active ? "active" : "inactive"}`}
                            >
                              <TypeIcon size={18} aria-hidden="true" />
                            </span>
                            <div className="vh-vehicle__text">
                              <button
                                type="button"
                                className="btn btn-outline-secondary vehicle-table-name"
                                onClick={() => openDrawer(vehicle.device_id)}
                              >
                                {vehicle.display_name}
                              </button>
                              <small>{vehicle.device_id}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="vh-plate">{vehicle.plate_number}</span>
                        </td>
                        <td>
                          <span className="vh-type">
                            {readableType(vehicle.vehicle_type)}
                          </span>
                        </td>
                        <td>
                          {makeModel(vehicle) || (
                            <span className="vehicle-table-unavailable">
                              Unavailable
                            </span>
                          )}
                          {vehicle.model_year && (
                            <small>{vehicle.model_year}</small>
                          )}
                        </td>
                        <td>
                          <span className="vh-cap">
                            <Users size={13} aria-hidden="true" />
                            <span>Pax: {vehicle.passenger_capacity ?? "—"}</span>
                          </span>
                          <span className="vh-cap vh-cap--sub">
                            <Weight size={13} aria-hidden="true" />
                            <span>
                              Payload:{" "}
                              {vehicle.payload_capacity_kg
                                ? `${vehicle.payload_capacity_kg} kg`
                                : "—"}
                            </span>
                          </span>
                        </td>
                        <td>
                          {vehicle.latest_inspection && InspIcon ? (
                            <>
                              <span
                                className={`inspection-result inspection-result--${vehicle.latest_inspection.result.toLowerCase()}`}
                              >
                                <InspIcon size={13} aria-hidden="true" />
                                {humanize(vehicle.latest_inspection.result)}
                              </span>
                              <small>
                                {new Date(
                                  `${vehicle.latest_inspection.inspection_date}T00:00:00`,
                                ).toLocaleDateString()}
                              </small>
                            </>
                          ) : (
                            <span className="vehicle-table-unavailable">
                              No inspections
                            </span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`document-health document-health--${vehicle.document_health.toLowerCase()}`}
                            title="Based only on compliance records stored in FTMS"
                          >
                            <HealthIcon size={13} aria-hidden="true" />
                            {humanize(vehicle.document_health)}
                          </span>
                        </td>
                        <td>
                          {vehicle.document_count ? (
                            <span className="vh-docs">
                              <FileText size={13} aria-hidden="true" />
                              {`${vehicle.document_count} doc${vehicle.document_count === 1 ? "" : "s"}`}
                            </span>
                          ) : (
                            <span className="vehicle-table-unavailable">
                              No documents
                            </span>
                          )}
                        </td>
                        <td>
                          <StatusBadge
                            status={vehicle.is_active ? "active" : "inactive"}
                            tone={
                              vehicleStatusTone[
                                vehicle.is_active ? "active" : "inactive"
                              ]
                            }
                          />
                        </td>
                        <td>
                          <div className="vehicle-row-menu">
                            <button
                              type="button"
                              className="btn btn-outline-secondary vehicle-row-menu-toggle"
                              aria-label={`More actions for ${vehicle.display_name}`}
                              aria-haspopup="menu"
                              aria-expanded={menuDeviceId === vehicle.device_id}
                              onClick={(event) =>
                                toggleMenu(event, vehicle.device_id)
                              }
                              onKeyDown={(event) => {
                                if (event.key === "Escape") closeMenu();
                              }}
                            >
                              <MoreVertical size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div ref={loadMoreRef} className="vehicle-load-more-sentinel">
                {loadingMore && (
                  <LoadingIndicator
                    size="sm"
                    message="Loading more vehicles…"
                  />
                )}
                {nextPageError && (
                  <>
                    <span role="alert">Unable to load more vehicles.</span>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={loadMore}
                    >
                      <RefreshCw size={12} aria-hidden="true" />
                      Retry
                    </button>
                  </>
                )}
              </div>
            </div>
            {page && (
              <div className="vehicle-pagination vehicle-list-summary">
                <span className="vh-summary">
                  <Car size={13} aria-hidden="true" />
                  {page.count} vehicle{page.count === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>
        </div>
        {selectedVehicle && (
          <div
            className="vh-backdrop"
            style={{ left: drawerLeft }}
            onMouseDown={(event) => {
              if (drawerMode !== "edit" && event.target === event.currentTarget)
                setSelectedDeviceId("");
            }}
          >
            {drawerMode === "edit" ? (
              <aside
                className="vehicle-details-drawer vehicle-edit-drawer vh-drawer"
                role="dialog"
                aria-modal="true"
                aria-label={`Edit ${selectedVehicle.display_name}`}
              >
                <header>
                  <span className="vh-drawer__icon" style={{ color: "#fffaf4" }}>
                    <Pencil size={20} color="#fffaf4" aria-hidden="true" />
                  </span>
                  <div className="vh-drawer__title">
                    <small>Vehicle record</small>
                    <h2>Edit Vehicle</h2>
                    <span>{selectedVehicle.device_id}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-secondary vh-drawer__close"
                    aria-label="Close Edit Vehicle"
                    onClick={() => setSelectedDeviceId("")}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </header>
                <div className="vehicle-drawer-body">
                  <VehicleForm
                    editing
                    embedded
                    initialVehicle={selectedVehicle}
                    targetDeviceId={selectedVehicle.device_id}
                    onCancel={() => setDrawerMode("overview")}
                    onSaved={(saved) => {
                      setPage((current) =>
                        current
                          ? {
                              ...current,
                              results: current.results.map((item) =>
                                item.device_id === saved.device_id
                                  ? saved
                                  : item,
                              ),
                            }
                          : current,
                      );
                      setDrawerMode("overview");
                    }}
                  />
                </div>
              </aside>
            ) : (
              <VehicleDrawer
                key={`${selectedVehicle.device_id}-${drawerMode}`}
                vehicle={selectedVehicle}
                role={user?.role}
                busy={statusBusy === selectedVehicle.device_id}
                initialMode={drawerMode}
                onEdit={() => setDrawerMode("edit")}
                onInspectionCreated={(inspection) =>
                  setPage((current) =>
                    current
                      ? {
                          ...current,
                          results: current.results.map((item) =>
                            item.device_id === selectedVehicle.device_id
                              ? { ...item, latest_inspection: inspection }
                              : item,
                          ),
                        }
                      : current,
                  )
                }
                onClose={() => setSelectedDeviceId("")}
                onToggle={() => void toggleStatus(selectedVehicle)}
              />
            )}
          </div>
        )}
        {creating && (
          <div className="vh-backdrop" style={{ left: drawerLeft }}>
            <aside
              className="vehicle-details-drawer vehicle-create-drawer vh-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Add Vehicle"
            >
              <header>
                <span className="vh-drawer__icon" style={{ color: "#fffaf4" }}>
                  <Plus size={20} color="#fffaf4" aria-hidden="true" />
                </span>
                <div className="vh-drawer__title">
                  <h2>Add Vehicle</h2>
                  <small>Register a vehicle and its compliance records.</small>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary vh-drawer__close"
                  aria-label="Close Add Vehicle"
                  onClick={() => setCreating(false)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              <div className="vehicle-drawer-body">
                <VehicleForm
                  embedded
                  onCancel={() => setCreating(false)}
                  onSaved={(saved) => {
                    setCreating(false);
                    setPage((current) =>
                      current
                        ? {
                            ...current,
                            count: current.count + 1,
                            results: [saved, ...current.results],
                          }
                        : current,
                    );
                    setSelectedDeviceId(saved.device_id);
                    setDrawerMode("overview");
                  }}
                />
              </div>
            </aside>
          </div>
        )}
      </section>
      {menuVehicle &&
        menuPos &&
        createPortal(
          <div
            role="menu"
            className={`vh-menu vehicle-row-menu-popover${menuPos.up ? " vh-menu--up vehicle-row-menu-popover--above" : ""}${menuClosing ? " is-closing" : ""}`}
            style={{
              top: menuPos.top,
              bottom: menuPos.bottom,
              right: menuPos.right,
            }}
          >
            <button
              className="vh-menu__item"
              role="menuitem"
              type="button"
              style={{ animationDelay: "0ms" }}
              onClick={() => openDrawer(menuVehicle.device_id)}
            >
              <Eye size={14} aria-hidden="true" />
              View vehicle
            </button>
            {user && canEdit(user.role) && (
              <>
                <button
                  className="vh-menu__item"
                  role="menuitem"
                  type="button"
                  style={{ animationDelay: "14ms" }}
                  onClick={() => openDrawer(menuVehicle.device_id, "edit")}
                >
                  <Pencil size={14} aria-hidden="true" />
                  Edit vehicle
                </button>
                <button
                  className="vh-menu__item"
                  role="menuitem"
                  type="button"
                  style={{ animationDelay: "28ms" }}
                  onClick={() => openDrawer(menuVehicle.device_id, "documents")}
                >
                  <Upload size={14} aria-hidden="true" />
                  Upload document
                </button>
              </>
            )}
            {canInspect && (
              <button
                className="vh-menu__item"
                role="menuitem"
                type="button"
                style={{ animationDelay: "42ms" }}
                onClick={() => openDrawer(menuVehicle.device_id, "add")}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                Add inspection
              </button>
            )}
            {user?.role === "FLEET_ADMIN" && (
              <button
                className={`vh-menu__item${menuVehicle.is_active ? " vh-menu__item--danger" : ""}`}
                role="menuitem"
                type="button"
                style={{ animationDelay: "56ms" }}
                disabled={Boolean(statusBusy)}
                onClick={() => {
                  setMenuDeviceId("");
                  void toggleStatus(menuVehicle);
                }}
              >
                <Power size={14} aria-hidden="true" />
                {statusBusy === menuVehicle.device_id
                  ? "Updating…"
                  : menuVehicle.is_active
                    ? "Deactivate"
                    : "Reactivate"}
              </button>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

export function VehicleDrawer({
  vehicle,
  role,
  busy,
  initialMode,
  onEdit,
  onInspectionCreated,
  onClose,
  onToggle,
}: {
  vehicle: Vehicle;
  role?: Role;
  busy: boolean;
  initialMode: "overview" | "inspections" | "documents" | "add";
  onEdit: () => void;
  onInspectionCreated: (inspection: VehicleInspection) => void;
  onClose: () => void;
  onToggle: () => void;
}) {
  const { user } = useAuth();
  const canInspect = Boolean(
    user?.capabilities?.includes("INSPECTIONS.CREATE"),
  );
  const closeRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<
    | "overview"
    | "acquisition"
    | "compliance"
    | "inspections"
    | "documents"
    | "activity"
  >(
    initialMode === "documents"
      ? "documents"
      : initialMode === "overview"
        ? "overview"
        : "inspections",
  );
  const [adding, setAdding] = useState(initialMode === "add");
  const [inspectionPage, setInspectionPage] = useState<InspectionPage | null>(
    null,
  );
  const [inspectionQuery, setInspectionQuery] = useState("");
  const [inspectionReload, setInspectionReload] = useState(0);
  const [inspectionState, setInspectionState] = useState<
    "idle" | "loading" | "error"
  >(initialMode === "overview" ? "idle" : "loading");
  const [inspectionDetail, setInspectionDetail] =
    useState<VehicleInspection | null>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  useEffect(() => {
    if (tab !== "inspections") return;
    const controller = new AbortController();
    getVehicleInspections(vehicle.device_id, inspectionQuery, controller.signal)
      .then((page) => {
        setInspectionPage(page);
        setInspectionState("idle");
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError"))
          setInspectionState("error");
      });
    return () => controller.abort();
  }, [inspectionQuery, inspectionReload, tab, vehicle.device_id]);
  const value = (item: string | number | null) =>
    item === null || item === "" ? "Unavailable" : String(item);
  const changeInspectionPage = (url: string) => {
    setInspectionPage(null);
    setInspectionState("loading");
    setInspectionQuery(new URL(url).search.slice(1));
  };
  const selectTab = (next: typeof tab) => {
    setTab(next);
    setInspectionDetail(null);
    setAdding(false);
    if (next === "inspections" && tab !== "inspections")
      setInspectionState("loading");
  };
  return (
    <aside
      className="vehicle-details-drawer vh-drawer"
      role="dialog"
      aria-labelledby="vehicle-drawer-title"
    >
      <header>
        <span className="vh-drawer__icon" style={{ color: "#fffaf4" }}>
          {(() => {
            const HeaderIcon = vehicleTypeIcon(vehicle.vehicle_type);
            return <HeaderIcon size={22} color="#fffaf4" aria-hidden="true" />;
          })()}
        </span>
        <div className="vh-drawer__title">
          <small>Vehicle record</small>
          <h2 id="vehicle-drawer-title">{vehicle.display_name}</h2>
          <span>{vehicle.device_id}</span>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="btn btn-outline-secondary vh-drawer__close"
          aria-label="Close vehicle details"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="nav nav-pills vehicle-tabs" role="tablist">
        {(
          [
            "overview",
            "acquisition",
            "compliance",
            "inspections",
            "documents",
            "activity",
          ] as const
        ).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            className={`nav-link${tab === item ? " active" : ""}`}
            aria-selected={tab === item}
            onClick={() => selectTab(item)}
          >
            {(() => {
              const TabIcon = TAB_ICONS[item];
              return <TabIcon size={14} aria-hidden="true" />;
            })()}
            {humanize(item)}
          </button>
        ))}
      </div>
      <div className="vehicle-drawer-body" key={tab}>
        {tab === "overview" && (
          <>
            <section>
              <h3><span className="vh-h3-icon"><ClipboardList size={13} aria-hidden="true" /></span>Registry</h3>
              <dl>
                <div>
                  <dt>Display Name</dt>
                  <dd>{vehicle.display_name}</dd>
                </div>
                <div>
                  <dt>Plate</dt>
                  <dd>{vehicle.plate_number}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>{humanize(vehicle.vehicle_type)}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge
                      status={vehicle.is_active ? "active" : "inactive"}
                      tone={
                        vehicleStatusTone[
                          vehicle.is_active ? "active" : "inactive"
                        ]
                      }
                    />
                  </dd>
                </div>
              </dl>
            </section>
            <section>
              <h3><span className="vh-h3-icon"><Fingerprint size={13} aria-hidden="true" /></span>Identity</h3>
              <dl>
                <div className="wide">
                  <dt>Device ID</dt>
                  <dd>{vehicle.device_id}</dd>
                </div>
                <div>
                  <dt>VIN</dt>
                  <dd>{value(vehicle.vin)}</dd>
                </div>
                <div>
                  <dt>Engine Number</dt>
                  <dd>{value(vehicle.engine_number)}</dd>
                </div>
                <div className="wide">
                  <dt>Chassis Number</dt>
                  <dd>{value(vehicle.chassis_number)}</dd>
                </div>
              </dl>
            </section>
            <section>
              <h3><span className="vh-h3-icon"><Cog size={13} aria-hidden="true" /></span>Specifications</h3>
              <dl>
                <div>
                  <dt>Manufacturer</dt>
                  <dd>{value(vehicle.manufacturer)}</dd>
                </div>
                <div>
                  <dt>Model</dt>
                  <dd>{value(vehicle.model)}</dd>
                </div>
                <div>
                  <dt>Model Year</dt>
                  <dd>{value(vehicle.model_year)}</dd>
                </div>
                <div>
                  <dt>Color</dt>
                  <dd>{value(vehicle.color)}</dd>
                </div>
                <div>
                  <dt>Fuel Type</dt>
                  <dd>
                    {vehicle.fuel_type
                      ? humanize(vehicle.fuel_type)
                      : "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt>Fuel Grade</dt>
                  <dd>
                    {vehicle.fuel_grade
                      ? humanize(vehicle.fuel_grade)
                      : "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt>Transmission</dt>
                  <dd>
                    {vehicle.transmission_type
                      ? humanize(vehicle.transmission_type)
                      : "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt>Passenger Capacity</dt>
                  <dd>{value(vehicle.passenger_capacity)}</dd>
                </div>
                <div>
                  <dt>Payload Capacity</dt>
                  <dd>
                    {vehicle.payload_capacity_kg
                      ? `${vehicle.payload_capacity_kg} kg`
                      : "Not recorded"}
                  </dd>
                </div>
                <div>
                  <dt>GVWR</dt>
                  <dd>
                    {vehicle.gvwr_kg ? `${vehicle.gvwr_kg} kg` : "Not recorded"}
                  </dd>
                </div>
              </dl>
            </section>
            <section>
              <h3><span className="vh-h3-icon"><History size={13} aria-hidden="true" /></span>Record</h3>
              <dl>
                <div>
                  <dt>Created At</dt>
                  <dd>{new Date(vehicle.created_at).toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Updated At</dt>
                  <dd>{new Date(vehicle.updated_at).toLocaleString()}</dd>
                </div>
              </dl>
            </section>
          </>
        )}
        {tab === "acquisition" && (
          <section>
            <h3><span className="vh-h3-icon"><Briefcase size={13} aria-hidden="true" /></span>Ownership &amp; Acquisition</h3>
            <dl>
              <div>
                <dt>Ownership Type</dt>
                <dd>
                  {vehicle.ownership_type
                    ? humanize(vehicle.ownership_type)
                    : "Not recorded"}
                </dd>
              </div>
              <div>
                <dt>Supplier</dt>
                <dd>{value(vehicle.supplier_name)}</dd>
              </div>
              <div>
                <dt>Purchase Order</dt>
                <dd>{value(vehicle.purchase_order_number)}</dd>
              </div>
              <div>
                <dt>Acquisition Date</dt>
                <dd>{value(vehicle.acquisition_date)}</dd>
              </div>
              <div>
                <dt>Purchase Price</dt>
                <dd>
                  {vehicle.purchase_price
                    ? `${vehicle.purchase_currency || "—"} ${vehicle.purchase_price}`
                    : "Not recorded"}
                </dd>
              </div>
              <div>
                <dt>Warranty Expiry</dt>
                <dd>{value(vehicle.warranty_expiry_date)}</dd>
              </div>
              <div>
                <dt>Registration Expiry</dt>
                <dd>{value(vehicle.registration_expiry_date)}</dd>
              </div>
              <div>
                <dt>Insurance Expiry</dt>
                <dd>{value(vehicle.insurance_expiry_date)}</dd>
              </div>
            </dl>
          </section>
        )}
        {tab === "compliance" && (
          <>
            <section>
              <h3><span className="vh-h3-icon"><ShieldCheck size={13} aria-hidden="true" /></span>Compliance Records</h3>
              <dl>
                <div>
                  <dt>Document Health</dt>
                  <dd>
                    <span
                      className={`document-health document-health--${vehicle.document_health.toLowerCase()}`}
                    >
                      {humanize(vehicle.document_health)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Basis</dt>
                  <dd>Records stored in FTMS</dd>
                </div>
                <div>
                  <dt>Registration Master Expiry</dt>
                  <dd>{value(vehicle.registration_expiry_date)}</dd>
                </div>
                <div>
                  <dt>Insurance Master Expiry</dt>
                  <dd>{value(vehicle.insurance_expiry_date)}</dd>
                </div>
              </dl>
            </section>
            <VehicleDocuments vehicle={vehicle} role={role} complianceOnly />
          </>
        )}
        {tab === "inspections" && (
          <>
            {adding && canInspect ? (
              <InspectionForm
                vehicle={vehicle}
                onCancel={() => setAdding(false)}
                onCreated={(inspection) => {
                  setAdding(false);
                  setInspectionDetail(inspection);
                  setInspectionState("loading");
                  setInspectionReload((value) => value + 1);
                  onInspectionCreated(inspection);
                }}
              />
            ) : inspectionDetail ? (
              <InspectionDetail
                vehicle={vehicle}
                inspection={inspectionDetail}
                onBack={() => setInspectionDetail(null)}
              />
            ) : (
              <>
                <div className="inspection-list-heading">
                  <strong>Inspection history</strong>
                  {canInspect && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setAdding(true)}
                    >
                      + Add Inspection
                    </button>
                  )}
                </div>
                {inspectionState === "loading" && (
                  <div role="status" className="inspection-state">
                    <LoadingIndicator
                      variant="card"
                      message="Loading inspections…"
                    />
                  </div>
                )}
                {inspectionState === "error" && (
                  <p
                    role="alert"
                    className="inspection-state inspection-state--error"
                  >
                    Unable to load inspections.
                  </p>
                )}
                {inspectionState === "idle" &&
                  inspectionPage?.results.length === 0 && (
                    <p className="inspection-state">No inspections recorded.</p>
                  )}
                {inspectionState === "idle" &&
                  inspectionPage &&
                  inspectionPage.results.length > 0 && (
                    <div className="inspection-list">
                      {inspectionPage.results.map((inspection) => (
                        <article key={inspection.id}>
                          <div>
                            <span
                              className={`inspection-result inspection-result--${inspection.result.toLowerCase()}`}
                            >
                              {humanize(inspection.result)}
                            </span>
                            <strong>
                              {new Date(
                                `${inspection.inspection_date}T00:00:00`,
                              ).toLocaleDateString()}
                            </strong>
                            <small>
                              {humanize(inspection.inspection_type)} ·{" "}
                              {inspection.inspector_name}
                            </small>
                            {inspection.odometer_km !== null && (
                              <small>
                                {inspection.odometer_km.toLocaleString()} km
                              </small>
                            )}
                            {(inspection.issues_found || inspection.notes) && (
                              <p>
                                {inspection.issues_found || inspection.notes}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => setInspectionDetail(inspection)}
                          >
                            View Inspection
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                {inspectionState === "idle" && inspectionPage && (
                  <nav
                    className="inspection-pagination"
                    aria-label="Inspection pages"
                  >
                    <span>
                      {inspectionPage.count} inspection
                      {inspectionPage.count === 1 ? "" : "s"}
                    </span>
                    <div>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={!inspectionPage.previous}
                        onClick={() =>
                          changeInspectionPage(inspectionPage.previous!)
                        }
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={!inspectionPage.next}
                        onClick={() =>
                          changeInspectionPage(inspectionPage.next!)
                        }
                      >
                        Next
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </>
        )}
        {tab === "documents" && (
          <VehicleDocuments vehicle={vehicle} role={role} />
        )}
        {tab === "activity" && (
          <section>
            <h3><span className="vh-h3-icon"><Activity size={13} aria-hidden="true" /></span>Registry Activity</h3>
            <div className="vehicle-activity">
              <p>
                <strong>Vehicle created</strong>
                <time>{new Date(vehicle.created_at).toLocaleString()}</time>
              </p>
              <p>
                <strong>Vehicle last updated</strong>
                <time>{new Date(vehicle.updated_at).toLocaleString()}</time>
              </p>
            </div>
          </section>
        )}
      </div>
      <footer>
        {role && canEdit(role) && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onEdit}
            >
              <Pencil size={13} aria-hidden="true" />
              Edit
            </button>
        )}
        {canInspect && tab === "overview" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setTab("inspections");
                  setAdding(true);
                }}
              >
                <ClipboardCheck size={13} aria-hidden="true" />
                Add Inspection
              </button>
        )}
        {role === "FLEET_ADMIN" && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={onToggle}
          >
            <Power size={13} aria-hidden="true" />
            {busy
              ? "Updating…"
              : vehicle.is_active
                ? "Deactivate"
                : "Reactivate"}
          </button>
        )}
      </footer>
    </aside>
  );
}

function VehicleDocuments({
  vehicle,
  role,
  complianceOnly = false,
}: {
  vehicle: Vehicle;
  role?: Role;
  complianceOnly?: boolean;
}) {
  const [page, setPage] = useState<DocumentPage | null>(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<"loading" | "idle" | "error">("loading");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getVehicleDocuments(vehicle.device_id, query, controller.signal)
      .then((result) => {
        setPage(result);
        setState("idle");
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError"))
          setState("error");
      });
    return () => controller.abort();
  }, [vehicle.device_id, query, reload]);
  const changePage = (url: string) => {
    setPage(null);
    setQuery(new URL(url).search.slice(1));
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await createVehicleDocument(
        vehicle.device_id,
        new FormData(event.currentTarget),
      );
      setUploading(false);
      setPage(null);
      setState("loading");
      setQuery("");
      setReload((value) => value + 1);
    } catch (reason) {
      setError(
        reason instanceof ApiError && reason.status === 400
          ? "Please correct the document information."
          : "Unable to upload document.",
      );
    } finally {
      setBusy(false);
    }
  };
  if (uploading)
    return (
      <form className="vehicle-document-form" onSubmit={submit}>
        <header>
          <strong>
            <span className="vh-form-title-icon">
              <FileUp size={15} aria-hidden="true" />
            </span>
            Upload document
          </strong>
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-label="Cancel document upload"
            onClick={() => setUploading(false)}
          >
            ×
          </button>
        </header>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Document Type</span>
          <span className="vh-ff__control">
            <Tag size={14} aria-hidden="true" />
          <select className="form-select" name="document_type" required defaultValue="">
            <option value="" disabled>
              Select type
            </option>
            {documentTypes.map((type) => (
              <option key={type} value={type}>
                {humanize(type)}
              </option>
            ))}
          </select>
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Title</span>
          <span className="vh-ff__control">
            <FileText size={14} aria-hidden="true" />
          <input className="form-control" name="title" required />
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Reference Number</span>
          <span className="vh-ff__control">
            <Hash size={14} aria-hidden="true" />
          <input className="form-control" name="reference_number" />
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Issuer / Provider</span>
          <span className="vh-ff__control">
            <Building2 size={14} aria-hidden="true" />
          <input className="form-control" name="issuer_name" />
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Issued Date</span>
          <span className="vh-ff__control">
            <CalendarDays size={14} aria-hidden="true" />
          <input className="form-control" name="issued_date" type="date" />
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Effective Date</span>
          <span className="vh-ff__control">
            <CalendarCheck size={14} aria-hidden="true" />
          <input className="form-control" name="effective_date" type="date" />
          </span>
        </label>
        <label className="form-label vh-ff">
          <span className="vh-ff__label">Expiry Date</span>
          <span className="vh-ff__control">
            <CalendarX size={14} aria-hidden="true" />
          <input className="form-control" name="expiry_date" type="date" />
          </span>
        </label>
        <label className="wide vh-ff">
          <span className="vh-ff__label vh-ff__label--icon"><Paperclip size={13} aria-hidden="true" />File</span>
          <input
            name="file"
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          />
        </label>
        {error && (
          <p role="alert" className="message message--error">
            {error}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setUploading(false)}
          >
            <X size={14} aria-hidden="true" />
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy}>
            <Upload size={14} aria-hidden="true" />
            {busy ? "Uploading…" : "Upload Document"}
          </button>
        </footer>
      </form>
    );
  const complianceTypes = new Set([
    "OFFICIAL_RECEIPT",
    "CERTIFICATE_OF_REGISTRATION",
    "INSURANCE",
    "EMISSION_CERTIFICATE",
    "PMVIC_CERTIFICATE",
  ]);
  const records = complianceOnly
    ? page?.results.filter((document) =>
        complianceTypes.has(document.document_type),
      )
    : page?.results;
  return (
    <>
      <div className="inspection-list-heading">
        <strong>
          {complianceOnly ? "Compliance evidence" : "Vehicle documents"}
        </strong>
        {role && canEdit(role) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setUploading(true)}
          >
            + Upload Document
          </button>
        )}
      </div>
      {state === "loading" && (
        <div role="status" className="inspection-state">
          <LoadingIndicator variant="card" message="Loading documents…" />
        </div>
      )}
      {state === "error" && (
        <p role="alert" className="inspection-state inspection-state--error">
          Unable to load documents.
        </p>
      )}
      {state === "idle" && records?.length === 0 && (
        <p className="inspection-state">
          {complianceOnly
            ? "No compliance evidence recorded."
            : "No vehicle documents recorded."}
        </p>
      )}
      {state === "idle" && records && records.length > 0 && (
        <div className="vehicle-document-list">
          {records.map((document) => (
            <article key={document.id}>
              <div>
                <strong>{document.title}</strong>
                <small>
                  {humanize(document.document_type)} ·{" "}
                  {document.uploaded_by_name}
                </small>
                <small>
                  {document.issuer_name || "Issuer not recorded"}
                  {document.reference_number
                    ? ` · ${document.reference_number}`
                    : ""}
                </small>
                <small>
                  {document.effective_date
                    ? `Effective ${document.effective_date}`
                    : document.issued_date
                      ? `Issued ${document.issued_date}`
                      : "Issue date not recorded"}
                </small>
                {document.expiry_date && (
                  <small>Expires {document.expiry_date}</small>
                )}
              </div>
              <a
                className="button btn btn-outline-secondary"
                href={`${apiBaseUrl}${document.download_url}`}
                target="_blank"
                rel="noreferrer"
              >
                Open
              </a>
            </article>
          ))}
        </div>
      )}
      {state === "idle" && page && (
        <nav className="inspection-pagination" aria-label="Document pages">
          <span>
            {page.count} document{page.count === 1 ? "" : "s"}
          </span>
          <div>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={!page.previous}
              onClick={() => changePage(page.previous!)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={!page.next}
              onClick={() => changePage(page.next!)}
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </>
  );
}


const conditionIcons: Record<string, LucideIcon> = {
  exterior: Car,
  interior: Armchair,
  tires: CircleDot,
  lights: Lightbulb,
  brakes: Disc,
  fluids: Droplets,
  safety_equipment: LifeBuoy,
};

function InspectionForm({
  vehicle,
  onCancel,
  onCreated,
}: {
  vehicle: Vehicle;
  onCancel: () => void;
  onCreated: (inspection: VehicleInspection) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {};
    for (const key of [
      "inspection_date",
      "inspection_type",
      "result",
      "exterior_condition",
      "interior_condition",
      "tires_condition",
      "lights_condition",
      "brakes_condition",
      "fluids_condition",
      "safety_equipment_condition",
      "notes",
      "issues_found",
    ])
      payload[key] = String(data.get(key) ?? "");
    for (const key of ["odometer_km", "fuel_level_percent"]) {
      const raw = String(data.get(key) ?? "");
      payload[key] = raw === "" ? null : Number(raw);
    }
    try {
      onCreated(await createVehicleInspection(vehicle.device_id, payload));
    } catch (reason) {
      setError(
        reason instanceof ApiError && reason.status === 400
          ? "Please correct the inspection information."
          : "Unable to save inspection.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  return (
    <form className="inspection-form" onSubmit={submit}>
      <header>
        <div>
          <small>
            <ClipboardCheck size={11} aria-hidden="true" />
            New inspection
          </small>
          <strong>{vehicle.display_name}</strong>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary"
          aria-label="Cancel inspection"
          onClick={onCancel}
        >
          ×
        </button>
      </header>
      <label className="form-label vh-ff">
        <span className="vh-ff__label">Inspection Date</span>
        <span className="vh-ff__control">
          <CalendarDays size={14} aria-hidden="true" />
        <input className="form-control" name="inspection_date" type="date" required />
        </span>
      </label>
      <label className="form-label vh-ff">
        <span className="vh-ff__label">Inspection Type</span>
        <span className="vh-ff__control">
          <ClipboardList size={14} aria-hidden="true" />
        <select className="form-select" name="inspection_type" required defaultValue="">
          <option value="" disabled>
            Select type
          </option>
          {inspectionTypes.map((value) => (
            <option key={value} value={value}>
              {humanize(value)}
            </option>
          ))}
        </select>
        </span>
      </label>
      <label className="form-label vh-ff">
        <span className="vh-ff__label">Result</span>
        <span className="vh-ff__control">
          <CheckCircle2 size={14} aria-hidden="true" />
        <select className="form-select" name="result" required defaultValue="">
          <option value="" disabled>
            Select result
          </option>
          {inspectionResults.map((value) => (
            <option key={value} value={value}>
              {humanize(value)}
            </option>
          ))}
        </select>
        </span>
      </label>
      <label className="form-label vh-ff">
        <span className="vh-ff__label">Odometer (km)</span>
        <span className="vh-ff__control">
          <Gauge size={14} aria-hidden="true" />
        <input className="form-control" name="odometer_km" type="number" min="0" />
        </span>
      </label>
      <label className="form-label vh-ff">
        <span className="vh-ff__label">Fuel Level (%)</span>
        <span className="vh-ff__control">
          <Fuel size={14} aria-hidden="true" />
        <input className="form-control" name="fuel_level_percent" type="number" min="0" max="100" />
        </span>
      </label>
      <fieldset>
        <legend><ClipboardCheck size={14} aria-hidden="true" />Condition checks</legend>
        {[
          "exterior",
          "interior",
          "tires",
          "lights",
          "brakes",
          "fluids",
          "safety_equipment",
        ].map((item) => (
          <label className="form-label vh-ff" key={item}>
            <span className="vh-ff__label">{humanize(item)}</span>
            <span className="vh-ff__control">
              {(() => {
                const Icon = conditionIcons[item];
                return <Icon size={14} aria-hidden="true" />;
              })()}
              <select className="form-select" name={`${item}_condition`} defaultValue="NOT_CHECKED">
                {inspectionConditions.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="wide vh-ff">
        <span className="vh-ff__label">Issues Found</span>
        <span className="vh-ff__control vh-ff__control--area">
          <AlertTriangle size={14} aria-hidden="true" />
        <textarea className="form-control" name="issues_found" rows={2} />
        </span>
      </label>
      <label className="wide vh-ff">
        <span className="vh-ff__label">Notes</span>
        <span className="vh-ff__control vh-ff__control--area">
          <StickyNote size={14} aria-hidden="true" />
        <textarea className="form-control" name="notes" rows={2} />
        </span>
      </label>
      {error && (
        <p role="alert" className="message message--error">
          {error}
        </p>
      )}
      <footer>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
          <X size={14} aria-hidden="true" />
          Cancel
        </button>
        <button className="btn btn-primary" disabled={busy}>
          <Save size={14} aria-hidden="true" />
          {busy ? "Saving…" : "Save Inspection"}
        </button>
      </footer>
    </form>
  );
}

function InspectionDetail({
  vehicle,
  inspection,
  onBack,
}: {
  vehicle: Vehicle;
  inspection: VehicleInspection;
  onBack: () => void;
}) {
  const value = (item: string | number | null, suffix = "") =>
    item === null || item === "" ? "Unavailable" : `${item}${suffix}`;
  const conditions = [
    ["Exterior", inspection.exterior_condition],
    ["Interior", inspection.interior_condition],
    ["Tires", inspection.tires_condition],
    ["Lights", inspection.lights_condition],
    ["Brakes", inspection.brakes_condition],
    ["Fluids", inspection.fluids_condition],
    ["Safety Equipment", inspection.safety_equipment_condition],
  ];
  return (
    <div className="inspection-detail">
      <button type="button" className="btn btn-outline-secondary inspection-back" onClick={onBack}>
        ← Inspection history
      </button>
      <header>
        <div>
          <span
            className={`inspection-result inspection-result--${inspection.result.toLowerCase()}`}
          >
            {humanize(inspection.result)}
          </span>
          <strong>
            {new Date(
              `${inspection.inspection_date}T00:00:00`,
            ).toLocaleDateString()}
          </strong>
          <small>{humanize(inspection.inspection_type)}</small>
        </div>
      </header>
      <section>
        <h3><span className="vh-h3-icon"><Car size={13} aria-hidden="true" /></span>Vehicle</h3>
        <dl>
          <div>
            <dt>Display Name</dt>
            <dd>{vehicle.display_name}</dd>
          </div>
          <div>
            <dt>Plate</dt>
            <dd>{vehicle.plate_number}</dd>
          </div>
          <div className="wide">
            <dt>Device ID</dt>
            <dd>{vehicle.device_id}</dd>
          </div>
        </dl>
      </section>
      <section>
        <h3><span className="vh-h3-icon"><ClipboardCheck size={13} aria-hidden="true" /></span>Inspection Details</h3>
        <dl>
          <div>
            <dt>Odometer</dt>
            <dd>
              {inspection.odometer_km === null
                ? "Unavailable"
                : `${inspection.odometer_km.toLocaleString()} km`}
            </dd>
          </div>
          <div>
            <dt>Fuel Level</dt>
            <dd>{value(inspection.fuel_level_percent, "%")}</dd>
          </div>
          <div className="wide">
            <dt>Inspector</dt>
            <dd>{inspection.inspector_name}</dd>
          </div>
          {conditions.map(([label, condition]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{humanize(condition)}</dd>
            </div>
          ))}
          {inspection.issues_found && (
            <div className="wide">
              <dt>Issues Found</dt>
              <dd>{inspection.issues_found}</dd>
            </div>
          )}
          {inspection.notes && (
            <div className="wide">
              <dt>Notes</dt>
              <dd>{inspection.notes}</dd>
            </div>
          )}
        </dl>
      </section>
      <section>
        <h3><span className="vh-h3-icon"><History size={13} aria-hidden="true" /></span>Record</h3>
        <dl>
          <div>
            <dt>Created At</dt>
            <dd>{new Date(inspection.created_at).toLocaleString()}</dd>
          </div>
          <div>
            <dt>Updated At</dt>
            <dd>{new Date(inspection.updated_at).toLocaleString()}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

const vehicleErrorSections = [
  [
    "Identity",
    [
      "device_id",
      "display_name",
      "plate_number",
      "vin",
      "engine_number",
      "chassis_number",
      "photo",
    ],
  ],
  [
    "Vehicle Specifications",
    [
      "vehicle_type",
      "manufacturer",
      "model",
      "model_year",
      "color",
      "fuel_type",
      "fuel_grade",
      "transmission_type",
      "passenger_capacity",
      "payload_capacity_kg",
      "gvwr_kg",
    ],
  ],
  [
    "Ownership & Acquisition",
    [
      "ownership_type",
      "supplier_name",
      "purchase_order_number",
      "acquisition_date",
      "purchase_price",
      "purchase_currency",
      "warranty_expiry_date",
    ],
  ],
  [
    "Registration & Insurance",
    ["registration_expiry_date", "insurance_expiry_date"],
  ],
] as const;
const inlineVehicleErrorFields = new Set([
  "device_id",
  "display_name",
  "plate_number",
  "photo",
]);

function VehicleFormErrors({ errors }: { errors: Record<string, string> }) {
  const knownFields = new Set<string>(
    vehicleErrorSections.flatMap(([, fields]) => fields),
  );
  const sections = vehicleErrorSections.map(([title, fields]) => ({
    title,
    errors: fields.flatMap((field) =>
      errors[field] && !inlineVehicleErrorFields.has(field)
        ? [[humanize(field), errors[field]]]
        : [],
    ),
  }));
  const general = Object.entries(errors).filter(
    ([field]) => !knownFields.has(field),
  );
  if (!sections.some((section) => section.errors.length) && !general.length)
    return null;
  return (
    <div
      className="vehicle-form-error-grid"
      aria-label="Vehicle validation errors"
    >
      {sections.map((section) =>
        section.errors.length ? (
          <section
            key={section.title}
            className="vehicle-form-section-error"
            role="alert"
          >
            <strong>{section.title}</strong>
            <ul>
              {section.errors.map(([field, message]) => (
                <li key={field}>
                  <span>{field}:</span> {message}
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {general.length > 0 && (
        <section className="vehicle-form-section-error" role="alert">
          <strong>Vehicle record</strong>
          <ul>
            {general.map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
export function VehicleForm({
  editing = false,
  embedded = false,
  initialVehicle = null,
  targetDeviceId,
  onSaved,
  onCancel,
}: {
  editing?: boolean;
  embedded?: boolean;
  initialVehicle?: Vehicle | null;
  targetDeviceId?: string;
  onSaved?: (vehicle: Vehicle) => void;
  onCancel?: () => void;
}) {
  const { user } = useAuth();
  const { deviceId: routeDeviceId = "" } = useParams<{ deviceId: string }>();
  const history = useHistory();
  const deviceId = targetDeviceId ?? routeDeviceId;
  const [vehicle, setVehicle] = useState<Vehicle | null>(initialVehicle);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [fuelType, setFuelType] = useState<FuelType>(
    initialVehicle?.fuel_type ?? "",
  );
  const [fuelGrade, setFuelGrade] = useState<FuelGrade>(
    initialVehicle?.fuel_grade ?? "",
  );
  const mounted = useRef(true);
  const submitInFlight = useRef(false);
  const submitController = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      submitController.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!editing || initialVehicle) return;
    let active = true;
    const controller = new AbortController();
    getVehicle(deviceId, controller.signal)
      .then((loaded) => {
        if (active) setVehicle(loaded);
      })
      .catch((reason: unknown) => {
        if (
          active &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        ) {
          setError(
            reason instanceof ApiError && reason.status === 403
              ? "You do not have permission to edit this vehicle."
              : reason instanceof ApiError && reason.status === 404
                ? "Vehicle not found."
                : "Unable to load vehicle.",
          );
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [editing, deviceId, initialVehicle]);
  useEffect(() => {
    setFuelType(vehicle?.fuel_type ?? "");
    setFuelGrade(vehicle?.fuel_grade ?? "");
  }, [vehicle?.fuel_type, vehicle?.fuel_grade]);
  if (!user || (editing ? !canEdit(user.role) : user.role !== "FLEET_ADMIN"))
    return <Redirect to="/vehicles" />;
  if (editing && !vehicle && !error)
    return <LoadingIndicator variant="card" message="Loading vehicle…" />;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitInFlight.current) return;
    submitInFlight.current = true;
    setError("");
    setFieldErrors({});
    const data = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {};
    for (const key of [
      "device_id",
      "plate_number",
      "display_name",
      "vehicle_type",
      "manufacturer",
      "model",
      "vin",
      "engine_number",
      "chassis_number",
      "color",
      "fuel_type",
      "fuel_grade",
      "transmission_type",
      "ownership_type",
      "supplier_name",
      "purchase_order_number",
      "purchase_currency",
    ])
      if (!editing || key !== "device_id")
        payload[key] = String(data.get(key) ?? "");
    for (const key of ["model_year", "passenger_capacity"]) {
      const value = String(data.get(key) ?? "");
      payload[key] = value ? Number(value) : null;
    }
    for (const key of [
      "payload_capacity_kg",
      "gvwr_kg",
      "acquisition_date",
      "warranty_expiry_date",
      "registration_expiry_date",
      "insurance_expiry_date",
      "purchase_price",
    ]) {
      const value = String(data.get(key) ?? "");
      payload[key] = value || null;
    }
    const body = new FormData();
    for (const [key, item] of Object.entries(payload))
      body.append(key, item == null ? "" : String(item));
    const photo = data.get("photo");
    if (photo instanceof File && photo.size) body.append("photo", photo);
    setBusy(true);
    const controller = new AbortController();
    submitController.current = controller;
    try {
      const saved = editing
        ? await editVehicle(deviceId, body, controller.signal)
        : await createVehicle(body, controller.signal);
      if (mounted.current) {
        if (onSaved) onSaved(saved);
        else history.push(`/vehicles/${encodeURIComponent(saved.device_id)}`);
      }
    } catch (reason) {
      if (!mounted.current) return;
      if (
        reason instanceof ApiError &&
        reason.body &&
        typeof reason.body === "object"
      ) {
        const safe = Object.fromEntries(
          Object.entries(reason.body as Record<string, unknown>).map(
            ([key, value]) => [
              key,
              Array.isArray(value) ? String(value[0]) : String(value),
            ],
          ),
        );
        setFieldErrors(safe);
        setError("");
      } else if (!(
        reason instanceof DOMException && reason.name === "AbortError"
      )) {
        setError("Unable to save vehicle.");
      }
    } finally {
      if (submitController.current === controller) {
        submitController.current = null;
        submitInFlight.current = false;
        if (mounted.current) setBusy(false);
      }
    }
  };
  return (
    <>
      {!embedded && <h1>{editing ? "Edit vehicle" : "Create vehicle"}</h1>}
      <form
        key={editing ? deviceId : "create"}
        className="vehicle-form vehicle-asset-form"
        onSubmit={submit}
      >
        <fieldset>
          <legend><Fingerprint size={14} aria-hidden="true" />Identity</legend>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Device ID</span>
            <span className="vh-ff__control">
              <Hash size={14} aria-hidden="true" />
              <input className="form-control"
              name="device_id"
              required={!editing}
              disabled={editing}
              defaultValue={vehicle?.device_id}
              pattern="[A-Z0-9][A-Z0-9._-]{0,63}"
              aria-describedby="device_id-error"
            />
            </span>
            {fieldErrors.device_id && (
              <span id="device_id-error" role="alert">
                {fieldErrors.device_id}
              </span>
            )}
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Display name</span>
            <span className="vh-ff__control">
              <Car size={14} aria-hidden="true" />
              <input className="form-control"
              name="display_name"
              required
              defaultValue={vehicle?.display_name}
              aria-describedby="display_name-error"
            />
            </span>
            {fieldErrors.display_name && (
              <span id="display_name-error" role="alert">
                {fieldErrors.display_name}
              </span>
            )}
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Plate number</span>
            <span className="vh-ff__control">
              <Tag size={14} aria-hidden="true" />
              <input className="form-control"
              name="plate_number"
              required
              defaultValue={vehicle?.plate_number}
              aria-describedby="plate_number-error"
            />
            </span>
            {fieldErrors.plate_number && (
              <span id="plate_number-error" role="alert">
                {fieldErrors.plate_number}
              </span>
            )}
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">VIN</span>
            <span className="vh-ff__control">
              <Fingerprint size={14} aria-hidden="true" />
              <input className="form-control" name="vin" defaultValue={vehicle?.vin} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Engine Number</span>
            <span className="vh-ff__control">
              <Cog size={14} aria-hidden="true" />
              <input className="form-control" name="engine_number" defaultValue={vehicle?.engine_number} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Chassis Number</span>
            <span className="vh-ff__control">
              <Wrench size={14} aria-hidden="true" />
              <input className="form-control"
              name="chassis_number"
              defaultValue={vehicle?.chassis_number}
            />
            </span>
          </label>
          <label className="vehicle-photo-field">
            <span className="vh-photo-title">
              <Camera size={14} aria-hidden="true" />
              Vehicle photo
            </span>
            <input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby="photo-help photo-error"
              onChange={(event) => {
                if (photoPreview) URL.revokeObjectURL(photoPreview);
                const file = event.currentTarget.files?.[0];
                setPhotoPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            <small id="photo-help">
              Optional JPG, PNG, or WebP up to 5 MB.
            </small>
            {fieldErrors.photo && (
              <span id="photo-error" role="alert">
                {fieldErrors.photo}
              </span>
            )}
            {(photoPreview || vehicle?.photo_url) && (
              <img
                src={photoPreview ?? `${apiBaseUrl}${vehicle?.photo_url}`}
                alt={`${vehicle?.display_name ?? "Vehicle"} preview`}
              />
            )}
          </label>
        </fieldset>
        <fieldset>
          <legend><Cog size={14} aria-hidden="true" />Vehicle Specifications</legend>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Vehicle type</span>
            <span className="vh-ff__control">
              <Dropdown
                ariaLabel="Vehicle type"
                name="vehicle_type"
                icon={Truck}
                defaultValue={vehicle?.vehicle_type ?? "OTHER"}
                options={vehicleTypes.map((v) => ({ value: v, label: humanize(v) }))}
              />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Manufacturer</span>
            <span className="vh-ff__control">
              <Factory size={14} aria-hidden="true" />
              <input className="form-control" name="manufacturer" defaultValue={vehicle?.manufacturer} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Model</span>
            <span className="vh-ff__control">
              <Car size={14} aria-hidden="true" />
              <input className="form-control" name="model" defaultValue={vehicle?.model} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Model year</span>
            <span className="vh-ff__control">
              <CalendarDays size={14} aria-hidden="true" />
              <input className="form-control"
              name="model_year"
              type="number"
              min="1980"
              max={new Date().getUTCFullYear() + 1}
              defaultValue={vehicle?.model_year ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Color</span>
            <span className="vh-ff__control">
              <Palette size={14} aria-hidden="true" />
              <input className="form-control" name="color" defaultValue={vehicle?.color} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Fuel Type</span>
            <span className="vh-ff__control">
              <Dropdown
                ariaLabel="Fuel Type"
                name="fuel_type"
                icon={Fuel}
                value={fuelType}
                onChange={(next) => {
                  const nextType = next as FuelType;
                  setFuelType(nextType);
                  if (!nextType || !fuelGradesByType[nextType].includes(fuelGrade))
                    setFuelGrade("");
                }}
                options={[
                  { value: "", label: "Not recorded" },
                  ...fuelTypes.map((value) => ({ value, label: humanize(value) })),
                ]}
              />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Fuel Grade</span>
            <span className="vh-ff__control">
              <Dropdown
                ariaLabel="Fuel Grade"
                name="fuel_grade"
                icon={Gauge}
                value={fuelGrade}
                disabled={!fuelType}
                onChange={(next) => setFuelGrade(next as FuelGrade)}
                options={[
                  { value: "", label: "Not recorded" },
                  ...(fuelType
                    ? fuelGradesByType[fuelType].map((value) => ({
                        value,
                        label: humanize(value),
                      }))
                    : []),
                ]}
              />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Transmission</span>
            <span className="vh-ff__control">
              <Dropdown
                ariaLabel="Transmission"
                name="transmission_type"
                icon={Settings2}
                defaultValue={vehicle?.transmission_type ?? ""}
                options={[
                  { value: "", label: "Not recorded" },
                  ...transmissionTypes.map((value) => ({ value, label: humanize(value) })),
                ]}
              />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Passenger Capacity</span>
            <span className="vh-ff__control">
              <Users size={14} aria-hidden="true" />
              <input className="form-control"
              name="passenger_capacity"
              type="number"
              min="1"
              max="100"
              defaultValue={vehicle?.passenger_capacity ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Payload Capacity (kg)</span>
            <span className="vh-ff__control">
              <Weight size={14} aria-hidden="true" />
              <input className="form-control"
              name="payload_capacity_kg"
              type="number"
              min="0"
              step="0.01"
              defaultValue={vehicle?.payload_capacity_kg ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">GVWR (kg)</span>
            <span className="vh-ff__control">
              <Weight size={14} aria-hidden="true" />
              <input className="form-control"
              name="gvwr_kg"
              type="number"
              min="0"
              step="0.01"
              defaultValue={vehicle?.gvwr_kg ?? ""}
            />
            </span>
          </label>
        </fieldset>
        <fieldset>
          <legend><Briefcase size={14} aria-hidden="true" />Ownership &amp; Acquisition</legend>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Ownership Type</span>
            <span className="vh-ff__control">
              <Dropdown
                ariaLabel="Ownership Type"
                name="ownership_type"
                icon={Briefcase}
                defaultValue={vehicle?.ownership_type ?? ""}
                options={[
                  { value: "", label: "Not recorded" },
                  ...ownershipTypes.map((value) => ({ value, label: humanize(value) })),
                ]}
              />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Supplier Name</span>
            <span className="vh-ff__control">
              <Building2 size={14} aria-hidden="true" />
              <input className="form-control" name="supplier_name" defaultValue={vehicle?.supplier_name} />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Purchase Order Number</span>
            <span className="vh-ff__control">
              <Receipt size={14} aria-hidden="true" />
              <input className="form-control"
              name="purchase_order_number"
              defaultValue={vehicle?.purchase_order_number}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Acquisition Date</span>
            <span className="vh-ff__control">
              <CalendarDays size={14} aria-hidden="true" />
              <input className="form-control"
              name="acquisition_date"
              type="date"
              defaultValue={vehicle?.acquisition_date ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Purchase Price</span>
            <span className="vh-ff__control">
              <Banknote size={14} aria-hidden="true" />
              <input className="form-control"
              name="purchase_price"
              type="number"
              min="0"
              step="0.01"
              defaultValue={vehicle?.purchase_price ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Currency</span>
            <span className="vh-ff__control">
              <Coins size={14} aria-hidden="true" />
              <input className="form-control"
              name="purchase_currency"
              maxLength={3}
              defaultValue={vehicle?.purchase_currency}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Warranty Expiry</span>
            <span className="vh-ff__control">
              <ShieldCheck size={14} aria-hidden="true" />
              <input className="form-control"
              name="warranty_expiry_date"
              type="date"
              defaultValue={vehicle?.warranty_expiry_date ?? ""}
            />
            </span>
          </label>
        </fieldset>
        <fieldset>
          <legend><ShieldCheck size={14} aria-hidden="true" />Registration &amp; Insurance</legend>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Registration Expiry</span>
            <span className="vh-ff__control">
              <CalendarClock size={14} aria-hidden="true" />
              <input className="form-control"
              name="registration_expiry_date"
              type="date"
              defaultValue={vehicle?.registration_expiry_date ?? ""}
            />
            </span>
          </label>
          <label className="form-label vh-ff">
            <span className="vh-ff__label">Insurance Expiry</span>
            <span className="vh-ff__control">
              <ShieldCheck size={14} aria-hidden="true" />
              <input className="form-control"
              name="insurance_expiry_date"
              type="date"
              defaultValue={vehicle?.insurance_expiry_date ?? ""}
            />
            </span>
          </label>
        </fieldset>
        <VehicleFormErrors errors={fieldErrors} />
        {error && (
          <p role="alert" className="message message--error">
            {error}
          </p>
        )}
        <div className="vehicle-form-actions">
          {embedded && (
            <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
              <X size={14} aria-hidden="true" />
              Cancel
            </button>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? (
              <Loader2 size={14} className="vh-spin" aria-hidden="true" />
            ) : (
              <Save size={14} aria-hidden="true" />
            )}
            {busy ? "Saving…" : "Save vehicle"}
          </button>
        </div>
      </form>
    </>
  );
}
function LiveStatus({ deviceId }: { deviceId: string }) {
  const [now, setNow] = useState(() => Date.now());
  const {
    status: vehicle,
    requestState,
    realtimeState,
  } = useVehicleStatus(deviceId);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const latest = vehicle?.latest ?? null;
  const stale = latest && now - Date.parse(latest.recorded_at) > 60_000;
  const value = (number: number | null, suffix: string) =>
    number === null ? "Unavailable" : `${number.toLocaleString()} ${suffix}`;
  return (
    <section aria-labelledby="pilot-title">
      <p className="eyebrow">Live MQTT/WebSocket pilot</p>
      <h2 id="pilot-title">Simulated Pilot Data</h2>
      <p>Real-time status: {realtimeState}</p>
      {requestState === "loading" && (
        <LoadingIndicator size="sm" message="Loading vehicle status…" />
      )}
      {requestState === "error" && !vehicle && (
        <p className="message message--error">Latest-status request failed.</p>
      )}
      {vehicle && !latest && <p>Waiting for the first telemetry event…</p>}
      {latest && (
        <>
          <StatusBadge
            status={stale ? "stale" : "fresh"}
            tone={freshnessTone[stale ? "stale" : "fresh"]}
          />
          <dl className="telemetry-grid">
            <div>
              <dt>Speed</dt>
              <dd>{value(latest.gnss_speed_kph, "km/h")}</dd>
            </div>
            <div>
              <dt>RPM</dt>
              <dd>{value(latest.rpm, "rpm")}</dd>
            </div>
            <div>
              <dt>Coolant</dt>
              <dd>{value(latest.coolant_c, "°C")}</dd>
            </div>
            <div>
              <dt>Engine load</dt>
              <dd>{value(latest.engine_load_pct, "%")}</dd>
            </div>
            <div>
              <dt>Driving event</dt>
              <dd>{latest.driving_event.replaceAll("_", " ")}</dd>
            </div>
            <div>
              <dt>Position</dt>
              <dd>
                {latest.latitude.toFixed(4)}, {latest.longitude.toFixed(4)}
              </dd>
            </div>
            <div>
              <dt>Recorded at</dt>
              <dd>{new Date(latest.recorded_at).toLocaleString()}</dd>
            </div>
            <div>
              <dt>Received at</dt>
              <dd>{new Date(latest.received_at).toLocaleString()}</dd>
            </div>
          </dl>
        </>
      )}
      <LiveVehicleMap latest={latest} />
    </section>
  );
}
function VehicleDetail() {
  const { deviceId = "" } = useParams<{ deviceId: string }>();
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [state, setState] = useState<"loading" | "error" | "missing">(
    "loading",
  );
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const { confirm: confirmAction, ConfirmModalComponent } = useConfirmModal();
  const mounted = useRef(true);
  const actionInFlight = useRef(false);
  const actionController = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      actionController.current?.abort();
    };
  }, []);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    getVehicle(deviceId, controller.signal)
      .then((loaded) => {
        if (active) setVehicle(loaded);
      })
      .catch((error: unknown) => {
        if (
          active &&
          !(error instanceof DOMException && error.name === "AbortError")
        ) {
          setState(
            error instanceof ApiError && error.status === 404
              ? "missing"
              : "error",
          );
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [deviceId]);
  if (!vehicle || vehicle.device_id !== deviceId)
    return (
      <div role={state === "error" ? "alert" : undefined}>
        {state === "loading" ? (
          <LoadingIndicator size="sm" message="Loading vehicle…" />
        ) : state === "missing" ? (
          "Vehicle not found."
        ) : (
          "Unable to load vehicle."
        )}
      </div>
    );
  const toggle = async () => {
    if (actionInFlight.current) return;
    const action = vehicle.is_active ? "deactivate" : "reactivate";
    const ok = await confirmAction({
      title: `${action === "deactivate" ? "Deactivate" : "Reactivate"} vehicle`,
      message: `Are you sure you want to ${action} ${vehicle.display_name} (${vehicle.device_id})?`,
      variant: "danger",
      confirmText: action === "deactivate" ? "Deactivate" : "Reactivate",
    });
    if (!ok) return;
    actionInFlight.current = true;
    setActionBusy(true);
    setActionError("");
    const controller = new AbortController();
    actionController.current = controller;
    try {
      const updated = await changeVehicleStatus(
        vehicle.device_id,
        !vehicle.is_active,
        controller.signal,
      );
      if (mounted.current) setVehicle(updated);
    } catch (error) {
      if (
        mounted.current &&
        !(error instanceof DOMException && error.name === "AbortError")
      )
        setActionError(`Unable to ${action} this vehicle.`);
    } finally {
      if (actionController.current === controller) {
        actionController.current = null;
        actionInFlight.current = false;
        if (mounted.current) setActionBusy(false);
      }
    }
  };
  return (
    <>
      {ConfirmModalComponent}
      <div className="page-title">
        <div>
          <p className="eyebrow">{vehicle.device_id}</p>
          <h1>{vehicle.display_name}</h1>
        </div>
        {user && canEdit(user.role) && (
          <Link className="btn btn-primary" to="edit">
            Edit
          </Link>
        )}
        {user?.role === "FLEET_ADMIN" && (
          <button
            className="btn btn-primary"
            disabled={actionBusy}
            onClick={() => void toggle()}
          >
            {actionBusy
              ? "Updating…"
              : vehicle.is_active
                ? "Deactivate"
                : "Reactivate"}
          </button>
        )}
      </div>
      {actionError && (
        <p role="alert" className="message message--error">
          {actionError}
        </p>
      )}
      <dl className="registry-grid">
        {Object.entries(vehicle).map(([key, value]) => (
          <div key={key}>
            <dt>{key.replaceAll("_", " ")}</dt>
            <dd>
              {key === "is_active" ? (
                <StatusBadge
                  status={value ? "active" : "inactive"}
                  tone={vehicleStatusTone[value ? "active" : "inactive"]}
                />
              ) : value === null || value === "" ? (
                "Unavailable"
              ) : (
                String(value)
              )}
            </dd>
          </div>
        ))}
      </dl>
      <LiveStatus deviceId={vehicle.device_id} />
    </>
  );
}
function VehicleEditRoute() {
  const { deviceId = "" } = useParams<{ deviceId: string }>();
  return <VehicleForm key={deviceId} editing />;
}
function VehicleDetailRoute() {
  const { deviceId = "" } = useParams<{ deviceId: string }>();
  return <VehicleDetail key={deviceId} />;
}
export default function VehicleRoutes() {
  return (
    <Switch>
      <Route path="/vehicles/new" exact>
        <VehicleForm />
      </Route>
      <Route path="/vehicles/:deviceId/edit" exact>
        <VehicleEditRoute />
      </Route>
      <Route path="/vehicles/:deviceId" exact>
        <VehicleDetailRoute />
      </Route>
      <Route path="/vehicles" exact>
        <VehicleList />
      </Route>
    </Switch>
  );
}
