import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  Ban,
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Car,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Cpu,
  Eye,
  FileText,
  Flag,
  History,
  Hourglass,
  Inbox,
  Info,
  Lightbulb,
  ListOrdered,
  MapPin,
  MapPinOff,
  Navigation,
  Plane,
  RefreshCw,
  Route,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Timer,
  Truck,
  User,
  UserCheck,
  UserX,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  StatusBadge,
  dispatchStatusTone,
} from "../../components/common/StatusBadge";
import CandidateTable, { ExclusionsPanel, FuelAdvisory } from "./CandidateTable";
import GisPreview from "./GisPreview";
import SmartConsolidation from "./SmartConsolidation";
import { DrawerBackdrop, ResourcePair, SectionTitle, Stat } from "./DrawerParts";
import type {
  TransportRequestListItem,
  TransportRoute,
} from "../transport-requests/types";
import {
  analyzeConsolidation,
  confirmConsolidation,
  confirmDispatchAssignment,
  getRecommendationRoute,
  getDispatchBoard,
  prepareConsolidation,
  runDispatchOptimization,
  type DispatchAssignment,
  type DispatchBoardData,
  type ConsolidationResponse,
  type DispatchPlan,
  type Recommendation,
  type RecommendationResponse,
} from "../../services/dispatch";
import { humanize as label } from "../../utils/text";

const duration = (seconds: number | null) =>
  seconds === null ? "Unavailable" : `${Math.ceil(seconds / 60)} min`;
const distance = (meters: number | null) =>
  meters === null
    ? "Unavailable"
    : meters >= 1000
      ? `${(meters / 1000).toFixed(1)} km`
      : `${meters} m`;
const dateTime = (value: string) => new Date(value).toLocaleString();
const CONFIRMED_ASSIGNMENTS_PAGE_SIZE = 15;
const codingLabels = {
  CLEAR: "Clear", RESTRICTED: "Number Coding", EXEMPT: "Verified Exempt",
  SUSPENDED: "Coding Suspended", UNKNOWN: "Needs Verification",
} as const;

function Metric({
  name,
  value,
  detail,
}: {
  name: string;
  value: string;
  detail?: string;
}) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        {value}
        {detail && <small>{detail}</small>}
      </dd>
    </div>
  );
}

