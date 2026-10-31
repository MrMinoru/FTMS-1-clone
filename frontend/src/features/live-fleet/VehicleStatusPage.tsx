import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bike,
  Bus,
  Car,
  Clock,
  Compass,
  Cpu,
  Crosshair,
  Gauge,
  Hash,
  MapPin,
  Radio,
  ShieldCheck,
  Thermometer,
  Truck,
  User,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import { apiBaseUrl } from "../../services/api";
import { getFleetLiveVehicles, type FleetLiveVehicle } from "./api";

const unavailable = "—";
const value = (item: number | null | undefined, suffix = "") =>
  item == null ? unavailable : `${item}${suffix}`;
const words = (item: string) =>
  item.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

function formatSummaryDate(iso?: string | null) {
  if (!iso) return unavailable;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}`;
}

function VanIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17 18h2a1 1 0 0 0 1-1v-5l-2-4H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2" />
      <circle cx="7" cy="18" r="2" />
      <path d="M9 18h6" />
      <circle cx="17" cy="18" r="2" />
      <path d="M2 12h14" />
      <path d="M14 8h3l1.5 3H14V8z" />
    </svg>
  );
}

function renderVehicleTypeIcon(type?: string, size = 18, className?: string) {
  const norm = (type || "").toUpperCase();
  if (norm.includes("BUS") || norm.includes("COASTER") || norm.includes("SHUTTLE")) {
    return <Bus size={size} className={className} aria-hidden="true" />;
  }
  if (norm.includes("TRUCK") || norm.includes("PICKUP") || norm.includes("LORRY")) {
    return <Truck size={size} className={className} aria-hidden="true" />;
  }
  if (norm.includes("MOTOR") || norm.includes("BIKE") || norm.includes("SCOOTER")) {
    return <Bike size={size} className={className} aria-hidden="true" />;
  }
  if (norm.includes("VAN")) {
    return <VanIcon size={size} className={className} />;
  }
  return <Car size={size} className={className} aria-hidden="true" />;
}

export default function VehicleStatusPage() {
  const { deviceId = "" } = useParams<{ deviceId: string }>();
  const [vehicle, setVehicle] = useState<FleetLiveVehicle | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getFleetLiveVehicles(controller.signal)
      .then((response) => {
        if (!active) return;
        const match = response.vehicles.find((item) => item.device_id === deviceId) ?? null;
        setVehicle(match);
        setState(match ? "ready" : "missing");
      })
      .catch((reason) => {
        if (
          active &&
          !(reason instanceof DOMException && reason.name === "AbortError")
        ) {
          setState("error");
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [deviceId]);

  if (state === "loading") return <LoadingIndicator variant="card" message="Loading vehicle status…" />;
  if (state === "error") return <p role="alert" className="vehicle-status-state">Unable to load vehicle status.</p>;
  if (!vehicle) return <p className="vehicle-status-state">Vehicle not found.</p>;

  return <VehicleStatusDrawer vehicle={vehicle} />;
}

export function VehicleStatusDrawer({
  vehicle,
  onClose,
}: {
  vehicle: FleetLiveVehicle;
  onClose?: () => void;
}) {
  const telemetry = vehicle.telemetry;
  return (
    <div className="vehicle-status-backdrop">
      <aside
        className="vehicle-status-page request-details-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vehicle-status-title"
      >
        {/* HEADER: Styled like RequestDetailsDrawer header */}
        <header className="vehicle-status-header">
          <span className="vehicle-status-headicon" aria-hidden="true">
            {renderVehicleTypeIcon(vehicle.vehicle_type, 24)}
          </span>
          <div className="vehicle-status-headtext">
            <small>Live Fleet · Vehicle Status</small>
            <h1 id="vehicle-status-title">{vehicle.display_name}</h1>
            <div className="vehicle-status-headmeta">
              <strong className="vehicle-status-plate-badge">
                {vehicle.plate_number} <span>·</span> {vehicle.device_id}
              </strong>
              <span className={`vehicle-status-pill vehicle-status-pill--${vehicle.telemetry_state}`}>
                ● {words(vehicle.telemetry_state)}
              </span>
              <span className="vehicle-status-type-pill">
                {renderVehicleTypeIcon(vehicle.vehicle_type, 13)}
                <span>{words(vehicle.vehicle_type)}</span>
              </span>
            </div>
          </div>
          {onClose ? (
            <button
              type="button"
              className="vehicle-status-close"
              onClick={onClose}
              aria-label="Close vehicle status"
              title="Close (Esc)"
            >
              <X size={20} aria-hidden="true" />
            </button>
          ) : (
            <Link
              className="vehicle-status-close"
              to="/live-map"
              aria-label="Close vehicle status"
              title="Close (Esc)"
            >
              <X size={20} aria-hidden="true" />
            </Link>
          )}
        </header>

        <div className="vehicle-status-body">
          {/* VEHICLE PHOTO / DEFAULT VEHICLE TYPE ICON CARD */}
          <section className="vehicle-status-photo-container">
            {vehicle.photo_url ? (
              <div className="vehicle-status-photo-card">
                <img
                  src={`${apiBaseUrl}${vehicle.photo_url}`}
                  alt={`${vehicle.display_name} vehicle`}
                  className="vehicle-status-photo-img"
                />
                <div className="vehicle-status-photo-overlay">
                  <span className="vehicle-status-photo-badge">
                    {renderVehicleTypeIcon(vehicle.vehicle_type, 13)}
                    <span>{words(vehicle.vehicle_type)}</span>
                  </span>
                  <span className="vehicle-status-photo-plate">{vehicle.plate_number}</span>
                </div>
              </div>
            ) : (
              <div
                role="img"
                aria-label={`No photo available for ${vehicle.display_name}`}
                className="vehicle-status-photo-fallback-card"
              >
                <div className="vehicle-status-photo-fallback-icon" aria-hidden="true">
                  {renderVehicleTypeIcon(vehicle.vehicle_type, 34)}
                </div>
                <div className="vehicle-status-photo-fallback-info">
                  <span className="vehicle-status-photo-fallback-type">
                    {words(vehicle.vehicle_type)}
                  </span>
                  <small>No vehicle photo</small>
                </div>
              </div>
            )}
          </section>

          {/* QUICK SUMMARY KPI TILES (Glance strip) */}
          <section className="vehicle-status-summary" aria-label="Telemetry status">
            <div className="vehicle-status-summary-card">
              <div
                className={`vehicle-status-summary-icon vehicle-status-summary-icon--telemetry vehicle-status-summary-icon--telemetry-${vehicle.telemetry_state}`}
              >
                <Radio size={18} aria-hidden="true" />
              </div>
              <div className="vehicle-status-summary-content">
                <span className="vehicle-status-summary-label">Telemetry state</span>
                <strong className="vehicle-status-summary-value vehicle-status-summary-value--status">
                  <span
                    className={`vehicle-status-summary-dot vehicle-status-summary-dot--${vehicle.telemetry_state}`}
                    aria-hidden="true"
                  />
                  {words(vehicle.telemetry_state)}
                </strong>
              </div>
            </div>

            <div className="vehicle-status-summary-card">
              <div className="vehicle-status-summary-icon vehicle-status-summary-icon--id">
                <Hash size={18} aria-hidden="true" />
              </div>
              <div className="vehicle-status-summary-content">
                <span className="vehicle-status-summary-label">Vehicle identifier</span>
                <strong className="vehicle-status-summary-value vehicle-status-summary-value--mono">
                  {vehicle.device_id}
                </strong>
              </div>
            </div>

            <div className="vehicle-status-summary-card">
              <div className="vehicle-status-summary-icon vehicle-status-summary-icon--time">
                <Clock size={18} aria-hidden="true" />
              </div>
              <div className="vehicle-status-summary-content">
                <span className="vehicle-status-summary-label">Last update</span>
                <strong
                  className="vehicle-status-summary-value vehicle-status-summary-value--time"
                  title={telemetry ? new Date(telemetry.recorded_at).toLocaleString() : undefined}
                >
                  {telemetry ? formatSummaryDate(telemetry.recorded_at) : unavailable}
                </strong>
              </div>
            </div>

            <div className="vehicle-status-summary-card">
              <div className="vehicle-status-summary-icon vehicle-status-summary-icon--obd">
                <Cpu size={18} aria-hidden="true" />
              </div>
              <div className="vehicle-status-summary-content">
                <span className="vehicle-status-summary-label">OBD source</span>
                <strong className="vehicle-status-summary-value">
                  {telemetry?.obd_source ? words(telemetry.obd_source) : unavailable}
                </strong>
              </div>
            </div>
          </section>

          {/* EMERGENCY SOS BANNER */}
          {vehicle.emergency_sos && (
            <section className="vehicle-status-emergency" aria-label="Emergency SOS">
              <div className="vehicle-status-emergency-header">
                <div className="vehicle-status-emergency-badge">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <strong>EMERGENCY SOS</strong>
                </div>
                <span className="vehicle-status-emergency-pill">Active</span>
              </div>
              <dl>
                <div>
                  <dt>
                    <Clock size={13} aria-hidden="true" /> Activated
                  </dt>
                  <dd>{new Date(vehicle.emergency_sos.activated_at).toLocaleString()}</dd>
                </div>
                <div>
                  <dt>
                    <Radio size={13} aria-hidden="true" /> Source
                  </dt>
                  <dd>Physical emergency button</dd>
                </div>
              </dl>
            </section>
          )}

          {/* ACTIVE ASSIGNMENT CARD */}
          {vehicle.active_assignment && (
            <section className="vehicle-status-card" aria-label="Active assignment">
              <header>
                <div className="vehicle-status-section-title">
                  <span className="vehicle-status-section-icon">
                    <User size={15} aria-hidden="true" />
                  </span>
                  <h2>Active Assignment</h2>
                </div>
                <span className="vehicle-status-badge-outline">
                  {words(vehicle.active_assignment.execution_status)}
                </span>
              </header>
              <dl>
                <div>
                  <dt>Driver</dt>
                  <dd>{vehicle.active_assignment.driver_name} ({vehicle.active_assignment.driver_code})</dd>
                </div>
                <div>
                  <dt>Request</dt>
                  <dd>{vehicle.active_assignment.request_number}</dd>
                </div>
                <div>
                  <dt>Pickup</dt>
                  <dd>{vehicle.active_assignment.pickup_name}</dd>
                </div>
                <div>
                  <dt>Destination</dt>
                  <dd>{vehicle.active_assignment.destination_name}</dd>
                </div>
              </dl>
            </section>
          )}

          {/* TELEMETRY BODY */}
          {!telemetry ? (
            <section className="vehicle-status-empty">
              <div className="vehicle-status-empty-icon">
                <WifiOff size={36} aria-hidden="true" />
              </div>
              <h2>No telemetry received</h2>
              <p>Current position and vehicle readings are unavailable.</p>
            </section>
          ) : (
            <div className="vehicle-status-grid">
              <section className="vehicle-status-card">
                <header>
                  <div className="vehicle-status-section-title">
                    <span className="vehicle-status-section-icon">
                      <MapPin size={15} aria-hidden="true" />
                    </span>
                    <h2>Position</h2>
                  </div>
                  {telemetry.position_source === "CELLULAR_LBS" && (
                    <strong className="vehicle-status-lbs">Approximate cellular location</strong>
                  )}
                  {telemetry.position_source === "SIMULATED_TEST" && (
                    <strong className="vehicle-status-simulated">SIMULATED TEST POSITION DATA</strong>
                  )}
                </header>
                <dl>
                  <div>
                    <dt>
                      <Compass size={13} aria-hidden="true" /> Latitude
                    </dt>
                    <dd>{value(telemetry.latitude)}</dd>
                  </div>
                  <div>
                    <dt>
                      <Compass size={13} aria-hidden="true" /> Longitude
                    </dt>
                    <dd>{value(telemetry.longitude)}</dd>
                  </div>
                  <div>
                    <dt>
                      <Gauge size={13} aria-hidden="true" /> GNSS speed
                    </dt>
                    <dd>
                      {telemetry.position_source === "GNSS"
                        ? value(telemetry.speed_kph, " km/h")
                        : unavailable}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <Radio size={13} aria-hidden="true" /> Position source
                    </dt>
                    <dd>
                      {telemetry.position_source === "SIMULATED_TEST"
                        ? "SIMULATED TEST DATA"
                        : telemetry.position_source
                          ? words(telemetry.position_source)
                          : unavailable}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <Crosshair size={13} aria-hidden="true" /> Position accuracy
                    </dt>
                    <dd>
                      {telemetry.position_accuracy_m == null
                        ? unavailable
                        : `~${telemetry.position_accuracy_m} m`}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="vehicle-status-card">
                <header>
                  <div className="vehicle-status-section-title">
                    <span className="vehicle-status-section-icon">
                      <Gauge size={15} aria-hidden="true" />
                    </span>
                    <h2>Engine / OBD</h2>
                  </div>
                  {telemetry.obd_source === "SIMULATED_TEST" && (
                    <strong className="vehicle-status-simulated">SIMULATED TEST OBD DATA</strong>
                  )}
                </header>
                <dl>
                  <div>
                    <dt>
                      <Zap size={13} aria-hidden="true" /> Engine RPM
                    </dt>
                    <dd>{value(telemetry.rpm)}</dd>
                  </div>
                  <div>
                    <dt>
                      <Activity size={13} aria-hidden="true" /> Engine load
                    </dt>
                    <dd>{value(telemetry.engine_load_pct, "%")}</dd>
                  </div>
                  <div>
                    <dt>
                      <Thermometer size={13} aria-hidden="true" /> Coolant temperature
                    </dt>
                    <dd>{value(telemetry.coolant_c, " °C")}</dd>
                  </div>
                </dl>
              </section>

              <section className="vehicle-status-card vehicle-status-card--full">
                <header>
                  <div className="vehicle-status-section-title">
                    <span className="vehicle-status-section-icon">
                      <ShieldCheck size={15} aria-hidden="true" />
                    </span>
                    <h2>Driver Behavior</h2>
                  </div>
                </header>
                <dl>
                  <div>
                    <dt>
                      <AlertCircle size={13} aria-hidden="true" /> Current event
                    </dt>
                    <dd>{telemetry.driving_event ? words(telemetry.driving_event) : "No event"}</dd>
                  </div>
                </dl>
              </section>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
