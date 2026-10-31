import { Link } from "react-router-dom";
import {
  BarChart3,
  ClipboardList,
  CalendarCheck,
  Truck,
  Wrench,
  ShieldAlert,
  Radio,
  Fuel,
  ChevronRight,
} from "lucide-react";

const reports = [
  {
    title: "Transport Request Summary",
    description: "Created requests, decisions, dispatch readiness, and filtered request details.",
    to: "/reports/transport-requests",
    icon: ClipboardList,
  },
  {
    title: "Dispatch & Trip Execution",
    description: "Confirmed assignments, driver acceptance, and actual trip execution.",
    to: "/reports/dispatch-trips",
    icon: CalendarCheck,
  },
  {
    title: "Fleet Assignment Summary",
    description: "Vehicle and driver assignment reporting and utilization metrics.",
    to: "/reports/fleet-assignments",
    icon: Truck,
  },
  {
    title: "Inspection & Maintenance",
    description: "Pre/post trip inspection outcomes, defects, and maintenance activity.",
    to: "/reports/inspection-maintenance",
    icon: Wrench,
  },
  {
    title: "Safety, Geofence & SOS Activity",
    description: "Driver harsh driving events, geofence boundary transitions, and SOS alerts.",
    to: "/reports/safety-geofence",
    icon: ShieldAlert,
  },
  {
    title: "Device & Telemetry Availability",
    description: "Device registry, OBD/GNSS signal availability, and telemetry heartbeat.",
    to: "/reports/device-telemetry",
    icon: Radio,
  },
  {
    title: "Fuel Predictions & Reference Data",
    description: "Predicted fuel rates, fleet reference baselines, and partner fuel prices.",
    to: "/reports/fuel-reference",
    icon: Fuel,
  },
] as const;

export default function ReportsPage() {
  return (
    <main className="reports-page">
      {/* Sticky Top Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <BarChart3 />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Intelligence / Reports</p>
              <h1 className="page-banner__title">Operational Reports &amp; Analytics</h1>
            </div>
          </header>
        </div>
      </div>

      <section className="report-catalog" aria-label="Report catalog">
        {reports.map(({ title, description, to, icon: Icon }) => (
          <article className="report-card card is-active" key={title}>
            <div className="report-card-top">
              <div className="report-card-icon">
                <Icon size={22} />
              </div>
              <div className="report-card-body">
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </div>
            <Link to={to} className="report-card-link" aria-label="Open report">
              <span>Generate Report</span>
              <ChevronRight size={15} />
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
