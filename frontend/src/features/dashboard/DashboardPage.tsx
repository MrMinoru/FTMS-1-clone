/* eslint-disable react-hooks/set-state-in-effect */
import {
  AlertTriangle,
  Car,
  CheckCheck,
  ClipboardCheck,
  ClipboardList,
  Cpu,
  Fuel,
  LayoutDashboard,
  ListOrdered,
  MapPin,
  Route,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import DashboardChartCard, { type ChartKind } from "./DashboardChartCard";
import DashboardDetailDrawer from "./DashboardDetailDrawer";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import { getDashboardSummary, type DashboardSummary } from "./api";

type CardKey = Exclude<keyof DashboardSummary, "generated_at" | "sos_activity">;
type WidgetKey = CardKey | "sos_activity";

const cards: Array<{
  key: CardKey;
  icon: LucideIcon;
  title: string;
  kind: ChartKind;
  empty: string;
}> = [
  {
    key: "request_status",
    icon: ClipboardList,
    title: "Transport Request Status",
    kind: "donut",
    empty: "No transport requests",
  },
  {
    key: "dispatch_queue",
    icon: ListOrdered,
    title: "Dispatch Queue",
    kind: "horizontal",
    empty: "Dispatch queue is clear",
  },
  {
    key: "trip_status",
    icon: Route,
    title: "Active Trip Status",
    kind: "donut",
    empty: "No active assignments",
  },
  {
    key: "completed_trips",
    icon: CheckCheck,
    title: "Completed Trips",
    kind: "line",
    empty: "No completed trips in the last 7 days",
  },
  {
    key: "fleet_state",
    icon: Car,
    title: "Fleet State",
    kind: "bar",
    empty: "No registered vehicles",
  },
  {
    key: "driver_state",
    icon: Users,
    title: "Driver State",
    kind: "bar",
    empty: "No driver records",
  },
  {
    key: "inspection_results",
    icon: ClipboardCheck,
    title: "Inspection Results",
    kind: "donut",
    empty: "No inspections recorded today",
  },
  {
    key: "maintenance_activity",
    icon: Wrench,
    title: "Maintenance Activity",
    kind: "bar",
    empty: "No current maintenance activity",
  },
  {
    key: "safety_events",
    icon: ShieldAlert,
    title: "Operational Safety Events",
    kind: "horizontal",
    empty: "No operational safety events today",
  },
  {
    key: "geofence_activity",
    icon: MapPin,
    title: "Geofence Activity",
    kind: "bar",
    empty: "No geofence activity today",
  },
  {
    key: "device_telemetry",
    icon: Cpu,
    title: "Device / Telemetry Coverage",
    kind: "horizontal",
    empty: "No registered devices",
  },
  {
    key: "fuel_evidence",
    icon: Fuel,
    title: "Fuel Evidence Coverage",
    kind: "donut",
    empty: "No eligible fuel evidence",
  },
];

const sections: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
  keys: CardKey[];
}> = [
  {
    title: "Operations",
    description: "Requests, dispatching and trips in progress",
    icon: Truck,
    keys: [
      "request_status",
      "dispatch_queue",
      "trip_status",
      "completed_trips",
    ],
  },
  {
    title: "Fleet readiness",
    description: "Vehicle, driver, inspection and maintenance status",
    icon: Wrench,
    keys: [
      "fleet_state",
      "driver_state",
      "inspection_results",
      "maintenance_activity",
    ],
  },
  {
    title: "Safety & monitoring",
    description: "Safety events, geofences, devices and fuel evidence",
    icon: ShieldCheck,
    keys: [
      "safety_events",
      "geofence_activity",
      "device_telemetry",
      "fuel_evidence",
    ],
  },
];

