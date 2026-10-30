import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { getRequest, mutateRequest, refreshRequestFlight } from "../api";
import {
  canCancelRequest,
  canEditRequest,
  canPrepareRequest,
  canResubmitRequest,
  isRequestManager,
} from "../requestActionRules";
import { safeError } from "../errors";
import { distanceLabel, durationLabel, delayLabel } from "../routeFormat";
import type { TransportRequest, TransportRoute } from "../types";
import ActionDialog, { type ActionDialogState } from "./ActionDialog";
import { PriorityChip, WorkflowStatusBadge } from "./RequestIndicators";
import { humanize as label } from "../../../utils/text";
import TransportRequestFormPage from "../pages/TransportRequestFormPage";
import Icon, { type IconName } from "./RequestDrawerIcon";

type Props = {
  requestId: string;
  route?: TransportRoute | null;
  standalone?: boolean;
  mode?: "readOnly" | "review" | "dispatchPreparation";
  onRequestChanged?: (request: TransportRequest) => void;
  onClose: () => void;
};

/* Dapat tugma sa CSS (rdd-slide-in / rdd-slide-out sa workspace.css) */
const ENTER_MS = 360;
const EXIT_MS = 240;

/* Walang animation kung "reduce motion" ang user, o kung walang matchMedia (hal. jsdom/Vitest). */
const canAnimate = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const parseDate = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const fmtTime = (date: Date) =>
  date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const fmtShortDateTime = (value?: string | null) => {
  const date = parseDate(value);
  if (!date) return value ?? "";
  return `${date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}, ${fmtTime(date)}`;
};
const fmtDuration = (minutes: number) => {
  if (!minutes || minutes < 0) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
};

