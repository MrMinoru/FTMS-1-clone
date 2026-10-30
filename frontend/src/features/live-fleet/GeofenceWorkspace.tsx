import { useEffect, useState } from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  Hexagon,
  Circle,
  Plus,
  X,
  Shield,
  Layers,
  RotateCcw,
  Check,
  Pencil,
  Activity,
  MapPin,
  Car,
  Sliders,
  AlertTriangle,
  Info,
  Building,
  MapPinned,
  SlidersHorizontal,
} from "lucide-react";

import {
  getGeofenceActivity,
  type FleetLiveVehicle,
  type Geofence,
  type GeofenceActivityResponse,
  type GeofenceEvent,
  type GeofenceWrite,
} from "./api";

type GeofenceDraft = GeofenceWrite & { id?: string };

type Props = {
  open: boolean;
  loadState: "idle" | "loading" | "ready" | "error";
  saveState: "idle" | "loading" | "ready" | "error";
  geofences: Geofence[];
  selectedId: string;
  selected: Geofence | null;
  draft: GeofenceDraft | null;
  isPlacing?: boolean;
  vehicles: FleetLiveVehicle[];
  onClose: () => void;
  onPlaceNew: () => void;
  onSelect: (id: string) => void;
  onEdit: () => void;
  onDraftChange: (draft: GeofenceDraft) => void;
  onShapeChange: (shape: GeofenceWrite["shape_type"]) => void;
  onRadiusChange: (radius: number) => void;
  onRedraw: () => void;
  onFinishDrawing: () => void;
  onCancelDraft: () => void;
  onSave: () => void;
  onViewActivity: (event: GeofenceEvent) => void;
};

const words = (value: string) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const colorPresets = [
  { hex: "#008F8C", name: "Teal (Default)" },
  { hex: "#2563EB", name: "Blue" },
  { hex: "#059669", name: "Emerald" },
  { hex: "#DC2626", name: "Crimson (Restricted)" },
  { hex: "#D97706", name: "Amber (Warning)" },
  { hex: "#7C3AED", name: "Purple" },
];

const radiusPresets = [50, 100, 150, 300, 500, 1000];