const kpis: Array<{
  key: CardKey;
  label: string;
  icon: LucideIcon;
  tone: string;
}> = [
  {
    key: "request_status",
    label: "Transport requests",
    icon: ClipboardList,
    tone: "#8f1d35",
  },
  { key: "trip_status", label: "Active trips", icon: Route, tone: "#247ba0" },
  { key: "fleet_state", label: "Vehicles", icon: Car, tone: "#16827a" },
  { key: "driver_state", label: "Drivers", icon: Users, tone: "#7656a7" },
  {
    key: "safety_events",
    label: "Safety events today",
    icon: ShieldAlert,
    tone: "#c05640",
  },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selected, setSelected] = useState<WidgetKey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [overlay, setOverlay] = useState({ top: 0, left: 0, right: 0 });

  const load = useCallback(async (signal?: AbortSignal) => {
    setError("");
    try {
      setSummary(await getDashboardSummary(signal));
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError"))
        setError("Unable to load the operational dashboard.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  /* Measure the sticky header block (only needed if the module bars are made sticky too) */
  useEffect(() => {
    const element = headerRef.current;
    if (!element) return;
    const update = () => setHeaderHeight(element.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /* Keep the drawer + backdrop inside the content area, so the top bar and sidebar stay visible and clickable */
  useEffect(() => {
    if (!selected) return;
    const measure = () => {
      let element: HTMLElement | null = mainRef.current?.parentElement ?? null;
      while (
        element &&
        element !== document.body &&
        element !== document.documentElement
      ) {
        const overflowY = getComputedStyle(element).overflowY;
        if (
          overflowY === "auto" ||
          overflowY === "scroll" ||
          overflowY === "overlay"
        )
          break;
        element = element.parentElement;
      }
      const scroller =
        element &&
        element !== document.body &&
        element !== document.documentElement
          ? element
          : null;
      if (!scroller) {
        setOverlay({ top: 0, left: 0, right: 0 });
        return;
      }
      const rect = scroller.getBoundingClientRect();
      setOverlay({
        top: rect.top,
        left: rect.left,
        right: Math.max(0, window.innerWidth - rect.right),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    if (mainRef.current) observer.observe(mainRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [selected]);

  const selectedTitle =
    selected === "sos_activity"
      ? "Active SOS"
      : cards.find((card) => card.key === selected)?.title;
  const selectedIcon: LucideIcon =
    selected === "sos_activity"
      ? AlertTriangle
      : (cards.find((card) => card.key === selected)?.icon ?? LayoutDashboard);
  const selectedWidget = summary && selected ? summary[selected] : null;

  return (
    <main
      ref={mainRef}
      className={`dashboard-page${selected ? " drawer-open" : ""}`}
      style={
        {
          "--dashboard-header-h": `${headerHeight}px`,
          "--overlay-top": `${overlay.top}px`,
          "--overlay-left": `${overlay.left}px`,
          "--overlay-right": `${overlay.right}px`,
        } as CSSProperties
      }
    >
      <div className="dashboard-sticky-header" ref={headerRef}>
        <header className="dashboard-toolbar">
          <div className="dashboard-title">
            <div className="page-banner__icon dashboard-title-icon">
              <LayoutDashboard size={22} aria-hidden="true" />
            </div>
            <div>
              <h1>Dashboard</h1>
              <p>
                {summary && !error && (
                  <i className="dashboard-live-dot" aria-hidden="true" />
                )}
                {summary
                  ? `Last updated ${new Date(summary.generated_at).toLocaleString()}`
                  : "Operational fleet overview"}
              </p>
            </div>
          </div>
        </header>

        {summary && (
          <section className="dashboard-kpis" aria-label="Key figures">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <button
                  key={kpi.key}
                  type="button"
                  className="dashboard-kpi"
                  style={{ "--tone": kpi.tone } as CSSProperties}
                  onClick={() => setSelected(kpi.key)}
                >
                  <span className="dashboard-kpi-icon">
                    <Icon />
                  </span>
                  <span className="dashboard-kpi-body">
                    <span>{kpi.label}</span>
                    <strong>{summary[kpi.key].total}</strong>
                  </span>
                </button>
              );
            })}
          </section>
        )}
      </div>

      {summary && summary.sos_activity.total > 0 && (
        <button
          type="button"
          className="btn btn-outline-secondary dashboard-sos"
          onClick={() => setSelected("sos_activity")}
        >
          <AlertTriangle />
          <strong>Active SOS: {summary.sos_activity.total}</strong>
          <span>Open emergency details</span>
        </button>
      )}

      {error && summary && (
        <div className="dashboard-stale" role="status">
          {error} Showing the last loaded data.
        </div>
      )}

      {loading && !summary && (
        <div className="dashboard-loading" aria-label="Loading dashboard">
          <LoadingIndicator
            variant="card"
            message="Loading dashboard…"
            ariaLabel=""
          />
        </div>
      )}

      {error && !summary && (
        <section className="dashboard-error" role="alert">
          <strong>{error}</strong>
          <button
            className="btn btn-outline-secondary"
            type="button"
            onClick={() => {
              setLoading(true);
              void load();
            }}
          >
            Retry
          </button>
        </section>
      )}

      {summary && (
        <>
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="dashboard-section"
                aria-label={section.title}
              >
                <div className="dashboard-section-head">
                  <div className="dashboard-section-bar">
                    <span className="dashboard-section-icon">
                      <Icon />
                    </span>
                    <div className="dashboard-section-text">
                      <h2>{section.title}</h2>
                      <p>{section.description}</p>
                    </div>
                    <span className="dashboard-section-count">
                      {section.keys.length} charts
                    </span>
                  </div>
                </div>
                <div className="dashboard-chart-grid">
                  {section.keys.map((key) => {
                    const card = cards.find((item) => item.key === key)!;
                    return (
                      <DashboardChartCard
                        key={key}
                        title={card.title}
                        icon={card.icon}
                        kind={card.kind}
                        emptyMessage={card.empty}
                        widget={summary[key]}
                        selected={selected === key}
                        onSelect={() => setSelected(key)}
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}

      {selectedWidget && selectedTitle && (
        <>
          <div
            className="dashboard-backdrop"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <DashboardDetailDrawer
            title={selectedTitle}
            icon={selectedIcon}
            alert={selected === "sos_activity"}
            widget={selectedWidget}
            onClose={() => setSelected(null)}
          />
        </>
      )}
    </main>
  );
}
