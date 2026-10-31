import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Eye,
  FileText,
  Flag,
  Globe,
  Hash,
  Hourglass,
  Inbox,
  MapPin,
  Navigation,
  RefreshCw,
  Send,
  Settings2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Tag,
  Timer,
  Truck,
  User,
  XCircle,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadDispatchTripCsv,
  downloadDispatchTripXlsx,
  downloadDispatchTripPdf,
  fetchDispatchTripReport,
  type DispatchReportFilters,
  type DispatchReportRow,
  type DispatchTripReport,
} from "./api";
import {
  formatDateTime,
  getManilaDate,
  ReportDateRangeFilter,
  ReportDrawerShell,
  ReportHeaderBanner,
  ReportPaginationFooter,
  ReportRowsSelect,
  ReportSearchInput,
  ReportPrintSheet,
  ReportSelectDropdown,
  ReportUnifiedBreakdownCard,
} from "./ReportCommon";

const initial = (): DispatchReportFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  page: 1,
  page_size: 15,
});

const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const duration = (seconds: number | null) =>
  seconds === null
    ? "—"
    : `${Math.floor(seconds / 3600) ? `${Math.floor(seconds / 3600)}h ` : ""}${Math.floor((seconds % 3600) / 60)}m`;

const getExecutionStatusConfig = (status?: string | null) => {
  const norm = (status || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (norm.includes("assign")) {
    return { toneClass: "assigned", icon: Clock };
  }
  if (norm.includes("accept")) {
    return { toneClass: "accepted", icon: CheckCircle2 };
  }
  if (norm.includes("transit") || norm.includes("progress")) {
    return { toneClass: "in-progress", icon: Navigation };
  }
  if (norm.includes("complete")) {
    return { toneClass: "completed", icon: CheckCircle2 };
  }
  if (norm.includes("cancel") || norm.includes("abort")) {
    return { toneClass: "cancelled", icon: XCircle };
  }
  return { toneClass: "assigned", icon: Activity };
};

function DetailDrawer({
  row,
  close,
}: {
  row: DispatchReportRow;
  close: () => void;
}) {
  const stages: [string, string | null, typeof CalendarCheck][] = [
    ["Confirmed", row.confirmed_at, CalendarCheck],
    ["Accepted", row.accepted_at, CheckCircle2],
    ["Execution started", row.execution_started_at, Navigation],
    ["Pickup arrived", row.pickup_arrived_at, MapPin],
    ["Pickup departed", row.pickup_departed_at, Send],
    ["Destination arrived", row.destination_arrived_at, Flag],
    ["Completed", row.completed_at, CheckCircle2],
  ];

  const durations: [string, string, typeof Clock][] = [
    ["Assignment → Acceptance", "assignment_to_acceptance", Clock],
    ["Acceptance → Start", "acceptance_to_start", Clock],
    ["Start → Pickup", "start_to_pickup", Clock],
    ["Pickup Dwell", "pickup_dwell", Hourglass],
    ["Pickup → Destination", "pickup_to_destination", Navigation],
    ["Destination → Completion", "destination_to_completion", Clock],
    ["Execution Duration", "execution_duration", Timer],
    ["Assignment → Completion", "assignment_to_completion", Timer],
  ];

  return (
    <ReportDrawerShell
      label="Assignment details"
      title={row.request_number}
      subtitle="Dispatch assignment"
      badge={row.execution_status_label}
      icon={Send}
      close={close}
    >
      <section className="report-drawer-card">
        <h3 className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <ClipboardList size={14} />
          </span>
          <span>Assignment</span>
        </h3>
        <dl>
          <div>
            <dt>
              <Hash size={11} aria-hidden="true" />
              <span>Request</span>
            </dt>
            <dd>
              <Link to={`/transport-requests/${row.request_id}`}>
                {row.request_number}
              </Link>
            </dd>
          </div>
          <div>
            <dt>
              <Sliders size={11} aria-hidden="true" />
              <span>Selection</span>
            </dt>
            <dd>{row.selection_mode_label}</dd>
          </div>
          <div>
            <dt>
              <AlertCircle size={11} aria-hidden="true" />
              <span>Manual override reason</span>
            </dt>
            <dd>{row.manual_override_reason || "—"}</dd>
          </div>
          <div>
            <dt>
              <ShieldCheck size={11} aria-hidden="true" />
              <span>Confirmed by</span>
            </dt>
            <dd>{row.confirmed_by}</dd>
          </div>
        </dl>
      </section>

      <section className="report-drawer-card">
        <h3 className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Truck size={14} />
          </span>
          <span>Driver & vehicle</span>
        </h3>
        <dl>
          <div>
            <dt>
              <User size={11} aria-hidden="true" />
              <span>Driver</span>
            </dt>
            <dd>
              {row.driver.name} · {row.driver.code}
            </dd>
          </div>
          <div>
            <dt>
              <Truck size={11} aria-hidden="true" />
              <span>Vehicle</span>
            </dt>
            <dd>
              {row.vehicle.name} · {row.vehicle.identifier}
            </dd>
          </div>
        </dl>
      </section>

      <section className="report-drawer-card">
        <h3 className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Activity size={14} />
          </span>
          <span>Execution</span>
        </h3>
        <dl>
          {stages.map(([label, value, StageIcon]) => (
            <div key={label}>
              <dt>
                <StageIcon size={11} aria-hidden="true" />
                <span>{label}</span>
              </dt>
              <dd>{dateTime(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="report-drawer-card">
        <h3 className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Timer size={14} />
          </span>
          <span>Durations</span>
        </h3>
        <dl>
          {durations.map(([label, key, DurationIcon]) => (
            <div key={key}>
              <dt>
                <DurationIcon size={11} aria-hidden="true" />
                <span>{label}</span>
              </dt>
              <dd>{duration(row.durations[key])}</dd>
            </div>
          ))}
        </dl>
      </section>
    </ReportDrawerShell>
  );
}

export default function DispatchTripReportPage() {
  const [filters, setFilters] = useState<DispatchReportFilters>(initial);
  const [preset, setPreset] = useState("30");
  const [report, setReport] = useState<DispatchTripReport | null>(null);
  const [selected, setSelected] = useState<DispatchReportRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printRecords, setPrintRecords] = useState<DispatchReportRow[] | null>(null);

  useEffect(() => {
    const handleBeforePrint = () => {
      if (report && !printRecords) {
        setPrintRecords(report.details.results);
      }
    };
    const handleAfterPrint = () => {
      setPrintRecords(null);
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [report, printRecords]);

  const handlePrint = async () => {
    if (!report) return;
    if (report.details.count <= report.details.results.length) {
      flushSync(() => {
        setPrintRecords(report.details.results);
      });
      setTimeout(() => window.print(), 100);
      return;
    }

    setIsPreparingPrint(true);
    try {
      const totalPages = Math.ceil(report.details.count / 100);
      const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
      const responses = await Promise.all(
        pages.map((p) =>
          fetchDispatchTripReport({
            ...filters,
            page: p,
            page_size: 100,
          })
        )
      );
      const allResults = responses.flatMap((r) => r.details.results);
      flushSync(() => {
        setPrintRecords(allResults);
      });
      setTimeout(() => window.print(), 150);
    } catch (err) {
      console.error("Failed to load all records for printing:", err);
      flushSync(() => {
        setPrintRecords(report.details.results);
      });
      setTimeout(() => window.print(), 100);
    } finally {
      setIsPreparingPrint(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchDispatchTripReport(filters)
      .then((value) => {
        if (active) setReport(value);
      })
      .catch(() => {
        if (active) setError("Unable to load this report.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const setFilter = (
    key: keyof DispatchReportFilters,
    value: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [key]: value || undefined,
      page: key === "page" ? Number(value) : 1,
    }));
  };

  const setRange = (value: string) => {
    setPreset(value);
    if (value !== "custom") {
      setLoading(true);
      setFilters((old) => ({
        ...old,
        date_from: getManilaDate(-(Number(value) - 1)),
        date_to: getManilaDate(),
        page: 1,
      }));
    }
  };

  return (
    <main className="reports-page transport-report">
      {/* Sticky Top Header Wrap */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <ReportHeaderBanner
            icon={Compass}
            title="Dispatch & Trip Execution"
            crumbCurrent="Dispatch & Trip Execution"
            onExportCsv={() => downloadDispatchTripCsv(filters)}
            onExportXlsx={() => downloadDispatchTripXlsx(filters)}
            onExportPdf={() => downloadDispatchTripPdf(filters)}
            onPrint={handlePrint}
          />
        </div>

        {/* Filters Toolbar */}
        <section className="report-filters" aria-label="Report filters">
          <ReportDateRangeFilter
            preset={preset}
            dateFrom={filters.date_from}
            dateTo={filters.date_to}
            onPresetChange={setRange}
            onDateFromChange={(val) => setFilter("date_from", val)}
            onDateToChange={(val) => setFilter("date_to", val)}
          />

          <ReportSearchInput
            label="Search"
            ariaLabel="Search"
            placeholder="Request, driver, vehicle"
            value={filters.search ?? ""}
            onChange={(val) => setFilter("search", val)}
          />

          <ReportSelectDropdown
            label="Vehicle"
            ariaLabel="vehicle"
            icon={Truck}
            value={String(filters.vehicle ?? "")}
            options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
            onChange={(val) => setFilter("vehicle", val)}
          />

          <ReportSelectDropdown
            label="Driver"
            ariaLabel="driver"
            icon={User}
            value={String(filters.driver ?? "")}
            options={[{ value: "", label: "All" }, ...(report?.choices.drivers || [])]}
            onChange={(val) => setFilter("driver", val)}
          />

          <ReportSelectDropdown
            label="Execution status"
            ariaLabel="execution_status"
            icon={Activity}
            value={String(filters.execution_status ?? "")}
            options={[{ value: "", label: "All" }, ...(report?.choices.execution_statuses || [])]}
            onChange={(val) => setFilter("execution_status", val)}
          />

          <ReportSelectDropdown
            label="Selection mode"
            ariaLabel="selection_mode"
            icon={Sliders}
            value={String(filters.selection_mode ?? "")}
            options={[{ value: "", label: "All" }, ...(report?.choices.selection_modes || [])]}
            onChange={(val) => setFilter("selection_mode", val)}
          />

          <button
            className="report-reset-btn report-reset"
            type="button"
            onClick={() => {
              setPreset("30");
              setLoading(true);
              setError("");
              setFilters(initial());
            }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </section>

        {/* Metadata Bar & KPIs when loaded */}
        {!loading && report && (
          <>
            <section className="report-metadata">
              <span className="report-meta-chip">
                <Clock size={12} className="meta-icon" aria-hidden="true" />
                <span>
                  Generated {dateTime(report.meta.generated_at)} by {report.meta.generated_by}
                </span>
              </span>
              <span className="report-meta-chip">
                <Globe size={12} className="meta-icon" aria-hidden="true" />
                <span>Timezone: Asia/Manila</span>
              </span>
              <span className="report-meta-chip">
                <Calendar size={12} className="meta-icon" aria-hidden="true" />
                <span>Date basis: Confirmed at</span>
              </span>
            </section>

            <section className="report-kpis" aria-label="Report summary">
              {[
                ["Assignments Confirmed", String(report.summary.assignments_confirmed)],
                ["Driver Acceptances", String(report.summary.driver_acceptances)],
                ["Trips In Progress · Current", String(report.summary.trips_in_progress)],
                ["Completed Trips", String(report.summary.completed_trips)],
                [
                  "Avg Execution Duration",
                  duration(report.summary.average_execution_duration_seconds),
                ],
              ].map(([label, value]) => (
                <article key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </article>
              ))}
            </section>
          </>
        )}
      </div>

      {loading && <LoadingIndicator variant="card" message="Loading report…" />}

      {!loading && error && (
        <section className="report-state">
          <p>{error}</p>
          <button
            type="button"
            className="report-action-btn"
            style={{ color: "#8f1d35", borderColor: "#8f1d35", background: "#fdf2f4" }}
            onClick={() => {
              setLoading(true);
              setError("");
              setFilters((old) => ({ ...old }));
            }}
          >
            Retry
          </button>
        </section>
      )}

      {/* Scrollable Content Body */}
      {!loading && report && (
        <div className="report-scrollable-body">
          {/* Unified Expandable Breakdown Card */}
          <ReportUnifiedBreakdownCard
            title="Distribution Breakdowns"
            subtitle="By execution status & assignment selection"
            sections={[
              {
                title: "Current Execution Status",
                icon: Activity,
                rows: report.breakdowns.by_execution_status,
                total: report.summary.assignments_confirmed,
              },
              {
                title: "Assignment Selection",
                icon: Sliders,
                rows: report.breakdowns.by_selection_mode,
                total: report.summary.assignments_confirmed,
              },
            ]}
          />

          {/* Table Card */}
          <section className="report-table-card card">
            <div className="report-table-heading">
              <div className="report-table-heading-left">
                <div className="report-table-icon-wrap">
                  <Send size={18} aria-hidden="true" />
                </div>
                <div className="report-table-title-group">
                  <h2>Assignment details</h2>
                  <span className="report-table-count-badge">
                    {report.details.count} matching assignments
                  </span>
                </div>
              </div>

              <ReportRowsSelect
                value={filters.page_size}
                onChange={(size) => setFilter("page_size", size)}
              />
            </div>

            <div className="report-table-scroll table-responsive">
              <table className="table report-table report-table--dispatch">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Hash className="th-ic" size={13} aria-hidden="true" />
                        <span>Request</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <User className="th-ic" size={13} aria-hidden="true" />
                        <span>Driver</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Truck className="th-ic" size={13} aria-hidden="true" />
                        <span>Vehicle</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Sliders className="th-ic" size={13} aria-hidden="true" />
                        <span>Selection</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Activity className="th-ic" size={13} aria-hidden="true" />
                        <span>Execution Status</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Calendar className="th-ic" size={13} aria-hidden="true" />
                        <span>Confirmed</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
                        <span>Accepted</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Clock className="th-ic" size={13} aria-hidden="true" />
                        <span>Started</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
                        <span>Completed</span>
                      </span>
                    </th>
                    <th className="text-end report-th-action">
                      <span className="th-content th-content--end">
                        <Settings2 className="th-ic" size={13} aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.details.results.map((row) => {
                    const statusCfg = getExecutionStatusConfig(
                      row.execution_status || row.execution_status_label,
                    );
                    const StatusIcon = statusCfg.icon;
                    const isOptimized = (row.selection_mode || "")
                      .toLowerCase()
                      .includes("opt");

                    const confirmedDt = formatDateTime(row.confirmed_at);
                    const acceptedDt = formatDateTime(row.accepted_at);
                    const startedDt = formatDateTime(row.execution_started_at);
                    const completedDt = formatDateTime(row.completed_at);

                    return (
                      <tr key={row.id} className="report-table-row">
                        <td>
                          <div className="report-code-cell">
                            <span className="request-code-badge">
                              <FileText size={12} className="request-code-icon" aria-hidden="true" />
                              <span>{row.request_number}</span>
                            </span>
                            {row.request_type_label && (
                              <span className="report-category-chip">
                                <Tag size={11} className="chip-ic" aria-hidden="true" />
                                <span>{row.request_type_label}</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="report-entity-cell">
                            <div className="report-entity-main">
                              <span
                                className="report-avatar-mini report-avatar-mini--driver"
                                aria-hidden="true"
                              >
                                <User size={12} />
                              </span>
                              <span className="report-entity-name">{row.driver.name}</span>
                            </div>
                            <span className="report-entity-code">{row.driver.code}</span>
                          </div>
                        </td>
                        <td>
                          <div className="report-entity-cell">
                            <div className="report-entity-main">
                              <span
                                className="report-avatar-mini report-avatar-mini--vehicle"
                                aria-hidden="true"
                              >
                                <Truck size={12} />
                              </span>
                              <span className="report-entity-name">{row.vehicle.name}</span>
                            </div>
                            <div className="report-vehicle-badges">
                              <span className="report-entity-code">
                                {row.vehicle.identifier}
                              </span>
                              {row.vehicle.plate_number && (
                                <span className="report-plate-badge">
                                  {row.vehicle.plate_number}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`report-selection-pill report-selection-pill--${
                              isOptimized ? "optimized" : "manual"
                            }`}
                          >
                            {isOptimized ? (
                              <Sparkles
                                size={11}
                                className="selection-pill-ic"
                                aria-hidden="true"
                              />
                            ) : (
                              <Sliders
                                size={11}
                                className="selection-pill-ic"
                                aria-hidden="true"
                              />
                            )}
                            <span>{row.selection_mode_label}</span>
                          </span>
                        </td>
                        <td>
                          <span
                            className={`report-status-pill report-status-pill--${statusCfg.toneClass}`}
                          >
                            <StatusIcon
                              size={11}
                              className="status-pill-icon"
                              aria-hidden="true"
                            />
                            <span>{row.execution_status_label}</span>
                          </span>
                        </td>
                        <td className="report-td-date">
                          {!row.confirmed_at ? (
                            <span className="report-dash">—</span>
                          ) : (
                            <div className="report-date-cell">
                              <div className="report-date-line">
                                <Calendar size={11} className="date-icon" aria-hidden="true" />
                                <span className="date-main">{confirmedDt.date}</span>
                              </div>
                              {confirmedDt.time && (
                                <div className="report-time-line">
                                  <Clock size={10} className="time-icon" aria-hidden="true" />
                                  <span className="date-sub">{confirmedDt.time}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="report-td-date">
                          {!row.accepted_at ? (
                            <span className="report-dash">—</span>
                          ) : (
                            <div className="report-date-cell">
                              <div className="report-date-line">
                                <Calendar size={11} className="date-icon" aria-hidden="true" />
                                <span className="date-main">{acceptedDt.date}</span>
                              </div>
                              {acceptedDt.time && (
                                <div className="report-time-line">
                                  <Clock size={10} className="time-icon" aria-hidden="true" />
                                  <span className="date-sub">{acceptedDt.time}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="report-td-date">
                          {!row.execution_started_at ? (
                            <span className="report-dash">—</span>
                          ) : (
                            <div className="report-date-cell">
                              <div className="report-date-line">
                                <Calendar size={11} className="date-icon" aria-hidden="true" />
                                <span className="date-main">{startedDt.date}</span>
                              </div>
                              {startedDt.time && (
                                <div className="report-time-line">
                                  <Clock size={10} className="time-icon" aria-hidden="true" />
                                  <span className="date-sub">{startedDt.time}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="report-td-date">
                          {!row.completed_at ? (
                            <span className="report-dash">—</span>
                          ) : (
                            <div className="report-date-cell">
                              <div className="report-date-line">
                                <Calendar size={11} className="date-icon" aria-hidden="true" />
                                <span className="date-main">{completedDt.date}</span>
                              </div>
                              {completedDt.time && (
                                <div className="report-time-line">
                                  <Clock size={10} className="time-icon" aria-hidden="true" />
                                  <span className="date-sub">{completedDt.time}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="text-end report-td-action">
                          <button
                            type="button"
                            className="report-view-btn"
                            onClick={() => setSelected(row)}
                          >
                            <Eye size={13} aria-hidden="true" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {!report.details.results.length && (
                <div className="empty-report">
                  <Inbox size={32} className="empty-report-icon" aria-hidden="true" />
                  <p>No dispatch assignments match this range.</p>
                </div>
              )}
            </div>

            <ReportPaginationFooter
              page={report.details.page}
              totalPages={report.details.total_pages || 1}
              count={report.details.count}
              onPageChange={(p) => setFilter("page", p)}
            />
          </section>
        </div>
      )}

      {selected && (
        <DetailDrawer row={selected} close={() => setSelected(null)} />
      )}

      {report && printRecords && (
        <ReportPrintSheet
          title="Dispatch & Trip Execution"
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis="Confirmed at"
          timezone="Asia/Manila"
          generatedAt={dateTime(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            [
              filters.vehicle ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.vehicle))?.label || filters.vehicle}` : null,
              filters.driver ? `Driver: ${report.choices.drivers.find((d) => String(d.value) === String(filters.driver))?.label || filters.driver}` : null,
              filters.execution_status ? `Status: ${report.choices.execution_statuses.find((s) => String(s.value) === String(filters.execution_status))?.label || filters.execution_status}` : null,
              filters.selection_mode ? `Mode: ${report.choices.selection_modes.find((m) => String(m.value) === String(filters.selection_mode))?.label || filters.selection_mode}` : null,
            ].filter(Boolean).join(" • ") || "None"
          }
          kpis={[
            { label: "Assignments Confirmed", value: report.summary.assignments_confirmed },
            { label: "Driver Acceptances", value: report.summary.driver_acceptances },
            { label: "Trips In Progress", value: report.summary.trips_in_progress },
            { label: "Completed Trips", value: report.summary.completed_trips },
            { label: "Avg Execution Duration", value: duration(report.summary.average_execution_duration_seconds) },
          ]}
          breakdowns={[
            {
              title: "Distribution By Current Execution Status",
              rows: report.breakdowns.by_execution_status.map((b) => ({
                label: b.label,
                count: b.count,
                share: report.summary.assignments_confirmed > 0 ? Math.round((b.count / report.summary.assignments_confirmed) * 100) : 0,
              })),
            },
            {
              title: "Distribution By Assignment Selection",
              rows: report.breakdowns.by_selection_mode.map((b) => ({
                label: b.label,
                count: b.count,
                share: report.summary.assignments_confirmed > 0 ? Math.round((b.count / report.summary.assignments_confirmed) * 100) : 0,
              })),
            },
          ]}
          detailTitle="Assignment Details"
          recordCount={(printRecords || report.details.results).length}
          headers={[
            "Request Number",
            "Driver",
            "Driver Code",
            "Vehicle",
            "Identifier",
            "Selection Mode",
            "Execution Status",
            "Confirmed At",
            "Completed At",
            "Duration",
          ]}
          colStyles={[
            { width: "13%" },
            { width: "12%" },
            { width: "8%" },
            { width: "12%" },
            { width: "9%" },
            { width: "10%" },
            { width: "10%" },
            { width: "11%" },
            { width: "11%" },
            { width: "4%" },
          ]}
        >
          {(printRecords || report.details.results).map((row) => {
            const statusCfg = getExecutionStatusConfig(row.execution_status_label);
            const confirmedDt = formatDateTime(row.confirmed_at);
            const completedDt = formatDateTime(row.completed_at);
            const execDur = duration(row.durations?.execution_duration ?? null);

            return (
              <tr key={row.id}>
                <td className="print-request-number">{row.request_number}</td>
                <td>{row.driver.name}</td>
                <td>{row.driver.code}</td>
                <td>{row.vehicle.name}</td>
                <td>{row.vehicle.identifier}</td>
                <td>{row.selection_mode_label}</td>
                <td>
                  <span className={`print-status-pill print-status-pill--${statusCfg.toneClass}`}>
                    {row.execution_status_label}
                  </span>
                </td>
                <td>{confirmedDt.date} {confirmedDt.time ? `• ${confirmedDt.time}` : ""}</td>
                <td>{completedDt.date} {completedDt.time ? `• ${completedDt.time}` : ""}</td>
                <td>{execDur}</td>
              </tr>
            );
          })}
        </ReportPrintSheet>
      )}
    </main>
  );
}