function formatRadius(meters: number) {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${meters} m`;
}

function categoryDescription(category: string) {
  switch (category) {
    case "DEPOT":
      return "Fleet home base or garage — tracks vehicle departures and returns.";
    case "CUSTOMER":
      return "Client destination or drop-off point — logs arrivals and dwell time.";
    case "HOTEL":
      return "Hotel property perimeter — monitors shuttle and guest transit.";
    case "RESTRICTED":
      return "Security or off-limits zone — triggers high-priority alerts upon entry.";
    case "CUSTOM":
    default:
      return "Custom operational perimeter for telemetry monitoring.";
  }
}

function GeofenceMonitoring({
  geofence,
  vehicles,
  onViewActivity,
}: {
  geofence: Geofence;
  vehicles: FleetLiveVehicle[];
  onViewActivity: (event: GeofenceEvent) => void;
}) {
  const [eventType, setEventType] = useState<
    "" | GeofenceEvent["event_type"]
  >("");
  const [vehicle, setVehicle] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [activity, setActivity] =
    useState<GeofenceActivityResponse | null>(null);

  const [activityState, setActivityState] = useState<
    "loading" | "ready" | "error"
  >("loading");

  useEffect(() => {
    const controller = new AbortController();

    getGeofenceActivity(
      {
        geofence: geofence.id,
        event_type: eventType || undefined,
        vehicle: vehicle ? Number(vehicle) : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        page_size: 20,
      },
      controller.signal,
    )
      .then((response) => {
        setActivity(response);
        setActivityState("ready");
      })
      .catch((reason) => {
        if (
          !(
            reason instanceof DOMException &&
            reason.name === "AbortError"
          )
        ) {
          setActivityState("error");
        }
      });

    return () => controller.abort();
  }, [dateFrom, dateTo, eventType, geofence.id, page, vehicle]);

  const changeFilter = (change: () => void) => {
    setActivityState("loading");
    setPage(1);
    change();
  };

  const changePage = (nextPage: number) => {
    setActivityState("loading");
    setPage(nextPage);
  };

  return (
    <section
      className="live-fleet-geofence-monitoring"
      aria-label={`${geofence.name} geofence monitoring`}
    >
      <div className="live-fleet-geofence-section-heading">
        <span>Monitoring</span>
      </div>
      <div className="live-fleet-geofence-summary">
        <span className="live-fleet-geofence-stat-card live-fleet-stat--assets">
          <span className="live-fleet-stat-icon-wrap">
            <Car size={14} aria-hidden="true" />
          </span>
          <strong>{geofence.current_vehicle_count}</strong>
          Assets inside
        </span>

        <span className="live-fleet-geofence-stat-card live-fleet-stat--enter">
          <span className="live-fleet-stat-icon-wrap live-fleet-stat-icon--enter">
            <Check size={14} aria-hidden="true" />
          </span>
          <strong>{geofence.entries_today}</strong>
          Entries today
        </span>

        <span className="live-fleet-geofence-stat-card live-fleet-stat--exit">
          <span className="live-fleet-stat-icon-wrap live-fleet-stat-icon--exit">
            <RotateCcw size={14} aria-hidden="true" />
          </span>
          <strong>{geofence.exits_today}</strong>
          Exits today
        </span>

        <span className="live-fleet-geofence-stat-card live-fleet-stat--latest">
          <span className="live-fleet-stat-icon-wrap live-fleet-stat-icon--latest">
            <Activity size={14} aria-hidden="true" />
          </span>
          <strong>
            {geofence.latest_event
              ? new Date(
                  geofence.latest_event.occurred_at,
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"}
          </strong>
          Latest activity
        </span>
      </div>

      <div className="live-fleet-geofence-section-heading">
        <span>Vehicles Inside</span>
        <small>{geofence.current_vehicle_count}</small>
      </div>

      {geofence.current_vehicles?.length ? (
        <ul className="live-fleet-geofence-vehicles-list">
          {geofence.current_vehicles.map((item) => (
            <li key={item.vehicle_id} className="live-fleet-geofence-vehicle-item">
              <span className="live-fleet-vehicle-dot" aria-hidden="true" />
              <div>
                <strong>{item.vehicle_name}</strong>
                <span>
                  {item.plate_number} · seen{" "}
                  {new Date(item.recorded_at).toLocaleTimeString()}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="live-fleet-geofence-empty-note">No vehicles currently inside.</p>
      )}

      <div className="live-fleet-geofence-activity-heading">
        <h3>Activity History</h3>
        <small>{activity?.count ?? 0} records</small>
      </div>

      <div className="live-fleet-geofence-activity-filters">
        <label className="form-label">
          Event
          <select
            className="form-select"
            aria-label="Filter geofence activity by event type"
            value={eventType}
            onChange={(event) =>
              changeFilter(() =>
                setEventType(
                  event.target.value as
                    | ""
                    | GeofenceEvent["event_type"],
                ),
              )
            }
          >
            <option value="">All</option>
            <option value="ENTER">ENTER</option>
            <option value="EXIT">EXIT</option>
          </select>
        </label>

        <label className="form-label">
          Asset
          <select
            className="form-select"
            aria-label="Filter geofence activity by vehicle"
            value={vehicle}
            onChange={(event) =>
              changeFilter(() => setVehicle(event.target.value))
            }
          >
            <option value="">All assets</option>

            {vehicles.map((item) => (
              <option value={item.vehicle_id} key={item.vehicle_id}>
                {item.display_name} · {item.plate_number}
              </option>
            ))}
          </select>
        </label>

        <label className="form-label">
          From
          <input
            className="form-control"
            aria-label="Geofence activity date from"
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(event) =>
              changeFilter(() => setDateFrom(event.target.value))
            }
          />
        </label>

        <label className="form-label">
          To
          <input
            className="form-control"
            aria-label="Geofence activity date to"
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(event) =>
              changeFilter(() => setDateTo(event.target.value))
            }
          />
        </label>
      </div>

      {activityState === "loading" ? (
        <LoadingIndicator
          size="sm"
          variant="card"
          message="Loading geofence activity…"
          ariaLabel=""
        />
      ) : activityState === "error" ? (
        <p role="alert" className="live-fleet-geofence-error-msg">Unable to load geofence activity.</p>
      ) : !activity?.results.length ? (
        <p className="live-fleet-geofence-empty-note">No persisted activity matches these filters.</p>
      ) : (
        <div className="live-fleet-geofence-activity-table-wrap table-responsive">
          <table className="live-fleet-geofence-activity-table table">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Asset / vehicle</th>
                <th>Plate</th>
                <th>Event</th>
                <th>Geofence</th>
                <th>Location</th>
              </tr>
            </thead>

            <tbody>
              {activity.results.map((item) => {
                const restrictedEntry =
                  item.event_type === "ENTER" &&
                  item.geofence_category === "RESTRICTED";

                return (
                  <tr key={item.id}>
                    <td>
                      {new Date(item.occurred_at).toLocaleString()}
                    </td>

                    <td>{item.vehicle_name}</td>

                    <td>{item.plate_number}</td>

                    <td>
                      <span
                        className={[
                          "live-fleet-geofence-event",
                          `live-fleet-geofence-event--${item.event_type.toLowerCase()}`,
                          restrictedEntry
                            ? "live-fleet-geofence-event--restricted"
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        {restrictedEntry
                          ? "Restricted Entry"
                          : item.event_type}
                      </span>
                    </td>

                    <td>{item.geofence_name}</td>

                    <td>
                      <button
                        className="btn btn-outline-secondary btn-sm live-fleet-btn-with-icon"
                        type="button"
                        onClick={() => onViewActivity(item)}
                      >
                        <MapPin size={12} aria-hidden="true" />
                        <span>View on map</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activityState === "ready" &&
        activity &&
        activity.count > 0 && (
          <div className="live-fleet-geofence-activity-pages">
            <span>Page {page}</span>

            <div>
              <button
                className="btn btn-outline-secondary btn-sm"
                type="button"
                disabled={!activity.previous}
                onClick={() =>
                  changePage(Math.max(1, page - 1))
                }
              >
                Previous
              </button>

              <button
                className="btn btn-outline-secondary btn-sm"
                type="button"
                disabled={!activity.next}
                onClick={() => changePage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}

      <small className="live-fleet-geofence-source-note">
        Activity uses persisted real telemetry. Historical markers are
        distinct from current live positions.
      </small>
    </section>
  );
}

export default function GeofenceWorkspace({
  open,
  loadState,
  saveState,
  geofences,
  selectedId,
  selected,
  draft,
  isPlacing = false,
  vehicles,
  onClose,
  onPlaceNew,
  onSelect,
  onEdit,
  onDraftChange,
  onShapeChange,
  onRadiusChange,
  onRedraw,
  onFinishDrawing,
  onCancelDraft,
  onSave,
  onViewActivity,
}: Props) {
  if (!open) return null;

  const change = <K extends keyof GeofenceDraft>(
    field: K,
    value: GeofenceDraft[K],
  ) => draft && onDraftChange({ ...draft, [field]: value });

  return (
    <aside
      id="live-fleet-geofence-panel"
      className={`live-fleet-geofence-panel ${
        draft
          ? "live-fleet-geofence-panel--editor"
          : "live-fleet-geofence-panel--browser"
      }`}
      aria-label="Geofence workspace"
    >
      <header className="live-fleet-geofence-main-header">
        <span className="live-fleet-geofence-header-title">
          <span className="live-fleet-geofence-header-icon" aria-hidden="true">
            <Hexagon size={16} strokeWidth={2.2} />
          </span>
          <span>
            <small>Location Intelligence</small>
            <strong>
              {draft
                ? draft.id
                  ? "Edit Geofence"
                  : "New Geofence"
                : isPlacing
                  ? "Place Geofence Center"
                  : "Geofences"}
            </strong>
          </span>
        </span>

        <button
          className="btn btn-outline-secondary live-fleet-geofence-close-btn"
          type="button"
          aria-label="Close geofence workspace"
          onClick={onClose}
        >
          <X size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </header>

      {draft ? (
        <div className="live-fleet-geofence-editor">
          {/* Section 1: Geofence Details */}
          <section
            className="live-fleet-geofence-form-section"
            aria-labelledby="geofence-details-heading"
          >
            <div className="live-fleet-form-section-title">
              <Shield size={14} className="live-fleet-section-icon" aria-hidden="true" />
              <h3 id="geofence-details-heading">Geofence Details</h3>
            </div>

            <label className="form-label">
              <span>
                Name <span className="live-fleet-required-star" title="Required">*</span>
              </span>
              <input
                className="form-control"
                aria-label="Geofence name"
                value={draft.name}
                maxLength={120}
                onChange={(event) =>
                  change("name", event.target.value)
                }
                placeholder="e.g. Oxford Loading Zone, Main Depot"
                autoFocus
              />
            </label>

            <div className="live-fleet-geofence-two">
              <label className="form-label">
                Category
                <select
                  className="form-select"
                  aria-label="Geofence category"
                  value={draft.category}
                  onChange={(event) =>
                    change("category", event.target.value as GeofenceWrite["category"])
                  }
                >
                  <option value="DEPOT">Depot</option>
                  <option value="CUSTOMER">Customer site</option>
                  <option value="HOTEL">Hotel property</option>
                  <option value="RESTRICTED">Restricted area</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </label>

              <label className="form-label">
                Boundary
                <select
                  className="form-select"
                  aria-label="Geofence boundary shape"
                  value={draft.shape_type}
                  onChange={(event) =>
                    onShapeChange(event.target.value as GeofenceWrite["shape_type"])
                  }
                >
                  <option value="CIRCLE">Circle</option>
                  <option value="POLYGON">Custom polygon</option>
                </select>
              </label>
            </div>

            {/* Category Explanation Banner */}
            <div className="live-fleet-category-tip">
              <Info size={13} aria-hidden="true" />
              <span>{categoryDescription(draft.category)}</span>
            </div>

            <label className="form-label">
              Description
              <textarea
                className="form-control"
                aria-label="Geofence description"
                value={draft.description}
                maxLength={500}
                rows={2}
                onChange={(event) =>
                  change("description", event.target.value)
                }
                placeholder="Purpose or operating notes for dispatchers and drivers..."
              />
            </label>
          </section>

          {/* Section 2: Boundary Settings */}
          <section
            className="live-fleet-geofence-form-section"
            aria-labelledby="boundary-settings-heading"
          >
            <div className="live-fleet-form-section-title">
              <Sliders size={14} className="live-fleet-section-icon" aria-hidden="true" />
              <h3 id="boundary-settings-heading">Boundary Settings</h3>
            </div>

            {/* Visual Shape Segmented Switch */}
            <div className="live-fleet-shape-switcher" role="radiogroup" aria-label="Shape type selection">
              <button
                type="button"
                className={`live-fleet-shape-btn ${draft.shape_type === "CIRCLE" ? "active" : ""}`}
                onClick={() => onShapeChange("CIRCLE")}
              >
                <Circle size={14} aria-hidden="true" />
                <span>Circle</span>
              </button>
              <button
                type="button"
                className={`live-fleet-shape-btn ${draft.shape_type === "POLYGON" ? "active" : ""}`}
                onClick={() => onShapeChange("POLYGON")}
              >
                <Hexagon size={14} aria-hidden="true" />
                <span>Custom Polygon</span>
              </button>
            </div>

            {draft.shape_type === "CIRCLE" ? (
              <div className="live-fleet-geofence-radius-wrap">
                <label className="live-fleet-geofence-radius">
                  <span>
                    Radius: <output>{draft.radius_meters} m</output>
                  </span>
                  <input
                    aria-label="Geofence radius"
                    type="range"
                    min="25"
                    max="3000"
                    step="25"
                    value={draft.radius_meters ?? 150}
                    onChange={(event) => onRadiusChange(Number(event.target.value))}
                  />
                  <div className="live-fleet-range-extremes">
                    <small>25 m</small>
                    <small>3,000 m</small>
                  </div>
                </label>

                {/* Quick Radius Presets */}
                <div className="live-fleet-radius-presets" aria-label="Quick radius presets">
                  <span className="live-fleet-presets-label">Quick presets:</span>
                  <div className="live-fleet-presets-row">
                    {radiusPresets.map((r) => (
                      <button
                        type="button"
                        key={r}
                        className={`btn btn-sm ${
                          draft.radius_meters === r
                            ? "live-fleet-preset-btn active"
                            : "live-fleet-preset-btn"
                        }`}
                        onClick={() => onRadiusChange(r)}
                      >
                        {formatRadius(r)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="live-fleet-geofence-draw">
                <strong>{draft.vertices.length} boundary points</strong>
                <span>
                  Click around the perimeter on the map. At least three points are
                  required to close the boundary.
                </span>

                <div className="live-fleet-draw-actions">
                  <button
                    className="btn btn-outline-secondary live-fleet-btn-with-icon"
                    type="button"
                    onClick={onRedraw}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Redraw boundary</span>
                  </button>

                  <button
                    className="btn btn-outline-secondary live-fleet-btn-with-icon"
                    type="button"
                    disabled={draft.vertices.length < 3}
                    onClick={onFinishDrawing}
                  >
                    <Check size={13} aria-hidden="true" />
                    <span>Finish drawing</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Section 3: Appearance & Monitoring */}
          <section
            className="live-fleet-geofence-form-section"
            aria-labelledby="appearance-monitoring-heading"
          >
            <div className="live-fleet-form-section-title">
              <Activity size={14} className="live-fleet-section-icon" aria-hidden="true" />
              <h3 id="appearance-monitoring-heading">Appearance &amp; Monitoring</h3>
            </div>

            <div className="live-fleet-geofence-options">
              {/* Color Selection with Quick Swatches */}
              <div className="live-fleet-color-section">
                <label className="live-fleet-geofence-color-control">
                  <span>Boundary color</span>
                  <div className="live-fleet-color-swatches">
                    {colorPresets.map((preset) => (
                      <button
                        type="button"
                        key={preset.hex}
                        className={`live-fleet-color-swatch ${
                          draft.color?.toUpperCase() === preset.hex ? "active" : ""
                        }`}
                        style={{ backgroundColor: preset.hex }}
                        title={preset.name}
                        onClick={() => change("color", preset.hex)}
                      />
                    ))}
                    <input
                      aria-label="Geofence color"
                      type="color"
                      value={draft.color}
                      onChange={(event) =>
                        change(
                          "color",
                          event.target.value.toUpperCase(),
                        )
                      }
                      title="Custom color"
                    />
                  </div>
                </label>
              </div>

              {/* Show on Map Toggle */}
              <label className="live-fleet-geofence-switch">
                <span>
                  <strong>Show on map</strong>
                  <small>Display boundary polygon on the live map</small>
                </span>
                <input
                  type="checkbox"
                  checked={draft.show_on_map}
                  onChange={(event) =>
                    change("show_on_map", event.target.checked)
                  }
                />
                <i aria-hidden="true" />
              </label>

              {/* Track Activity Toggle */}
              <label className="live-fleet-geofence-switch">
                <span>
                  <strong>Track activity</strong>
                  <small>Record vehicle enter &amp; exit telemetry events</small>
                </span>
                <input
                  type="checkbox"
                  checked={draft.is_active}
                  onChange={(event) =>
                    change("is_active", event.target.checked)
                  }
                />
                <i aria-hidden="true" />
              </label>
            </div>
          </section>

          {/* Inline Validation Helper */}
          {!draft.name.trim() && (
            <div className="live-fleet-validation-hint">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Please enter a geofence name to enable saving</span>
            </div>
          )}

          {saveState === "error" && (
            <p className="live-fleet-geofence-error" role="alert">
              Unable to save this geofence. Check its name and boundary.
            </p>
          )}

          <footer className="live-fleet-geofence-editor-footer">
            <button
              className="btn btn-outline-secondary live-fleet-btn-with-icon"
              type="button"
              onClick={onCancelDraft}
            >
              <X size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>

            <button
              className="btn btn-primary live-fleet-btn-with-icon live-fleet-save-btn"
              type="button"
              disabled={
                !draft.name.trim() ||
                draft.vertices.length < 3 ||
                saveState === "loading"
              }
              onClick={onSave}
            >
              <Check size={14} aria-hidden="true" />
              <span>
                {saveState === "loading"
                  ? "Saving…"
                  : draft.id
                    ? "Save Changes"
                    : "Create geofence"}
              </span>
            </button>
          </footer>
        </div>
      ) : isPlacing ? (
        /* Step 1: Placing Guide when user clicked + New Geofence */
        <div className="live-fleet-geofence-placing-guide">
          <div className="live-fleet-geofence-placing-graphic" aria-hidden="true">
            <MapPin size={34} className="live-fleet-placing-pin-icon" />
            <span className="live-fleet-placing-ring" />
          </div>

          <span className="live-fleet-step-tag">Step 1 of 2</span>
          <strong>Click the map to place center</strong>
          <p>
            Choose anywhere on the map to set your geofence location. A circular boundary
            will appear that you can customize in size and properties.
          </p>

          <div className="live-fleet-placing-tips-box">
            <div className="live-fleet-placing-tip-item">
              <span className="live-fleet-tip-bullet">1</span>
              <span>Click on the map near your depot, property, or client site</span>
            </div>
            <div className="live-fleet-placing-tip-item">
              <span className="live-fleet-tip-bullet">2</span>
              <span>Configure radius, name, and tracking rules in the panel</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline-secondary live-fleet-cancel-placing-btn"
            onClick={onCancelDraft}
          >
            <X size={14} aria-hidden="true" />
            <span>Cancel Placement</span>
          </button>
        </div>
      ) : (
        /* Geofence Browser & Monitoring */
        <div className="live-fleet-geofence-browser">
          <div className="live-fleet-geofence-toolbar">
            <span className="live-fleet-geofence-count-badge">
              <Layers size={14} aria-hidden="true" />
              <strong>Saved Geofences</strong>
              <small>{geofences.length}</small>
            </span>

            <button
              className="btn btn-outline-secondary live-fleet-new-geofence-btn"
              type="button"
              onClick={onPlaceNew}
              aria-label="+ New Geofence"
            >
              <Plus size={14} aria-hidden="true" />
              <span>New Geofence</span>
            </button>
          </div>

          {loadState === "loading" ? (
            <LoadingIndicator
              size="sm"
              variant="card"
              message="Loading geofences…"
            />
          ) : loadState === "error" ? (
            <p role="alert">Unable to load geofences.</p>
          ) : geofences.length === 0 ? (
            <div className="live-fleet-geofence-empty">
              <div className="live-fleet-geofence-empty-graphic" aria-hidden="true">
                <Hexagon size={42} />
                <Shield className="live-fleet-geofence-empty-shield" size={20} />
              </div>
              <strong>No geofences yet</strong>
              <span>
                Create virtual boundaries to monitor arrivals, departures, and restricted area events in real-time.
              </span>

              {/* Onboarding Value Cards */}
              <div className="live-fleet-empty-benefits">
                <div className="live-fleet-benefit-chip">
                  <Check size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Automated In/Out Logs</span>
                </div>
                <div className="live-fleet-benefit-chip">
                  <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Restricted Zone Alerts</span>
                </div>
                <div className="live-fleet-benefit-chip">
                  <MapPinned size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Depot &amp; Client Tracking</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-outline-secondary live-fleet-empty-create-btn"
                onClick={onPlaceNew}
              >
                <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Create Geofence</span>
              </button>
            </div>
          ) : (
            <div className="live-fleet-geofence-list">
              {geofences.map((item) => (
                <button
                  type="button"
                  className={
                    selectedId === item.id ? "selected" : ""
                  }
                  aria-pressed={selectedId === item.id}
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                >
                  <span
                    className="live-fleet-geofence-shape-badge"
                    style={{ borderColor: item.color, color: item.color }}
                  >
                    {item.shape_type === "CIRCLE" ? (
                      <Circle size={15} aria-hidden="true" />
                    ) : (
                      <Hexagon size={15} aria-hidden="true" />
                    )}
                  </span>

                  <span>
                    <strong>{item.name}</strong>

                    <small>
                      <span className="live-fleet-geofence-cat-chip">
                        {words(item.category)}
                      </span>
                      {" · "}
                      {item.shape_type === "CIRCLE"
                        ? `${item.radius_meters} m radius`
                        : `${item.vertices.length} points`}
                    </small>
                  </span>

                  <b
                    title="Vehicles currently inside"
                    className="live-fleet-geofence-asset-count"
                  >
                    <Car size={12} aria-hidden="true" />
                    <span>{item.current_vehicle_count}</span>
                  </b>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <section
              key={selected.id}
              className="live-fleet-geofence-detail"
              aria-label={`${selected.name} geofence details`}
            >
              <div className="live-fleet-geofence-section-heading">
                <span>Selected Geofence</span>
              </div>
              <header>
                <span>
                  <small>{words(selected.category)}</small>
                  <strong>{selected.name}</strong>
                  <em>
                    {selected.shape_type === "CIRCLE"
                      ? `${selected.radius_meters} m radius · Circle`
                      : `${selected.vertices.length} boundary points · Custom polygon`}
                  </em>
                </span>

                <button
                  className="btn btn-outline-secondary live-fleet-btn-with-icon"
                  type="button"
                  onClick={onEdit}
                >
                  <Pencil size={13} aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </header>

              {selected.description && (
                <p className="live-fleet-geofence-description">{selected.description}</p>
              )}

              <GeofenceMonitoring
                key={selected.id}
                geofence={selected}
                vehicles={vehicles}
                onViewActivity={onViewActivity}
              />
            </section>
          )}
        </div>
      )}
    </aside>
  );
}
