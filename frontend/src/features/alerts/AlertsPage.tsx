/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getAlertGeofenceOptions,
  getAlertVehicleOptions,
  getActiveAttention,
  getGeofenceActivity,
  getSafetyIncidents,
  clearEmergencySOS,
  type AlertSummary,
  type AlertGeofenceOption,
  type AlertVehicleOption,
  type AttentionItem,
  type GeofenceActivity,
  type Page,
  type SafetyIncident,
} from "./api";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  AlertTriangle,
  ShieldAlert,
  Siren,
  Truck,
  Search,
  FilterX,
  ChevronDown,
  Check,
  CalendarDays,
  Radio,
  Gauge,
  MapPin,
  MapPinned,
  Clock,
  Activity,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  ClipboardCheck,
  ListChecks,
  Wrench,
  Tag,
  Info,
  LoaderCircle,
  Inbox,
  RotateCw,
  AlertCircle,
  Bookmark,
  Calendar,
  CheckCircle2,
  CircleDot,
  Compass,
  Cpu,
  Crosshair,
  Database,
  Droplet,
  FileText,
  Hash,
  KeyRound,
  Layers,
  Shapes,
  Thermometer,
  Timer,
  User,
  type LucideIcon,
} from "lucide-react";
import type {
  ComponentType,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react";

type Tab = "attention" | "safety" | "geofence";
type LoadState = "loading" | "ready" | "error";
type Selected = {
  kind: Tab;
  item: AttentionItem | SafetyIncident | GeofenceActivity;
} | null;

const sectionIcons: Record<string, LucideIcon> = {
  "Emergency SOS": Siren,
  "Latest Telemetry": Radio,
  Telemetry: Radio,
  Inspection: ClipboardCheck,
  Checklist: ListChecks,
  Maintenance: Wrench,
  "Linked Inspection": ClipboardCheck,
  "Safety Incident": ShieldAlert,
  "Vehicle / Device": Truck,
  Vehicle: Truck,
  Location: MapPin,
  "Telemetry Snapshot": Gauge,
  Source: Radio,
  Event: Siren,
  Geofence: MapPinned,
  "Source Telemetry": Radio,
};

function Heading({ children }: { children: string }) {
  const Icon = sectionIcons[children] ?? Info;
  return (
    <h3 className="alerts-drawer-heading">
      <span className="alerts-h3-icon" aria-hidden="true">
        <Icon size={13} className="section-ic" />
      </span>
      <span>{children}</span>
    </h3>
  );
}

const tabIcons: Record<Tab, ComponentType<{ className?: string }>> = {
  attention: AlertTriangle,
  safety: ShieldAlert,
  geofence: MapPinned,
};

const words = (value: unknown) =>
  value === null || value === undefined || value === ""
    ? "Unavailable"
    : String(value)
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
const provenance = (value: unknown) =>
  ({
    GNSS: "GNSS",
    CELLULAR_LBS: "CELLULAR LBS",
    SIMULATED_TEST: "SIMULATED TEST",
    PHYSICAL_OBD: "PHYSICAL OBD",
  })[String(value)] ?? words(value);
const dateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString() : "Unavailable";
const shownRange = (page: number, count: number, length: number) => ({
  start: count ? (page - 1) * 15 + 1 : 0,
  end: count ? (page - 1) * 15 + length : 0,
});
const detail = (item: AttentionItem, key: string) => item.details[key];

function useDebouncedValue(value: string, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [delay, value]);
  return debounced;
}

