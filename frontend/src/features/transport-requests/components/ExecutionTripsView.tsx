/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import {
  Car,
  ClipboardList,
  Clock,
  Info,
  MapPin,
  Search,
  Tag,
  Truck,
  User,
} from "lucide-react";
import LoadingIndicator from "../../../components/common/LoadingIndicator";
import {
  getOperationalAssignments,
  type OperationalAssignmentPage,
} from "../../../services/dispatch";
import {
  getFleetActiveAssignmentRoute,
  getFleetLiveVehicles,
  type FleetActiveRoute,
  type FleetLiveVehicle,
} from "../../live-fleet/api";
import { humanize as label } from "../../../utils/text";
import type { Summary, TransportRoute } from "../types";
import RequestDetailsDrawer from "./RequestDetailsDrawer";
import RequestMap from "./RequestMap";
import SelectedRequestOverview from "./SelectedRequestOverview";
import WorkflowKpiStrip from "./WorkflowKpiStrip";

type Props = { scope: "active" | "completed"; summary: Summary | null };

export default function ExecutionTripsView({ scope, summary }: Props) {
  const [pageNumber, setPageNumber] = useState(1);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<OperationalAssignmentPage | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [route, setRoute] = useState<TransportRoute | null>(null);
  const [plannedRoute, setPlannedRoute] = useState<TransportRoute | null>(null);
  const [activeRoute, setActiveRoute] = useState<FleetActiveRoute | null>(null);
  const [routeState, setRouteState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [drawerRequestId, setDrawerRequestId] = useState<string | null>(null);
  const [fleetVehicles, setFleetVehicles] = useState<FleetLiveVehicle[]>([]);
  const [queueMenuId, setQueueMenuId] = useState<number | null>(null);
  const [tripInfoVisible, setTripInfoVisible] = useState(true);

  useEffect(() => {
    setPageNumber(1);
    setSelectedId(null);
  }, [scope, search]);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    void getOperationalAssignments(scope, pageNumber, search, controller.signal)
      .then((result) => {
        setPage(result);
        setSelectedId((current) =>
          result.results.some((item) => item.id === current)
            ? current
            : (result.results[0]?.id ?? null),
        );
        setState("ready");
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setState("error");
      });
    return () => controller.abort();
  }, [pageNumber, scope, search]);

  useEffect(() => {
    if (scope !== "active") {
      setFleetVehicles([]);
      return;
    }
    const controller = new AbortController();
    void getFleetLiveVehicles(controller.signal)
      .then((response) =>
        setFleetVehicles(
          Array.isArray(response.vehicles) ? response.vehicles : [],
        ),
      )
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setFleetVehicles([]);
      });
    return () => controller.abort();
  }, [scope]);

  const selected = useMemo(
    () => page?.results.find((item) => item.id === selectedId) ?? null,
    [page, selectedId],
  );

  useEffect(() => {
    if (!selected) {
      setRoute(null);
      setPlannedRoute(null);
      setActiveRoute(null);
      setRouteState("idle");
      return;
    }
    if (scope === "completed") {
      setRoute(null);
      setPlannedRoute(null);
      setActiveRoute(null);
      setRouteState("idle");
      return;
    }
    const controller = new AbortController();
    setRoute(null);
    setPlannedRoute(null);
    setActiveRoute(null);
    setRouteState("loading");
    void getFleetActiveAssignmentRoute(selected.id, controller.signal)
      .then(({ route: result }) => {
        setActiveRoute(result);
        setRoute(
          result.route
            ? { request_id: selected.transport_request_id, ...result.route }
            : null,
        );
        setPlannedRoute(
          result.planned_route
            ? {
                request_id: selected.transport_request_id,
                ...result.planned_route,
              }
            : null,
        );
        setRouteState(
          result.route || result.planned_route
            ? "ready"
            : result.route_status === "NOT_ACTIVE"
              ? "idle"
              : "error",
        );
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setRouteState("error");
      });
    return () => controller.abort();
  }, [scope, selected]);

  const totalPages = Math.max(1, Math.ceil((page?.count ?? 0) / 15));
  const title = scope === "active" ? "active trips" : "completed trips";
  const liveVehicle = selected
    ? (fleetVehicles.find(
        (vehicle) =>
          vehicle.device_id === selected.vehicle.device_id &&
          vehicle.telemetry?.telemetry_source === "real",
      ) ?? null)
    : null;

  return (
    <div className={`execution-workspace execution-workspace--${scope}`}>
      {state === "loading" && !page && (
        <LoadingIndicator variant="card" message={`Loading ${title}…`} />
      )}
      {state === "error" && (
        <div className="state-card card" role="alert">
          Unable to load {title}.
        </div>
      )}
      {page && (
        <div
          className={`request-workspace request-workspace--fixed${drawerRequestId ? " request-workspace--drawer-open" : ""}`}
        >
          <div
            className="request-picker request-picker--scroll"
            aria-label={`${scope === "active" ? "Active" : "Completed"} trip queue`}
          >
            <div className="panel-title">
              <span className="panel-title-text">
                <ClipboardList
                  className="panel-title-icon"
                  aria-hidden="true"
                />
                <strong>
                  {scope === "active"
                    ? "Active trip queue"
                    : "Completed trip queue"}
                </strong>
              </span>
              <div className="queue-header-controls d-flex align-items-center gap-2">
                <span className="queue-count">
                  {page.count} matching {title}
                </span>
              </div>
            </div>
            <div className="filter-search-group">
              <label
                className="visually-hidden"
                htmlFor={`${scope}-trip-search`}
              >
                Search {title}
              </label>
              <Search className="search-icon" aria-hidden="true" />
              <input
                className="form-control"
                id={`${scope}-trip-search`}
                type="search"
                value={search}
                placeholder={`Search ${title}`}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="request-list-scroll">
              {page.results.length === 0 ? (
                <div className="request-picker-empty">
                  <span>No {title} found.</span>
                </div>
              ) : (
                page.results.map((assignment) => {
                  const request = assignment.transport_request;
                  const isSelected = assignment.id === selectedId;
                  return (
                    <div
                      key={assignment.id}
                      className={`request-queue-row${isSelected ? " selected" : ""}`}
                    >
                      <button
                        type="button"
                        className={`request-queue-select${isSelected ? " selected" : ""}`}
                        onClick={() => setSelectedId(assignment.id)}
                      >
                        <span className="rq-line rq-line--head">
                          <strong id={`trip-reference-${assignment.id}`}>
                            {request.request_number}
                          </strong>
                          <span className="rq-type">
                            <Tag aria-hidden="true" />
                            {label(request.request_type)}
                          </span>
                        </span>
                        <span className="rq-status">
                          <span
                            className={`rq-exec-status rq-exec-status--${scope}`}
                          >
                            <i aria-hidden="true" />
                            {assignment.execution_status_label}
                          </span>
                        </span>
                        <span className="rq-details">
                          <span className="rq-details-inner">
                            <span className="rq-route">
                              <MapPin aria-hidden="true" />
                              <span>
                                {request.pickup_name} →{" "}
                                {request.destination_name}
                              </span>
                            </span>
                            <span className="rq-line rq-line--meta">
                              <span>
                                <User aria-hidden="true" />
                                {assignment.driver.full_name} ·{" "}
                                {assignment.vehicle.display_name}
                              </span>
                              <time>
                                <Clock aria-hidden="true" />
                                {scope === "completed" &&
                                assignment.completed_at
                                  ? `Completed ${new Date(assignment.completed_at).toLocaleString()}`
                                  : new Date(
                                      request.scheduled_pickup_at,
                                    ).toLocaleString()}
                              </time>
                            </span>
                          </span>
                        </span>
                      </button>
                      <div className="request-queue-actions">
                        <button
                          type="button"
                          className="btn btn-outline-secondary request-queue-menu-toggle"
                          aria-label="More options"
                          aria-describedby={`trip-reference-${assignment.id}`}
                          aria-haspopup="menu"
                          aria-expanded={queueMenuId === assignment.id}
                          onClick={() =>
                            setQueueMenuId((current) =>
                              current === assignment.id ? null : assignment.id,
                            )
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Escape") setQueueMenuId(null);
                          }}
                        >
                          ⋮
                        </button>
                        {queueMenuId === assignment.id && (
                          <div
                            className="request-queue-menu dropdown-menu show"
                            role="menu"
                          >
                            <button
                              type="button"
                              className="btn btn-outline-secondary dropdown-item"
                              role="menuitem"
                              onClick={() => {
                                setQueueMenuId(null);
                                setSelectedId(assignment.id);
                                setDrawerRequestId(
                                  assignment.transport_request_id,
                                );
                              }}
                            >
                              View details
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {page.count > 0 && (
              <nav
                className="request-pagination"
                aria-label={`${scope === "active" ? "Active" : "Completed"} trip pages`}
              >
                <span>
                  Showing {(pageNumber - 1) * 15 + 1}–
                  {Math.min(pageNumber * 15, page.count)} of {page.count}
                </span>
                <div>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={!page.previous}
                    onClick={() =>
                      setPageNumber((value) => Math.max(1, value - 1))
                    }
                  >
                    Previous
                  </button>
                  <span>
                    Page {pageNumber} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={!page.next}
                    onClick={() => setPageNumber((value) => value + 1)}
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}
          </div>
          <div className="request-right-workspace" aria-label="Trip workspace">
            <WorkflowKpiStrip summary={summary} />
            <div className="map-side" aria-label="Trip map">
              <RequestMap
                request={selected?.transport_request ?? null}
                route={route}
                plannedRoute={plannedRoute}
                routeState={routeState}
                allowMapLock={true}
                fleetLocations={
                  liveVehicle?.telemetry
                    ? [
                        {
                          deviceId: liveVehicle.device_id,
                          latitude: liveVehicle.telemetry.latitude,
                          longitude: liveVehicle.telemetry.longitude,
                          label: liveVehicle.display_name,
                          telemetryState: liveVehicle.telemetry_state,
                          positionSource: liveVehicle.telemetry.position_source,
                          selected: true,
                        },
                      ]
                    : undefined
                }
                focusedVehicleId={liveVehicle?.device_id}
              />
              {selected && !tripInfoVisible && (
                <button
                  type="button"
                  className="selected-summary-restore btn btn-sm"
                  onClick={() => setTripInfoVisible(true)}
                >
                  <Info aria-hidden="true" />
                  Trip info
                </button>
              )}
              {selected && tripInfoVisible && (
                <article className="trip-summary" aria-label="Trip assignment">
                  <button
                    type="button"
                    className="trip-summary-close"
                    aria-label="Close trip information"
                    onClick={() => setTripInfoVisible(false)}
                  >
                    ×
                  </button>
                  <header>
                    <span className="trip-summary-icon">
                      <Truck aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{selected.execution_status_label}</strong>
                      <small>Trip assignment</small>
                    </div>
                  </header>
                  <dl>
                    <div>
                      <dt>
                        <User aria-hidden="true" />
                        Driver
                      </dt>
                      <dd>{selected.driver.full_name}</dd>
                    </div>
                    <div>
                      <dt>
                        <Car aria-hidden="true" />
                        Vehicle
                      </dt>
                      <dd>{selected.vehicle.display_name}</dd>
                    </div>
                    <div>
                      <dt>
                        <MapPin aria-hidden="true" />
                        {activeRoute?.vehicle_position
                          ? `${activeRoute.position_state === "STALE" ? "Last-known" : "Current"} position`
                          : "Live position"}
                      </dt>
                      <dd>
                        {activeRoute?.vehicle_position ? (
                          <>
                            <span>
                              {activeRoute.vehicle_position.latitude.toFixed(5)}
                              ,{" "}
                              {activeRoute.vehicle_position.longitude.toFixed(
                                5,
                              )}
                            </span>
                            <small>
                              {new Date(
                                activeRoute.vehicle_position.recorded_at,
                              ).toLocaleString()}
                            </small>
                          </>
                        ) : (
                          <span className="trip-summary-muted">
                            Unavailable
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </article>
              )}
            </div>
            <SelectedRequestOverview
              request={selected?.transport_request ?? null}
              route={route}
              routeState={routeState}
              onViewDetails={() =>
                selected && setDrawerRequestId(selected.transport_request_id)
              }
            />
            {drawerRequestId && (
              <RequestDetailsDrawer
                requestId={drawerRequestId}
                mode="readOnly"
                route={route}
                onClose={() => setDrawerRequestId(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
