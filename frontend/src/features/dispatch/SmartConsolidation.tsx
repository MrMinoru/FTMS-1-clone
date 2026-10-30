import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  ClipboardList,
  Clock,
  Flag,
  Gauge,
  Layers,
  MapPin,
  Route,
  TrendingDown,
  Truck,
  User,
  X,
} from "lucide-react";
import type { ConsolidationResponse, DispatchPlan } from "../../services/dispatch";
import { humanize as label } from "../../utils/text";
import { SectionTitle, Stat } from "./DrawerParts";

const duration = (seconds: number | null) =>
  seconds === null ? "Unavailable" : `${Math.ceil(seconds / 60)} min`;
const distance = (meters: number | null) =>
  meters === null
    ? "Unavailable"
    : meters >= 1000
      ? `${(meters / 1000).toFixed(1)} km`
      : `${meters} m`;
const isPickup = (stopType: unknown) =>
  String(stopType).toUpperCase().includes("PICK");

export default function SmartConsolidation({
  loading,
  result,
  plan,
  busy,
  onKeepSeparate,
  onConfirm,
  onPrepare,
  currentRequestNumber,
}: {
  loading: boolean;
  result: ConsolidationResponse | null;
  plan: DispatchPlan | null;
  busy: boolean;
  onKeepSeparate: () => void;
  onConfirm: () => void;
  onPrepare: () => void;
  currentRequestNumber: string;
}) {
  const suggestion = result?.recommendation;
  const [reviewing, setReviewing] = useState(false);
  useEffect(() => setReviewing(false), [suggestion?.recommendation_token]);
  const compatible = suggestion?.requests.filter(
    (item) => item.request_number !== currentRequestNumber,
  ) ?? [];
  if (loading || (!plan && !suggestion)) return null;
  const utilization = suggestion
    ? Math.min(100, Math.max(0, Number(suggestion.route.capacity_utilization_percent) || 0))
    : 0;
  return (
    <section className="dx-card dx-consolidation" aria-label="Consolidation Opportunity">
      <SectionTitle
        icon={Layers}
        aside={suggestion && !plan ? `${suggestion.requests.length} requests` : undefined}
      >
        Consolidation Opportunity
      </SectionTitle>
      {plan ? (
        <>
          <div className="dx-consolidation__confirmed">
            <span className="dx-avatar dx-avatar--green" aria-hidden="true">
              <CheckCheck />
            </span>
            <div>
              <strong>Confirmed Consolidated Dispatch</strong>
              <p>
                {plan.stops.length / 2} requests · {plan.driver.full_name} ·{" "}
                {plan.vehicle.display_name}
              </p>
            </div>
          </div>
          <ol className="dx-stops">
            {plan.stops.map((stop) => (
              <li key={`${stop.sequence}-${stop.transport_request_id}`}>
                <span
                  className={`dx-stops__dot${isPickup(stop.stop_type) ? "" : " dx-stops__dot--end"}`}
                  aria-hidden="true"
                >
                  {isPickup(stop.stop_type) ? <MapPin /> : <Flag />}
                </span>
                <div>
                  <b>
                    {stop.sequence}. {label(stop.stop_type)} · {stop.request_number}
                  </b>
                  <small>{stop.label}</small>
                </div>
              </li>
            ))}
          </ol>
          <div className="dx-consolidation__actions">
            <button className="btn btn-primary" disabled={busy} onClick={onPrepare}>
              <ClipboardList aria-hidden="true" />
              Prepare Consolidated Dispatch
            </button>
          </div>
        </>
      ) : suggestion ? (
        <>
          <p className="dx-consolidation__lead">
            <b>{suggestion.requests.length} compatible delivery requests</b> can share one trip.
          </p>
          <div className="dx-consolidation__context">
            <div>
              <small>Current request</small>
              <span className="dx-token dx-token--current">{currentRequestNumber}</span>
            </div>
            <ArrowRight aria-hidden="true" />
            <div>
              <small>Can be consolidated with</small>
              <span className="dx-token-row">
                {compatible.map((item) => (
                  <span className="dx-token" key={item.request_number}>{item.request_number}</span>
                ))}
              </span>
            </div>
          </div>
          <dl className="dx-stats dx-stats--2">
            <Stat icon={Truck} tone="teal" name="Vehicle" value={suggestion.vehicle.display_name} detail={suggestion.vehicle.plate_number} />
            <Stat icon={User} tone="maroon" name="Driver" value={suggestion.driver.full_name} detail={suggestion.driver.driver_code} />
            <Stat icon={Clock} tone="neutral" name="Separate travel" value={duration(suggestion.route.separate.travel_time_seconds)} />
            <Stat icon={Route} tone="amber" name="Consolidated travel" value={duration(suggestion.route.consolidated.travel_time_seconds)} />
            <Stat
              icon={TrendingDown}
              tone="green"
              name="Estimated reduction"
              value={duration(suggestion.route.difference.travel_time_seconds)}
              detail={distance(suggestion.route.difference.distance_meters)}
            />
          </dl>
          <h4 className="dx-subtitle">Pickup/Delivery Sequence</h4>
          <ol className="dx-stops">
            {suggestion.route.stops.map((stop) => {
              const load = Number(stop.load_change_kg);
              return (
                <li key={`${stop.sequence}-${stop.request_id}`}>
                  <span
                    className={`dx-stops__dot${isPickup(stop.stop_type) ? "" : " dx-stops__dot--end"}`}
                    aria-hidden="true"
                  >
                    {isPickup(stop.stop_type) ? <MapPin /> : <Flag />}
                  </span>
                  <div>
                    <b>
                      {stop.sequence}. {label(stop.stop_type)} · {stop.request_number}
                    </b>
                    <small>{stop.label}</small>
                  </div>
                  <em className={`dx-load${load > 0 ? " dx-load--up" : " dx-load--down"}`}>
                    {load > 0 ? "+" : ""}
                    {stop.load_change_kg} kg
                  </em>
                </li>
              );
            })}
          </ol>
          {!reviewing ? (
            <div className="dx-consolidation__actions">
              <button className="btn btn-primary" onClick={() => setReviewing(true)}>
                <ClipboardList aria-hidden="true" />
                Review Consolidation
              </button>
            </div>
          ) : (
            <div className="dx-consolidation__review">
              <div className="dx-capacity">
                <div className="dx-capacity__head">
                  <span><Gauge aria-hidden="true" /> Peak load</span>
                  <b>{suggestion.route.peak_load_kg} / {suggestion.route.capacity_kg} kg</b>
                </div>
                <div
                  className="dx-capacity__bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={utilization}
                  aria-label="Capacity utilization"
                >
                  <span style={{ width: `${utilization}%` }} />
                </div>
                <small>{suggestion.route.capacity_utilization_percent}% capacity utilization</small>
              </div>
              <dl className="dx-stats dx-stats--2">
                <Stat icon={Route} tone="neutral" name="Separate distance" value={distance(suggestion.route.separate.distance_meters)} />
                <Stat icon={Route} tone="amber" name="Consolidated distance" value={distance(suggestion.route.consolidated.distance_meters)} />
              </dl>
              <h4 className="dx-subtitle">Why consolidate?</h4>
              <ul className="dx-why">
                {suggestion.explanation.map((item) => (
                  <li key={item}>
                    <span aria-hidden="true"><Check /></span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="dx-inline-note">
                Multi-stop geometry unavailable; no route line is drawn. Metrics use the TomTom road matrix.
              </p>
              <div className="dx-consolidation__actions">
                <button className="btn btn-outline-secondary" onClick={onKeepSeparate}>
                  <X aria-hidden="true" />
                  Keep Separate
                </button>
                <button className="btn btn-primary" disabled={busy} onClick={onConfirm}>
                  <CheckCheck aria-hidden="true" />
                  Confirm Consolidation
                </button>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