function Pagination({
  page,
  count,
  length,
  onPage,
}: {
  page: number;
  count: number;
  length: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(count / 15));
  const range = shownRange(page, count, length);
  return (
    <footer className="alerts-pagination">
      <span>
        Showing {range.start}–{range.end} of {count}
      </span>
      <div>
        <button
          className="btn btn-outline-secondary"
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft className="btn-ic" aria-hidden="true" />
          Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          className="btn btn-outline-secondary"
          type="button"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight className="btn-ic" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

const fieldIcons: Record<string, LucideIcon> = {
  Condition: AlertTriangle,
  "Current state": Activity,
  "Last updated": Clock,
  Vehicle: Truck,
  "Vehicle identifier": KeyRound,
  "Device ID": Hash,
  "Latest telemetry": Radio,
  "Telemetry age": Timer,
  "Position source": Database,
  "Position accuracy": Crosshair,
  Accuracy: Crosshair,
  Coordinates: MapPin,
  Latitude: Compass,
  Longitude: Compass,
  "GNSS speed": Gauge,
  Speed: Gauge,
  "OBD source": Database,
  RPM: Gauge,
  Coolant: Thermometer,
  "Engine load": Cpu,
  Type: Tag,
  Event: Siren,
  Recorded: Calendar,
  "Recorded at": Calendar,
  "Received at": Clock,
  Occurred: Clock,
  Created: Calendar,
  Name: Bookmark,
  Category: Layers,
  Shape: Shapes,
  Radius: CircleDot,
  "Inspection date": Calendar,
  "Inspection type": ClipboardCheck,
  Result: CheckCircle2,
  Odometer: Gauge,
  "Fuel level": Droplet,
  Inspector: User,
  "Issues found": AlertCircle,
  Notes: FileText,
  Title: FileText,
  Status: Activity,
  Source: Radio,
  Scheduled: Calendar,
  Started: Clock,
  Completed: CheckCircle2,
  "Telemetry event ID": Hash,
};

const getFieldIcon = (label: string): LucideIcon => {
  if (fieldIcons[label]) return fieldIcons[label];
  const l = label.toLowerCase();
  if (
    l.includes("date") ||
    l.includes("time") ||
    l.includes("recorded") ||
    l.includes("updated") ||
    l.includes("occurred") ||
    l.includes("created") ||
    l.includes("scheduled") ||
    l.includes("started") ||
    l.includes("completed")
  ) {
    return Clock;
  }
  if (l.includes("vehicle") || l.includes("plate") || l.includes("car")) {
    return Truck;
  }
  if (l.includes("id") || l.includes("number") || l.includes("vin")) {
    return Hash;
  }
  if (
    l.includes("speed") ||
    l.includes("rpm") ||
    l.includes("gauge") ||
    l.includes("odometer")
  ) {
    return Gauge;
  }
  if (
    l.includes("location") ||
    l.includes("coord") ||
    l.includes("lat") ||
    l.includes("lon")
  ) {
    return MapPin;
  }
  if (l.includes("source") || l.includes("telemetry") || l.includes("radio")) {
    return Radio;
  }
  if (l.includes("fuel") || l.includes("coolant")) {
    return Droplet;
  }
  if (l.includes("status") || l.includes("state")) {
    return Activity;
  }
  if (l.includes("note") || l.includes("title") || l.includes("desc")) {
    return FileText;
  }
  if (l.includes("check") || l.includes("inspect")) {
    return ClipboardCheck;
  }
  return Tag;
};

function DetailValue({ label, value }: { label: string; value: unknown }) {
  const rendered =
    value === null || value === undefined || value === ""
      ? "Unavailable"
      : typeof value === "boolean"
        ? value
          ? "Yes"
          : "No"
        : String(value);

  const Icon = getFieldIcon(label);
  const isUnavailable = rendered === "Unavailable";
  const isStale =
    rendered === "Stale" || rendered.toLowerCase().includes("stale");
  const isCritical =
    rendered === "Critical" || rendered.toLowerCase().includes("critical");
  const isWarning =
    isStale ||
    rendered === "Warning" ||
    rendered.toLowerCase().includes("warning");
  const isPass =
    rendered === "Passed" ||
    rendered === "Pass" ||
    rendered === "Active";
  const isFail =
    rendered === "Failed" ||
    rendered === "Fail";

  const isStatusField =
    label.toLowerCase().includes("state") ||
    label.toLowerCase().includes("result") ||
    label.toLowerCase().includes("status") ||
    label.toLowerCase().includes("condition");

  return (
    <div className="alerts-detail-row">
      <dt>
        <span className="alerts-dt-icon" aria-hidden="true">
          <Icon size={12} />
        </span>
        <span className="alerts-dt-label">{label}</span>
      </dt>
      <dd className={isUnavailable ? "alerts-val-empty" : undefined}>
        {isUnavailable ? (
          "Unavailable"
        ) : isCritical ? (
          <span className="alerts-val-badge alerts-val-badge--danger">
            <span className="alerts-badge-dot" aria-hidden="true" />
            {rendered}
          </span>
        ) : isWarning ? (
          <span className="alerts-val-badge alerts-val-badge--warning">
            <span className="alerts-badge-dot" aria-hidden="true" />
            {rendered}
          </span>
        ) : isPass && isStatusField ? (
          <span className="alerts-val-badge alerts-val-badge--success">
            <span className="alerts-badge-dot" aria-hidden="true" />
            {rendered}
          </span>
        ) : isFail && isStatusField ? (
          <span className="alerts-val-badge alerts-val-badge--danger">
            <span className="alerts-badge-dot" aria-hidden="true" />
            {rendered}
          </span>
        ) : label === "Coordinates" ? (
          <code className="alerts-val-coords">{rendered}</code>
        ) : (
          rendered
        )}
      </dd>
    </div>
  );
}

function AttentionDetails({
  attention,
  onClearSOS,
  clearing,
}: {
  attention: AttentionItem;
  onClearSOS?: (deviceId: string) => void;
  clearing?: boolean;
}) {
  const checklist = detail(attention, "checklist");
  const linkedInspection = detail(attention, "linked_inspection");

  if (
    attention.condition === "EMERGENCY_SOS" ||
    attention.source === "EMERGENCY_SOS"
  )
    return (
      <section>
        <Heading>Emergency SOS</Heading>
        <div className="alerts-drawer-sos-banner" role="alert">
          <Siren
            size={20}
            className="alerts-drawer-sos-banner-icon"
            aria-hidden="true"
          />
          <div>
            <strong>CRITICAL DRIVER SOS ALERT</strong>
            <p>
              The vehicle driver triggered the physical emergency SOS alert
              button on their IoT telemetry unit.
            </p>
          </div>
        </div>
        <dl>
          <DetailValue label="Condition" value="Emergency SOS" />
          <DetailValue label="Current state" value={attention.current_state} />
          <DetailValue
            label="Triggered at"
            value={dateTime(
              (detail(attention, "activated_at") as string | null) ||
                attention.last_updated_at,
            )}
          />
          <DetailValue
            label="Trigger source"
            value={words(
              String(detail(attention, "source") ?? "Physical Button"),
            )}
          />
          <DetailValue
            label="Driver"
            value={
              detail(attention, "driver_name")
                ? String(detail(attention, "driver_name"))
                : "Unassigned"
            }
          />
          <DetailValue
            label="Device ID"
            value={String(
              detail(attention, "device_id") ?? attention.vehicle.device_id,
            )}
          />
        </dl>
        {onClearSOS && (
          <div className="alerts-drawer-sos-actions">
            <button
              type="button"
              className="alerts-drawer-clear-sos-btn"
              disabled={clearing}
              onClick={() => onClearSOS(attention.vehicle.device_id)}
            >
              <Check size={14} className="btn-ic" aria-hidden="true" />
              {clearing ? "Clearing Alert…" : "Clear Emergency SOS"}
            </button>
          </div>
        )}
      </section>
    );

  if (attention.source === "TELEMETRY")
    return (
      <section>
        <Heading>Latest Telemetry</Heading>
        {attention.condition === "NO_TELEMETRY" && (
          <p className="alerts-source-note">No telemetry received.</p>
        )}
        <dl>
          <DetailValue
            label="Latest telemetry"
            value={
              attention.condition === "NO_TELEMETRY"
                ? null
                : dateTime(
                    detail(attention, "latest_telemetry_at") as string | null,
                  )
            }
          />
          <DetailValue
            label="Telemetry age"
            value={
              detail(attention, "telemetry_age_seconds") == null
                ? null
                : `${detail(attention, "telemetry_age_seconds")} seconds`
            }
          />
          <DetailValue
            label="Position source"
            value={
              detail(attention, "position_source")
                ? words(String(detail(attention, "position_source")))
                : null
            }
          />
          <DetailValue
            label="Position accuracy"
            value={
              detail(attention, "position_accuracy_m") == null
                ? null
                : `${detail(attention, "position_accuracy_m")} m`
            }
          />
          <DetailValue
            label="Coordinates"
            value={
              detail(attention, "latitude") == null
                ? null
                : `${detail(attention, "latitude")}, ${detail(attention, "longitude")}`
            }
          />
          <DetailValue
            label="GNSS speed"
            value={
              detail(attention, "speed_kph") == null
                ? null
                : `${detail(attention, "speed_kph")} km/h`
            }
          />
          <DetailValue
            label="OBD source"
            value={
              detail(attention, "obd_source")
                ? words(String(detail(attention, "obd_source")))
                : null
            }
          />
        </dl>
        {detail(attention, "position_source") === "SIMULATED_TEST" && (
          <strong className="alerts-provenance">
            SIMULATED TEST POSITION DATA
          </strong>
        )}
      </section>
    );
  if (attention.source === "INSPECTION")
    return (
      <>
        <section>
          <Heading>Inspection</Heading>
          <dl>
            <DetailValue
              label="Inspection date"
              value={detail(attention, "inspection_date")}
            />
            <DetailValue
              label="Inspection type"
              value={words(String(detail(attention, "inspection_type")))}
            />
            <DetailValue
              label="Result"
              value={words(String(detail(attention, "result")))}
            />
            <DetailValue
              label="Odometer"
              value={
                detail(attention, "odometer_km") == null
                  ? null
                  : `${detail(attention, "odometer_km")} km`
              }
            />
            <DetailValue
              label="Fuel level"
              value={
                detail(attention, "fuel_level_percent") == null
                  ? null
                  : `${detail(attention, "fuel_level_percent")}%`
              }
            />
            <DetailValue
              label="Inspector"
              value={detail(attention, "inspector")}
            />
            <DetailValue
              label="Issues found"
              value={detail(attention, "issues_found")}
            />
            <DetailValue label="Notes" value={detail(attention, "notes")} />
          </dl>
        </section>
        {typeof checklist === "object" && checklist !== null && (
          <section>
            <Heading>Checklist</Heading>
            <dl>
              {Object.entries(checklist).map(([key, value]) => (
                <DetailValue
                  key={key}
                  label={words(key)}
                  value={words(String(value))}
                />
              ))}
            </dl>
          </section>
        )}
      </>
    );
  return (
    <>
      <section>
        <Heading>Maintenance</Heading>
        <dl>
          <DetailValue label="Title" value={detail(attention, "title")} />
          <DetailValue
            label="Status"
            value={words(String(detail(attention, "status")))}
          />
          <DetailValue
            label="Source"
            value={words(String(detail(attention, "maintenance_source")))}
          />
          <DetailValue
            label="Scheduled"
            value={dateTime(detail(attention, "scheduled_at") as string | null)}
          />
          <DetailValue
            label="Started"
            value={dateTime(detail(attention, "started_at") as string | null)}
          />
          <DetailValue
            label="Completed"
            value={dateTime(detail(attention, "completed_at") as string | null)}
          />
          <DetailValue label="Notes" value={detail(attention, "notes")} />
        </dl>
      </section>
      {typeof linkedInspection === "object" && linkedInspection !== null && (
        <section>
          <Heading>Linked Inspection</Heading>
          <dl>
            {Object.entries(linkedInspection).map(([key, value]) => (
              <DetailValue
                key={key}
                label={words(key)}
                value={key.includes("date") ? value : words(String(value))}
              />
            ))}
          </dl>
        </section>
      )}
    </>
  );
}

function DetailsDrawer({
  selected,
  onClose,
  onClearSOS,
  clearingSOS,
}: {
  selected: NonNullable<Selected>;
  onClose: () => void;
  onClearSOS?: (deviceId: string) => void;
  clearingSOS?: boolean;
}) {
  const [isClosing, setIsClosing] = useState(false);
  const requestClose = () => {
    setIsClosing(true);
    window.setTimeout(onClose, 200);
  };
  const item = selected.item;
  const isEmergency =
    selected.kind === "attention" &&
    ((item as AttentionItem).condition === "EMERGENCY_SOS" ||
      (item as AttentionItem).source === "EMERGENCY_SOS");
  const title =
    selected.kind === "attention"
      ? isEmergency
        ? "Emergency SOS"
        : words((item as AttentionItem).condition)
      : selected.kind === "safety"
        ? words((item as SafetyIncident).event_type)
        : (item as GeofenceActivity).is_restricted_entry
          ? "Restricted Zone Entry"
          : words((item as GeofenceActivity).event_type);
  const family =
    selected.kind === "attention"
      ? isEmergency
        ? "Emergency Alert"
        : "Active Attention"
      : selected.kind === "safety"
        ? "Safety Incident"
        : "Geofence Activity";
  const vehicleName =
    selected.kind === "attention"
      ? (item as AttentionItem).vehicle.display_name
      : (item as SafetyIncident | GeofenceActivity).vehicle_name;
  const timestamp =
    selected.kind === "attention"
      ? (item as AttentionItem).last_updated_at
      : selected.kind === "safety"
        ? (item as SafetyIncident).recorded_at
        : (item as GeofenceActivity).occurred_at;
  const FamilyIcon =
    selected.kind === "attention"
      ? isEmergency
        ? Siren
        : AlertTriangle
      : selected.kind === "safety"
        ? ShieldAlert
        : MapPinned;
  return (
    <div
      className={`alerts-drawer-backdrop${isClosing ? " is-closing" : ""}`}
      onClick={requestClose}
    >
      <aside
        className={`alerts-drawer${isClosing ? " is-closing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Alert and incident details"
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <div className="alerts-drawer-icon">
            <FamilyIcon size={20} aria-hidden="true" />
          </div>
          <div className="alerts-drawer-title">
            <small className="alerts-drawer-tag">
              <span className="alerts-drawer-pulse-dot" aria-hidden="true" />
              {family}
            </small>
            <h2>{title}</h2>
            <span className="alerts-drawer-meta">
              <span className="alerts-drawer-meta-item">
                <Truck size={12} aria-hidden="true" />
                {vehicleName}
              </span>
              <span className="alerts-drawer-bullet" aria-hidden="true">·</span>
              <span className="alerts-drawer-meta-item">
                <Clock size={12} aria-hidden="true" />
                {dateTime(timestamp)}
              </span>
            </span>
          </div>
          <button
            className="btn btn-outline-secondary alerts-drawer-close"
            type="button"
            aria-label="Close details"
            onClick={requestClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="alerts-drawer-body">
          {selected.kind === "safety" &&
            (() => {
              const event = item as SafetyIncident;
              return (
                <>
                  <section>
                    <Heading>Safety Incident</Heading>
                    <dl>
                      <DetailValue
                        label="Type"
                        value={words(event.event_type)}
                      />
                      <DetailValue
                        label="Recorded"
                        value={dateTime(event.recorded_at)}
                      />
                    </dl>
                  </section>
                  <section>
                    <Heading>Vehicle / Device</Heading>
                    <dl>
                      <DetailValue
                        label="Vehicle"
                        value={`${event.vehicle_name} · ${event.plate_number}`}
                      />
                      <DetailValue
                        label="Vehicle identifier"
                        value={event.vehicle_device_id}
                      />
                      <DetailValue label="Device ID" value={event.device_id} />
                    </dl>
                  </section>
                  <section>
                    <Heading>Location</Heading>
                    <dl>
                      <DetailValue
                        label="Coordinates"
                        value={`${event.latitude}, ${event.longitude}`}
                      />
                      <DetailValue
                        label="Position source"
                        value={words(event.position_source)}
                      />
                      <DetailValue
                        label="Accuracy"
                        value={
                          event.position_accuracy_m == null
                            ? null
                            : `${event.position_accuracy_m} m`
                        }
                      />
                    </dl>
                    {event.position_source === "SIMULATED_TEST" && (
                      <strong className="alerts-provenance">
                        SIMULATED TEST POSITION DATA
                      </strong>
                    )}
                  </section>
                  <section>
                    <Heading>Telemetry Snapshot</Heading>
                    <dl>
                      <DetailValue
                        label="GNSS speed"
                        value={
                          event.speed_kph == null
                            ? null
                            : `${event.speed_kph} km/h`
                        }
                      />
                      <DetailValue label="RPM" value={event.rpm} />
                      <DetailValue
                        label="Coolant"
                        value={
                          event.coolant_c == null
                            ? null
                            : `${event.coolant_c} °C`
                        }
                      />
                      <DetailValue
                        label="Engine load"
                        value={
                          event.engine_load_pct == null
                            ? null
                            : `${event.engine_load_pct}%`
                        }
                      />
                      <DetailValue
                        label="OBD source"
                        value={
                          event.obd_source ? words(event.obd_source) : null
                        }
                      />
                    </dl>
                    {event.obd_source === "SIMULATED_TEST" && (
                      <strong className="alerts-provenance">
                        SIMULATED TEST OBD DATA
                      </strong>
                    )}
                  </section>
                  <section>
                    <Heading>Source</Heading>
                    <dl>
                      <DetailValue
                        label="Telemetry event ID"
                        value={event.event_id}
                      />
                      <DetailValue
                        label="Recorded at"
                        value={dateTime(event.recorded_at)}
                      />
                      <DetailValue
                        label="Received at"
                        value={dateTime(event.received_at)}
                      />
                    </dl>
                  </section>
                </>
              );
            })()}
          {selected.kind === "geofence" &&
            (() => {
              const event = item as GeofenceActivity;
              return (
                <>
                  <section>
                    <Heading>Event</Heading>
                    <dl>
                      <DetailValue
                        label="Event"
                        value={words(event.event_type)}
                      />
                      <DetailValue
                        label="Occurred"
                        value={dateTime(event.occurred_at)}
                      />
                      <DetailValue
                        label="Created"
                        value={dateTime(event.created_at)}
                      />
                    </dl>
                  </section>
                  <section>
                    <Heading>Geofence</Heading>
                    <dl>
                      <DetailValue label="Name" value={event.geofence_name} />
                      <DetailValue
                        label="Category"
                        value={words(event.geofence_category)}
                      />
                      <DetailValue
                        label="Shape"
                        value={words(event.geofence_shape_type)}
                      />
                      {event.geofence_shape_type === "CIRCLE" && (
                        <DetailValue
                          label="Radius"
                          value={
                            event.geofence_radius_meters == null
                              ? null
                              : `${event.geofence_radius_meters} m`
                          }
                        />
                      )}
                    </dl>
                  </section>
                  <section>
                    <Heading>Vehicle</Heading>
                    <dl>
                      <DetailValue
                        label="Vehicle"
                        value={`${event.vehicle_name} · ${event.plate_number}`}
                      />
                      <DetailValue
                        label="Vehicle identifier"
                        value={event.vehicle_id}
                      />
                      <DetailValue label="Device ID" value={event.device_id} />
                    </dl>
                  </section>
                  <section>
                    <Heading>Location</Heading>
                    <dl>
                      <DetailValue label="Latitude" value={event.latitude} />
                      <DetailValue label="Longitude" value={event.longitude} />
                    </dl>
                  </section>
                  <section>
                    <Heading>Source Telemetry</Heading>
                    <dl>
                      <DetailValue
                        label="Telemetry event ID"
                        value={event.telemetry_event_id}
                      />
                      <DetailValue
                        label="Position source"
                        value={provenance(event.telemetry_position_source)}
                      />
                      <DetailValue
                        label="Recorded"
                        value={dateTime(event.telemetry_recorded_at)}
                      />
                    </dl>
                    {event.telemetry_position_source === "SIMULATED_TEST" && (
                      <strong className="alerts-provenance">
                        SIMULATED TEST POSITION DATA
                      </strong>
                    )}
                  </section>
                </>
              );
            })()}
          {selected.kind === "attention" &&
            (() => {
              const attention = item as AttentionItem;
              return (
                <>
                  <section>
                    <Heading>{words(attention.source)}</Heading>
                    <dl>
                      <DetailValue
                        label="Condition"
                        value={words(attention.condition)}
                      />
                      <DetailValue
                        label="Current state"
                        value={words(attention.current_state)}
                      />
                      <DetailValue
                        label="Last updated"
                        value={dateTime(attention.last_updated_at)}
                      />
                    </dl>
                  </section>
                  <section>
                    <Heading>Vehicle / Device</Heading>
                    <dl>
                      <DetailValue
                        label="Vehicle"
                        value={`${attention.vehicle.display_name} · ${attention.vehicle.plate_number}`}
                      />
                      <DetailValue
                        label="Device ID"
                        value={attention.vehicle.device_id}
                      />
                    </dl>
                  </section>
                  <AttentionDetails
                    attention={attention}
                    onClearSOS={onClearSOS}
                    clearing={clearingSOS}
                  />
                </>
              );
            })()}
        </div>
      </aside>
    </div>
  );
}

type AlertDropdownOption = { value: string; label: string };

/** Animated replacement for the native <select> (matches Drivers & Vehicles style and animation). */
function AlertDropdown({
  options,
  value,
  onChange,
  icon: Icon,
  ariaLabel,
  className = "",
}: {
  options: AlertDropdownOption[];
  value: string;
  onChange: (value: string) => void;
  icon?: LucideIcon;
  ariaLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | null>(null);
  const selected = options.find((option) => option.value === value);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    const rect = rootRef.current?.getBoundingClientRect();
    setUp(!!rect && window.innerHeight - rect.bottom < 280 && rect.top > 280);
    setActive(selectedIndex);
    setClosing(false);
    setOpen(true);
  };
  const closeMenu = useCallback(() => {
    setOpen((prev) => {
      if (!prev) return false;
      setClosing(true);
      timer.current = window.setTimeout(() => setClosing(false), 140);
      return false;
    });
  }, []);
  const choose = (next: string) => {
    onChange(next);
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
  }, [closeMenu, open]);
  useEffect(() => {
    if (!open) return;
    menuRef.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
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
          aria-label={`${ariaLabel} options`}
        >
          {options.map((option, index) => (
            <li
              key={option.value || "__all"}
              role="option"
              aria-selected={option.value === value}
              className={`drv-dd__option${index === active ? " is-active" : ""}${option.value === value ? " is-selected" : ""}`}
              style={{ animationDelay: `${Math.min(index, 8) * 14}ms` }}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option.value)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AlertFilterField({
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
    <div className={`alerts-field ${className}`}>
      <span className="alerts-field__label">
        <Icon size={12} aria-hidden="true" />
        {label}
      </span>
      {children}
    </div>
  );
}

export default function AlertsPage() {
  const [tab, setTab] = useState<Tab>("attention");
  const [pages, setPages] = useState<Record<Tab, number>>({
    attention: 1,
    safety: 1,
    geofence: 1,
  });
  const [source, setSource] = useState("");
  const [search, setSearch] = useState("");
  const [safetySearch, setSafetySearch] = useState("");
  const [geofenceSearch, setGeofenceSearch] = useState("");
  const [condition, setCondition] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [geofenceId, setGeofenceId] = useState("");
  const [safetyType, setSafetyType] = useState("");
  const [geoEvent, setGeoEvent] = useState("");
  const [category, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [attention, setAttention] = useState<Page<AttentionItem> | null>(null);
  const [safety, setSafety] = useState<Page<SafetyIncident> | null>(null);
  const [geofence, setGeofence] = useState<Page<GeofenceActivity> | null>(null);
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [vehicleOptions, setVehicleOptions] = useState<AlertVehicleOption[]>(
    [],
  );
  const [geofenceOptions, setGeofenceOptions] = useState<AlertGeofenceOption[]>(
    [],
  );
  const [state, setState] = useState<LoadState>("loading");
  const [selected, setSelected] = useState<Selected>(null);
  const [retryKey, setRetryKey] = useState(0);
  const page = pages[tab];
  const debouncedSearch = useDebouncedValue(search);
  const debouncedSafetySearch = useDebouncedValue(safetySearch);
  const debouncedGeofenceSearch = useDebouncedValue(geofenceSearch);
  const filters = useMemo(
    () =>
      tab === "attention"
        ? {
            page,
            source: source || undefined,
            condition: condition || undefined,
            vehicle: vehicle || undefined,
            search: debouncedSearch || undefined,
          }
        : tab === "safety"
          ? {
              page,
              event_type: safetyType || undefined,
              vehicle: vehicle || undefined,
              search: debouncedSafetySearch || undefined,
              date_from: dateFrom || undefined,
              date_to: dateTo || undefined,
            }
          : {
              page,
              event_type: geoEvent || undefined,
              category: category || undefined,
              vehicle: vehicle || undefined,
              geofence: geofenceId || undefined,
              date_from: dateFrom || undefined,
              date_to: dateTo || undefined,
            },
    [
      tab,
      page,
      source,
      condition,
      vehicle,
      geofenceId,
      debouncedSearch,
      debouncedSafetySearch,
      safetyType,
      geoEvent,
      category,
      dateFrom,
      dateTo,
    ],
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getAlertVehicleOptions(controller.signal),
      getAlertGeofenceOptions(controller.signal),
    ])
      .then(([vehicles, geofences]) => {
        setVehicleOptions(vehicles.vehicles);
        setGeofenceOptions(geofences.results);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    const request =
      tab === "attention"
        ? getActiveAttention(filters, controller.signal)
        : tab === "safety"
          ? getSafetyIncidents(filters, controller.signal)
          : getGeofenceActivity(filters, controller.signal);
    request
      .then((response) => {
        if (tab === "attention") {
          setAttention(
            response as Awaited<ReturnType<typeof getActiveAttention>>,
          );
          setSummary(
            (response as Awaited<ReturnType<typeof getActiveAttention>>)
              .summary,
          );
        } else if (tab === "safety")
          setSafety(response as Page<SafetyIncident>);
        else setGeofence(response as Page<GeofenceActivity>);
        setState("ready");
      })
      .catch((error) => {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setState("error");
      });
    return () => controller.abort();
  }, [tab, filters, retryKey]);

  useEffect(() => {
    if (summary) return;
    const controller = new AbortController();
    getActiveAttention({ page: 1 }, controller.signal)
      .then((response) => {
        setSummary(response.summary);
        setAttention((current) => current ?? response);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [summary]);
  useEffect(() => {
    if (tab !== "attention") return;
    const timer = window.setInterval(
      () => setRetryKey((value) => value + 1),
      30_000,
    );
    return () => window.clearInterval(timer);
  }, [tab]);
  const resetPage = () => setPages((current) => ({ ...current, [tab]: 1 }));
  const setCurrentPage = (value: number) =>
    setPages((current) => ({ ...current, [tab]: value }));

  const [clearingSOS, setClearingSOS] = useState(false);
  const handleClearSOS = useCallback(async (deviceId: string) => {
    setClearingSOS(true);
    try {
      await clearEmergencySOS(deviceId);
      setSelected(null);
      setRetryKey((k) => k + 1);
    } catch {
      // ignore
    } finally {
      setClearingSOS(false);
    }
  }, []);

  const data =
    tab === "attention" ? attention : tab === "safety" ? safety : geofence;
  const activeFilterCount =
    tab === "attention"
      ? [search, source, condition, vehicle].filter(Boolean).length
      : tab === "safety"
        ? [safetySearch, safetyType, vehicle, dateFrom, dateTo].filter(Boolean)
            .length
        : [
            geofenceSearch,
            geoEvent,
            category,
            geofenceId,
            dateFrom,
            dateTo,
          ].filter(Boolean).length;
  const clearFilters = () => {
    if (tab === "attention") {
      setSearch("");
      setSource("");
      setCondition("");
      setVehicle("");
    }
    if (tab === "safety") {
      setSafetySearch("");
      setSafetyType("");
      setVehicle("");
      setDateFrom("");
      setDateTo("");
    }
    if (tab === "geofence") {
      setGeoEvent("");
      setCategory("");
      setVehicle("");
      setGeofenceId("");
      setDateFrom("");
      setDateTo("");
    }
    resetPage();
  };

  return (
    <main className="alerts-page">
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <AlertTriangle />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">
                Operations / Alerts &amp; Incidents
              </p>
              <h1 className="page-banner__title">Alerts &amp; Incidents</h1>
            </div>
          </header>
        </div>
      </div>
      <section
        className="alerts-kpis"
        aria-label="Alerts and incidents summary"
      >
        {(
          [
            ["Active Attention", summary?.active_attention, AlertTriangle, "#983530"],
            ["Safety Events Today", summary?.safety_events_today, ShieldAlert, "#3e7961"],
            [
              "Restricted Entries Today",
              summary?.restricted_entries_today,
              Siren,
              "#247ba0",
            ],
            [
              "Vehicle / Device Attention",
              summary?.vehicle_device_attention,
              Truck,
              "#b88635",
            ],
          ] as const
        ).map(([label, count, Icon, tone]) => (
          <article
            key={String(label)}
            style={{ "--tone": tone } as React.CSSProperties}
          >
            <span className="alerts-kpi-icon">
              <Icon aria-hidden="true" />
            </span>
            <span className="alerts-kpi-body">
              <strong>{count ?? "—"}</strong>
              <span>{label}</span>
            </span>
          </article>
        ))}
      </section>
      <section className="alerts-workspace">
        <nav className="nav nav-pills alerts-tabs" role="tablist">
          {(
            [
              ["attention", "Active Attention"],
              ["safety", "Safety Incidents"],
              ["geofence", "Geofence Activity"],
            ] as const
          ).map(([value, label]) => {
            const TabIcon = tabIcons[value];
            const count =
              value === "attention"
                ? attention?.count
                : value === "safety"
                  ? safety?.count
                  : geofence?.count;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={`nav-link${tab === value ? " active" : ""}`}
                onClick={() => {
                  setTab(value);
                  setSelected(null);
                }}
              >
                <TabIcon className="tab-icon" aria-hidden="true" />
                {label}
                {typeof count === "number" && (
                  <b className="tab-pill">{count}</b>
                )}
              </button>
            );
          })}
        </nav>
        <div className="alerts-toolbar">
          {tab === "attention" && (
            <>
              <AlertFilterField
                label="Search"
                icon={Search}
                className="alerts-search"
              >
                <span className="alerts-control">
                  <Search size={15} aria-hidden="true" />
                  <input
                    className="form-control"
                    aria-label="Search attention"
                    placeholder="Search vehicle or device"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      resetPage();
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      className="alerts-control__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch("");
                        resetPage();
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
              </AlertFilterField>
              <AlertFilterField label="Source" icon={Radio}>
                <AlertDropdown
                  ariaLabel="Attention source"
                  icon={Radio}
                  options={[
                    { value: "", label: "All Sources" },
                    { value: "EMERGENCY_SOS", label: "Emergency SOS" },
                    { value: "TELEMETRY", label: "Telemetry" },
                    { value: "INSPECTION", label: "Inspection" },
                    { value: "MAINTENANCE", label: "Maintenance" },
                  ]}
                  value={source}
                  onChange={(val) => {
                    setSource(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField label="Condition" icon={AlertTriangle}>
                <AlertDropdown
                  ariaLabel="Attention condition"
                  icon={AlertTriangle}
                  options={[
                    { value: "", label: "All Conditions" },
                    { value: "EMERGENCY_SOS", label: "Emergency SOS" },
                    { value: "STALE_TELEMETRY", label: "Stale Telemetry" },
                    { value: "NO_TELEMETRY", label: "No Telemetry" },
                    { value: "FAILED_INSPECTION", label: "Failed Inspection" },
                    {
                      value: "INSPECTION_NEEDS_ATTENTION",
                      label: "Inspection Needs Attention",
                    },
                    { value: "MAINTENANCE_OPEN", label: "Maintenance Open" },
                    {
                      value: "MAINTENANCE_SCHEDULED",
                      label: "Maintenance Scheduled",
                    },
                    {
                      value: "MAINTENANCE_IN_PROGRESS",
                      label: "Maintenance In Progress",
                    },
                  ]}
                  value={condition}
                  onChange={(val) => {
                    setCondition(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
            </>
          )}
          {tab === "safety" && (
            <>
              <AlertFilterField
                label="Search"
                icon={Search}
                className="alerts-search"
              >
                <span className="alerts-control">
                  <Search size={15} aria-hidden="true" />
                  <input
                    className="form-control"
                    aria-label="Search safety incidents"
                    placeholder="Search vehicle or device"
                    value={safetySearch}
                    onChange={(event) => {
                      setSafetySearch(event.target.value);
                      resetPage();
                    }}
                  />
                  {safetySearch && (
                    <button
                      type="button"
                      className="alerts-control__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setSafetySearch("");
                        resetPage();
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
              </AlertFilterField>
              <AlertFilterField label="Event Type" icon={ShieldAlert}>
                <AlertDropdown
                  ariaLabel="Safety event type"
                  icon={ShieldAlert}
                  options={[
                    { value: "", label: "All Safety Events" },
                    { value: "HARSH_BRAKING", label: "Harsh Braking" },
                    {
                      value: "HARSH_ACCELERATION",
                      label: "Harsh Acceleration",
                    },
                    { value: "SHARP_TURN", label: "Sharp Turn" },
                  ]}
                  value={safetyType}
                  onChange={(val) => {
                    setSafetyType(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField
                label="From"
                icon={CalendarDays}
                className="alerts-date-field"
              >
                <input
                  className="form-control"
                  aria-label="Date from"
                  type="date"
                  value={dateFrom}
                  onChange={(event) => {
                    setDateFrom(event.target.value);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField
                label="To"
                icon={CalendarDays}
                className="alerts-date-field"
              >
                <input
                  className="form-control"
                  aria-label="Date to"
                  type="date"
                  value={dateTo}
                  onChange={(event) => {
                    setDateTo(event.target.value);
                    resetPage();
                  }}
                />
              </AlertFilterField>
            </>
          )}
          {tab === "geofence" && (
            <>
              <AlertFilterField
                label="Search"
                icon={Search}
                className="alerts-search"
              >
                <span className="alerts-control">
                  <Search size={15} aria-hidden="true" />
                  <input
                    className="form-control"
                    aria-label="Search geofence activity"
                    placeholder="Search vehicle or geofence"
                    value={geofenceSearch}
                    onChange={(event) => {
                      setGeofenceSearch(event.target.value);
                      resetPage();
                    }}
                  />
                  {geofenceSearch && (
                    <button
                      type="button"
                      className="alerts-control__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setGeofenceSearch("");
                        resetPage();
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
              </AlertFilterField>
              <AlertFilterField label="Event" icon={MapPinned}>
                <AlertDropdown
                  ariaLabel="Geofence event"
                  icon={MapPinned}
                  options={[
                    { value: "", label: "All Events" },
                    { value: "ENTER", label: "Enter" },
                    { value: "EXIT", label: "Exit" },
                  ]}
                  value={geoEvent}
                  onChange={(val) => {
                    setGeoEvent(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField label="Category" icon={Tag}>
                <AlertDropdown
                  ariaLabel="Geofence category"
                  icon={Tag}
                  options={[
                    { value: "", label: "All Categories" },
                    ...[
                      "RESTRICTED",
                      "DEPOT",
                      "CUSTOMER",
                      "HOTEL",
                      "CUSTOM",
                    ].map((v) => ({
                      value: v,
                      label: words(v),
                    })),
                  ]}
                  value={category}
                  onChange={(val) => {
                    setCategory(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField label="Geofence" icon={MapPin}>
                <AlertDropdown
                  ariaLabel="Geofence filter"
                  icon={MapPin}
                  options={[
                    { value: "", label: "All Geofences" },
                    ...geofenceOptions.map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ]}
                  value={geofenceId}
                  onChange={(val) => {
                    setGeofenceId(val);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField
                label="From"
                icon={CalendarDays}
                className="alerts-date-field"
              >
                <input
                  className="form-control"
                  aria-label="Date from"
                  type="date"
                  value={dateFrom}
                  onChange={(event) => {
                    setDateFrom(event.target.value);
                    resetPage();
                  }}
                />
              </AlertFilterField>
              <AlertFilterField
                label="To"
                icon={CalendarDays}
                className="alerts-date-field"
              >
                <input
                  className="form-control"
                  aria-label="Date to"
                  type="date"
                  value={dateTo}
                  onChange={(event) => {
                    setDateTo(event.target.value);
                    resetPage();
                  }}
                />
              </AlertFilterField>
            </>
          )}
          {activeFilterCount > 0 && (
            <button
              type="button"
              className="alerts-reset"
              onClick={clearFilters}
            >
              <FilterX size={14} aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
        <div className="alerts-table-wrap table-responsive">
          {state === "loading" ? (
            <LoadingIndicator
              variant="card"
              className="alerts-state"
              message={`Loading ${
                tab === "attention"
                  ? "active attention"
                  : tab === "safety"
                    ? "safety incidents"
                    : "geofence activity"
              }…`}
            />
          ) : state === "error" ? (
            <div className="alerts-state">
              <p role="alert">
                <AlertTriangle
                  className="alerts-state-icon"
                  aria-hidden="true"
                />
                Unable to load{" "}
                {tab === "attention"
                  ? "active attention"
                  : tab === "safety"
                    ? "safety incidents"
                    : "geofence activity"}
                .
              </p>
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={() => setRetryKey((value) => value + 1)}
              >
                <RotateCw className="btn-ic" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : (
            <table className="table">
              <thead>
                {tab === "attention" ? (
                  <tr>
                    <th>
                      <AlertTriangle className="th-ic" aria-hidden="true" />
                      Condition
                    </th>
                    <th>
                      <Radio className="th-ic" aria-hidden="true" />
                      Source
                    </th>
                    <th>
                      <Truck className="th-ic" aria-hidden="true" />
                      Vehicle / Device
                    </th>
                    <th>
                      <Activity className="th-ic" aria-hidden="true" />
                      Current State
                    </th>
                    <th>
                      <Clock className="th-ic" aria-hidden="true" />
                      Since / Last Updated
                    </th>
                    <th>
                      <Eye className="th-ic" aria-hidden="true" />
                      View
                    </th>
                  </tr>
                ) : tab === "safety" ? (
                  <tr>
                    <th>
                      <Clock className="th-ic" aria-hidden="true" />
                      Time
                    </th>
                    <th>
                      <ShieldAlert className="th-ic" aria-hidden="true" />
                      Type
                    </th>
                    <th>
                      <Truck className="th-ic" aria-hidden="true" />
                      Vehicle
                    </th>
                    <th>
                      <Radio className="th-ic" aria-hidden="true" />
                      Device
                    </th>
                    <th>
                      <MapPin className="th-ic" aria-hidden="true" />
                      Position Source
                    </th>
                    <th>
                      <MapPin className="th-ic" aria-hidden="true" />
                      Location
                    </th>
                    <th>
                      <Eye className="th-ic" aria-hidden="true" />
                      View
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th>
                      <Clock className="th-ic" aria-hidden="true" />
                      Time
                    </th>
                    <th>
                      <MapPinned className="th-ic" aria-hidden="true" />
                      Event
                    </th>
                    <th>
                      <MapPin className="th-ic" aria-hidden="true" />
                      Geofence
                    </th>
                    <th>
                      <Tag className="th-ic" aria-hidden="true" />
                      Category
                    </th>
                    <th>
                      <Truck className="th-ic" aria-hidden="true" />
                      Vehicle
                    </th>
                    <th>
                      <MapPin className="th-ic" aria-hidden="true" />
                      Location
                    </th>
                    <th>
                      <Eye className="th-ic" aria-hidden="true" />
                      View
                    </th>
                  </tr>
                )}
              </thead>
              <tbody>
                {tab === "attention" &&
                  attention?.results.map((item) => (
                    <tr
                      key={item.id}
                      tabIndex={0}
                      className={selected?.item === item ? "selected" : ""}
                      onClick={() => setSelected({ kind: tab, item })}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelected({ kind: tab, item });
                        }
                      }}
                    >
                      <td>
                        <span
                          className={`alerts-chip${item.condition === "EMERGENCY_SOS" ? " alerts-chip--emergency" : ""}`}
                        >
                          {item.condition === "EMERGENCY_SOS" ? (
                            <Siren
                              className="chip-ic chip-ic--emergency"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertTriangle
                              className="chip-ic"
                              aria-hidden="true"
                            />
                          )}
                          {item.condition === "EMERGENCY_SOS"
                            ? "Emergency SOS"
                            : words(item.condition)}
                        </span>
                      </td>
                      <td>
                        <span className="alerts-cell-ic">
                          <Radio aria-hidden="true" />
                          {words(item.source)}
                        </span>
                      </td>
                      <td>
                        <strong>{item.vehicle.display_name}</strong>
                        <small>
                          {item.vehicle.plate_number} · {item.vehicle.device_id}
                        </small>
                      </td>
                      <td>
                        <span className="alerts-cell-ic">
                          <Activity aria-hidden="true" />
                          {words(item.current_state)}
                        </span>
                      </td>
                      <td>
                        <span className="alerts-cell-ic">
                          <Clock aria-hidden="true" />
                          {dateTime(item.last_updated_at)}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelected({ kind: tab, item });
                          }}
                        >
                          <Eye className="btn-ic" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                {tab === "safety" &&
                  safety?.results.map((item) => (
                    <tr
                      key={item.event_id}
                      tabIndex={0}
                      className={selected?.item === item ? "selected" : ""}
                      onClick={() => setSelected({ kind: tab, item })}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelected({ kind: tab, item });
                        }
                      }}
                    >
                      <td>
                        <span className="alerts-cell-ic">
                          <Clock aria-hidden="true" />
                          {dateTime(item.recorded_at)}
                        </span>
                      </td>
                      <td>
                        <span className="alerts-chip">
                          <ShieldAlert className="chip-ic" aria-hidden="true" />
                          {words(item.event_type)}
                        </span>
                      </td>
                      <td>
                        <strong>{item.vehicle_name}</strong>
                        <small>{item.plate_number}</small>
                      </td>
                      <td>{item.device_id}</td>
                      <td>
                        {words(item.position_source)}
                        {item.position_source === "SIMULATED_TEST" && (
                          <small className="alerts-provenance">
                            Simulated test data
                          </small>
                        )}
                      </td>
                      <td>
                        {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelected({ kind: tab, item });
                          }}
                        >
                          <Eye className="btn-ic" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                {tab === "geofence" &&
                  geofence?.results.map((item) => (
                    <tr
                      key={item.id}
                      tabIndex={0}
                      className={selected?.item === item ? "selected" : ""}
                      onClick={() => setSelected({ kind: tab, item })}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelected({ kind: tab, item });
                        }
                      }}
                    >
                      <td>
                        <span className="alerts-cell-ic">
                          <Clock aria-hidden="true" />
                          {dateTime(item.occurred_at)}
                        </span>
                      </td>
                      <td>
                        <span className="alerts-chip">
                          <MapPinned className="chip-ic" aria-hidden="true" />
                          {item.is_restricted_entry
                            ? "Restricted Zone Entry"
                            : words(item.event_type)}
                        </span>
                      </td>
                      <td>{item.geofence_name}</td>
                      <td>{words(item.geofence_category)}</td>
                      <td>
                        <strong>{item.vehicle_name}</strong>
                        <small>{item.plate_number}</small>
                      </td>
                      <td>
                        {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelected({ kind: tab, item });
                          }}
                        >
                          <Eye className="btn-ic" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                {!data?.results.length && (
                  <tr>
                    <td colSpan={7} className="alerts-empty">
                      <div className="alerts-empty-content">
                        <Inbox className="alerts-state-icon" aria-hidden="true" />
                        <span>
                          {tab === "attention"
                            ? "No active attention conditions."
                            : tab === "safety"
                              ? "No safety incidents match the current filters."
                              : "No geofence activity matches the current filters."}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        {state === "ready" && data && data.count > 0 && (
          <Pagination
            page={page}
            count={data.count}
            length={data.results.length}
            onPage={setCurrentPage}
          />
        )}
      </section>
      {selected && (
        <DetailsDrawer
          selected={selected}
          onClose={() => setSelected(null)}
          onClearSOS={handleClearSOS}
          clearingSOS={clearingSOS}
        />
      )}
    </main>
  );
}