function Section({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h3>
        <span className="drawer-section__icon">
          <Icon name={icon} size={17} />
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({
  icon,
  title,
  wide = false,
  children,
}: {
  icon: IconName;
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "wide" : undefined}>
      <dt>
        <Icon name={icon} size={14} />
        {title}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function DrawerSkeleton() {
  return (
    <div className="request-drawer-skeleton" role="status" aria-live="polite">
      <span className="visually-hidden">Loading request details…</span>
      {[0, 1, 2].map((item) => (
        <div
          className="request-drawer-skeleton__block"
          key={item}
          aria-hidden="true"
        >
          <span className="request-drawer-skeleton__title" />
          <span className="request-drawer-skeleton__line" />
          <span className="request-drawer-skeleton__line request-drawer-skeleton__line--short" />
        </div>
      ))}
    </div>
  );
}

export default function RequestDetailsDrawer({
  requestId,
  route,
  standalone = false,
  mode = "readOnly",
  onRequestChanged,
  onClose,
}: Props) {
  const { user } = useAuth();
  const [request, setRequest] = useState<TransportRequest | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [dialog, setDialog] = useState<ActionDialogState | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [flightBusy, setFlightBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [animate] = useState(canAnimate);
  // Hinihintay matapos ang slide-in bago i-render ang mabigat na content,
  // para hindi mag-stutter ang animation.
  const [entered, setEntered] = useState(!animate);
  const [closing, setClosing] = useState(false);
  const dialogRef = useRef<ActionDialogState | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeTimer = useRef<number | undefined>(undefined);

  // Laging pinakabagong onClose, pero HINDI na nagre-refetch kapag nag-iba ang function identity.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (entered) return;
    const timer = window.setTimeout(() => setEntered(true), ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [entered]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const requestClose = useCallback(() => {
    if (closeTimer.current !== undefined) return;
    if (!animate || standalone) {
      onCloseRef.current();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => onCloseRef.current(), EXIT_MS);
  }, [animate, standalone]);

  useLayoutEffect(() => {
    if (standalone) return;
    const backdrop = backdropRef.current;
    const workspace = backdrop?.closest(".request-right-workspace");
    const requestWorkspace = workspace?.closest(".request-workspace");
    const queue = requestWorkspace?.querySelector(".request-picker");
    if (
      !backdrop ||
      !(workspace instanceof HTMLElement) ||
      !(requestWorkspace instanceof HTMLElement) ||
      !(queue instanceof HTMLElement)
    )
      return;
    const alignToWorkspace = () => {
      const queueClearance = Math.min(
        170,
        Math.max(120, window.innerWidth * 0.09),
      );
      const left =
        window.innerWidth <= 760
          ? 0
          : queue.getBoundingClientRect().right + queueClearance;
      backdrop.style.setProperty(
        "--request-drawer-left",
        `${Math.max(0, left)}px`,
      );
      // Saklaw lang ng dim ang module area: sa kanan ng sidebar, sa ibaba ng topbar.
      const main =
        backdrop.closest(".app-main") ?? backdrop.closest(".content");
      const mainLeft = main ? main.getBoundingClientRect().left : 0;
      requestWorkspace.style.setProperty(
        "--request-scrim-left",
        `${Math.max(0, mainLeft)}px`,
      );
    };
    alignToWorkspace();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(alignToWorkspace);
    observer?.observe(workspace);
    observer?.observe(queue);
    const main = backdrop.closest(".app-main");
    if (main) observer?.observe(main);
    window.addEventListener("resize", alignToWorkspace);
    return () => {
      requestWorkspace.style.removeProperty("--request-scrim-left");
      observer?.disconnect();
      window.removeEventListener("resize", alignToWorkspace);
    };
  }, [standalone]);

  useEffect(() => {
    const controller = new AbortController();
    void getRequest(requestId, controller.signal)
      .then((item) => {
        if (!item?.id || !item.request_number) {
          setState("error");
          return;
        }
        setRequest(item);
        setState("ready");
      })
      .catch((error) => {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setState("error");
      });
    return () => {
      controller.abort();
    };
  }, [requestId]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    dialogRef.current = dialog;
  }, [dialog]);

  // Esc para isara ang drawer (hindi kapag may bukas na action dialog o nag-e-edit).
  useEffect(() => {
    if (standalone) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || dialogRef.current || editing) return;
      requestClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [editing, requestClose, standalone]);

  const open = (value: ActionDialogState) => {
    setActionError("");
    setDialog(value);
  };
  const confirm = async (note: string) => {
    if (!request || !dialog || busy) return;
    setBusy(true);
    setActionError("");
    try {
      const updated = await mutateRequest(request.id, dialog.action, { note });
      setRequest(updated);
      onRequestChanged?.(updated);
      setDialog(null);
    } catch (reason) {
      setActionError(safeError(reason));
    } finally {
      setBusy(false);
    }
  };
  const delivery = request?.request_category === "DELIVERY_LOGISTICS";
  const supply =
    delivery &&
    ["SUPPLIER_PICKUP", "BRANCH_TRANSFER"].includes(
      request?.request_type ?? "",
    );
  const role = user?.role;
  const manager = isRequestManager(role);
  const hasActions =
    request &&
    ((mode === "review" &&
      (canEditRequest(request.status, role) ||
        canResubmitRequest(request.status, role) ||
        canCancelRequest(request.status, role) ||
        (manager && request.status === "FOR_APPROVAL"))) ||
      (mode === "dispatchPreparation" &&
        (canPrepareRequest(request.status, role) ||
          canCancelRequest(request.status, role))));
  const refreshFlight = async () => {
    if (!request || flightBusy) return;
    setFlightBusy(true);
    setActionError("");
    try {
      const updated = await refreshRequestFlight(request.id);
      setRequest(updated);
      onRequestChanged?.(updated);
    } catch (reason) {
      setActionError(safeError(reason));
    } finally {
      setFlightBusy(false);
    }
  };

  const showSkeleton = state === "loading" || (state === "ready" && !entered);
  const content = state === "ready" && entered ? request : null;
  const pickupDate = content ? parseDate(content.scheduled_pickup_at) : null;
  const flight = content?.flight_context ?? null;
  const flightArrival = flight
    ? flight.actual_arrival_at ||
      flight.estimated_arrival_at ||
      flight.scheduled_arrival_at
    : null;
  const planningWindow = content
    ? fmtDuration(content.estimated_duration_minutes)
    : "";
  const showApprovalActions =
    mode === "review" && manager && content?.status === "FOR_APPROVAL";

  return (
    <div
      ref={backdropRef}
      className={`request-drawer-backdrop${standalone ? " request-drawer-backdrop--standalone" : " request-drawer-backdrop--workspace"}${closing ? " request-drawer-backdrop--closing" : ""}`}
      data-testid="request-workspace-backdrop"
      onMouseDown={(event) => {
        if (
          !standalone &&
          !dialog &&
          !editing &&
          event.target === event.currentTarget
        )
          requestClose();
      }}
    >
      <aside
        className="request-details-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-drawer-title"
      >
        {editing ? (
          <TransportRequestFormPage
            editing
            embedded
            requestId={requestId}
            onClose={() => setEditing(false)}
            onSaved={(updated) => {
              setRequest(updated);
              onRequestChanged?.(updated);
              setEditing(false);
            }}
          />
        ) : (
          <>
            <header>
              <span className="request-drawer-headicon" aria-hidden="true">
                <Icon
                  name={request ? (delivery ? "truck" : "car") : "clipboard"}
                  size={24}
                />
              </span>
              <div className="request-drawer-headtext">
                <small>
                  {request
                    ? label(request.request_category ?? request.request_type)
                    : "Transport request"}
                </small>
                <h2 id="request-drawer-title">
                  {request?.request_number ?? "Request details"}
                </h2>
                {request && (
                  <div className="request-drawer-headmeta">
                    <span>{label(request.request_type)}</span>
                    <WorkflowStatusBadge value={request.status} />
                  </div>
                )}
              </div>
              <button
                ref={closeRef}
                type="button"
                className="request-drawer-close"
                aria-label="Close request details"
                title="Close (Esc)"
                onClick={requestClose}
              >
                <Icon name="x" size={20} />
              </button>
            </header>

            <div
              className={`request-drawer-body${content ? " request-drawer-body--ready" : ""}`}
            >
              {showSkeleton && <DrawerSkeleton />}
              {state === "error" && (
                <div
                  className="request-drawer-state request-drawer-state--error"
                  role="alert"
                >
                  <Icon name="alert" size={28} />
                  <span>Unable to load request details.</span>
                </div>
              )}
              {content && (
                <div className="request-drawer-content">
                  {/* Mabilis na buod: makikita agad ang pinakamahalaga */}
                  <div
                    className="request-drawer-glance"
                    aria-label="Quick summary"
                  >
                    <span className="drawer-chip">
                      <Icon name="calendar" size={16} />
                      {pickupDate
                        ? `${pickupDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ${fmtTime(pickupDate)}`
                        : "Schedule unavailable"}
                    </span>
                    {delivery ? (
                      <>
                        {content.load_quantity !== null && (
                          <span className="drawer-chip">
                            <Icon name="package" size={16} />
                            {content.load_quantity}{" "}
                            {content.load_quantity === 1 ? "item" : "items"}
                          </span>
                        )}
                        {content.estimated_weight_kg && (
                          <span className="drawer-chip">
                            <Icon name="weight" size={16} />
                            {content.estimated_weight_kg} kg
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="drawer-chip">
                          <Icon name="users" size={16} />
                          {content.passenger_count}{" "}
                          {content.passenger_count === 1
                            ? "passenger"
                            : "passengers"}
                        </span>
                        <span className="drawer-chip">
                          <Icon name="briefcase" size={16} />
                          {content.luggage_count}{" "}
                          {content.luggage_count === 1 ? "bag" : "bags"}
                        </span>
                      </>
                    )}
                    <PriorityChip value={content.priority} />
                  </div>

                  <Section icon="clipboard" title="Request summary">
                    <dl>
                      <Field icon="user" title="Requester">
                        {content.requester_name}
                        {content.requester_contact && (
                          <small>{content.requester_contact}</small>
                        )}
                      </Field>
                      <Field icon="flag" title="Priority">
                        <PriorityChip value={content.priority} />
                      </Field>
                      <Field icon="tag" title="Type">
                        {label(content.request_type)}
                      </Field>
                      <Field icon="layers" title="Category">
                        {label(
                          content.request_category ?? content.request_type,
                        )}
                      </Field>
                      <Field icon="activity" title="Status">
                        <WorkflowStatusBadge value={content.status} />
                      </Field>
                      <Field icon="database" title="Source system">
                        {label(content.source_system)}
                        {content.external_reference && (
                          <small>{content.external_reference}</small>
                        )}
                      </Field>
                    </dl>
                  </Section>

                  <Section icon="calendar" title="Schedule">
                    <div className="drawer-schedule">
                      {pickupDate && (
                        <div className="drawer-date-tile" aria-hidden="true">
                          <span>
                            {pickupDate.toLocaleDateString(undefined, {
                              month: "short",
                            })}
                          </span>
                          <strong>{pickupDate.getDate()}</strong>
                        </div>
                      )}
                      <div className="drawer-schedule__text">
                        <small>Scheduled pickup</small>
                        <strong>
                          {pickupDate
                            ? pickupDate.toLocaleDateString(undefined, {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                                year: "numeric",
                              })
                            : content.scheduled_pickup_at}
                        </strong>
                        {pickupDate && (
                          <span className="drawer-schedule__time">
                            <Icon name="clock" size={15} />
                            {fmtTime(pickupDate)}
                          </span>
                        )}
                        {planningWindow && (
                          <small>{planningWindow} planning window</small>
                        )}
                      </div>
                    </div>
                  </Section>

                  <Section icon="route" title="Route / location">
                    <ol className="drawer-route">
                      <li className="drawer-route__stop drawer-route__stop--from">
                        <span className="drawer-route__dot">
                          <Icon name="circleDot" size={18} />
                        </span>
                        <div className="drawer-route__text">
                          <small>Pickup</small>
                          <strong>{content.pickup_name}</strong>
                          <p>{content.pickup_address}</p>
                        </div>
                      </li>
                      <li className="drawer-route__stop drawer-route__stop--to">
                        <span className="drawer-route__dot">
                          <Icon name="mapPin" size={18} />
                        </span>
                        <div className="drawer-route__text">
                          <small>Destination</small>
                          <strong>{content.destination_name}</strong>
                          <p>{content.destination_address}</p>
                        </div>
                      </li>
                    </ol>
                    {route && (
                      <dl className="drawer-metrics">
                        <Field icon="route" title="Distance">
                          {distanceLabel(route)}
                        </Field>
                        <Field icon="clock" title="Traffic-aware ETA">
                          {durationLabel(route)}
                        </Field>
                        {route.traffic_delay_seconds > 0 && (
                          <Field icon="alert" title="Traffic delay">
                            {delayLabel(route)}
                          </Field>
                        )}
                      </dl>
                    )}
                  </Section>

                  <Section
                    icon={delivery ? "package" : "users"}
                    title={
                      supply
                        ? "Supply / load context"
                        : delivery
                          ? "Delivery details"
                          : "Passenger details"
                    }
                  >
                    {delivery ? (
                      <dl>
                        <Field icon="fileText" title="Load description" wide>
                          {content.load_description}
                        </Field>
                        {content.load_quantity !== null && (
                          <Field icon="hash" title="Quantity">
                            {content.load_quantity}
                          </Field>
                        )}
                        {content.estimated_weight_kg && (
                          <Field icon="weight" title="Estimated weight">
                            {content.estimated_weight_kg} kg
                          </Field>
                        )}
                        {content.handling_instructions && (
                          <Field icon="info" title="Handling instructions" wide>
                            {content.handling_instructions}
                          </Field>
                        )}
                        {content.temperature_requirement && (
                          <Field
                            icon="thermometer"
                            title="Temperature requirement"
                            wide
                          >
                            {content.temperature_requirement}
                          </Field>
                        )}
                      </dl>
                    ) : (
                      <dl>
                        <Field icon="users" title="Passengers">
                          {content.passenger_count}
                        </Field>
                        <Field icon="briefcase" title="Luggage items">
                          {content.luggage_count}
                        </Field>
                      </dl>
                    )}
                  </Section>

                  {content.request_type === "AIRPORT_PICKUP" && (
                    <Section icon="plane" title="Passenger / flight context">
                      {flight ? (
                        <dl>
                          <Field icon="plane" title="Flight">
                            {flight.flight_number}
                          </Field>
                          <Field icon="activity" title="Flight status">
                            {flight.provider_flight_status ||
                              label(flight.refresh_status)}
                          </Field>
                          <Field icon="clock" title="Arrival">
                            {fmtShortDateTime(flightArrival) || "Unavailable"}
                          </Field>
                          <Field icon="building" title="Terminal">
                            {flight.terminal || "Unavailable"}
                          </Field>
                          <Field icon="database" title="Provider" wide>
                            Flightradar24 ·{" "}
                            {flight.refresh_message || "Not refreshed"}
                          </Field>
                        </dl>
                      ) : (
                        <p className="drawer-empty">
                          Flight data unavailable. No flight reference was
                          supplied.
                        </p>
                      )}
                      {flight && (
                        <button
                          type="button"
                          className="drawer-btn drawer-btn--secondary drawer-btn--sm"
                          disabled={flightBusy}
                          onClick={() => void refreshFlight()}
                        >
                          <span
                            className={flightBusy ? "drawer-spin" : undefined}
                          >
                            <Icon name="refresh" size={16} />
                          </span>
                          {flightBusy ? "Refreshing…" : "Refresh flight data"}
                        </button>
                      )}
                      {actionError && !dialog && (
                        <p className="drawer-alert" role="alert">
                          <Icon name="alert" size={16} />
                          {actionError}
                        </p>
                      )}
                    </Section>
                  )}

                  {content.notes && (
                    <Section
                      icon="fileText"
                      title="Notes / special requirements"
                    >
                      <p className="drawer-note">{content.notes}</p>
                    </Section>
                  )}

                  <Section icon="history" title="Audit timeline">
                    {content.events.length > 0 ? (
                      <ol className="drawer-timeline request-drawer-timeline">
                        {content.events.map((event) => (
                          <li key={event.id}>
                            <span
                              className="drawer-timeline__dot"
                              aria-hidden="true"
                            />
                            <div className="drawer-timeline__body">
                              <strong>{label(event.event_type)}</strong>
                              <p className="drawer-timeline__meta">
                                <span>
                                  <Icon name="user" size={13} />
                                  {event.performed_by}
                                </span>
                                <span>
                                  <Icon name="clock" size={13} />
                                  {fmtShortDateTime(event.created_at)}
                                </span>
                              </p>
                              {event.previous_status && (
                                <span className="drawer-status-change">
                                  {label(event.previous_status)}
                                  <Icon name="arrowRight" size={13} />
                                  {label(event.new_status)}
                                </span>
                              )}
                              {event.note && (
                                <p className="drawer-timeline__note">
                                  {event.note}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="drawer-empty">
                        No recorded request activity is available.
                      </p>
                    )}
                  </Section>
                </div>
              )}
            </div>

            {content && hasActions && (
              <footer className="request-drawer-actions">
                {/* Kaliwa: mga delikadong action. Kanan: pangunahing action (laging pinakadulo). */}
                <div className="request-drawer-actions__group">
                  {showApprovalActions && (
                    <button
                      type="button"
                      className="drawer-btn drawer-btn--danger"
                      disabled={busy}
                      onClick={() =>
                        open({
                          action: "reject",
                          title: "Reject request",
                          description:
                            "Reject this request. Rejected requests are terminal.",
                          confirmLabel: "Reject Request",
                          note: "required",
                        })
                      }
                    >
                      <Icon name="xCircle" size={18} />
                      Reject
                    </button>
                  )}
                  {canCancelRequest(content.status, role) && (
                    <button
                      type="button"
                      className="drawer-btn drawer-btn--danger"
                      disabled={busy}
                      onClick={() =>
                        open({
                          action: "cancel",
                          title: "Cancel request",
                          description:
                            "Cancel this request and preserve its recorded history.",
                          confirmLabel: "Cancel Request",
                          note: "required",
                          dismissLabel: "Keep Request",
                        })
                      }
                    >
                      <Icon name="ban" size={18} />
                      Cancel Request
                    </button>
                  )}
                </div>
                <div className="request-drawer-actions__group request-drawer-actions__group--end">
                  {showApprovalActions && (
                    <button
                      type="button"
                      className="drawer-btn drawer-btn--secondary"
                      disabled={busy}
                      onClick={() =>
                        open({
                          action: "request-more-details",
                          title: "Request more details",
                          description:
                            "Return this request for corrections before a decision is made.",
                          confirmLabel: "Request Details",
                          note: "required",
                        })
                      }
                    >
                      <Icon name="undo" size={18} />
                      Request More Details
                    </button>
                  )}
                  {mode === "review" &&
                    canEditRequest(content.status, role) && (
                      <button
                        type="button"
                        className="drawer-btn drawer-btn--primary"
                        onClick={() => setEditing(true)}
                      >
                        <Icon name="pencil" size={18} />
                        Edit request
                      </button>
                    )}
                  {showApprovalActions && (
                    <button
                      type="button"
                      className="drawer-btn drawer-btn--primary"
                      disabled={busy}
                      onClick={() =>
                        open({
                          action: "approve",
                          title: "Approve request",
                          description:
                            "Approve this request for dispatch planning.",
                          confirmLabel: "Approve Request",
                          note: "optional",
                        })
                      }
                    >
                      <Icon name="checkCircle" size={18} />
                      Approve Request
                    </button>
                  )}
                  {mode === "review" &&
                    canResubmitRequest(content.status, role) && (
                      <button
                        type="button"
                        className="drawer-btn drawer-btn--primary"
                        disabled={busy}
                        onClick={() =>
                          open({
                            action: "resubmit",
                            title: "Resubmit for approval",
                            description:
                              "Confirm that the requested corrections are ready for another review.",
                            confirmLabel: "Resubmit for Approval",
                            note: "hidden",
                          })
                        }
                      >
                        <Icon name="rotate" size={18} />
                        Resubmit for Approval
                      </button>
                    )}
                  {mode === "dispatchPreparation" &&
                    canPrepareRequest(content.status, role) && (
                      <button
                        type="button"
                        className="drawer-btn drawer-btn--primary"
                        disabled={busy}
                        onClick={() =>
                          open({
                            action: "prepare-dispatch",
                            title: "Prepare for Dispatch",
                            description:
                              "Release this approved request to the Dispatch Board. No vehicle or driver will be assigned by this action.",
                            confirmLabel: "Prepare for Dispatch",
                            note: "hidden",
                          })
                        }
                      >
                        <Icon name="send" size={18} />
                        Prepare for Dispatch
                      </button>
                    )}
                </div>
              </footer>
            )}
          </>
        )}
      </aside>
      {dialog && (
        <ActionDialog
          dialog={dialog}
          busy={busy}
          error={actionError}
          close={() => {
            setDialog(null);
            setActionError("");
          }}
          confirm={confirm}
        />
      )}
    </div>
  );
}
