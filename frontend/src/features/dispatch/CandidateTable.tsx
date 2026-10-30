import { useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Fuel,
  Gauge,
  Info,
  Layers,
  Sparkles,
  Tag,
  Truck,
  User,
  UserX,
  Users,
  type LucideIcon,
} from "lucide-react";
import { SectionTitle, Stat } from "./DrawerParts";
import type {
  CandidateComparison,
  FuelEstimate,
  RecommendationResponse,
} from "../../services/dispatch";
import { humanize as label } from "../../utils/text";

const PAGE_SIZE = 10;
const duration = (seconds: number | null) =>
  seconds === null ? "Unavailable" : `${Math.ceil(seconds / 60)} min`;
const distance = (meters: number | null) =>
  meters === null
    ? "Unavailable"
    : meters >= 1000
      ? `${(meters / 1000).toFixed(1)} km`
      : `${meters} m`;
const basisLabels: Record<string, string> = {
  CURRENT_AI: "Current AI",
  HISTORICAL_AI_BASELINE: "Historical AI Baseline",
  FLEET_REFERENCE_BASELINE: "Fleet Reference Baseline",
  UNAVAILABLE: "Unavailable",
};
const compactBasisLabels: Record<string, string> = {
  CURRENT_AI: "Current AI",
  HISTORICAL_AI_BASELINE: "Historical AI",
  FLEET_REFERENCE_BASELINE: "Fleet Reference",
  UNAVAILABLE: "Unavailable",
};
const gradeLabels: Record<string, string> = {
  UNLEADED_91: "Unleaded 91",
  PREMIUM_95: "Premium 95",
  PREMIUM_97: "Premium 97",
  REGULAR_DIESEL: "Regular Diesel",
  PREMIUM_DIESEL: "Premium Diesel",
};
const reasonLabels: Record<string, string> = {
  FUEL_GRADE_NOT_RECORDED: "Fuel grade not recorded",
  NO_VALID_PREFERRED_PARTNER_PRICE: "No valid Shell partner price",
  INSUFFICIENT_ELIGIBLE_SAME_VEHICLE_HISTORY: "Insufficient vehicle fuel history",
  FUEL_RATE_UNAVAILABLE: "Fuel rate unavailable",
  INVALID_TRAVEL_DURATION: "Travel duration unavailable",
  INVALID_TRAFFIC_AWARE_TRAVEL_TIME: "Travel duration unavailable",
};
const value = (input: string | null | undefined, suffix: string) =>
  input ? `${input}${suffix}` : "Unavailable";
export const fuelBasisLabel = (basis: string | null | undefined) =>
  basisLabels[basis ?? ""] ?? "Unavailable";
export const fuelGradeLabel = (grade: string | null | undefined) =>
  gradeLabels[grade ?? ""] ?? "Not recorded";
export const fuelReasonLabel = (reason: string | null | undefined) =>
  reasonLabels[reason ?? ""] ?? "Fuel information unavailable";

export function FuelAdvisory({ estimate }: { estimate: FuelEstimate }) {
  const historicalDetail =
    estimate.fuel_rate_basis === "HISTORICAL_AI_BASELINE" &&
    (estimate.history_sample_count ?? 0) > 0
      ? `Based on ${estimate.history_sample_count} vehicle predictions`
      : estimate.fuel_rate_basis === "FLEET_REFERENCE_BASELINE"
        ? "Configured fleet reference"
        : undefined;
  return (
    <section className="dx-card" aria-label="Fuel and Cost">
      <SectionTitle icon={Fuel}>Fuel &amp; Cost</SectionTitle>
      <dl className="dx-stats dx-stats--3">
        <Stat icon={Gauge} tone="teal" name="Fuel Rate" value={value(estimate.fuel_rate_lph, " L/h")} />
        <Stat icon={Info} tone="neutral" name="Rate Basis" value={fuelBasisLabel(estimate.fuel_rate_basis)} detail={historicalDetail} />
        <Stat icon={Droplets} tone="teal" name="Estimated Fuel" value={value(estimate.estimated_fuel_liters, " L")} />
        <Stat icon={Tag} tone="amber" name="Fuel Grade" value={fuelGradeLabel(estimate.fuel_grade)} />
        <Stat
          icon={Banknote}
          tone="amber"
          name="Shell Reference Price"
          value={estimate.price_per_liter ? `₱${estimate.price_per_liter}/L` : "Unavailable"}
          detail={estimate.price_provider === "ShellPH" ? "Shell" : undefined}
        />
        <Stat
          icon={Banknote}
          tone="green"
          name="Estimated Fuel Cost"
          value={estimate.estimated_fuel_cost_php ? `₱${estimate.estimated_fuel_cost_php}` : "Unavailable"}
        />
      </dl>
      {estimate.status === "UNAVAILABLE" && (
        <p className="dx-inline-note">
          <Info aria-hidden="true" />
          {fuelReasonLabel(estimate.reason)}
        </p>
      )}
    </section>
  );
}
const reasonLabel = (reason: string) => ({
  NUMBER_CODING_RESTRICTION: "Number Coding Restriction",
  NUMBER_CODING_UNKNOWN: "Number Coding Needs Verification",
}[reason] ?? label(reason));
const reasonSummary = (reason: string) => ({
  NUMBER_CODING_RESTRICTION: "Number coding restriction applies for the scheduled pickup time.",
  NUMBER_CODING_UNKNOWN: "Number coding eligibility could not be verified.",
}[reason]);