export default function DispatchBoardPage() {
  const [boardView, setBoardView] = useState<"queue" | "confirmed">("queue");
  const [queueSearch, setQueueSearch] = useState("");
  const [data, setData] = useState<DispatchBoardData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [selectedId, setSelectedId] = useState("");
  const [optimization, setOptimization] =
    useState<RecommendationResponse | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [error, setError] = useState("");
  const [manual, setManual] = useState(false);
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<
    "recommendation" | "candidates" | "exclusions" | "assignment"
  >("recommendation");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [confirmationToken, setConfirmationToken] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    number | null
  >(null);
  const [confirmedPage, setConfirmedPage] = useState(1);
  const [route, setRoute] = useState<TransportRoute | null>(null);
  const [plannedRoute, setPlannedRoute] = useState<TransportRoute | null>(null);
  const [recommendedVehiclePosition, setRecommendedVehiclePosition] = useState<{
    latitude: number;
    longitude: number;
    positionStatus: "CURRENT" | "STALE";
  } | null>(null);
  const [routeState, setRouteState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [consolidation, setConsolidation] =
    useState<ConsolidationResponse | null>(null);
  const [consolidationPlan, setConsolidationPlan] =
    useState<DispatchPlan | null>(null);
  const [analyzingConsolidation, setAnalyzingConsolidation] = useState(false);
  const optimizationSequence = useRef(0);
  const consolidationSequence = useRef(0);
  const confirmTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmCloseRef = useRef<HTMLButtonElement>(null);
  const attemptedAutomatic = useRef(new Set<string>());
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const returnFocusId = useRef<string | null>(null);
  const previousSelectedId = useRef("");
  const accept = useCallback((result: DispatchBoardData) => {
    const assignedIds = new Set(
      result.assignments.map((item) => item.transport_request_id),
    );
    const requests = result.requests.filter(
      (item) =>
        item.status === "READY_FOR_DISPATCH" && !assignedIds.has(item.id),
    );
    setData({ ...result, requests });
    setSelectedId((current) =>
      requests.some((item) => item.id === current) ? current : "",
    );
    setSelectedAssignmentId((current) =>
      result.assignments.some((item) => item.id === current) ? current : null,
    );
    setState("ready");
  }, []);
  const reload = async () => {
    setState("loading");
    try {
      accept(await getDispatchBoard());
    } catch {
      setState("error");
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    getDispatchBoard(controller.signal)
      .then(accept)
      .catch((cause) => {
        if (!(cause instanceof DOMException && cause.name === "AbortError"))
          setState("error");
      });
    return () => controller.abort();
  }, [accept]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      void getDispatchBoard()
        .then(accept)
        .catch(() => undefined);
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [accept]);
  const selected = useMemo(
    () => data?.requests.find((item) => item.id === selectedId) ?? null,
    [data, selectedId],
  );
  const assignment = useMemo(
    () =>
      data?.assignments.find(
        (item) => item.transport_request_id === selectedId,
      ),
    [data, selectedId],
  );
  const selectedConfirmedAssignment = useMemo(
    () => data?.assignments.find((item) => item.id === selectedAssignmentId),
    [data, selectedAssignmentId],
  );
  const confirmedPageCount = Math.max(
    1,
    Math.ceil(
      (data?.assignments.length ?? 0) / CONFIRMED_ASSIGNMENTS_PAGE_SIZE,
    ),
  );
  const confirmedAssignments = useMemo(() => {
    const start = (confirmedPage - 1) * CONFIRMED_ASSIGNMENTS_PAGE_SIZE;
    return (
      data?.assignments.slice(start, start + CONFIRMED_ASSIGNMENTS_PAGE_SIZE) ??
      []
    );
  }, [confirmedPage, data]);
  useEffect(() => {
    setConfirmedPage((current) => Math.min(current, confirmedPageCount));
  }, [confirmedPageCount]);
  const recommendation = useMemo(() => {
    const item = optimization?.recommendations.find(
      (item) => item.transport_request_id === selectedId,
    );
    const fingerprint = data?.recommendation_fingerprints?.[selectedId];
    return item && item.planning_fingerprint === fingerprint ? item : undefined;
  }, [data, optimization, selectedId]);
  useEffect(() => {
    if (!confirmationOpen) return;
    confirmCloseRef.current?.focus();
    const trigger = confirmTriggerRef.current;
    return () => {
      if (trigger?.isConnected) trigger.focus();
    };
  }, [confirmationOpen]);
  useEffect(() => {
    if (!confirmationOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) setConfirmationOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [busy, confirmationOpen]);
  const attention = useMemo(
    () =>
      optimization?.unassigned.find(
        (item) => item.transport_request_id === selectedId,
      ),
    [optimization, selectedId],
  );
  const comparisons = useMemo(
    () => optimization?.candidate_comparison?.[selectedId] ?? [],
    [optimization, selectedId],
  );
  const exclusions = useMemo(
    () => optimization?.excluded_candidates?.[selectedId] ?? [],
    [optimization, selectedId],
  );
  useEffect(() => setWorkspaceTab("recommendation"), [selectedId]);
  const optimizeRequest = useCallback(
    async (requestId: string, signal?: AbortSignal, silent = false) => {
      const sequence = ++optimizationSequence.current;
      setOptimizing(true);
      setOptimization(null);
      setError("");
      try {
        const result = await runDispatchOptimization(requestId, signal);
        if (sequence === optimizationSequence.current && !signal?.aborted)
          setOptimization(result);
      } catch (cause) {
        if (
          sequence === optimizationSequence.current &&
          !(cause instanceof DOMException && cause.name === "AbortError") &&
          !silent
        )
          setError("Unable to compute recommendation.");
      } finally {
        if (sequence === optimizationSequence.current && !signal?.aborted)
          setOptimizing(false);
      }
    },
    [],
  );
  useEffect(() => {
    const fingerprint = selected
      ? data?.recommendation_fingerprints?.[selected.id]
      : undefined;
    if (
      !selected ||
      selected.status !== "READY_FOR_DISPATCH" ||
      assignment ||
      !fingerprint
    )
      return;
    const attemptKey = `${selected.id}:${fingerprint}`;
    if (attemptedAutomatic.current.has(attemptKey)) return;
    attemptedAutomatic.current.add(attemptKey);
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void optimizeRequest(selected.id, controller.signal, true),
      0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [assignment, data, selected, optimizeRequest]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (!selected || !recommendation) {
        setRoute(null);
        setPlannedRoute(null);
        setRecommendedVehiclePosition(null);
        setRouteState("idle");
        return;
      }
      setRouteState("loading");
      getRecommendationRoute(recommendation, controller.signal)
        .then(({ route: value }) => {
          setRoute(value.route ? { request_id: selected.id, ...value.route } : null);
          setPlannedRoute(value.planned_route ? { request_id: selected.id, ...value.planned_route } : null);
          setRecommendedVehiclePosition(
            value.vehicle_position && value.position_state !== "UNAVAILABLE"
              ? {
                  latitude: value.vehicle_position.latitude,
                  longitude: value.vehicle_position.longitude,
                  positionStatus: value.position_state,
                }
              : null,
          );
          setRouteState(value.route && value.planned_route ? "ready" : "error");
        })
        .catch((cause) => {
          if (!(cause instanceof DOMException && cause.name === "AbortError")) {
            setRoute(null);
            setPlannedRoute(null);
            setRecommendedVehiclePosition(null);
            setRouteState("error");
          }
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [recommendation, selected]);
  const analyze = useCallback(
    async (requestId: string, signal?: AbortSignal) => {
      const sequence = ++consolidationSequence.current;
      setAnalyzingConsolidation(true);
      setConsolidation(null);
      try {
        const result = await analyzeConsolidation(requestId, signal);
        if (sequence === consolidationSequence.current && !signal?.aborted)
          setConsolidation(result);
      } catch (cause) {
        if (
          sequence === consolidationSequence.current &&
          !(cause instanceof DOMException && cause.name === "AbortError")
        )
          setConsolidation(null);
      } finally {
        if (sequence === consolidationSequence.current && !signal?.aborted)
          setAnalyzingConsolidation(false);
      }
    },
    [],
  );
  useEffect(() => {
    if (
      !selected ||
      selected.request_category !== "DELIVERY_LOGISTICS" ||
      !recommendation ||
      assignment
    )
      return;
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void analyze(selected.id, controller.signal),
      0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [analyze, assignment, recommendation, selected]);
  const queueQuery = queueSearch.trim().toLowerCase();
  const visibleRequests = (data?.requests ?? []).filter(
    (item) =>
      !queueQuery ||
      [
        item.request_number,
        item.pickup_name,
        item.destination_name,
        label(item.request_type),
      ].some((value) => value?.toLowerCase().includes(queueQuery)),
  );
  const selectedIndex = selected
    ? visibleRequests.findIndex((item) => item.id === selected.id)
    : -1;
  const resetWorkspace = () => {
    optimizationSequence.current += 1;
    consolidationSequence.current += 1;
    attemptedAutomatic.current.clear();
    setOptimizing(false);
    setAnalyzingConsolidation(false);
    setOptimization(null);
    setConsolidation(null);
    setConsolidationPlan(null);
    setSelectedAssignmentId(null);
    setConfirmationOpen(false);
    setManual(false);
    setError("");
  };
  const selectRequest = (id: string) => {
    if (id === selectedId) return;
    resetWorkspace();
    setSelectedId(id);
  };
  const closeDrawer = () => {
    returnFocusId.current = selectedId || null;
    resetWorkspace();
    setSelectedId("");
  };
  const closeConfirmedDrawer = () => setSelectedAssignmentId(null);
  const confirmedIndex = data
    ? data.assignments.findIndex((item) => item.id === selectedAssignmentId)
    : -1;
  const stepConfirmed = (direction: -1 | 1) => {
    const next = data?.assignments[confirmedIndex + direction];
    if (!next) return;
    setSelectedAssignmentId(next.id);
    setConfirmedPage(
      Math.floor(
        (confirmedIndex + direction) / CONFIRMED_ASSIGNMENTS_PAGE_SIZE,
      ) + 1,
    );
  };
  const switchView = (view: "queue" | "confirmed") => {
    if (view === boardView) return;
    resetWorkspace();
    setSelectedId("");
    setBoardView(view);
  };
  const stepRequest = (direction: -1 | 1) => {
    const next = visibleRequests[selectedIndex + direction];
    if (next) selectRequest(next.id);
  };
  const drawerOpen = boardView === "queue" ? Boolean(selected) : Boolean(selectedConfirmedAssignment);
  useEffect(() => {
    if (!drawerOpen || confirmationOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busy) return;
      if (boardView === "queue") closeDrawer();
      else closeConfirmedDrawer();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardView, busy, confirmationOpen, drawerOpen, selectedId]);
  useEffect(() => {
    if (selectedAssignmentId !== null) drawerCloseRef.current?.focus();
  }, [selectedAssignmentId]);
  useEffect(() => {
    const previous = previousSelectedId.current;
    previousSelectedId.current = selectedId;
    if (selectedId) {
      if (!previous) drawerCloseRef.current?.focus();
      return;
    }
    const id = returnFocusId.current;
    returnFocusId.current = null;
    if (!id) return;
    document
      .querySelector<HTMLElement>(`[data-request-id="${CSS.escape(id)}"]`)
      ?.focus();
  }, [selectedId]);
  const optimize = () => {
    if (selected && !assignment && selected.status === "READY_FOR_DISPATCH")
      void optimizeRequest(selected.id);
  };
  const confirm = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      let saved: DispatchAssignment;
      if (manual) {
        saved = await confirmDispatchAssignment({
          transport_request_id: selected.id,
          vehicle_id: Number(vehicleId),
          driver_id: Number(driverId),
          selection_mode: "MANUAL",
          override_reason: reason,
        });
      } else if (recommendation) {
        saved = await confirmDispatchAssignment({
          transport_request_id: selected.id,
          vehicle_id: recommendation.recommended_vehicle.id,
          driver_id: recommendation.recommended_driver.id,
          selection_mode: "OPTIMIZED",
          recommendation_token: recommendation.recommendation_token,
        });
      } else {
        return;
      }
      optimizationSequence.current += 1;
      setOptimizing(false);
      setOptimization(null);
      setSelectedAssignmentId(null);
      setData((current) =>
        current
          ? {
              ...current,
              requests: current.requests.filter(
                (item) => item.id !== saved.transport_request_id,
              ),
              assignments: [
                saved,
                ...current.assignments.filter(
                  (item) =>
                    item.transport_request_id !== saved.transport_request_id,
                ),
              ],
            }
          : current,
      );
      setSelectedId("");
      setManual(false);
      setConfirmationOpen(false);
      await reload();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to confirm assignment.",
      );
    } finally {
      setBusy(false);
    }
  };
  const acceptConsolidation = async () => {
    const suggestion = consolidation?.recommendation;
    if (!suggestion) return;
    setBusy(true);
    setError("");
    try {
      setConsolidationPlan(
        await confirmConsolidation(suggestion.recommendation_token),
      );
      setConsolidation(null);
      await reload();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to confirm consolidation.",
      );
    } finally {
      setBusy(false);
    }
  };
  const preparePlan = async () => {
    if (!consolidationPlan) return;
    setBusy(true);
    setError("");
    try {
      setConsolidationPlan(await prepareConsolidation(consolidationPlan.id));
      await reload();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to prepare consolidation.",
      );
    } finally {
      setBusy(false);
    }
  };
  const cards: [string, string, number, LucideIcon][] = data
    ? [
        ["UNASSIGNED", "Ready / Unassigned", data.summary.awaiting_assignment, Inbox],
        ["ELIGIBLE", "Optimizer Eligible", data.summary.optimizer_eligible, Sparkles],
        ["ATTENTION", "Needs Attention", data.summary.needs_attention, AlertTriangle],
        ["CONFIRMED", "Confirmed", data.summary.confirmed_assignments, BadgeCheck],
        ["NO_DRIVER", "No Eligible Driver", data.summary.no_eligible_driver, UserX],
        ["NO_GIS", "No GIS Vehicle", data.summary.no_gis_vehicle, MapPinOff],
        ["CONFLICT", "Schedule Conflict", data.summary.schedule_conflict, CalendarX],
      ]
    : [];
  return (
    <section className="dispatch-page">
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Truck />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Operations / Dispatch Board</p>
              <h1 className="page-banner__title">Dispatch Board</h1>
            </div>
          </header>
        </div>
        {data && (
          <div className="request-toolbar request-toolbar--tabs">
            <div
              className="nav nav-pills transport-tabs"
              role="tablist"
              aria-label="Dispatch Board views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={boardView === "queue"}
                className={`nav-link${boardView === "queue" ? " active" : ""}`}
                onClick={() => switchView("queue")}
              >
                <ListOrdered className="tab-icon" aria-hidden="true" />
                Dispatch Queue
                <b className="tab-pill">{data.summary.awaiting_assignment}</b>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={boardView === "confirmed"}
                className={`nav-link${boardView === "confirmed" ? " active" : ""}`}
                onClick={() => switchView("confirmed")}
              >
                <CheckCheck className="tab-icon" aria-hidden="true" />
                Confirmed Assignments
                <b className="tab-pill">{data.summary.confirmed_assignments}</b>
              </button>
            </div>
          </div>
        )}
      </div>
      {data && boardView === "queue" && (
        <div className="dispatch-kpis" aria-label="Dispatch attention summary">
          {cards.map(([key, name, value, Icon]) => (
            <article
              key={key}
              data-kpi={key}
              data-testid={`dispatch-kpi-${key.toLowerCase()}`}
            >
              <span className="dispatch-kpi__icon" aria-hidden="true">
                <Icon />
              </span>
              <div className="dispatch-kpi__body">
                <strong>{value}</strong>
                <span>{name}</span>
              </div>
            </article>
          ))}
        </div>
      )}
      {state === "loading" && (
        <LoadingIndicator variant="card" message="Loading dispatch board…" />
      )}
      {state === "error" && <p role="alert">Unable to load Dispatch Board.</p>}
      {state === "ready" && data && boardView === "queue" && (
        <div className="dispatch-workspace">
          <section className="dispatch-queue" aria-label="Dispatch Request Queue">
            <header>
              <span className="dispatch-title">
                <ClipboardList
                  className="dispatch-title-icon"
                  aria-hidden="true"
                />
                <strong>Dispatch Request Queue</strong>
              </span>
              <div className="dispatch-queue-tools">
                <span className="dispatch-queue-count">
                  {visibleRequests.length} request
                  {visibleRequests.length === 1 ? "" : "s"}
                </span>
                <div className="dispatch-search">
                  <label
                    className="visually-hidden"
                    htmlFor="dispatch-request-search"
                  >
                    Search dispatch requests
                  </label>
                  <Search className="dispatch-search-icon" aria-hidden="true" />
                  <input
                    id="dispatch-request-search"
                    className="form-control"
                    placeholder="Search requests"
                    value={queueSearch}
                    onChange={(event) => setQueueSearch(event.target.value)}
                  />
                </div>
              </div>
            </header>
            <div
              className="dispatch-queue-list"
              data-testid="dispatch-request-scroll"
              role="region"
              aria-label="Dispatch requests"
              tabIndex={0}
            >
              {visibleRequests.length === 0 ? (
                <p className="dispatch-empty">
                  {queueQuery
                    ? "No requests match your search."
                    : "No requests in this operational bucket."}
                </p>
              ) : (
                <table className="dispatch-table">
                  <thead>
                    <tr>
                      <th scope="col">Request</th>
                      <th scope="col">Status</th>
                      <th scope="col">Route</th>
                      <th scope="col">Pickup schedule</th>
                      <th scope="col">Load</th>
                      <th scope="col">Source</th>
                      <th scope="col">
                        <span className="visually-hidden">Review</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRequests.map((item) => (
                      <RequestRow
                        key={item.id}
                        item={item}
                        selected={item.id === selectedId}
                        assigned={data.assignments.some(
                          (entry) => entry.transport_request_id === item.id,
                        )}
                        executionStatus={
                          data.assignments.find(
                            (entry) => entry.transport_request_id === item.id,
                          )?.execution_status
                        }
                        attention={
                          optimization?.unassigned.find(
                            (entry) => entry.transport_request_id === item.id,
                          )?.reason
                        }
                        onClick={() => selectRequest(item.id)}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
          {selected && (
            <>
              <DrawerBackdrop onClick={() => !busy && closeDrawer()} />
            <aside
              className="dispatch-drawer"
              role="dialog"
              aria-modal="false"
              aria-labelledby="dispatch-drawer-title"
            >
              <header className="dispatch-drawer__header">
                <div className="dispatch-title">
                  <span className="dispatch-title-icon" aria-hidden="true">
                    <Sparkles />
                  </span>
                  <div className="dispatch-title-text">
                    <strong id="dispatch-drawer-title">
                      {selected.request_number}
                    </strong>
                    <small>Recommendation Workspace</small>
                    <span className="dx-chips">
                      <span className="dx-chip">
                        <Tag aria-hidden="true" />
                        {label(selected.request_type)}
                      </span>
                      <span className="dx-chip">
                        <Cpu aria-hidden="true" />
                        Google OR-Tools
                      </span>
                      <span className="dx-chip">
                        <Navigation aria-hidden="true" />
                        TomTom
                      </span>
                    </span>
                  </div>
                </div>
                <div className="dispatch-drawer__nav">
                  {selectedIndex >= 0 && (
                    <span className="dispatch-drawer__pos">
                      {selectedIndex + 1} of {visibleRequests.length}
                    </span>
                  )}
                  <button
                    type="button"
                    className="dispatch-icon-btn"
                    aria-label="Previous request"
                    title="Previous request"
                    onClick={() => stepRequest(-1)}
                    disabled={selectedIndex <= 0 || busy}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="dispatch-icon-btn"
                    aria-label="Next request"
                    title="Next request"
                    onClick={() => stepRequest(1)}
                    disabled={
                      selectedIndex < 0 ||
                      selectedIndex >= visibleRequests.length - 1 ||
                      busy
                    }
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    ref={drawerCloseRef}
                    type="button"
                    className="dispatch-icon-btn dispatch-icon-btn--close"
                    aria-label="Close request drawer"
                    title="Close (Esc)"
                    onClick={closeDrawer}
                    disabled={busy}
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
              </header>
              <div className="dispatch-detail-body">
                <div className="dispatch-drawer__toolbar">
                  <nav
                    className="nav nav-tabs dispatch-workspace-tabs"
                    aria-label="Request drawer views"
                  >
                    {(
                      [
                        ["recommendation", "Recommendation", Sparkles, null],
                        ["candidates", "Candidates", Users, comparisons.length],
                        ["exclusions", "Exclusions", Ban, exclusions.length],
                        ["assignment", "Assignment Review", ClipboardCheck, null],
                      ] as const
                    ).map(([tab, text, TabIcon, count]) => (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === tab}
                        className={`nav-link${workspaceTab === tab ? " active" : ""}`}
                        key={tab}
                        onClick={() => setWorkspaceTab(tab)}
                      >
                        <TabIcon aria-hidden="true" />
                        {text}
                        {count !== null && (
                          <span className="dx-tab-count">{count}</span>
                        )}
                      </button>
                    ))}
                  </nav>
                  <button
                    type="button"
                    className="btn btn-outline-secondary dispatch-recompute"
                    onClick={optimize}
                    disabled={
                      optimizing ||
                      selected.status !== "READY_FOR_DISPATCH" ||
                      Boolean(assignment)
                    }
                  >
                    <RefreshCw aria-hidden="true" />
                    {optimizing ? "Calculating…" : "Recompute"}
                  </button>
                </div>
                <div className="dispatch-center-scroll">
                  {error && !confirmationOpen && (
                    <p className="form-error dispatch-drawer__error" role="alert">
                      {error}
                    </p>
                  )}
                  {workspaceTab === "assignment" ? (
                    <div className="dispatch-review-pane">
                      {!selected ? (
                        <p className="dispatch-empty">Waiting for request selection.</p>
                      ) : assignment ? (
                        <>
                          <Confirmed assignment={assignment} />
                          <Audit events={data.assignment_audit?.[selected.id] ?? []} />
                        </>
                      ) : recommendation ? (
                        <>
                          <div className="dx-pending">
                            <div className="dx-pending__hero">
                              <span className="dx-avatar dx-avatar--amber" aria-hidden="true">
                                <Hourglass />
                              </span>
                              <div>
                                <h2>Proposed Assignment</h2>
                                <p>Pending dispatcher confirmation</p>
                              </div>
                              <StatusBadge
                                status="pending"
                                label="Pending confirmation"
                                tone="warning"
                              />
                            </div>
                            <ResourcePair
                              driver={recommendation.recommended_driver}
                              vehicle={recommendation.recommended_vehicle}
                            />
                            <dl className="dx-stats dx-stats--2">
                              <Stat
                                icon={FileText}
                                name="Request"
                                value={selected.request_number}
                                detail={`${selected.pickup_name} → ${selected.destination_name}`}
                              />
                              <Stat
                                icon={CalendarClock}
                                tone="amber"
                                name="Schedule"
                                value={dateTime(selected.scheduled_pickup_at)}
                              />
                            </dl>
                            <Schedule context={recommendation.schedule_context} />
                          </div>
                        </>
                      ) : (
                        <div className="dx-empty">
                          <span className="dx-empty__icon" aria-hidden="true">
                            <ClipboardList />
                          </span>
                          <strong>No assignment selected</strong>
                          <p>
                            Review a valid optimizer recommendation or manual override
                            before confirming the assignment.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {selected && (
                        <section
                          className="dx-card dx-request"
                          aria-label="Selected Request Context"
                        >
                          <ol className="dx-request__route">
                            <li>
                              <span className="dx-request__pin" aria-hidden="true">
                                <MapPin />
                              </span>
                              <div>
                                <small>Pickup</small>
                                <strong>{selected.pickup_name}</strong>
                              </div>
                            </li>
                            <li>
                              <span className="dx-request__pin dx-request__pin--end" aria-hidden="true">
                                <Flag />
                              </span>
                              <div>
                                <small>Destination</small>
                                <strong>{selected.destination_name}</strong>
                              </div>
                            </li>
                          </ol>
                          <div className="dx-request__meta">
                            <span>
                              <CalendarClock aria-hidden="true" />
                              {dateTime(selected.scheduled_pickup_at)}
                            </span>
                            <span>
                              <Tag aria-hidden="true" />
                              {label(selected.request_type)}
                            </span>
                          </div>
                        </section>
                      )}
                      {!selected ? (
                        <p className="dispatch-empty">Select a ready request.</p>
                      ) : optimizing ? (
                        <LoadingIndicator
                          variant="card"
                          message="Calculating recommendation…"
                        />
                      ) : recommendation && workspaceTab === "candidates" ? (
                        <CandidateTable
                          items={comparisons}
                          limited={optimization?.comparison_scope?.limited ?? false}
                        />
                      ) : recommendation && workspaceTab === "exclusions" ? (
                        <ExclusionsPanel items={exclusions} />
                      ) : recommendation ? (
                        <>
                          <div className="dx-status">
                            <span className="dx-status__ready">
                              <CheckCheck aria-hidden="true" />
                              Recommendation ready
                            </span>
                            {optimization?.generated_at && (
                              <span className="dx-status__time">
                                <Clock aria-hidden="true" />
                                Updated {dateTime(optimization.generated_at)}
                              </span>
                            )}
                          </div>
                          <section className="dx-hero" aria-label="Recommended assignment">
                            <div className="dx-hero__top">
                              <span className="dx-hero__badge">
                                <Sparkles aria-hidden="true" />
                                Best match
                              </span>
                              <span className="dx-hero__only">
                                <Info aria-hidden="true" />
                                Recommendation only — requires dispatcher confirmation.
                              </span>
                            </div>
                            <h2>{recommendation.request_number}</h2>
                            <p className="dx-hero__why">
                              Selected by Google OR-Tools from feasible Driver/Vehicle
                              candidates using TomTom traffic-aware travel time.
                            </p>
                            <ResourcePair
                              driver={recommendation.recommended_driver}
                              vehicle={recommendation.recommended_vehicle}
                              eligible
                            />
                            <dl className="dx-stats dx-stats--2">
                              <Stat
                                icon={Timer}
                                tone="teal"
                                large
                                name="Travel time"
                                value={duration(recommendation.travel_time_seconds)}
                              />
                              <Stat
                                icon={Route}
                                tone="amber"
                                large
                                name="Distance"
                                value={distance(recommendation.distance_meters)}
                              />
                            </dl>
                          </section>
                          <FuelAdvisory estimate={recommendation.fuel_estimate} />
                          {recommendation.airport_pickup_timing && (
                            <section className="dx-card dx-airport">
                              <SectionTitle icon={Plane}>Airport pickup timing</SectionTitle>
                              <p>{recommendation.airport_pickup_timing.message}</p>
                              {recommendation.airport_pickup_timing
                                .recommended_departure_at && (
                                <p className="dx-airport__departure">
                                  <Clock aria-hidden="true" />
                                  <span>
                                    Recommended departure:{" "}
                                    <b>
                                      {dateTime(
                                        recommendation.airport_pickup_timing
                                          .recommended_departure_at,
                                      )}
                                    </b>
                                    {recommendation.airport_pickup_timing.arrival_basis
                                      ? ` · ${label(recommendation.airport_pickup_timing.arrival_basis)} arrival basis`
                                      : ""}
                                  </span>
                                </p>
                              )}
                            </section>
                          )}
                          <section className="dx-card">
                            <SectionTitle icon={Lightbulb}>Why recommended</SectionTitle>
                            <ul className="dx-why">
                              {(recommendation.explanation ?? []).map((item) => (
                                <li key={item}>
                                  <span aria-hidden="true">
                                    <Check />
                                  </span>
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </section>
                          <DispatchChecks summary={data.summary} />
                          {recommendation.gis_preview && (
                            <GisPreview
                              recommendation={recommendation}
                              request={selected}
                              route={consolidation?.recommendation ? null : route}
                              plannedRoute={consolidation?.recommendation ? null : plannedRoute}
                              vehiclePosition={
                                consolidation?.recommendation ? null : recommendedVehiclePosition
                              }
                              routeState={routeState}
                              stops={consolidation?.recommendation?.route.stops}
                            />
                          )}
                          <SmartConsolidation
                            currentRequestNumber={selected.request_number}
                            loading={analyzingConsolidation}
                            result={consolidation}
                            plan={consolidationPlan}
                            busy={busy}
                            onKeepSeparate={() => setConsolidation(null)}
                            onConfirm={() => void acceptConsolidation()}
                            onPrepare={() => void preparePlan()}
                          />
                        </>
                      ) : attention ? (
                        <>
                          <div className="dx-notice dx-notice--danger" role="status">
                            <span className="dx-notice__icon" aria-hidden="true">
                              <AlertTriangle />
                            </span>
                            <div>
                              <strong>Needs Attention</strong>
                              <p>No valid recommendation is currently available.</p>
                              <small>{attention.reason}</small>
                            </div>
                          </div>
                          <DispatchChecks summary={data.summary} />
                        </>
                      ) : (
                        <>
                          <div className="dx-notice dx-notice--neutral" role="status">
                            <span className="dx-notice__icon" aria-hidden="true">
                              <Info />
                            </span>
                            <div>
                              <strong>Recommendation Unavailable</strong>
                              <p>No valid recommendation is currently available.</p>
                              <small>Use Recompute Recommendation to retry.</small>
                            </div>
                          </div>
                          <DispatchChecks summary={data.summary} />
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              <footer className="dispatch-drawer__footer">
                <div className="dispatch-actions-bar">
                  {!assignment && recommendation && !manual && (
                    <button
                      ref={confirmTriggerRef}
                      className="btn btn-primary"
                      onClick={() => {
                        setError("");
                        setConfirmationToken(recommendation.recommendation_token);
                        setConfirmationOpen(true);
                      }}
                      disabled={busy}
                    >
                      <CheckCheck aria-hidden="true" />
                      Confirm Recommendation
                    </button>
                  )}
                  {selected.status === "READY_FOR_DISPATCH" && !assignment && (
                    <button
                      className="btn btn-outline-secondary dx-btn-ghost"
                      onClick={() => setManual((value) => !value)}
                    >
                      {manual ? (
                        <X aria-hidden="true" />
                      ) : (
                        <SlidersHorizontal aria-hidden="true" />
                      )}
                      {manual ? "Cancel Manual Override" : "Manual Override"}
                    </button>
                  )}
                  {manual &&
                    selected.status === "READY_FOR_DISPATCH" &&
                    !assignment && (
                      <div className="dispatch-manual">
                        <h4 className="dx-manual__title">
                          <SlidersHorizontal aria-hidden="true" />
                          Manual override
                        </h4>
                        <label className="form-label">
                          Eligible Driver
                          <select className="form-select"
                            value={driverId}
                            onChange={(event) => setDriverId(event.target.value)}
                          >
                            <option value="">Select driver</option>
                            {(
                              data.manual_candidates?.[selected.id]?.drivers ??
                              data.eligible_drivers
                            ).map((driver) => (
                              <option value={driver.id} key={driver.id}>
                                {driver.full_name} · {driver.driver_code} ·
                                ELIGIBLE
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="form-label">
                          Valid Vehicle
                          <select className="form-select"
                            value={vehicleId}
                            onChange={(event) => setVehicleId(event.target.value)}
                          >
                            <option value="">Select vehicle</option>
                            {(
                              data.manual_candidates?.[selected.id]?.vehicles ??
                              data.active_vehicles
                            ).map((vehicle) => (
                              <option
                                value={vehicle.id}
                                key={vehicle.id}
                                disabled={vehicle.number_coding?.status === "RESTRICTED" || vehicle.number_coding?.status === "UNKNOWN"}
                              >
                                {vehicle.display_name} · {vehicle.plate_number}
                                {vehicle.number_coding ? ` · ${codingLabels[vehicle.number_coding.status]} · ${vehicle.number_coding.reason}` : ""}
                                {vehicle.current_location_available
                                  ? ""
                                  : " · Current location unavailable — manual assignment only"}
                              </option>
                            ))}
                          </select>
                          {vehicleId && (() => {
                            const vehicle = (data.manual_candidates?.[selected.id]?.vehicles ?? []).find((item) => String(item.id) === vehicleId);
                            return vehicle?.number_coding ? <small className={`dispatch-coding dispatch-coding--${vehicle.number_coding.status.toLowerCase()}`}>{codingLabels[vehicle.number_coding.status]} · {vehicle.number_coding.reason}</small> : null;
                          })()}
                        </label>
                        <label className="form-label">
                          Override reason
                          <textarea className="form-control"
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            placeholder="Explain why another valid Driver/Vehicle pair is being selected."
                          />
                        </label>
                        <button
                          className="btn btn-primary"
                          disabled={
                            busy || !driverId || !vehicleId || !reason.trim()
                          }
                          onClick={confirm}
                        >
                          <CheckCheck aria-hidden="true" />
                          Confirm Manual Assignment
                        </button>
                      </div>
                    )}
                </div>
              </footer>
            </aside>
            </>
          )}
        </div>
      )}
      {state === "ready" &&
        data &&
        boardView === "confirmed" &&
        (data.assignments.length === 0 ? (
          <div className="dispatch-confirmed-empty">
            <span className="dispatch-confirmed-empty__icon" aria-hidden="true">
              <ClipboardCheck />
            </span>
            <strong>No confirmed assignments yet</strong>
            <p>
              Once a dispatcher confirms a recommendation or manual override,
              the driver and vehicle assignment will appear here.
            </p>
          </div>
        ) : (
          <div className="dispatch-confirmed-view">
            <ConfirmedAssignmentsList
              assignments={confirmedAssignments}
              page={confirmedPage}
              pageCount={confirmedPageCount}
              total={data.assignments.length}
              selectedId={selectedAssignmentId}
              onPageChange={setConfirmedPage}
              onSelect={(item) => setSelectedAssignmentId(item.id)}
            />
            {selectedConfirmedAssignment && (
              <>
                <DrawerBackdrop onClick={closeConfirmedDrawer} />
              <aside
                className="dispatch-drawer dispatch-drawer--confirmed"
                role="dialog"
                aria-modal="false"
                aria-labelledby="dispatch-confirmed-drawer-title"
              >
                <header className="dispatch-drawer__header">
                  <div className="dispatch-title">
                    <span className="dispatch-title-icon" aria-hidden="true">
                      <ClipboardCheck />
                    </span>
                    <div className="dispatch-title-text">
                      <strong id="dispatch-confirmed-drawer-title">
                        {selectedConfirmedAssignment.request_number}
                      </strong>
                      <small>Confirmed Assignment Details</small>
                    </div>
                  </div>
                  <div className="dispatch-drawer__nav">
                    {confirmedIndex >= 0 && (
                      <span className="dispatch-drawer__pos">
                        {confirmedIndex + 1} of {data.assignments.length}
                      </span>
                    )}
                    <button
                      type="button"
                      className="dispatch-icon-btn"
                      aria-label="Previous assignment"
                      title="Previous assignment"
                      onClick={() => stepConfirmed(-1)}
                      disabled={confirmedIndex <= 0}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="dispatch-icon-btn"
                      aria-label="Next assignment"
                      title="Next assignment"
                      onClick={() => stepConfirmed(1)}
                      disabled={
                        confirmedIndex < 0 ||
                        confirmedIndex >= data.assignments.length - 1
                      }
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                    <button
                      ref={drawerCloseRef}
                      type="button"
                      className="dispatch-icon-btn dispatch-icon-btn--close"
                      aria-label="Close assignment drawer"
                      title="Close (Esc)"
                      onClick={closeConfirmedDrawer}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                </header>
                <div
                  className="dispatch-confirmed-detail"
                  aria-label="Confirmed Assignment Details"
                >
                  <Confirmed assignment={selectedConfirmedAssignment} />
                  <Audit
                    events={
                      data.assignment_audit?.[
                        selectedConfirmedAssignment.transport_request_id
                      ] ?? []
                    }
                  />
                </div>
              </aside>
              </>
            )}
          </div>
        ))}
      {confirmationOpen &&
        selected &&
        recommendation &&
        confirmationToken === recommendation.recommendation_token &&
        !manual &&
        !assignment && (
          <div
            className="dispatch-confirm-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !busy)
                setConfirmationOpen(false);
            }}
          >
            <aside
              className="dispatch-confirm-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="dispatch-confirm-title"
            >
              <header>
                <div>
                  <small>Dispatch recommendation</small>
                  <h2 id="dispatch-confirm-title">Confirm assignment</h2>
                  <span>{selected.request_number}</span>
                </div>
                <button
                  ref={confirmCloseRef}
                  type="button"
                  className="btn-close"
                  aria-label="Close confirmation drawer"
                  onClick={() => setConfirmationOpen(false)}
                  disabled={busy}
                >
                  ×
                </button>
              </header>
              <div className="dispatch-confirm-body">
                <p>
                  Review this recommendation before assigning the driver and
                  vehicle.
                </p>
                <section>
                  <h3>Transport request</h3>
                  <dl>
                    <Metric name="Pickup" value={selected.pickup_name} />
                    <Metric
                      name="Destination"
                      value={selected.destination_name}
                    />
                    <Metric
                      name="Scheduled pickup"
                      value={dateTime(selected.scheduled_pickup_at)}
                    />
                  </dl>
                </section>
                <section>
                  <h3>Recommended assignment</h3>
                  <dl>
                    <Metric
                      name="Driver"
                      value={recommendation.recommended_driver.full_name}
                      detail={recommendation.recommended_driver.driver_code}
                    />
                    <Metric
                      name="Vehicle"
                      value={recommendation.recommended_vehicle.display_name}
                      detail={recommendation.recommended_vehicle.plate_number}
                    />
                    <Metric
                      name="Travel time"
                      value={duration(recommendation.travel_time_seconds)}
                    />
                    <Metric
                      name="Distance"
                      value={distance(recommendation.distance_meters)}
                    />
                  </dl>
                </section>
                <FuelAdvisory estimate={recommendation.fuel_estimate} />
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <footer>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setConfirmationOpen(false)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void confirm()}
                  disabled={busy}
                >
                  {busy ? "Confirming…" : "Confirm Assignment"}
                </button>
              </footer>
            </aside>
          </div>
        )}
    </section>
  );
}
function DispatchChecks({
  summary,
}: {
  summary: DispatchBoardData["summary"];
}) {
  const checks: [string, LucideIcon, number, string][] = [
    ["Driver eligibility", UserCheck, summary.no_eligible_driver, "blocked"],
    ["GIS vehicle", MapPin, summary.no_gis_vehicle, "blocked"],
    ["Schedule conflict", CalendarX, summary.schedule_conflict, "blocked"],
    ["Number Coding", Ban, summary.number_coding_blocked ?? 0, "restricted"],
  ];
  return (
    <section className="dx-card" aria-label="Dispatch Checks">
      <SectionTitle icon={ClipboardCheck}>Dispatch Checks</SectionTitle>
      <dl className="dx-stats dx-stats--2">
        {checks.map(([name, icon, count, word]) => (
          <Stat
            key={name}
            icon={icon}
            name={name}
            tone={count === 0 ? "green" : "red"}
            value={`${count} ${word}`}
          />
        ))}
        <Stat
          icon={Route}
          tone="neutral"
          name="Route feasibility"
          value="Awaiting valid recommendation"
        />
      </dl>
    </section>
  );
}
function RequestRow({
  item,
  selected,
  assigned,
  executionStatus,
  attention,
  onClick,
}: {
  item: TransportRequestListItem;
  selected: boolean;
  assigned: boolean;
  executionStatus?: DispatchAssignment["execution_status"];
  attention?: string;
  onClick: () => void;
}) {
  const statusText =
    executionStatus === "COMPLETED"
      ? "Completed"
      : item.status === "READY_FOR_DISPATCH"
        ? "Ready for Dispatch"
        : assigned
          ? "Confirmed"
          : attention || "Awaiting Assignment";
  const tone =
    statusText === "Completed"
      ? "completed"
      : statusText === "Confirmed"
        ? "confirmed"
        : statusText === "Ready for Dispatch"
          ? "ready"
          : attention
            ? "attention"
            : "pending";
  const load =
    item.request_category === "PASSENGER_TRANSPORT"
      ? `${item.passenger_count} passengers${item.required_vehicle_type ? ` · ${label(item.required_vehicle_type)}` : ""}`
      : ["SUPPLIER_PICKUP", "BRANCH_TRANSFER"].includes(item.request_type)
        ? `${item.load_description || "Supply load"}${item.estimated_weight_kg ? ` · ${item.estimated_weight_kg} kg` : " · weight not recorded"}`
        : item.load_description || "Delivery logistics";
  return (
    <tr
      className={`dispatch-row${selected ? " selected" : ""}`}
      data-tone={tone}
      data-request-id={item.id}
      tabIndex={0}
      aria-current={selected ? "true" : undefined}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
    >
      <td className="dispatch-cell-request">
        <strong>{item.request_number}</strong>
        <span className="dispatch-row__type">
          <Tag aria-hidden="true" />
          {label(item.request_type)}
        </span>
      </td>
      <td className="dispatch-cell-status">
        <StatusBadge
          status={
            statusText === "Completed"
              ? "completed"
              : statusText === "Confirmed"
                ? "confirmed"
                : statusText === "Ready for Dispatch"
                  ? "ready"
                  : "pending"
          }
          tone={
            statusText === "Completed"
              ? "success"
              : dispatchStatusTone[
                  statusText === "Confirmed"
                    ? "confirmed"
                    : statusText === "Ready for Dispatch"
                      ? "ready"
                      : "pending"
                ]
          }
          label={statusText}
        />
      </td>
      <td className="dispatch-cell-route">
        <span className="dispatch-row__route">
          <MapPin aria-hidden="true" />
          <span>
            {item.pickup_name} → {item.destination_name}
          </span>
        </span>
      </td>
      <td className="dispatch-cell-time">
        <time dateTime={item.scheduled_pickup_at}>
          <Clock aria-hidden="true" />
          {dateTime(item.scheduled_pickup_at)}
        </time>
      </td>
      <td className="dispatch-cell-load">
        <span>
          <Users aria-hidden="true" />
          {load}
        </span>
      </td>
      <td className="dispatch-cell-source">
        {item.source_system && (
          <span>
            <User aria-hidden="true" />
            {label(item.source_system)}
          </span>
        )}
      </td>
      <td className="dispatch-cell-action">
        <button
          type="button"
          className="btn btn-outline-secondary"
          tabIndex={-1}
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
        >
          Review
          <ChevronRight aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}
function Schedule({
  context,
}: {
  context: Recommendation["schedule_context"];
}) {
  return (
    <section className="dx-card" aria-label="Resource Schedule">
      <SectionTitle icon={CalendarClock}>Resource Schedule</SectionTitle>
      <div className="dx-window">
        <span className="dx-window__icon" aria-hidden="true">
          <Navigation />
        </span>
        <div>
          <small>Selected request</small>
          <b>
            {dateTime(context.selected.start)} → {dateTime(context.selected.end)}
          </b>
        </div>
      </div>
      <div className="dx-timelines">
        {(["driver", "vehicle"] as const).map((kind) => (
          <div className="dx-timeline" key={kind}>
            <div className="dx-timeline__head">
              <span
                className={`dx-cell__icon${kind === "vehicle" ? " dx-cell__icon--teal" : ""}`}
                aria-hidden="true"
              >
                {kind === "driver" ? <User /> : <Car />}
              </span>
              <strong>{label(kind)} timeline</strong>
              <em className="dx-status-chip">{context[kind].status}</em>
            </div>
            {context[kind].windows.length === 0 ? (
              <p className="dx-inline-note dx-inline-note--ok">
                <Check aria-hidden="true" />
                No overlapping confirmed assignments.
              </p>
            ) : (
              context[kind].windows.map((window) => (
                <small key={`${kind}-${window.request_number}`}>
                  {window.request_number}: {dateTime(window.start)} →{" "}
                  {dateTime(window.end)}
                </small>
              ))
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
function ConfirmedAssignmentsList({
  assignments,
  page,
  pageCount,
  total,
  selectedId,
  onPageChange,
  onSelect,
}: {
  assignments: DispatchAssignment[];
  page: number;
  pageCount: number;
  total: number;
  selectedId: number | null;
  onPageChange: (page: number) => void;
  onSelect: (assignment: DispatchAssignment) => void;
}) {
  const first = (page - 1) * CONFIRMED_ASSIGNMENTS_PAGE_SIZE + 1;
  const last = Math.min(page * CONFIRMED_ASSIGNMENTS_PAGE_SIZE, total);
  return (
    <section
      className="dispatch-confirmed-list"
      aria-label="Confirmed Assignments"
    >
      <header>
        <span className="dispatch-title">
          <ClipboardCheck className="dispatch-title-icon" aria-hidden="true" />
          <strong>Confirmed Assignments</strong>
        </span>
        <span className="dispatch-queue-count">
          {total} assignment{total === 1 ? "" : "s"}
        </span>
      </header>
      <div className="dispatch-confirmed-table-wrap table-responsive">
        <table className="dispatch-table dispatch-table--confirmed">
          <thead>
            <tr>
              <th scope="col">Request</th>
              <th scope="col">Driver</th>
              <th scope="col">Vehicle</th>
              <th scope="col">Driver Acknowledgement</th>
              <th scope="col">Execution Status</th>
              <th scope="col">Confirmed At</th>
              <th scope="col">
                <span className="visually-hidden">View</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => (
              <tr
                key={assignment.id}
                className={`dispatch-row${assignment.id === selectedId ? " selected" : ""}`}
                data-tone={
                  assignment.execution_status === "COMPLETED"
                    ? "completed"
                    : assignment.is_accepted
                      ? "confirmed"
                      : "pending"
                }
                tabIndex={0}
                aria-current={assignment.id === selectedId ? "true" : undefined}
                onClick={() => onSelect(assignment)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(assignment);
                  }
                }}
              >
                <td className="dispatch-cell-request">
                  <strong>{assignment.request_number}</strong>
                </td>
                <td className="dispatch-cell-icon">
                  <span>
                    <User aria-hidden="true" />
                    {assignment.driver.full_name}
                  </span>
                </td>
                <td className="dispatch-cell-icon">
                  <span>
                    <Car aria-hidden="true" />
                    {assignment.vehicle.display_name}
                  </span>
                </td>
                <td className="dispatch-cell-status">
                  <StatusBadge
                    status={assignment.is_accepted ? "accepted" : "awaiting"}
                    label={
                      assignment.is_accepted
                        ? "Accepted"
                        : "Awaiting Driver Acceptance"
                    }
                    tone={assignment.is_accepted ? "success" : "warning"}
                  />
                </td>
                <td className="dispatch-cell-status">
                  <StatusBadge
                    status={assignment.execution_status}
                    label={assignment.execution_status_label}
                    tone={
                      assignment.execution_status === "COMPLETED"
                        ? "success"
                        : "info"
                    }
                  />
                </td>
                <td className="dispatch-cell-time">
                  <time dateTime={assignment.confirmed_at}>
                    <CalendarCheck aria-hidden="true" />
                    {dateTime(assignment.confirmed_at)}
                  </time>
                </td>
                <td className="dispatch-cell-action">
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    tabIndex={-1}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(assignment);
                    }}
                  >
                    <Eye aria-hidden="true" />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <nav
          className="dispatch-pagination"
          aria-label="Confirmed assignments pagination"
        >
          <span>
            Showing {first}–{last} of {total}
          </span>
          <div>
            <button
              className="btn btn-outline-secondary"
              type="button"
              disabled={page === 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </button>
            <span>
              Page {page} of {pageCount}
            </span>
            <button
              className="btn btn-outline-secondary"
              type="button"
              disabled={page === pageCount}
              onClick={() => onPageChange(page + 1)}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}

function Audit({
  events,
}: {
  events: DispatchBoardData["assignment_audit"][string];
}) {
  return (
    <section className="dispatch-audit">
      <h3>
        <History aria-hidden="true" />
        Assignment Audit
      </h3>
      {events.length === 0 ? (
        <p>No persisted assignment events.</p>
      ) : (
        <ol className="dispatch-audit__list">
          {events.map((event, index) => (
            <li key={`${event.timestamp}-${index}`}>
              <span className="dispatch-audit__dot" aria-hidden="true">
                <BadgeCheck />
              </span>
              <div className="dispatch-audit__body">
                <div className="dispatch-audit__head">
                  <strong>{label(event.kind)}</strong>
                  <time>{dateTime(event.timestamp)}</time>
                </div>
                {event.driver && event.vehicle && (
                  <span className="dispatch-audit__line">
                    <Car aria-hidden="true" />
                    {event.driver.full_name} + {event.vehicle.display_name}
                  </span>
                )}
                <small className="dispatch-audit__line">
                  <UserCheck aria-hidden="true" />
                  {event.selection_mode && `${label(event.selection_mode)} · `}
                  by {event.operator}
                </small>
                {event.reason && (
                  <small className="dispatch-audit__reason">
                    Reason: {event.reason}
                  </small>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Fact({
  icon: Icon,
  name,
  value,
}: {
  icon: LucideIcon;
  name: string;
  value: string;
}) {
  return (
    <div>
      <dt>
        <Icon aria-hidden="true" />
        {name}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function Confirmed({ assignment }: { assignment: DispatchAssignment }) {
  return (
    <div className="dispatch-confirmed dispatch-confirmed--detail">
      <div className="dispatch-confirmed__hero">
        <span className="dispatch-confirmed__check" aria-hidden="true">
          <BadgeCheck />
        </span>
        <div className="dispatch-confirmed__heading">
          <h2>Confirmed Assignment</h2>
          <p>
            {assignment.request_number} · confirmed{" "}
            {dateTime(assignment.confirmed_at)}
          </p>
        </div>
        <div className="dispatch-confirmed__badges">
          <StatusBadge
            status={assignment.is_accepted ? "accepted" : "awaiting"}
            label={
              assignment.is_accepted
                ? "Accepted"
                : "Awaiting Driver Acceptance"
            }
            tone={assignment.is_accepted ? "success" : "warning"}
          />
          <StatusBadge
            status={assignment.execution_status}
            label={assignment.execution_status_label}
            tone={
              assignment.execution_status === "COMPLETED" ? "success" : "info"
            }
          />
        </div>
      </div>
      <div className="dispatch-confirmed__resources">
        <article>
          <span className="dispatch-confirmed__avatar" aria-hidden="true">
            <User />
          </span>
          <div>
            <small>Driver</small>
            <strong>{assignment.driver.full_name}</strong>
            <span>{assignment.driver.driver_code}</span>
          </div>
        </article>
        <article>
          <span className="dispatch-confirmed__avatar" aria-hidden="true">
            <Car />
          </span>
          <div>
            <small>Vehicle</small>
            <strong>{assignment.vehicle.display_name}</strong>
            <span>{assignment.vehicle.plate_number}</span>
          </div>
        </article>
      </div>
      <dl className="dispatch-confirmed__facts">
        <Fact icon={FileText} name="Request" value={assignment.request_number} />
        <Fact
          icon={UserCheck}
          name="Confirmed by"
          value={assignment.confirmed_by}
        />
        <Fact
          icon={SlidersHorizontal}
          name="Selection source"
          value={label(assignment.selection_mode)}
        />
        <Fact
          icon={assignment.is_accepted ? BadgeCheck : Hourglass}
          name="Driver acknowledgement"
          value={
            assignment.is_accepted
              ? `Accepted${assignment.accepted_at ? ` · ${dateTime(assignment.accepted_at)}` : ""}`
              : "Awaiting Driver Acceptance"
          }
        />
        <Fact
          icon={Navigation}
          name="Execution"
          value={
            assignment.execution_status === "COMPLETED" &&
            assignment.completed_at
              ? `Completed · ${dateTime(assignment.completed_at)}`
              : assignment.execution_status_label
          }
        />
        <Fact
          icon={CalendarCheck}
          name="Confirmed at"
          value={dateTime(assignment.confirmed_at)}
        />
        {assignment.accepted_at && (
          <Fact
            icon={CalendarClock}
            name="Accepted at"
            value={dateTime(assignment.accepted_at)}
          />
        )}
        <Fact
          icon={History}
          name="Last updated"
          value={dateTime(assignment.updated_at)}
        />
      </dl>
      <section className="dispatch-confirmed-schedule">
        <h3>
          <CalendarClock aria-hidden="true" />
          Resource Schedule
        </h3>
        <p>
          {assignment.driver.full_name} and {assignment.vehicle.display_name}{" "}
          are reserved for {assignment.request_number}.
        </p>
      </section>
    </div>
  );
}
