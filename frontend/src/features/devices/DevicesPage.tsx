import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { hasCapability } from "../../services/auth";
import { getVehicles, type Vehicle } from "../../services/vehicles";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  getDevice,
  getDevices,
  pairDevice,
  unpairDevice,
  type Device,
  type DeviceDetail,
  type DevicePage,
} from "./api";
import {
  Radio,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  X,
  Truck,
  Link2,
  Unlink2,
  Activity,
  Compass,
  Eye,
  User,
  Calendar,
  AlertCircle,
  Inbox,
  ShieldCheck,
  Settings2,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Car,
  Hash,
  MapPin,
  Tag,
} from "lucide-react";

type LoadState = "loading" | "ready" | "error";
type BindingFilter = "all" | "paired" | "unpaired";

const DEVICE_PAGE_SIZE = 10;

const formatDate = (value: string) =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const telemetryStatus = (device: Device) => {
  if (!device.latest_telemetry) return { label: "No telemetry", tone: "neutral" };
  const age = Date.now() - Date.parse(device.latest_telemetry.recorded_at);
  if (age <= 5 * 60_000) return { label: "Recently seen", tone: "success" };
  return { label: "Stale", tone: "warning" };
};

/**
 * Positions drawers to the right of the sidebar by measuring the page's
 * `.content` container, so the backdrop never covers the sidebar.
 */