function Pagination({
  page,
  total,
  onPage,
}: {
  page: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  return (
    <nav className="dispatch-pagination" aria-label="Pagination">
      <span>
        Showing {start}–{Math.min(page * PAGE_SIZE, total)} of {total}
      </span>
      <div>
        <button
          className="btn btn-outline-secondary" type="button"
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
        >
          <ChevronLeft aria-hidden="true" />
          Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          className="btn btn-outline-secondary" type="button"
          onClick={() => onPage(page + 1)}
          disabled={page === pages}
        >
          Next
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export default function CandidateTable({
  items,
  limited,
}: {
  items: CandidateComparison[];
  limited: boolean;
}) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [items]);
  const visible = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <section className="dx-candidates" aria-label="Candidate Comparison">
      <dl className="dx-stats dx-stats--3">
        <Stat icon={Layers} tone="maroon" name="Candidate pairs" value={String(items.length)} />
        <Stat icon={Users} tone="teal" name="Eligible drivers" value={String(new Set(items.map((item) => item.driver.id)).size)} />
        <Stat icon={Truck} tone="amber" name="Eligible vehicles" value={String(new Set(items.map((item) => item.vehicle.id)).size)} />
      </dl>
      {items.length === 0 ? (
        <div className="dx-empty">
          <span className="dx-empty__icon" aria-hidden="true">
            <Users />
          </span>
          <strong>No feasible candidates</strong>
          <p>No driver and vehicle pair passed the GIS checks for this request.</p>
        </div>
      ) : (
        <div className="dx-card dx-card--flush">
          <div className="dispatch-table-scroll table-responsive">
            <table className="dx-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Vehicle</th>
                  <th>Type / Capacity</th>
                  <th>Travel / Distance</th>
                  <th>Fuel</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item, index) => (
                  <tr
                    key={`${item.driver.id}-${item.vehicle.id}-${(page - 1) * PAGE_SIZE + index}`}
                    className={item.result === "RECOMMENDED" ? "is-recommended" : undefined}
                  >
                    <td>
                      <div className="dx-cell">
                        <span className="dx-cell__icon" aria-hidden="true"><User /></span>
                        <div>
                          <b>{item.driver.full_name}</b>
                          <small>{item.driver.driver_code}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="dx-cell">
                        <span className="dx-cell__icon dx-cell__icon--teal" aria-hidden="true"><Car /></span>
                        <div>
                          <b>{item.vehicle.display_name}</b>
                          <small>{item.vehicle.plate_number}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b>{label(item.vehicle.vehicle_type)}</b>
                      <small>{item.vehicle.passenger_capacity ?? "—"} pax</small>
                    </td>
                    <td>
                      <b>{duration(item.travel_time_seconds)}</b>
                      <small>
                        {distance(item.distance_meters)}
                        {item.traffic_delay_seconds
                          ? ` · +${duration(item.traffic_delay_seconds)}`
                          : ""}
                      </small>
                    </td>
                    <td className="dispatch-candidate-fuel">
                      <b>{value(item.fuel_estimate?.estimated_fuel_liters, " L")}</b>
                      <small>
                        {item.fuel_estimate?.estimated_fuel_cost_php
                          ? `₱${item.fuel_estimate.estimated_fuel_cost_php} est.`
                          : "Cost unavailable"}
                      </small>
                      <small>
                        {compactBasisLabels[item.fuel_estimate?.fuel_rate_basis ?? ""] ?? "Unavailable"}
                      </small>
                    </td>
                    <td>
                      <span className={`dx-pill dx-pill--${item.result.toLowerCase()}`}>
                        {item.result === "RECOMMENDED" && <Sparkles aria-hidden="true" />}
                        {label(item.result)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={items.length} onPage={setPage} />
        </div>
      )}
      {limited && (
        <p className="dx-inline-note">
          <Info aria-hidden="true" />
          Comparison is limited to the validated candidates returned within the
          matrix scope.
        </p>
      )}
    </section>
  );
}

type Exclusion = RecommendationResponse["excluded_candidates"][string][number];

export function ExclusionsPanel({ items }: { items: Exclusion[] }) {
  const groups = useMemo(() => {
    const grouped = new Map<
      string,
      { kind: Exclusion["kind"]; reason: string; items: Exclusion[] }
    >();
    for (const item of items) {
      const key = `${item.kind}:${item.reason}`;
      const group = grouped.get(key) ?? {
        kind: item.kind,
        reason: item.reason,
        items: [],
      };
      if (!group.items.some((entry) => entry.code === item.code))
        group.items.push(item);
      grouped.set(key, group);
    }
    return [...grouped.values()];
  }, [items]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pages, setPages] = useState<Record<string, number>>({});
  useEffect(() => {
    setExpanded(null);
    setPages({});
  }, [items]);
  const kinds: Record<"DRIVER" | "VEHICLE", { title: string; plural: string; icon: LucideIcon }> = {
    DRIVER: { title: "Excluded Drivers", plural: "drivers", icon: UserX },
    VEHICLE: { title: "Excluded Vehicles", plural: "vehicles", icon: Truck },
  };
  return (
    <section className="dx-exclusions" aria-label="Exclusions">
      {(["DRIVER", "VEHICLE"] as const).map((kind) => {
        const kindGroups = groups.filter((group) => group.kind === kind);
        const meta = kinds[kind];
        const total = kindGroups.reduce((sum, group) => sum + group.items.length, 0);
        return (
          <div className="dx-card" key={kind}>
            <SectionTitle icon={meta.icon} aside={`${total} total`}>
              {meta.title}
            </SectionTitle>
            {kindGroups.length === 0 ? (
              <p className="dx-inline-note dx-inline-note--ok">
                <Check aria-hidden="true" />
                No excluded {meta.plural}.
              </p>
            ) : (
              <div className="dx-exclusion-groups">
                {kindGroups.map((group) => {
                  const key = `${kind}:${group.reason}`;
                  const open = expanded === key;
                  const page = pages[key] ?? 1;
                  return (
                    <article key={key} className={open ? "is-open" : undefined}>
                      <button
                        className="dx-exclusion-toggle" type="button"
                        aria-expanded={open}
                        onClick={() => setExpanded(open ? null : key)}
                      >
                        <span className="dx-exclusion-toggle__title">{reasonLabel(group.reason)}</span>
                        <b className="dx-count">{group.items.length}</b>
                        <small>{open ? "Hide details" : `View ${meta.plural}`}</small>
                        <ChevronDown aria-hidden="true" />
                      </button>
                      {open && (
                        <div className="dx-exclusion-list">
                          {reasonSummary(group.reason) && (
                            <p className="dx-inline-note">
                              <Info aria-hidden="true" />
                              {reasonSummary(group.reason)}
                            </p>
                          )}
                          {group.items
                            .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                            .map((item) => (
                              <div className="dx-exclusion-item" key={item.code}>
                                <span className="dx-cell__icon dx-cell__icon--red" aria-hidden="true">
                                  {kind === "DRIVER" ? <UserX /> : <Car />}
                                </span>
                                <div>
                                  <b>{item.name}</b>
                                  <small>{item.code}</small>
                                  {item.details.length > 0 && (
                                    <div className="dx-exclusion-item__details">
                                      {item.details.map((detail) => (
                                        <span key={detail}>{detail}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          {group.items.length > PAGE_SIZE && (
                            <Pagination
                              page={page}
                              total={group.items.length}
                              onPage={(next) =>
                                setPages((current) => ({
                                  ...current,
                                  [key]: next,
                                }))
                              }
                            />
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
