import { useEffect, useMemo, useRef, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  getFuelDashboard,
  getFuelModelInfo,
  getFuelReadiness,
  type FuelDashboard,
  type FuelDashboardRange,
  type FuelDashboardVehicle,
  type FuelModelInfo,
  type FuelReadiness,
} from "./api";
import {
  Fuel,
  Truck,
  CheckCircle2,
  Gauge,
  AlertTriangle,
  Activity,
  Cpu,
  Search,
  X,
  Eye,
  Calendar,
  Radio,
  Sliders,
  AlertCircle,
  Clock,
  Car,
  TrendingUp,
  Zap,
  Layers,
  FlaskConical,
  XCircle,
  BarChart3,
  PieChart,
  ShieldCheck,
  Info,
  Hash,
  Database,
  MinusCircle,
  Sparkles,
  HelpCircle,
  ChevronDown,
  Check,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";

const featureLabel = (value: string) =>
  value
    .replaceAll("_", " ")
    .replace("km per h", "km/h")
    .replace(" pct", " (%)")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
    : "—";

const statusLabel = (status: string) =>
  ({
    prediction_available: "Available",
    demo_ready: "Demo Ready",
    prediction_blocked: "Blocked",
    invalid_input: "Invalid input",
    model_unavailable: "Model unavailable",
    no_telemetry: "No telemetry",
  }[status] ?? status);

const statusIcon = (status: string) => {
  switch (status) {
    case "prediction_available":
      return <CheckCircle2 size={13} className="fuel-status-icon text-success" aria-hidden="true" />;
    case "demo_ready":
      return <FlaskConical size={13} className="fuel-status-icon text-primary" aria-hidden="true" />;
    case "prediction_blocked":
    case "invalid_input":
      return <AlertTriangle size={13} className="fuel-status-icon text-warning" aria-hidden="true" />;
    case "no_telemetry":
      return <Radio size={13} className="fuel-status-icon text-danger" aria-hidden="true" />;
    case "model_unavailable":
    default:
      return <XCircle size={13} className="fuel-status-icon text-secondary" aria-hidden="true" />;
  }
};

type DropdownOption = { value: string; label: string };

const telemetryOptions: DropdownOption[] = [
  { value: "", label: "All Telemetry" },
  { value: "available", label: "Telemetry Available" },
  { value: "no_telemetry", label: "No Telemetry" },
];

const predictionStatusOptions: DropdownOption[] = [
  { value: "", label: "All Statuses" },
  { value: "prediction_available", label: "Prediction Available" },
  { value: "demo_ready", label: "Demo / Test Ready" },
  { value: "prediction_blocked", label: "Prediction Blocked" },
  { value: "invalid_input", label: "Invalid Input" },
  { value: "no_telemetry", label: "No Telemetry" },
  { value: "model_unavailable", label: "Model Unavailable" },
];

const readinessOptions: DropdownOption[] = [
  { value: "", label: "All Readiness" },
  { value: "ready", label: "Fully Mapped (100%)" },
  { value: "missing", label: "Has Missing Inputs" },
  { value: "unverified", label: "Has Unverified Inputs" },
];

/** Animated replacement for native <select> using FTMS toolbar dropdown styling & animations. */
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
    options.findIndex((option) => option.value === current)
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
    []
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
    <div ref={rootRef} className={`drv-dd${open ? " is-open" : ""} ${className}`}>
      {name && <input type="hidden" name={name} value={current} />}
      <select
        className="visually-hidden drv-dd__native"
        aria-label={ariaLabel}
        tabIndex={-1}
        value={current}
        onChange={(e) => choose(e.target.value)}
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

/** Positions drawers to the right of the sidebar by measuring the page's `.content` container, so the backdrop never covers the sidebar. */
function useContentLeft(active: boolean, anchor: React.RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(() => {
    if (typeof document === "undefined") return 220;
    const host = document.querySelector(".content");
    if (host) {
      const l = Math.max(0, Math.round(host.getBoundingClientRect().left));
      if (l > 0) return l;
    }
    const isCollapsed = document.querySelector(".app-layout")?.getAttribute("data-sidebar-collapsed") === "true";
    return isCollapsed ? 62 : 220;
  });
  useEffect(() => {
    if (!active) return;
    const host = anchor.current?.closest(".content") as HTMLElement | null;
    if (!host) return;
    const update = () => {
      const rect = host.getBoundingClientRect();
      const l = Math.max(0, Math.round(rect.left));
      setLeft(l > 0 ? l : (document.querySelector(".app-layout")?.getAttribute("data-sidebar-collapsed") === "true" ? 62 : 220));
    };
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

const fuelTabs = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "fleet-status", label: "Fleet Status", icon: Truck },
  { id: "input-readiness", label: "Input Readiness", icon: Cpu },
] as const;
type FuelTab = (typeof fuelTabs)[number]["id"];

function FuelTrendChart({ dashboard }: { dashboard: FuelDashboard }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const points = dashboard.trend;
  if (points.length === 0)
    return (
      <div className="fuel-chart-empty">
        <Activity size={36} className="text-muted mb-2 opacity-50" aria-hidden="true" />
        <strong>No prediction history yet</strong>
        <span>
          Validated model predictions will appear here once all required operational inputs are
          available.
        </span>
      </div>
    );
  const values = points.map((point) => point.estimated_fuel_lph);
  const rawMinimum = Math.min(...values);
  const rawMaximum = Math.max(...values);
  const padding = Math.max((rawMaximum - rawMinimum) * 0.18, rawMaximum * 0.08, 0.25);
  const minimum = Math.max(0, rawMinimum - padding);
  const maximum = rawMaximum + padding;
  const spread = maximum - minimum;
  const plot = { left: 64, right: 576, top: 24, bottom: 188 };
  const coordinates = points.map((point, index) => ({
    ...point,
    x:
      points.length === 1
        ? (plot.left + plot.right) / 2
        : plot.left + (index / (points.length - 1)) * (plot.right - plot.left),
    y:
      plot.bottom -
      ((point.estimated_fuel_lph - minimum) / spread) * (plot.bottom - plot.top),
  }));
  const linePath = coordinates.slice(1).reduce((path, point, index) => {
    const previous = coordinates[index];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${coordinates[0].x} ${coordinates[0].y}`);
  const areaPath = `${linePath} L ${coordinates.at(-1)?.x} ${plot.bottom} L ${coordinates[0].x} ${plot.bottom} Z`;
  const average = values.reduce((total, value) => total + value, 0) / values.length;
  const current = points.at(-1)!;
  const activePoint = activeIndex === null ? null : coordinates[activeIndex];
  const yTicks = Array.from({ length: 5 }, (_, index) => maximum - (index * spread) / 4);
  const tooltipX = activePoint
    ? Math.min(Math.max(activePoint.x - 60, plot.left), plot.right - 120)
    : 0;
  const tooltipY = activePoint ? Math.max(activePoint.y - 54, plot.top) : 0;
  return (
    <div className="fuel-trend-plot">
      <div className="fuel-trend-stats" aria-label="Prediction trend summary">
        <article>
          <div className="fuel-stat-header">
            <span className="fuel-stat-icon-wrap fuel-stat-icon-wrap--primary">
              <Zap size={14} className="fuel-stat-icon" aria-hidden="true" />
            </span>
            <small>Current estimate</small>
          </div>
          <strong>{current.estimated_fuel_lph.toFixed(2)} L/h</strong>
          <span>
            <Clock size={11} className="me-1 inline" aria-hidden="true" />
            {dateTime(current.timestamp)}
          </span>
        </article>
        <article>
          <div className="fuel-stat-header">
            <span className="fuel-stat-icon-wrap fuel-stat-icon-wrap--success">
              <TrendingUp size={14} className="fuel-stat-icon" aria-hidden="true" />
            </span>
            <small>Average estimate</small>
          </div>
          <strong>{average.toFixed(2)} L/h</strong>
          <span>
            <Layers size={11} className="me-1 inline" aria-hidden="true" />
            {points.length} persisted {points.length === 1 ? "point" : "points"}
          </span>
        </article>
        <article>
          <div className="fuel-stat-header">
            <span className="fuel-stat-icon-wrap fuel-stat-icon-wrap--warning">
              <Sliders size={14} className="fuel-stat-icon" aria-hidden="true" />
            </span>
            <small>Observed prediction range</small>
          </div>
          <strong>
            {rawMinimum.toFixed(2)}–{rawMaximum.toFixed(2)} L/h
          </strong>
          <span>
            <ShieldCheck size={11} className="me-1 inline" aria-hidden="true" />
            Model estimates only
          </span>
        </article>
      </div>
      <svg
        className="fuel-trend-chart-svg"
        viewBox="0 0 600 220"
        role="img"
        aria-label={`Estimated fuel-rate trend with ${points.length} persisted prediction ${points.length === 1 ? "point" : "points"}`}
        onMouseLeave={() => setActiveIndex(null)}
      >
        <title>Persisted estimated fuel rate in liters per hour over time</title>
        <defs>
          <linearGradient id="fuelTrendArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#8f1d35" stopOpacity=".28" />
            <stop offset="72%" stopColor="#c86d80" stopOpacity=".08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="fuelTrendGlow">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {yTicks.map((value, index) => {
          const y = plot.top + (index * (plot.bottom - plot.top)) / 4;
          return (
            <g key={value}>
              <line className="fuel-chart-grid" x1={plot.left} x2={plot.right} y1={y} y2={y} />
              <text className="fuel-chart-y-label" x={plot.left - 10} y={y + 3}>
                {value.toFixed(1)}
              </text>
            </g>
          );
        })}
        <text className="fuel-chart-unit" x="14" y="16">
          L/h
        </text>
        <path className="fuel-trend-area" d={areaPath} fill="url(#fuelTrendArea)" />
        {coordinates.length > 1 && <path className="fuel-trend-line-glow" d={linePath} />}
        {coordinates.length > 1 && <path className="fuel-trend-line" d={linePath} />}
        {coordinates.map((point, index) => (
          <circle
            className={activeIndex === index ? "fuel-trend-point active" : "fuel-trend-point"}
            key={point.timestamp}
            cx={point.x}
            cy={point.y}
            r={activeIndex === index ? 5 : 3.7}
            tabIndex={0}
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onBlur={() => setActiveIndex(null)}
          >
            <title>
              {dateTime(point.timestamp)}: {point.estimated_fuel_lph.toFixed(2)} L/h model estimate
            </title>
          </circle>
        ))}
        {activePoint && (
          <g className="fuel-chart-tooltip" transform={`translate(${tooltipX} ${tooltipY})`}>
            <rect width="120" height="42" rx="5" />
            <text x="9" y="15">
              {activePoint.estimated_fuel_lph.toFixed(2)} L/h estimate
            </text>
            <text className="fuel-chart-tooltip-time" x="9" y="30">
              {dateTime(activePoint.timestamp)}
            </text>
          </g>
        )}
      </svg>
      <div className="fuel-chart-axis">
        <span className="fuel-axis-time">
          <Clock size={11} className="me-1 inline text-muted" aria-hidden="true" />
          {dateTime(points[0].timestamp)}
        </span>
        <strong className="fuel-axis-label">
          <Activity size={12} className="me-1 inline text-maroon" aria-hidden="true" />
          Estimated Fuel Rate (L/h)
        </strong>
        <span className="fuel-axis-time">
          {dateTime(points.at(-1)?.timestamp ?? null)}
          <Clock size={11} className="ms-1 inline text-muted" aria-hidden="true" />
        </span>
      </div>
      <p className="fuel-trend-disclosure">
        <Info size={13} className="me-1 inline flex-shrink-0" aria-hidden="true" />
        <span>
          Persisted model estimates only. Actual measured fuel and a validated prediction interval are
          not available.
        </span>
      </p>
    </div>
  );
}

function ReadinessChart({ dashboard }: { dashboard: FuelDashboard }) {
  const groups = [
    ["Ready", dashboard.readiness_breakdown.ready, "ready", CheckCircle2, "#276749"],
    ["Demo/Test", dashboard.readiness_breakdown.demo_ready, "demo", FlaskConical, "#3182ce"],
    ["Blocked", dashboard.readiness_breakdown.blocked, "blocked", AlertTriangle, "#dd6b20"],
    ["No telemetry", dashboard.readiness_breakdown.no_telemetry, "no-telemetry", Radio, "#e53e3e"],
    ["Model unavailable", dashboard.readiness_breakdown.model_unavailable, "unavailable", XCircle, "#718096"],
  ] as const;
  const total = groups.reduce((sum, group) => sum + group[1], 0);
  let offset = 0;
  return (
    <div className="fuel-readiness-chart">
      <div className="fuel-donut-wrap">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label={`Prediction readiness for ${total} fleet vehicles`}
        >
          <title>Prediction readiness status breakdown</title>
          <circle className="fuel-ring-base" cx="60" cy="60" r="42" />
          {total > 0 &&
            groups.map(([itemLabel, value, kind]) => {
              const length = (value / total) * 100;
              const segment = (
                <circle
                  key={itemLabel}
                  className={`fuel-ring-segment fuel-ring-segment--${kind}`}
                  cx="60"
                  cy="60"
                  r="42"
                  pathLength="100"
                  strokeDasharray={`${length} ${100 - length}`}
                  strokeDashoffset={-offset}
                >
                  <title>
                    {itemLabel}: {value}
                  </title>
                </circle>
              );
              offset += length;
              return segment;
            })}
          <text x="60" y="55">
            {total}
          </text>
          <text className="fuel-ring-caption" x="60" y="69">
            vehicles
          </text>
        </svg>
      </div>
      <ul className="fuel-donut-legend">
        {groups.map(([itemLabel, value, kind, IconComp, color]) => (
          <li key={itemLabel}>
            <span className="fuel-legend-label">
              <IconComp size={13} style={{ color }} aria-hidden="true" />
              <span>{itemLabel}</span>
            </span>
            <strong className="fuel-legend-value">{value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VehicleComparison({ dashboard }: { dashboard: FuelDashboard }) {
  if (dashboard.vehicle_comparison.length === 0)
    return (
      <div className="fuel-chart-empty fuel-chart-empty--short">
        <Truck size={32} className="text-muted mb-2 opacity-50" aria-hidden="true" />
        <strong>No vehicle estimates available</strong>
        <span>Only successful persisted model estimates appear in this comparison.</span>
      </div>
    );
  const ranked = [...dashboard.vehicle_comparison].sort(
    (first, second) => second.estimated_fuel_lph - first.estimated_fuel_lph,
  );
  const maximum = Math.max(...ranked.map((item) => item.estimated_fuel_lph));
  return (
    <div
      className="fuel-comparison-bars"
      role="img"
      aria-label="Latest model-estimated fuel rate comparison by vehicle"
    >
      {ranked.map((item, index) => (
        <div className="fuel-comparison-row" key={item.vehicle_id}>
          <span className="fuel-comparison-rank">
            <span className="rank-num">#{index + 1}</span>
          </span>
          <div className="fuel-comparison-veh-info">
            <div className="fuel-veh-name-row">
              <Car size={14} className="text-muted" aria-hidden="true" />
              <strong>{item.vehicle_name}</strong>
            </div>
            <small>
              <Hash size={11} className="text-muted me-1 inline" aria-hidden="true" />
              {item.plate_number}
              {item.is_demo_prediction ? " · Demo/Test" : ""}
            </small>
          </div>
          <div className="fuel-comparison-track">
            <i
              className={item.is_demo_prediction ? "demo" : ""}
              style={{ width: `${Math.max((item.estimated_fuel_lph / maximum) * 100, 4)}%` }}
            />
          </div>
          <strong className="fuel-comparison-value">
            {item.estimated_fuel_lph.toFixed(2)} L/h
          </strong>
          <span
            className={
              item.is_demo_prediction ? "fuel-comparison-badge demo" : "fuel-comparison-badge"
            }
          >
            {item.is_demo_prediction ? (
              <>
                <FlaskConical size={11} className="me-1 inline" aria-hidden="true" />
                Demo/Test
              </>
            ) : (
              <>
                <ShieldCheck size={11} className="me-1 inline" aria-hidden="true" />
                Model estimate
              </>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

function VehicleDetail({
  vehicle,
  onClose,
}: {
  vehicle: FuelDashboardVehicle;
  onClose: () => void;
}) {
  const readiness = vehicle.input_readiness;
  const readinessPct = Math.round(
    (readiness.available_count / Math.max(readiness.required_count, 1)) * 100
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <aside
      className="driver-form-drawer fuel-vehicle-drawer"
      role="dialog"
      aria-modal="true"
      aria-label={`${vehicle.vehicle_name} fuel detail`}
    >
      <header className="driver-drawer-header">
        <span className="driver-drawer__icon">
          <Car size={22} aria-hidden="true" />
        </span>
        <div className="driver-drawer__title">
          <span className="driver-drawer-eyebrow">Vehicle Fuel Record</span>
          <h2>{vehicle.vehicle_name}</h2>
          <div className="driver-drawer-meta-pills">
            <span className="driver-meta-pill">
              <Hash size={11} aria-hidden="true" />
              <span>{vehicle.plate_number}</span>
            </span>
            <span className="driver-meta-pill">
              <Cpu size={11} aria-hidden="true" />
              <span>{vehicle.device_id}</span>
            </span>
            {vehicle.is_demo_prediction && (
              <span className="driver-meta-pill driver-meta-pill--demo">
                <FlaskConical size={11} aria-hidden="true" />
                <span>Demo / Test</span>
              </span>
            )}
          </div>
        </div>
        <button
          className="driver-drawer__close"
          type="button"
          aria-label="Close vehicle fuel detail"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>

      <div className="fuel-details-drawer-body">
        {/* Section 1: Latest Fuel Analytics */}
        <section className="driver-data">
          <h3>
            <span className="driver-data__icon">
              <Gauge size={14} aria-hidden="true" />
            </span>
            <span>Latest Fuel Analytics</span>
          </h3>
          <dl>
            <div>
              <dt className="fuel-tile-label">
                <Activity size={12} aria-hidden="true" />
                Prediction status
              </dt>
              <dd className="fuel-tile-val">
                <span className={`fuel-status fuel-status--${vehicle.prediction_status}`}>
                  {statusIcon(vehicle.prediction_status)}
                  <span>{statusLabel(vehicle.prediction_status)}</span>
                </span>
              </dd>
            </div>

            <div>
              <dt className="fuel-tile-label">
                <Fuel size={12} aria-hidden="true" />
                Latest estimate
              </dt>
              <dd className="fuel-tile-val">
                <strong className="fuel-estimate-highlight">
                  {vehicle.latest_estimated_fuel_lph === null
                    ? "—"
                    : `${vehicle.latest_estimated_fuel_lph.toFixed(2)} L/h`}
                </strong>
              </dd>
            </div>

            <div>
              <dt className="fuel-tile-label">
                <Database size={12} aria-hidden="true" />
                Source
              </dt>
              <dd className="fuel-tile-val">
                <span>{vehicle.prediction_source_label ?? "No prediction"}</span>
              </dd>
            </div>

            <div>
              <dt className="fuel-tile-label">
                <Clock size={12} aria-hidden="true" />
                Last prediction
              </dt>
              <dd className="fuel-tile-val">
                <small>{dateTime(vehicle.last_prediction_at)}</small>
              </dd>
            </div>
          </dl>

          {vehicle.is_demo_prediction && (
            <div className="fuel-demo-inline-note">
              <FlaskConical size={14} className="text-warning flex-shrink-0" aria-hidden="true" />
              <span>DEMO / TEST / RESEARCH — not an operational fuel measurement.</span>
            </div>
          )}
        </section>

        {/* Section 2: Telemetry */}
        <section className="driver-data">
          <h3>
            <span className="driver-data__icon">
              <Radio size={14} aria-hidden="true" />
            </span>
            <span>Telemetry</span>
          </h3>
          <dl>
            <div>
              <dt className="fuel-tile-label">
                <Radio size={12} aria-hidden="true" />
                Telemetry status
              </dt>
              <dd className="fuel-tile-val">
                <span className={`fuel-status fuel-status--${vehicle.telemetry_status}`}>
                  {vehicle.telemetry_status === "available" ? (
                    <>
                      <CheckCircle2 size={12} className="text-success inline me-1" aria-hidden="true" />
                      <span>Available</span>
                    </>
                  ) : (
                    <>
                      <Radio size={12} className="text-muted inline me-1" aria-hidden="true" />
                      <span>No telemetry</span>
                    </>
                  )}
                </span>
              </dd>
            </div>

            <div>
              <dt className="fuel-tile-label">
                <Calendar size={12} aria-hidden="true" />
                Telemetry timestamp
              </dt>
              <dd className="fuel-tile-val">
                <small>{dateTime(vehicle.telemetry_timestamp)}</small>
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 3: Model Input Values (if present) */}
        {vehicle.latest_prediction_inputs.length > 0 && (
          <section className="driver-data">
            <h3>
              <span className="driver-data__icon">
                <Sliders size={14} aria-hidden="true" />
              </span>
              <span>Latest Model Inputs</span>
            </h3>
            <div className="fuel-model-input-list">
              {vehicle.latest_prediction_inputs.map((input) => (
                <div key={input.feature} className="fuel-input-row">
                  <span className="fuel-input-meta">
                    <strong>{featureLabel(input.feature)}</strong>
                    <small>{input.source}</small>
                  </span>
                  <b className="fuel-input-val">
                    {input.value.toLocaleString()}
                    {input.unit ? ` ${input.unit}` : ""}
                  </b>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Input Readiness */}
        <section className="driver-data">
          <div className="fuel-readiness-header-row">
            <h3>
              <span className="driver-data__icon">
                <Cpu size={14} aria-hidden="true" />
              </span>
              <span>Input Readiness</span>
            </h3>
            <span className="fuel-readiness-fraction">
              <strong>{readiness.available_count}</strong> / {readiness.required_count} inputs ({readinessPct}%)
            </span>
          </div>

          <div className="fuel-readiness-progress-track" aria-hidden="true">
            <div
              className={`fuel-readiness-progress-fill ${
                readinessPct === 100
                  ? "complete"
                  : readinessPct > 0
                  ? "partial"
                  : "empty"
              }`}
              style={{ width: `${readinessPct}%` }}
            />
          </div>

          <div className="fuel-detail-readiness">
            <div className="fuel-readiness-box">
              <span className="fuel-box-heading">
                <AlertCircle size={13} className="text-warning" aria-hidden="true" />
                <span>Missing ({readiness.missing_features.length})</span>
              </span>
              {readiness.missing_features.length ? (
                <ul className="fuel-feature-chips">
                  {readiness.missing_features.map((item) => (
                    <li key={item} className="fuel-chip fuel-chip--missing">
                      <MinusCircle size={11} aria-hidden="true" />
                      <span>{featureLabel(item)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-success small fw-semibold">
                  <CheckCircle2 size={12} className="me-1 inline" aria-hidden="true" />
                  <span>None</span>
                </span>
              )}
            </div>

            <div className="fuel-readiness-box">
              <span className="fuel-box-heading">
                <HelpCircle size={13} className="text-info" aria-hidden="true" />
                <span>Unverified ({readiness.unverified_features.length})</span>
              </span>
              {readiness.unverified_features.length ? (
                <ul className="fuel-feature-chips">
                  {readiness.unverified_features.map((item) => (
                    <li key={item} className="fuel-chip fuel-chip--unverified">
                      <AlertCircle size={11} aria-hidden="true" />
                      <span>{featureLabel(item)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-success small fw-semibold">
                  <CheckCircle2 size={12} className="me-1 inline" aria-hidden="true" />
                  <span>None</span>
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}

export default function FuelAnalyticsPage() {
  const pageRef = useRef<HTMLElement>(null);
  const [model, setModel] = useState<FuelModelInfo | null>(null);
  const [readiness, setReadiness] = useState<FuelReadiness | null>(null);
  const [dashboard, setDashboard] = useState<FuelDashboard | null>(null);
  const [range, setRange] = useState<FuelDashboardRange>("24h");
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [telemetryFilter, setTelemetryFilter] = useState("");
  const [predictionFilter, setPredictionFilter] = useState("");
  const [readinessFilter, setReadinessFilter] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<FuelTab>("overview");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getFuelModelInfo(controller.signal),
      getFuelReadiness(controller.signal),
      getFuelDashboard(range, vehicleId, tableSearch, controller.signal),
    ])
      .then(([modelInfo, readinessInfo, dashboardInfo]) => {
        setModel(modelInfo);
        setReadiness(readinessInfo);
        setDashboard(dashboardInfo);
        setState("ready");
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setState("error");
      });
    return () => controller.abort();
  }, [range, vehicleId, tableSearch]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setTableSearch(searchValue.trim());
      setSelectedRow(null);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchValue]);

  const selectedVehicle = useMemo(
    () => dashboard?.vehicles.find((item) => item.vehicle_id === selectedRow) ?? null,
    [dashboard, selectedRow],
  );

  const isFilterActive = Boolean(
    searchValue.trim() ||
    tableSearch ||
    telemetryFilter ||
    predictionFilter ||
    readinessFilter
  );

  const handleResetFilters = () => {
    setSearchValue("");
    setTableSearch("");
    setTelemetryFilter("");
    setPredictionFilter("");
    setReadinessFilter("");
    setSelectedRow(null);
  };

  const filteredVehicles = useMemo(() => {
    if (!dashboard) return [];
    return dashboard.vehicles.filter((vehicle) => {
      if (telemetryFilter && vehicle.telemetry_status !== telemetryFilter) {
        return false;
      }
      if (predictionFilter && vehicle.prediction_status !== predictionFilter) {
        return false;
      }
      if (readinessFilter === "ready") {
        if (vehicle.input_readiness.available_count < vehicle.input_readiness.required_count) {
          return false;
        }
      } else if (readinessFilter === "missing") {
        if (vehicle.input_readiness.missing_features.length === 0) {
          return false;
        }
      } else if (readinessFilter === "unverified") {
        if (vehicle.input_readiness.unverified_features.length === 0) {
          return false;
        }
      }
      return true;
    });
  }, [dashboard, telemetryFilter, predictionFilter, readinessFilter]);

  const drawerLeft = useContentLeft(Boolean(selectedVehicle), pageRef);

  const vehicleOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: "All Vehicles" },
      ...(dashboard?.vehicle_options.map((v) => ({
        value: String(v.vehicle_id),
        label: `${v.vehicle_name} (${v.plate_number})`,
      })) ?? []),
    ],
    [dashboard?.vehicle_options]
  );

  if (state === "loading")
    return (
      <main className="fuel-analytics-page" ref={pageRef}>
        <div className="fuel-analytics-state-wrap">
          <LoadingIndicator variant="card" message="Loading Fleet Fuel Analytics…" />
        </div>
      </main>
    );

  if (state === "error" || !model || !readiness || !dashboard)
    return (
      <main className="fuel-analytics-page" ref={pageRef}>
        <div className="fuel-analytics-state-wrap" role="alert">
          <div className="fuel-analytics-error-card">
            <AlertCircle size={32} className="text-danger" />
            <div>
              <h3>Fuel Analytics backend unavailable</h3>
              <p>Dashboard, model, or readiness information could not be loaded.</p>
            </div>
          </div>
        </div>
      </main>
    );

  const normalizedSearch = searchValue.trim().toLowerCase();
  const searchSuggestions = normalizedSearch
    ? dashboard.vehicle_options
        .filter((vehicle) =>
          [vehicle.vehicle_name, vehicle.plate_number, vehicle.device_id].some((value) =>
            value.toLowerCase().includes(normalizedSearch),
          ),
        )
        .slice(0, 6)
    : [];
  const displayingDemoAverage =
    dashboard.summary.average_estimated_fuel_lph === null &&
    dashboard.summary.demo_average_estimated_fuel_lph !== null;
  const displayedAverage =
    dashboard.summary.average_estimated_fuel_lph ??
    dashboard.summary.demo_average_estimated_fuel_lph;

  return (
    <main className="fuel-analytics-page" ref={pageRef}>
      {/* Sticky Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Fuel />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Operations / Fuel Analytics</p>
              <h1 className="page-banner__title">Fleet Fuel Analytics</h1>
            </div>
          </header>
        </div>
      </div>

      {dashboard.model_availability === "unavailable" && (
        <div className="fuel-dashboard-alert" role="alert">
          <AlertCircle size={16} className="me-2 inline" aria-hidden="true" />
          The selected model is unavailable. Historical estimates remain visible, but new inference
          cannot run.
        </div>
      )}

      {dashboard.demo_data_present && (
        <div className="fuel-demo-data-note" role="note">
          <div className="fuel-demo-note-left">
            <FlaskConical size={16} className="text-warning flex-shrink-0" aria-hidden="true" />
            <div>
              <strong>DEMO ANALYTICS DATA</strong>
              <span>{dashboard.demo_data_note}</span>
            </div>
          </div>
          <span className="fuel-demo-badge">
            <Sparkles size={12} aria-hidden="true" />
            Demo/Test Dataset
          </span>
        </div>
      )}

      {/* KPI Cards Strip */}
      <section className="fuel-kpis" aria-label="Fuel analytics summary">
        <article className="fuel-kpi-card" style={{ "--tone": "#8f1d35" } as React.CSSProperties}>
          <span className="fuel-kpi-icon">
            <Truck aria-hidden="true" />
          </span>
          <span className="fuel-kpi-body">
            <strong>{dashboard.summary.vehicle_count}</strong>
            <span>Fleet Vehicles</span>
          </span>
        </article>

        <article className="fuel-kpi-card" style={{ "--tone": "#276749" } as React.CSSProperties}>
          <span className="fuel-kpi-icon">
            <CheckCircle2 aria-hidden="true" />
          </span>
          <span className="fuel-kpi-body">
            <strong>{dashboard.summary.prediction_ready_count}</strong>
            <span>Prediction Ready</span>
          </span>
        </article>

        <article className="fuel-kpi-card" style={{ "--tone": "#b88635" } as React.CSSProperties}>
          <span className="fuel-kpi-icon">
            <Gauge aria-hidden="true" />
          </span>
          <span className="fuel-kpi-body">
            <strong>{displayedAverage === null ? "—" : `${displayedAverage.toFixed(2)} L/h`}</strong>
            <span>
              {displayingDemoAverage
                ? "Demo Average Fuel Rate"
                : "Average Estimated Fuel Rate"}
            </span>
          </span>
        </article>

        <article className="fuel-kpi-card" style={{ "--tone": "#6d7d8e" } as React.CSSProperties}>
          <span className="fuel-kpi-icon">
            <AlertTriangle aria-hidden="true" />
          </span>
          <span className="fuel-kpi-body">
            <strong>{dashboard.summary.prediction_blocked_count}</strong>
            <span>Prediction Blocked</span>
          </span>
        </article>
      </section>

      {/* Workspace with unified tabs */}
      <section className="fuel-workspace">
        <div className="fuel-tabs-bar">
          <nav
            className="nav nav-tabs fuel-dashboard-tabs"
            role="tablist"
            aria-label="Fuel Analytics views"
          >
            {fuelTabs.map((tab) => {
              const TabIcon = tab.icon;
              const count =
                tab.id === "fleet-status"
                  ? dashboard.summary.vehicle_count
                  : tab.id === "input-readiness"
                  ? readiness.inputs.length
                  : null;
              return (
                <button
                  id={`fuel-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`fuel-panel-${tab.id}`}
                  className={`nav-link${activeTab === tab.id ? " active" : ""}`}
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedRow(null);
                  }}
                >
                  <TabIcon className="tab-icon" size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {count !== null && <span className="tab-pill">{count}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div
            id="fuel-panel-overview"
            className="fuel-dashboard-tab-panel"
            role="tabpanel"
            aria-labelledby="fuel-tab-overview"
          >
            <div className="fuel-dashboard-primary-grid">
              <section className="fuel-dashboard-card card fuel-trend-card">
                <header className="fuel-card-header">
                  <div>
                    <span className="fuel-card-eyebrow">
                      <Zap size={12} className="text-maroon me-1 inline" aria-hidden="true" />
                      Persisted Successful Predictions
                    </span>
                    <h2>
                      <Activity size={18} className="text-maroon me-2 inline" aria-hidden="true" />
                      Estimated Fuel Consumption Trend
                    </h2>
                  </div>
                  <div className="fuel-chart-filters">
                    <div className="fuel-filter-vehicle">
                      <Dropdown
                        ariaLabel="Trend vehicle"
                        icon={Car}
                        options={vehicleOptions}
                        value={vehicleId ? String(vehicleId) : ""}
                        onChange={(val) => setVehicleId(val ? Number(val) : null)}
                        className="fuel-chart-dropdown"
                      />
                    </div>
                    <div className="fuel-range-pills" role="group" aria-label="Trend time range">
                      {(["24h", "7d", "30d"] as const).map((value) => (
                        <button
                          className={range === value ? "active" : ""}
                          key={value}
                          type="button"
                          aria-pressed={range === value}
                          onClick={() => setRange(value)}
                        >
                          <Calendar size={11} className="me-1 inline" aria-hidden="true" />
                          {value === "24h" ? "24 Hours" : value === "7d" ? "7 Days" : "30 Days"}
                        </button>
                      ))}
                    </div>
                  </div>
                </header>
                <FuelTrendChart dashboard={dashboard} />
                <p className="fuel-chart-note">
                  <Info size={13} className="me-1 inline text-muted" aria-hidden="true" />
                  {dashboard.filters.selected_vehicle
                    ? dashboard.filters.selected_vehicle.vehicle_name
                    : "All Vehicles"}{" "}
                  · {dashboard.filters.trend_aggregation}; blocked vehicles are excluded.
                </p>
              </section>

              <section className="fuel-dashboard-card card fuel-readiness-summary">
                <header className="fuel-card-header">
                  <div>
                    <span className="fuel-card-eyebrow">
                      <Cpu size={12} className="text-maroon me-1 inline" aria-hidden="true" />
                      Fleet Readiness Status
                    </span>
                    <h2>
                      <PieChart size={18} className="text-maroon me-2 inline" aria-hidden="true" />
                      Prediction Readiness
                    </h2>
                  </div>
                </header>
                <ReadinessChart dashboard={dashboard} />
              </section>
            </div>

            <section className="fuel-dashboard-card card fuel-comparison-card">
              <header className="fuel-card-header">
                <div>
                  <span className="fuel-card-eyebrow">
                    <TrendingUp size={12} className="text-maroon me-1 inline" aria-hidden="true" />
                    Latest Model Output by Vehicle
                  </span>
                  <h2>
                    <BarChart3 size={18} className="text-maroon me-2 inline" aria-hidden="true" />
                    Vehicle Fuel Rate Comparison
                  </h2>
                </div>
              </header>
              <VehicleComparison dashboard={dashboard} />
            </section>
          </div>
        )}

        {/* Tab 2: Fleet Status */}
        {activeTab === "fleet-status" && (
          <div
            id="fuel-panel-fleet-status"
            className="fuel-dashboard-tab-panel"
            role="tabpanel"
            aria-labelledby="fuel-tab-fleet-status"
          >
            <h2 className="visually-hidden">Fleet Fuel Status</h2>
            <div className="drivers-toolbar maintenance-toolbar fuel-toolbar">
              <FilterField label="Search Vehicles" icon={Search} className="drivers-search fuel-search">
                <span className="drivers-control fuel-control">
                  <Search size={15} aria-hidden="true" />
                  <input
                    className="form-control"
                    type="search"
                    role="combobox"
                    aria-label="Search vehicles"
                    aria-autocomplete="list"
                    aria-controls="fuel-vehicle-search-options"
                    aria-expanded={suggestionsOpen && Boolean(normalizedSearch)}
                    placeholder="Search vehicle name, plate, or device ID"
                    value={searchValue}
                    onFocus={() => setSuggestionsOpen(true)}
                    onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 150)}
                    onChange={(event) => {
                      setSearchValue(event.target.value);
                      setSuggestionsOpen(true);
                      if (!event.target.value) setTableSearch("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSuggestionsOpen(false);
                    }}
                  />
                  {searchValue && (
                    <button
                      type="button"
                      className="drivers-control__clear fuel-control__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearchValue("");
                        setTableSearch("");
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
                {suggestionsOpen && normalizedSearch && searchSuggestions.length > 0 && (
                  <div
                    id="fuel-vehicle-search-options"
                    className="fuel-vehicle-search-options"
                    role="listbox"
                  >
                    {searchSuggestions.map((vehicle) => (
                      <button
                        className="fuel-suggestion-item"
                        type="button"
                        role="option"
                        aria-selected="false"
                        key={vehicle.vehicle_id}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setSearchValue(vehicle.vehicle_name);
                          setTableSearch(vehicle.vehicle_name);
                          setSuggestionsOpen(false);
                          setSelectedRow(null);
                        }}
                      >
                        <strong>{vehicle.vehicle_name}</strong>
                        <small>
                          {vehicle.plate_number} · {vehicle.device_id}
                        </small>
                      </button>
                    ))}
                  </div>
                )}
              </FilterField>

              <FilterField label="Telemetry" icon={Radio} className="fuel-filter-field">
                <Dropdown
                  ariaLabel="Filter by telemetry status"
                  options={telemetryOptions}
                  value={telemetryFilter}
                  onChange={(val) => {
                    setTelemetryFilter(val);
                    setSelectedRow(null);
                  }}
                  icon={Radio}
                  className="fuel-toolbar-dropdown"
                />
              </FilterField>

              <FilterField label="Prediction Status" icon={Activity} className="fuel-filter-field">
                <Dropdown
                  ariaLabel="Filter by prediction status"
                  options={predictionStatusOptions}
                  value={predictionFilter}
                  onChange={(val) => {
                    setPredictionFilter(val);
                    setSelectedRow(null);
                  }}
                  icon={Activity}
                  className="fuel-toolbar-dropdown"
                />
              </FilterField>

              <FilterField label="Input Readiness" icon={Cpu} className="fuel-filter-field">
                <Dropdown
                  ariaLabel="Filter by input readiness"
                  options={readinessOptions}
                  value={readinessFilter}
                  onChange={(val) => {
                    setReadinessFilter(val);
                    setSelectedRow(null);
                  }}
                  icon={Cpu}
                  className="fuel-toolbar-dropdown"
                />
              </FilterField>

              <div className="fuel-toolbar-actions">
                {isFilterActive && (
                  <button
                    type="button"
                    className="drivers-reset fuel-reset-btn"
                    aria-label="Reset all filters"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Reset Filters</span>
                  </button>
                )}
                <span className="fuel-count-badge">
                  <Truck size={13} aria-hidden="true" />
                  <span>
                    {filteredVehicles.length}{" "}
                    {filteredVehicles.length === 1 ? "vehicle" : "vehicles"}
                  </span>
                </span>
              </div>
            </div>

            <div
              className={`fuel-table-workspace${
                selectedVehicle ? " fuel-table-workspace--drawer-open" : ""
              }`}
            >
              <div className="fuel-table-list-panel">
                <div className="fuel-table-wrap table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>
                          <Truck size={14} className="th-ic" />
                          Vehicle
                        </th>
                        <th>
                          <Hash size={14} className="th-ic" />
                          Plate Number
                        </th>
                        <th>
                          <Radio size={14} className="th-ic" />
                          Telemetry
                        </th>
                        <th>
                          <Gauge size={14} className="th-ic" />
                          Estimated Fuel Rate
                        </th>
                        <th>
                          <Activity size={14} className="th-ic" />
                          Prediction Status
                        </th>
                        <th>
                          <Clock size={14} className="th-ic" />
                          Last Prediction
                        </th>
                        <th>
                          <Cpu size={14} className="th-ic" />
                          Input Readiness
                        </th>
                        <th>
                          <Eye size={14} className="th-ic" />
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredVehicles.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="fuel-empty-row">
                            {tableSearch
                              ? "No vehicles match your search."
                              : isFilterActive
                              ? "No vehicles match the selected filters."
                              : "No active fleet vehicles registered."}
                          </td>
                        </tr>
                      ) : (
                        filteredVehicles.map((vehicle) => (
                          <tr
                            className={selectedRow === vehicle.vehicle_id ? "selected" : ""}
                            key={vehicle.vehicle_id}
                            onClick={() => setSelectedRow(vehicle.vehicle_id)}
                          >
                            <td>
                              <div className="fuel-vehicle-col">
                                <div className="fuel-vehicle-name-row">
                                  <Car size={14} className="text-muted inline me-1" aria-hidden="true" />
                                  <strong>{vehicle.vehicle_name}</strong>
                                </div>
                                <small>{vehicle.device_id}</small>
                              </div>
                            </td>
                            <td>
                              <span className="fuel-plate-badge">
                                <Hash size={10} className="me-1 inline text-muted" aria-hidden="true" />
                                {vehicle.plate_number}
                              </span>
                            </td>
                            <td>
                              <span className={`fuel-status fuel-status--${vehicle.telemetry_status}`}>
                                {vehicle.telemetry_status === "available" ? (
                                  <>
                                    <CheckCircle2 size={11} className="text-success inline me-1" aria-hidden="true" />
                                    Available
                                  </>
                                ) : (
                                  <>
                                    <Radio size={11} className="text-muted inline me-1" aria-hidden="true" />
                                    No telemetry
                                  </>
                                )}
                              </span>
                            </td>
                            <td>
                              {!["prediction_available", "demo_ready"].includes(
                                vehicle.prediction_status,
                              ) || vehicle.latest_estimated_fuel_lph === null ? (
                                <strong className="fuel-rate-empty">—</strong>
                              ) : (
                                <div className="fuel-rate-val">
                                  <strong>
                                    <Fuel size={12} className="me-1 inline text-maroon" aria-hidden="true" />
                                    {vehicle.latest_estimated_fuel_lph.toFixed(2)} L/h
                                  </strong>
                                  <small>
                                    {vehicle.is_demo_prediction
                                      ? "Demo/Test"
                                      : "Model estimate"}
                                  </small>
                                </div>
                              )}
                            </td>
                            <td>
                              <span
                                className={`fuel-status fuel-status--${vehicle.prediction_status}`}
                              >
                                {statusIcon(vehicle.prediction_status)}
                                {statusLabel(vehicle.prediction_status)}
                              </span>
                              {vehicle.prediction_source_label && (
                                <small className="fuel-source-sub d-block text-muted">
                                  Source: {vehicle.prediction_source_label}
                                </small>
                              )}
                            </td>
                            <td>
                              <span className="fuel-date-cell">
                                <Clock size={11} className="me-1 inline text-muted" aria-hidden="true" />
                                {dateTime(vehicle.last_prediction_at)}
                              </span>
                            </td>
                            <td>
                              <div className="fuel-readiness-cell">
                                <strong>
                                  {vehicle.input_readiness.available_count} /{" "}
                                  {vehicle.input_readiness.required_count}
                                </strong>
                                <small>
                                  {vehicle.input_readiness.missing_features.length > 0 &&
                                    `${vehicle.input_readiness.missing_features.length} missing`}
                                </small>
                              </div>
                            </td>
                            <td>
                              <button
                                className="btn btn-outline-secondary btn-sm fuel-view-btn"
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRow(vehicle.vehicle_id);
                                }}
                              >
                                <Eye size={13} className="btn-ic me-1" />
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <footer className="fuel-table-pagination">
                  <span>
                    {isFilterActive
                      ? `${filteredVehicles.length} matching vehicle${
                          filteredVehicles.length === 1 ? "" : "s"
                        }`
                      : `Showing ${dashboard.vehicle_pagination.end} of ${dashboard.summary.vehicle_count} vehicles`}
                  </span>
                </footer>
              </div>
              {selectedVehicle && (
                <div
                  className="driver-drawer-backdrop fuel-drawer-backdrop"
                  style={{ left: drawerLeft }}
                  onMouseDown={(e) => {
                    if (e.target === e.currentTarget) setSelectedRow(null);
                  }}
                >
                  <VehicleDetail
                    vehicle={selectedVehicle}
                    onClose={() => setSelectedRow(null)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Input Readiness */}
        {activeTab === "input-readiness" && (
          <div
            id="fuel-panel-input-readiness"
            className="fuel-dashboard-tab-panel"
            role="tabpanel"
            aria-labelledby="fuel-tab-input-readiness"
          >
            <section className="fuel-dashboard-card card fuel-input-card">
              <header className="fuel-card-header">
                <div>
                  <span className="fuel-card-eyebrow">
                    <Cpu size={12} className="text-maroon me-1 inline" aria-hidden="true" />
                    Operational Source Mapping
                  </span>
                  <h2>
                    <Cpu size={18} className="text-maroon me-2 inline" aria-hidden="true" />
                    Model Input Readiness
                  </h2>
                </div>
                <span className="fuel-ready-badge">
                  <CheckCircle2 size={13} className="text-success me-1 inline" aria-hidden="true" />
                  {readiness.inputs.filter((item) => item.status === "available").length} of{" "}
                  {readiness.inputs.length} mapped
                </span>
              </header>
              <div className="fuel-readiness-grid">
                {readiness.inputs.map((input) => (
                  <article key={input.feature} className="fuel-readiness-card-item">
                    <div className="fuel-readiness-card-top">
                      <span className="fuel-feat-name">
                        <Cpu size={14} className="text-muted me-1 inline" aria-hidden="true" />
                        <strong>{featureLabel(input.feature)}</strong>
                      </span>
                      <span
                        className={`fuel-readiness-status fuel-readiness-status--${input.status}`}
                      >
                        {input.status === "available" && (
                          <CheckCircle2 size={11} className="me-1 inline" aria-hidden="true" />
                        )}
                        {input.status === "unverified" && (
                          <AlertCircle size={11} className="me-1 inline" aria-hidden="true" />
                        )}
                        {input.status === "missing" && (
                          <MinusCircle size={11} className="me-1 inline" aria-hidden="true" />
                        )}
                        {input.status}
                      </span>
                    </div>
                    <div className="fuel-feat-source">
                      <small>{input.source ?? input.note}</small>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
