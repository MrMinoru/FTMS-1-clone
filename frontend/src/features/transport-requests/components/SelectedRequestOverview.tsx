import { useState, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  Briefcase,
  CalendarClock,
  Eye,
  FileText,
  Flag,
  Globe,
  Hand,
  Hash,
  History,
  Layers,
  LayoutDashboard,
  Link2,
  MapPin,
  Navigation,
  Package,
  Plane,
  Route as RouteIcon,
  Ruler,
  Tag,
  Thermometer,
  Timer,
  Users,
  Weight,
  type LucideIcon,
} from "lucide-react";
import type { TransportRequestListItem, TransportRoute } from "../types";
import { distanceLabel, durationLabel, delayLabel } from "../routeFormat";
import { PriorityChip, WorkflowStatusBadge } from "./RequestIndicators";
import { humanize as label } from "../../../utils/text";

type OverviewTab = "Overview" | "Route" | "Activity";
const tabs: OverviewTab[] = ["Overview", "Route", "Activity"];
const tabIcons: Record<OverviewTab, LucideIcon> = {
  Overview: LayoutDashboard,
  Route: RouteIcon,
  Activity: History,
};

function Field({
  icon: Icon,
  label: name,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt>
        <Icon aria-hidden="true" />
        {name}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function SelectedRequestOverview({
  request,
  route,
  routeState,
  onViewDetails,
}: {
  request: TransportRequestListItem | null;
  route?: TransportRoute | null;
  routeState: "idle" | "loading" | "ready" | "error";
  onViewDetails: (trigger: HTMLButtonElement) => void;
}) {
  const [tab, setTab] = useState<OverviewTab>("Overview");
  if (!request)
    return (
      <section
        className="selected-request-overview selected-request-overview--empty"
        aria-labelledby="selected-request-overview-title"
      >
        <h2 id="selected-request-overview-title">Selected Request Overview</h2>
        <p>Select a request from the queue to view its operational summary.</p>
      </section>
    );
  const delivery = request.request_category === "DELIVERY_LOGISTICS";
  const supply =
    delivery &&
    ["SUPPLIER_PICKUP", "BRANCH_TRANSFER"].includes(request.request_type);
  return (
    <section
      className="selected-request-overview"
      aria-labelledby="selected-request-overview-title"
    >
      <header>
        <div className="selected-overview-title">
          <span className="selected-overview-icon">
            <FileText aria-hidden="true" />
          </span>
          <div>
            <h2 id="selected-request-overview-title">
              Selected Request Overview
            </h2>
            <strong>{request.request_number}</strong>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={(event) => onViewDetails(event.currentTarget)}
        >
          <Eye aria-hidden="true" />
          View Details
        </button>
      </header>
      <div
        className="selected-overview-tabs nav nav-tabs border-0"
        role="tablist"
        aria-label="Selected request overview sections"
      >
        {tabs.map((item) => {
          const TabIcon = tabIcons[item];
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              aria-controls={`selected-overview-${item.toLowerCase()}`}
              className={`nav-link${tab === item ? " active" : ""}`}
              onClick={() => setTab(item)}
            >
              <TabIcon aria-hidden="true" />
              {item}
            </button>
          );
        })}
      </div>
      <div
        id={`selected-overview-${tab.toLowerCase()}`}
        className="selected-overview-tab-panel"
        role="tabpanel"
      >
        {tab === "Overview" && (
          <div className="selected-overview-grid selected-overview-grid--summary">
            <section className="selected-overview-identity">
              <h3>
                <Layers aria-hidden="true" />
                Identity / Workflow
              </h3>
              <dl>
                <Field icon={Hash} label="Reference">
                  {request.request_number}
                </Field>
                <Field icon={Tag} label="Type">
                  {label(request.request_type)}
                </Field>
                <Field icon={Layers} label="Category">
                  {request.request_category
                    ? label(request.request_category)
                    : label(request.request_type)}
                </Field>
                <Field icon={Flag} label="Priority">
                  <PriorityChip value={request.priority} />
                </Field>
                <Field icon={Activity} label="Status">
                  <WorkflowStatusBadge value={request.status} />
                </Field>
                <Field icon={Globe} label="Source">
                  {label(request.source_system)}
                </Field>
                {request.external_reference && (
                  <Field icon={Link2} label="External reference">
                    {request.external_reference}
                  </Field>
                )}
              </dl>
            </section>
            <section className="selected-overview-schedule">
              <h3>
                <CalendarClock aria-hidden="true" />
                Schedule
              </h3>
              <dl>
                <Field icon={CalendarClock} label="Scheduled pickup">
                  {new Date(request.scheduled_pickup_at).toLocaleString()}
                </Field>
                <Field icon={Timer} label="Planning window">
                  {request.estimated_duration_minutes} min
                </Field>
              </dl>
            </section>
            <section className="selected-overview-summary">
              <h3>
                {delivery ? (
                  <Package aria-hidden="true" />
                ) : (
                  <Users aria-hidden="true" />
                )}
                {supply
                  ? "Supply / load summary"
                  : delivery
                    ? "Delivery summary"
                    : "Passenger summary"}
              </h3>
              <dl>
                {delivery ? (
                  <>
                    {request.load_description && (
                      <Field icon={Package} label="Load">
                        {request.load_description}
                      </Field>
                    )}
                    {request.load_quantity !== null && (
                      <Field icon={Hash} label="Quantity">
                        {request.load_quantity}
                      </Field>
                    )}
                    {request.estimated_weight_kg && (
                      <Field icon={Weight} label="Estimated weight">
                        {request.estimated_weight_kg} kg
                      </Field>
                    )}
                    {request.handling_instructions && (
                      <Field icon={Hand} label="Handling">
                        {request.handling_instructions}
                      </Field>
                    )}
                    {request.temperature_requirement && (
                      <Field icon={Thermometer} label="Temperature">
                        {request.temperature_requirement}
                      </Field>
                    )}
                  </>
                ) : (
                  <>
                    <Field icon={Users} label="Passengers">
                      {request.passenger_count}
                    </Field>
                    {request.luggage_count > 0 && (
                      <Field icon={Briefcase} label="Luggage items">
                        {request.luggage_count}
                      </Field>
                    )}
                  </>
                )}
              </dl>
              {request.request_type === "AIRPORT_PICKUP" && (
                <p className="selected-overview-state">
                  <Plane aria-hidden="true" />
                  {request.flight_context
                    ? `${request.flight_context.flight_number} · ${request.flight_context.provider_flight_status || label(request.flight_context.refresh_status)}`
                    : "Flight data unavailable"}
                </p>
              )}
            </section>
          </div>
        )}
        {tab === "Route" && (
          <div className="selected-overview-grid selected-overview-grid--route">
            <section>
              <h3>
                <MapPin aria-hidden="true" />
                Locations
              </h3>
              <dl>
                <Field icon={MapPin} label="Pickup">
                  {request.pickup_name || "Location unavailable"}
                </Field>
                <Field icon={Navigation} label="Destination">
                  {request.destination_name || "Location unavailable"}
                </Field>
              </dl>
            </section>
            <section>
              <h3>
                <RouteIcon aria-hidden="true" />
                Road route
              </h3>
              {routeState === "ready" && route ? (
                <dl>
                  <Field icon={Ruler} label="Distance">
                    {distanceLabel(route)}
                  </Field>
                  <Field icon={Timer} label="Travel time">
                    {durationLabel(route)}
                  </Field>
                  {route.traffic_delay_seconds > 0 && (
                    <Field icon={AlertTriangle} label="Traffic delay">
                      {delayLabel(route)}
                    </Field>
                  )}
                </dl>
              ) : (
                <p className="selected-overview-state">
                  {routeState === "loading"
                    ? "Calculating route…"
                    : routeState === "error"
                      ? "Route unavailable"
                      : "Not calculated"}
                </p>
              )}
            </section>
          </div>
        )}
        {tab === "Activity" &&
          (request.latest_event_type ? (
            <ol className="selected-overview-activity">
              <li>
                <span aria-hidden="true" />
                <div>
                  <strong>{label(request.latest_event_type)}</strong>
                  {request.latest_event_at && (
                    <time>
                      {new Date(request.latest_event_at).toLocaleString()}
                    </time>
                  )}
                </div>
              </li>
            </ol>
          ) : (
            <p className="selected-overview-state selected-overview-state--empty">
              No recorded request activity is available yet.
            </p>
          ))}
      </div>
    </section>
  );
}