function useContentLeft(active: boolean, anchor: React.RefObject<HTMLElement | null>) {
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

export default function DevicesPage() {
  const { user } = useAuth();
  const canPair = hasCapability(user, "DEVICES", "PAIR");
  const canReplace = hasCapability(user, "DEVICES", "REPLACE");
  const canUnpair = hasCapability(user, "DEVICES", "UNPAIR");

  const pageRef = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<BindingFilter>("all");
  const [pageNumber, setPageNumber] = useState(1);
  const [data, setData] = useState<DevicePage | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [selected, setSelected] = useState<DeviceDetail | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [replaceCurrent, setReplaceCurrent] = useState(false);

  const drawerLeft = useContentLeft(Boolean(selected), pageRef);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Reset pagination to first page when search or filter criteria change
  useEffect(() => {
    setPageNumber(1);
  }, [search, filter]);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page_size: "100" });
    if (search.trim()) params.set("search", search.trim());
    if (filter !== "all") params.set("binding", filter);
    return params.toString();
  }, [filter, search]);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    const loadDevices = async () => {
      let response = await getDevices(query, controller.signal);
      const results = [...response.results];

      while (response.next) {
        const nextQuery = response.next.split("?", 2)[1] ?? "";
        response = await getDevices(nextQuery, controller.signal);
        results.push(...response.results);
      }

      setData({ ...response, count: results.length, results, next: null, previous: null });
      setState("ready");
    };

    void loadDevices().catch((error) => {
      if (!(error instanceof DOMException && error.name === "AbortError")) setState("error");
    });
    return () => controller.abort();
  }, [query, refreshKey]);

  useEffect(() => {
    if (!canPair && !canReplace) return;
    const controller = new AbortController();
    getVehicles("page_size=100&is_active=true", controller.signal)
      .then((response) => setVehicles(response.results))
      .catch(() => setVehicles([]));
    return () => controller.abort();
  }, [canPair, canReplace]);

  const totalDevices = data?.results.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalDevices / DEVICE_PAGE_SIZE));

  const paginatedDevices = useMemo(() => {
    if (!data?.results) return [];
    const startIndex = (pageNumber - 1) * DEVICE_PAGE_SIZE;
    return data.results.slice(startIndex, startIndex + DEVICE_PAGE_SIZE);
  }, [data?.results, pageNumber]);

  const openDevice = async (deviceId: string) => {
    setActionError("");
    setActionSuccess("");
    const detail = await getDevice(deviceId);
    setSelected(detail);
    setVehicleId("");
    setReplaceCurrent(false);
  };

  const refreshSelected = async () => {
    if (!selected) return;
    const detail = await getDevice(selected.device_id);
    setSelected(detail);
    setRefreshKey((value) => value + 1);
  };

  const confirmPair = async () => {
    if (!selected || !vehicleId) return;
    if (!window.confirm(`Pair ${selected.device_id} to the selected vehicle?`)) return;
    try {
      setActionError("");
      setActionSuccess("");
      await pairDevice(selected.device_id, Number(vehicleId), replaceCurrent);
      setActionSuccess(`Device ${selected.device_id} successfully paired.`);
      await refreshSelected();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to pair device.");
    }
  };

  const confirmUnpair = async () => {
    if (!selected || !window.confirm(`Unpair ${selected.device_id}? Binding history will be retained.`)) return;
    try {
      setActionError("");
      setActionSuccess("");
      await unpairDevice(selected.device_id);
      setActionSuccess(`Device ${selected.device_id} successfully unpaired.`);
      await refreshSelected();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to unpair device.");
    }
  };

  return (
    <main ref={pageRef} className="devices-page">
      {/* Sticky Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Radio />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Fleet Operations / Telemetry</p>
              <h1 className="page-banner__title">Device Registry &amp; Telemetry</h1>
            </div>
          </header>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <section className="devices-kpis" aria-label="Device registry summary">
        <article className="devices-kpi-card" style={{ "--tone": "#8f1d35" } as React.CSSProperties}>
          <span className="devices-kpi-icon">
            <Cpu aria-hidden="true" />
          </span>
          <span className="devices-kpi-body">
            <strong>{data?.summary.total_registered ?? "—"}</strong>
            <span>Total Registered</span>
          </span>
        </article>

        <article className="devices-kpi-card" style={{ "--tone": "#276749" } as React.CSSProperties}>
          <span className="devices-kpi-icon">
            <CheckCircle2 aria-hidden="true" />
          </span>
          <span className="devices-kpi-body">
            <strong>{data?.summary.paired ?? "—"}</strong>
            <span>Paired Devices</span>
          </span>
        </article>

        <article className="devices-kpi-card" style={{ "--tone": "#d69e2e" } as React.CSSProperties}>
          <span className="devices-kpi-icon">
            <AlertTriangle aria-hidden="true" />
          </span>
          <span className="devices-kpi-body">
            <strong>{data?.summary.unpaired ?? "—"}</strong>
            <span>Unpaired Devices</span>
          </span>
        </article>

        <article className="devices-kpi-card" style={{ "--tone": "#3182ce" } as React.CSSProperties}>
          <span className="devices-kpi-icon">
            <Activity aria-hidden="true" />
          </span>
          <span className="devices-kpi-body">
            <strong>{data?.summary.recently_seen ?? "—"}</strong>
            <span>Recently Seen</span>
          </span>
        </article>
      </section>

      {/* Workspace */}
      <section className="devices-workspace">
        <div className="devices-toolbar">
          <div className="devices-field devices-search">
            <span className="devices-field__label">
              <Search size={12} aria-hidden="true" /> Search
            </span>
            <span className="devices-control">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                aria-label="Search devices"
                placeholder="Search device ID, plate, or vehicle name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="devices-control__clear"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <X size={13} />
                </button>
              )}
            </span>
          </div>

          <div className="devices-filter-group" role="group" aria-label="Binding filters">
            {(["all", "paired", "unpaired"] as BindingFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                className={`devices-pill-btn ${filter === value ? "active" : ""}`}
                onClick={() => setFilter(value)}
              >
                {value === "all" ? "All Devices" : value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {state === "loading" ? (
          <div className="devices-state-wrap">
            <LoadingIndicator variant="card" message="Loading devices & telemetry registry…" />
          </div>
        ) : state === "error" ? (
          <div className="devices-state-wrap" role="alert">
            <div className="devices-error-card">
              <AlertCircle size={32} className="text-danger" />
              <p>Unable to load devices at this time.</p>
              <button className="btn btn-primary btn-sm" onClick={() => setRefreshKey((k) => k + 1)}>
                Retry
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="devices-table-wrap table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Cpu size={14} className="th-ic" aria-hidden="true" />
                        <span>Device ID</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <ShieldCheck size={14} className="th-ic" aria-hidden="true" />
                        <span>Registry</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Truck size={14} className="th-ic" aria-hidden="true" />
                        <span>Current Vehicle</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Link2 size={14} className="th-ic" aria-hidden="true" />
                        <span>Binding Status</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Clock size={14} className="th-ic" aria-hidden="true" />
                        <span>Last Seen</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Compass size={14} className="th-ic" aria-hidden="true" />
                        <span>Position Source</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Activity size={14} className="th-ic" aria-hidden="true" />
                        <span>Telemetry Status</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Settings2 size={14} className="th-ic" aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDevices.map((device) => {
                    const telem = telemetryStatus(device);
                    return (
                      <tr
                        key={device.device_id}
                        className={selected?.device_id === device.device_id ? "selected" : ""}
                        onClick={() => void openDevice(device.device_id)}
                      >
                        <td>
                          <strong className="devices-code">{device.device_id}</strong>
                        </td>
                        <td>
                          <span className="devices-registry-status">{device.registration_status}</span>
                        </td>
                        <td>
                          {device.current_vehicle ? (
                            <div className="devices-vehicle-info">
                              <strong>{device.current_vehicle.display_name}</strong>
                              <span className="devices-plate">{device.current_vehicle.plate_number}</span>
                            </div>
                          ) : (
                            <span className="devices-text-muted">Unassigned</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`devices-badge devices-badge--${
                              device.is_paired ? "paired" : "unpaired"
                            }`}
                          >
                            {device.is_paired ? "Paired" : "Unpaired"}
                          </span>
                        </td>
                        <td>
                          {device.latest_telemetry
                            ? formatDate(device.latest_telemetry.recorded_at)
                            : "Never"}
                        </td>
                        <td>
                          <span className="devices-pos-source">
                            {device.latest_telemetry?.position_source ?? "—"}
                          </span>
                        </td>
                        <td>
                          <span className={`devices-telemetry-status devices-telemetry-status--${telem.tone}`}>
                            <i className="status-dot" />
                            {telem.label}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm devices-action-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              void openDevice(device.device_id);
                            }}
                          >
                            <Eye size={13} className="btn-ic" aria-hidden="true" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!totalDevices && (
                    <tr>
                      <td colSpan={8} className="devices-empty-row">
                        <div className="devices-empty-content">
                          <Inbox size={32} aria-hidden="true" />
                          <span>No registered devices match this view.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination matching Drivers and Maintenance modules */}
            {state === "ready" && totalDevices > 0 && (
              <nav
                className="request-pagination driver-pagination devices-pagination"
                aria-label="Device pages"
              >
                <span className="driver-pagination__info">
                  Showing {(pageNumber - 1) * DEVICE_PAGE_SIZE + 1}–
                  {Math.min(pageNumber * DEVICE_PAGE_SIZE, totalDevices)} of {totalDevices}
                </span>
                <div>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={pageNumber <= 1}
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
                    disabled={pageNumber >= totalPages}
                    onClick={() => setPageNumber((value) => Math.min(totalPages, value + 1))}
                  >
                    Next
                    <ChevronRight size={14} />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>

      {/* Slide-over Drawer (styled like driver-form-drawer & driver-drawer-backdrop) */}
      {selected && (
        <div
          className="driver-drawer-backdrop device-drawer-backdrop"
          style={{ left: drawerLeft }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <aside
            className="driver-form-drawer device-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.device_id} device details`}
          >
            <header>
              <span className="driver-drawer__icon device-drawer__icon">
                <Radio size={20} />
              </span>
              <div className="driver-drawer__title device-drawer__title">
                <h2>{selected.device_id}</h2>
                <small>Device Telemetry &amp; Hardware</small>
              </div>
              <button
                type="button"
                className="driver-drawer__close device-drawer-close"
                aria-label="Close device details"
                onClick={() => setSelected(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="device-drawer-body">
              {actionError && (
                <div className="device-drawer-message device-drawer-message--error" role="alert">
                  <AlertTriangle size={15} />
                  <span>{actionError}</span>
                </div>
              )}
              {actionSuccess && (
                <div className="device-drawer-message device-drawer-message--success" role="alert">
                  <CheckCircle2 size={15} />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {/* Device Hardware Section */}
              <section className="device-drawer-section">
                <h3>
                  <Cpu size={15} className="section-ic" />
                  Hardware Identity
                </h3>
                <dl className="device-drawer-dl">
                  <div>
                    <dt>
                      <Hash size={14} className="dt-icon" aria-hidden="true" />
                      Device ID
                    </dt>
                    <dd>
                      <strong>{selected.device_id}</strong>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <ShieldCheck size={14} className="dt-icon" aria-hidden="true" />
                      Registration Status
                    </dt>
                    <dd>{selected.registration_status}</dd>
                  </div>
                  <div>
                    <dt>
                      <CalendarClock size={14} className="dt-icon" aria-hidden="true" />
                      Registered Timestamp
                    </dt>
                    <dd>{formatDate(selected.created_at)}</dd>
                  </div>
                </dl>
              </section>

              {/* Current Binding Section */}
              <section className="device-drawer-section">
                <h3>
                  <Link2 size={15} className="section-ic" />
                  Current Vehicle Binding
                </h3>
                {selected.current_vehicle ? (
                  <dl className="device-drawer-dl">
                    <div>
                      <dt>
                        <Car size={14} className="dt-icon" aria-hidden="true" />
                        Assigned Vehicle
                      </dt>
                      <dd>
                        <strong>{selected.current_vehicle.display_name}</strong>
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Tag size={14} className="dt-icon" aria-hidden="true" />
                        Plate Number
                      </dt>
                      <dd>
                        <span className="devices-plate">{selected.current_vehicle.plate_number}</span>
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <CalendarCheck size={14} className="dt-icon" aria-hidden="true" />
                        Paired At
                      </dt>
                      <dd>
                        {selected.current_binding
                          ? formatDate(selected.current_binding.paired_at)
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <User size={14} className="dt-icon" aria-hidden="true" />
                        Paired By
                      </dt>
                      <dd>{selected.current_binding?.paired_by ?? "System"}</dd>
                    </div>
                  </dl>
                ) : (
                  <div className="device-unpaired-box">
                    <Unlink2 size={24} />
                    <div>
                      <strong>Unpaired Hardware</strong>
                      <p>This device is currently in the spares pool and not transmitting for a vehicle.</p>
                    </div>
                  </div>
                )}
              </section>

              {/* Latest Telemetry Section */}
              <section className="device-drawer-section">
                <h3>
                  <Activity size={15} className="section-ic" />
                  Latest Telemetry
                </h3>
                {selected.latest_telemetry ? (
                  <dl className="device-drawer-dl">
                    <div>
                      <dt>
                        <Clock size={14} className="dt-icon" aria-hidden="true" />
                        Last Recorded
                      </dt>
                      <dd>{formatDate(selected.latest_telemetry.recorded_at)}</dd>
                    </div>
                    <div>
                      <dt>
                        <Radio size={14} className="dt-icon" aria-hidden="true" />
                        Position Source
                      </dt>
                      <dd>{selected.latest_telemetry.position_source}</dd>
                    </div>
                    <div>
                      <dt>
                        <Cpu size={14} className="dt-icon" aria-hidden="true" />
                        OBD Source
                      </dt>
                      <dd>{selected.latest_telemetry.obd_source ?? "Unavailable"}</dd>
                    </div>
                    <div>
                      <dt>
                        <MapPin size={14} className="dt-icon" aria-hidden="true" />
                        Coordinates
                      </dt>
                      <dd className="font-mono">
                        {selected.latest_telemetry.latitude.toFixed(5)},{" "}
                        {selected.latest_telemetry.longitude.toFixed(5)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="device-drawer-empty-text">No telemetry ping received yet.</p>
                )}
              </section>

              {/* Binding History Section */}
              <section className="device-drawer-section">
                <h3>
                  <Clock size={15} className="section-ic" />
                  Binding History
                </h3>
                {selected.binding_history.length ? (
                  <ol className="device-history-timeline">
                    {selected.binding_history.map((binding) => (
                      <li key={binding.id} className="timeline-item">
                        <div className="timeline-marker">
                          <Clock size={10} aria-hidden="true" />
                        </div>
                        <div className="timeline-content">
                          <strong className="timeline-title">
                            <Car size={13} className="timeline-ic" aria-hidden="true" />
                            {binding.vehicle_name} ({binding.plate_number})
                          </strong>
                          <span className="timeline-date">
                            <CalendarDays size={13} className="timeline-ic" aria-hidden="true" />
                            {formatDate(binding.paired_at)} &rarr;{" "}
                            {binding.unpaired_at ? formatDate(binding.unpaired_at) : "Present"}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="device-drawer-empty-text">No prior binding history recorded.</p>
                )}
              </section>

              {/* Actions Section */}
              {((selected.is_paired && canUnpair) || (!selected.is_paired && canPair)) && (
                <section className="device-drawer-section device-drawer-actions">
                  <h3>
                    <Link2 size={15} className="section-ic" />
                    Actions
                  </h3>
                  {selected.is_paired ? (
                    <div className="unpair-block">
                      <p>
                        Unpairing frees this device to be bound to another vehicle. All historical
                        telemetry records and logs remain intact.
                      </p>
                      <button
                        className="btn btn-outline-danger w-100"
                        onClick={() => void confirmUnpair()}
                      >
                        <Unlink2 size={14} className="btn-ic" style={{ marginRight: "6px" }} aria-hidden="true" />
                        Unpair
                      </button>
                    </div>
                  ) : (
                    <div className="pair-block">
                      <label className="form-label">
                        <span className="form-label-with-icon">
                          <Car size={14} className="field-ic" aria-hidden="true" />
                          Select vehicle to pair with
                        </span>
                        <select
                          className="form-select"
                          aria-label="Vehicle for device pairing"
                          value={vehicleId}
                          onChange={(event) => setVehicleId(event.target.value)}
                        >
                          <option value="">Choose an active vehicle...</option>
                          {vehicles
                            .filter((vehicle) => vehicle.id != null)
                            .map((vehicle) => (
                              <option key={vehicle.id} value={vehicle.id}>
                                {vehicle.display_name} · {vehicle.plate_number}
                              </option>
                            ))}
                        </select>
                      </label>

                      {canReplace && (
                        <label className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={replaceCurrent}
                            onChange={(event) => setReplaceCurrent(event.target.checked)}
                          />
                          <span className="form-check-label">
                            Replace vehicle&apos;s current device if already assigned
                          </span>
                        </label>
                      )}

                      <button
                        className="btn btn-primary w-100"
                        disabled={!vehicleId}
                        onClick={() => void confirmPair()}
                      >
                        <Link2 size={14} className="btn-ic" style={{ marginRight: "6px" }} aria-hidden="true" />
                        {replaceCurrent ? "Replace & Pair Device" : "Pair to Vehicle"}
                      </button>
                    </div>
                  )}
                </section>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
