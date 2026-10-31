import {
  ArrowRight,
  Car,
  Clock,
  Database,
  Info,
  Layers,
  MapPin,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { DashboardValue, DashboardWidget } from "./api";
import { colorFor } from "./dashboardColors";

function Breakdown({
  values,
  stacked = false,
}: {
  values: DashboardValue[];
  stacked?: boolean;
}) {
  const sum = values.reduce((total, item) => total + item.count, 0);
  const percent = (count: number) =>
    sum > 0 ? Math.round((count / sum) * 100) : 0;
  return (
    <>
      {stacked && sum > 0 && (
        <div className="drawer-stack" aria-hidden="true">
          {values.map((item, index) =>
            item.count > 0 ? (
              <span
                key={item.value}
                title={`${item.label}: ${item.count}`}
                style={{
                  flexGrow: item.count,
                  background: colorFor(item, index),
                }}
              />
            ) : null,
          )}
        </div>
      )}
      <ul className="drawer-breakdown">
        {values.map((item, index) => (
          <li
            key={item.value}
            className={item.count === 0 ? "is-zero" : undefined}
          >
            <div className="drawer-breakdown-row">
              <i style={{ background: colorFor(item, index) }} />
              <span>{item.label}</span>
              <strong>{item.count}</strong>
              <small>{percent(item.count)}%</small>
            </div>
            <div className="drawer-breakdown-track">
              <b
                style={{
                  width: `${percent(item.count)}%`,
                  background: colorFor(item, index),
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function DashboardDetailDrawer({
  title,
  icon: Icon,
  alert = false,
  widget,
  onClose,
}: {
  title: string;
  icon: LucideIcon;
  alert?: boolean;
  widget: DashboardWidget;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <aside
      className={`dashboard-detail${alert ? " is-alert" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} details`}
    >
      <header className="dashboard-detail-head">
        <div className="dashboard-detail-icon">
          <Icon />
        </div>
        <div className="dashboard-detail-heading">
          <span>{widget.scope}</span>
          <h2>{title}</h2>
        </div>
        <button
          ref={closeRef}
          className="dashboard-detail-close"
          type="button"
          onClick={onClose}
          aria-label="Close dashboard details"
        >
          <X />
        </button>
      </header>

      <div className="dashboard-detail-body">
        <section className="drawer-card drawer-summary">
          <div className="drawer-total">
            <strong>{widget.total}</strong>
            <span>Total</span>
          </div>
          <div className="drawer-summary-text">
            <span className="drawer-class">{widget.classification}</span>
            <p>{widget.description}</p>
          </div>
        </section>

        <section className="drawer-card">
          <h3>
            <Layers /> Exact breakdown <em>{widget.values.length}</em>
          </h3>
          <Breakdown values={widget.values} stacked />
        </section>

        {widget.secondary && widget.secondary.length > 0 && (
          <section className="drawer-card">
            <h3>
              <Car /> Vehicle types <em>{widget.secondary.length}</em>
            </h3>
            <Breakdown values={widget.secondary} />
          </section>
        )}

        {widget.recent && widget.recent.length > 0 && (
          <section className="drawer-card">
            <h3>
              <Clock /> Recent records <em>{widget.recent.length}</em>
            </h3>
            <ul className="drawer-recent">
              {widget.recent.map((item) => (
                <li key={item.id}>
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                  <div className="drawer-recent-meta">
                    <small>
                      <Clock />
                      {new Date(item.occurred_at).toLocaleString()}
                    </small>
                    {item.provenance && (
                      <small className="drawer-chip">{item.provenance}</small>
                    )}
                    {item.location === null && (
                      <small className="drawer-muted">
                        <MapPin />
                        Location not stored
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="drawer-card drawer-provenance">
          <h3>
            <Database /> Data provenance
          </h3>
          <p>
            <Info />
            {widget.provenance}
          </p>
        </section>
      </div>

      <footer className="dashboard-detail-foot">
        <Link to={widget.module_url}>
          Open full module <ArrowRight />
        </Link>
      </footer>
    </aside>
  );
}
