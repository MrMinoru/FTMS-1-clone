import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Fuel,
  Globe,
  Hash,
  Inbox,
  Layers,
  RefreshCw,
  Settings2,
  Sliders,
  Tag,
  Truck,
  User,
  Users,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadFleetAssignmentCsv,
  downloadFleetAssignmentXlsx,
  downloadFleetAssignmentPdf,
  fetchFleetAssignmentReport,
  type DriverAssignmentRow,
  type FleetAssignmentFilters,
  type FleetAssignmentReport,
  type VehicleAssignmentRow,
} from "./api";
import {
  formatDateTime,
  getManilaDate,
  ReportDateRangeFilter,
  ReportDrawerShell,
  ReportHeaderBanner,
  ReportPaginationFooter,
  ReportPrintSheet,
  ReportRowsSelect,
  ReportSearchInput,
  ReportSelectDropdown,
  ReportUnifiedBreakdownCard,
} from "./ReportCommon";

const initial = (): FleetAssignmentFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  vehicle_page: 1,
  driver_page: 1,
  page_size: 15,
});

const displayDate = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

function getEmploymentStatusTone(status?: string, label?: string): string {
  const s = (status || label || "").toLowerCase();
  if (s.includes("active")) return "active";
  if (s.includes("leave")) return "manual";
  if (s.includes("suspend") || s.includes("term") || s.includes("inactive")) return "inactive";
  return "neutral";
}

function Drawer({
  item,
  close,
}: {
  item: VehicleAssignmentRow | DriverAssignmentRow;
  close: () => void;
}) {
  const vehicle = "identifier" in item;
  const current = item.current_assignment;
  const latest = item.latest_assignment;

  return (
    <ReportDrawerShell
      icon={vehicle ? Truck : User}
      label={`${vehicle ? "Vehicle" : "Driver"} assignment details`}
      title={item.name}
      subtitle={vehicle ? "Vehicle assignment summary" : "Driver assignment summary"}
      badge={vehicle ? item.identifier : item.driver_code}
      close={close}
    >
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            {vehicle ? <Truck size={15} /> : <User size={15} />}
          </span>
          <h3>Identity</h3>
        </div>
        {vehicle ? (
          <dl>
            <div>
              <dt>
                <Hash size={13} aria-hidden="true" />
                <span>Identifier</span>
              </dt>
              <dd className="font-monospace">{item.identifier}</dd>
            </div>
            <div>
              <dt>
                <Layers size={13} aria-hidden="true" />
                <span>Type</span>
              </dt>
              <dd>{item.vehicle_type_label}</dd>
            </div>
            <div>
              <dt>
                <Activity size={13} aria-hidden="true" />
                <span>Active state</span>
              </dt>
              <dd>{item.is_active ? "Active" : "Inactive"}</dd>
            </div>
            <div>
              <dt>
                <Fuel size={13} aria-hidden="true" />
                <span>Fuel type</span>
              </dt>
              <dd>{item.fuel_type_label}</dd>
            </div>
            <div>
              <dt>
                <Fuel size={13} aria-hidden="true" />
                <span>Fuel grade</span>
              </dt>
              <dd>{item.fuel_grade_label}</dd>
            </div>
            <div>
              <dt>
                <Users size={13} aria-hidden="true" />
                <span>Capacity</span>
              </dt>
              <dd>
                {item.passenger_capacity
                  ? `${item.passenger_capacity} passengers`
                  : item.payload_capacity_kg
                    ? `${item.payload_capacity_kg} kg payload`
                    : "—"}
              </dd>
            </div>
          </dl>
        ) : (
          <dl>
            <div>
              <dt>
                <Hash size={13} aria-hidden="true" />
                <span>Driver code</span>
              </dt>
              <dd className="font-monospace">{item.driver_code}</dd>
            </div>
            <div>
              <dt>
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>Employment status</span>
              </dt>
              <dd>{item.employment_status_label}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Calendar size={15} />
          </span>
          <h3>Report period</h3>
        </div>
        <dl>
          <div>
            <dt>
              <Hash size={13} aria-hidden="true" />
              <span>Assignments</span>
            </dt>
            <dd>{item.assignments}</dd>
          </div>
          <div>
            <dt>
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>Completed trips</span>
            </dt>
            <dd>{item.completed_trips}</dd>
          </div>
        </dl>
      </section>

      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Sliders size={15} />
          </span>
          <h3>Current assignment</h3>
        </div>
        {current ? (
          <dl>
            <div>
              <dt>
                <FileText size={13} aria-hidden="true" />
                <span>Request</span>
              </dt>
              <dd className="font-monospace">{current.request_number}</dd>
            </div>
            <div>
              <dt>
                {vehicle ? <User size={13} aria-hidden="true" /> : <Truck size={13} aria-hidden="true" />}
                <span>Driver / Vehicle</span>
              </dt>
              <dd>{vehicle ? current.driver.name : current.vehicle.name}</dd>
            </div>
            <div>
              <dt>
                <Activity size={13} aria-hidden="true" />
                <span>Status</span>
              </dt>
              <dd>{current.execution_status_label}</dd>
            </div>
            <div>
              <dt>
                <Clock size={13} aria-hidden="true" />
                <span>Confirmed</span>
              </dt>
              <dd>{displayDate(current.confirmed_at)}</dd>
            </div>
            <div>
              <dt>
                <Sliders size={13} aria-hidden="true" />
                <span>Selection</span>
              </dt>
              <dd>{current.selection_mode_label}</dd>
            </div>
          </dl>
        ) : (
          <p className="report-empty-notice">—</p>
        )}
      </section>

      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Clock size={15} />
          </span>
          <h3>Latest assignment</h3>
        </div>
        {latest ? (
          <dl>
            <div>
              <dt>
                <FileText size={13} aria-hidden="true" />
                <span>Request</span>
              </dt>
              <dd className="font-monospace">{latest.request_number}</dd>
            </div>
            <div>
              <dt>
                {vehicle ? <User size={13} aria-hidden="true" /> : <Truck size={13} aria-hidden="true" />}
                <span>Driver / Vehicle</span>
              </dt>
              <dd>{vehicle ? latest.driver.name : latest.vehicle.name}</dd>
            </div>
            <div>
              <dt>
                <Activity size={13} aria-hidden="true" />
                <span>Status</span>
              </dt>
              <dd>{latest.execution_status_label}</dd>
            </div>
            <div>
              <dt>
                <Clock size={13} aria-hidden="true" />
                <span>Confirmed</span>
              </dt>
              <dd>{displayDate(latest.confirmed_at)}</dd>
            </div>
            <div>
              <dt>
                <Sliders size={13} aria-hidden="true" />
                <span>Selection</span>
              </dt>
              <dd>{latest.selection_mode_label}</dd>
            </div>
          </dl>
        ) : (
          <p className="report-empty-notice">—</p>
        )}
      </section>
    </ReportDrawerShell>
  );
}

export default function FleetAssignmentReportPage() {
  const [filters, setFilters] = useState<FleetAssignmentFilters>(initial);
  const [preset, setPreset] = useState("30");
  const [tab, setTab] = useState<"vehicles" | "drivers">("vehicles");
  const [report, setReport] = useState<FleetAssignmentReport | null>(null);
  const page = report?.[tab];
  const [selected, setSelected] = useState<
    VehicleAssignmentRow | DriverAssignmentRow | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printRecords, setPrintRecords] = useState<any[] | null>(null);

  useEffect(() => {
    setPrintRecords(null);
  }, [tab]);

  useEffect(() => {
    const handleBeforePrint = () => {
      if (page && !printRecords) {
        setPrintRecords(page.results);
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
  }, [page, printRecords]);

  const handlePrint = async () => {
    if (!page) return;
    if (page.count <= page.results.length) {
      flushSync(() => {
        setPrintRecords(page.results);
      });
      setTimeout(() => window.print(), 100);
      return;
    }

    setIsPreparingPrint(true);
    try {
      const totalPages = Math.ceil(page.count / 100);
      const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
      const responses = await Promise.all(
        pages.map((p) =>
          fetchFleetAssignmentReport({
            ...filters,
            [tab === "vehicles" ? "vehicle_page" : "driver_page"]: p,
            page_size: 100,
          })
        )
      );
      const allResults = tab === "vehicles" ? responses.flatMap((r) => r.vehicles.results) : responses.flatMap((r) => r.drivers.results);
      flushSync(() => {
        setPrintRecords(allResults);
      });
      setTimeout(() => window.print(), 150);
    } catch (err) {
      console.error("Failed to load all records for printing:", err);
      flushSync(() => {
        setPrintRecords(page.results);
      });
      setTimeout(() => window.print(), 100);
    } finally {
      setIsPreparingPrint(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchFleetAssignmentReport(filters)
      .then((data) => {
        if (active) setReport(data);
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
    key: keyof FleetAssignmentFilters,
    value: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [key]: value === "" ? undefined : value,
      [tab === "vehicles" ? "vehicle_page" : "driver_page"]: key.endsWith(
        "_page",
      )
        ? Number(value)
        : 1,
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
        vehicle_page: 1,
        driver_page: 1,
      }));
    }
  };

  return (
    <main className="reports-page transport-report">
      {/* Sticky Top Header Wrap */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <ReportHeaderBanner
            icon={Users}
            title="Fleet Assignment Summary"
            crumbCurrent="Fleet Assignment Summary"
            exportCsvLabel={`Export ${tab === "vehicles" ? "Vehicle" : "Driver"} CSV`}
            onExportCsv={() => downloadFleetAssignmentCsv(tab, filters)}
            onExportXlsx={() => downloadFleetAssignmentXlsx(tab, filters)}
            onExportPdf={() => downloadFleetAssignmentPdf(tab, filters)}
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

          {tab === "vehicles" ? (
            <>
              <ReportSearchInput
                label="Search"
                ariaLabel="Vehicle search"
                placeholder="Name or identifier"
                value={filters.vehicle_search ?? ""}
                onChange={(val) => setFilter("vehicle_search", val)}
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
                label="Vehicle type"
                ariaLabel="vehicle_type"
                icon={Layers}
                value={String(filters.vehicle_type ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicle_types || [])]}
                onChange={(val) => setFilter("vehicle_type", val)}
              />

              <ReportSelectDropdown
                label="Active state"
                ariaLabel="active_state"
                icon={Activity}
                value={String(filters.vehicle_active ?? "")}
                options={[
                  { value: "", label: "All" },
                  { value: "true", label: "Active" },
                  { value: "false", label: "Inactive" },
                ]}
                onChange={(val) => setFilter("vehicle_active", val)}
              />
            </>
          ) : (
            <>
              <ReportSearchInput
                label="Search"
                ariaLabel="Driver search"
                placeholder="Name or driver code"
                value={filters.driver_search ?? ""}
                onChange={(val) => setFilter("driver_search", val)}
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
                label="Employment status"
                ariaLabel="employment_status"
                icon={CheckCircle2}
                value={String(filters.employment_status ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.employment_statuses || [])]}
                onChange={(val) => setFilter("employment_status", val)}
              />
            </>
          )}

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
                  Generated {displayDate(report.meta.generated_at)} by {report.meta.generated_by}
                </span>
              </span>
              <span className="report-meta-chip">
                <Globe size={12} className="meta-icon" aria-hidden="true" />
                <span>Timezone: Asia/Manila</span>
              </span>
              <span className="report-meta-chip">
                <Calendar size={12} className="meta-icon" aria-hidden="true" />
                <span>
                  Period: {report.meta.date_from}–{report.meta.date_to}
                </span>
              </span>
              <span className="report-meta-chip">
                <span>Confirmed basis; completed counts use completed at</span>
              </span>
            </section>

            <section className="report-kpis" aria-label="Report summary">
              {[
                ["Active Vehicles · Current", report.summary.active_vehicles],
                ["Active Drivers · Current", report.summary.active_drivers],
                [
                  "Assignments Confirmed · Period",
                  report.summary.assignments_confirmed,
                ],
                ["Completed Trips · Period", report.summary.completed_trips],
                [
                  "Currently Assigned Vehicles · Current",
                  report.summary.currently_assigned_vehicles,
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
          {/* Unified Breakdown Card */}
          <ReportUnifiedBreakdownCard
            title="Distribution Breakdowns"
            subtitle="By vehicle, driver & vehicle type"
            sections={[
              {
                title: "Assignments by Vehicle",
                icon: Truck,
                rows: report.breakdowns.by_vehicle,
                total: report.summary.assignments_confirmed,
              },
              {
                title: "Assignments by Driver",
                icon: User,
                rows: report.breakdowns.by_driver,
                total: report.summary.assignments_confirmed,
              },
              {
                title: "Assignments by Vehicle Type",
                icon: Layers,
                rows: report.breakdowns.by_vehicle_type,
                total: report.summary.assignments_confirmed,
              },
            ]}
          />

          {/* Table Card with Segmented Tabs */}
          <section className="report-table-card card">
            <div className="report-table-heading">
              <div className="report-table-heading-left">
                <div className="nav nav-tabs report-detail-tabs">
                  <button
                    type="button"
                    className={`nav-link${tab === "vehicles" ? " active" : ""}`}
                    onClick={() => setTab("vehicles")}
                  >
                    <Truck size={14} className="tab-ic" aria-hidden="true" />
                    <span>Vehicles</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-link${tab === "drivers" ? " active" : ""}`}
                    onClick={() => setTab("drivers")}
                  >
                    <User size={14} className="tab-ic" aria-hidden="true" />
                    <span>Drivers</span>
                  </button>
                </div>
                <span className="report-table-count-badge">
                  {page?.count || 0} matching {tab}
                </span>
              </div>

              {page && (
                <ReportRowsSelect
                  value={page.page_size}
                  onChange={(size) => setFilter("page_size", size)}
                />
              )}
            </div>

            <div className="report-table-scroll table-responsive">
              {tab === "vehicles" ? (
                <VehicleTable rows={report.vehicles.results} view={setSelected} />
              ) : (
                <DriverTable rows={report.drivers.results} view={setSelected} />
              )}

              {page && !page.results.length && (
                <div className="empty-report">
                  <Inbox size={32} className="empty-report-icon" aria-hidden="true" />
                  <p>No {tab} match the selected filters.</p>
                </div>
              )}
            </div>

            {page && (
              <ReportPaginationFooter
                page={page.page}
                totalPages={page.total_pages || 1}
                count={page.count}
                onPageChange={(p) =>
                  setFilter(tab === "vehicles" ? "vehicle_page" : "driver_page", p)
                }
              />
            )}
          </section>
        </div>
      )}

      {selected && <Drawer item={selected} close={() => setSelected(null)} />}

      {report && page && printRecords && (
        <ReportPrintSheet
          title={`Fleet Assignment Summary — ${tab === "vehicles" ? "Vehicles" : "Drivers"}`}
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis="Assignment lifecycle"
          timezone="Asia/Manila"
          generatedAt={displayDate(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            tab === "vehicles"
              ? [
                  filters.vehicle ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.vehicle))?.label || filters.vehicle}` : null,
                  filters.vehicle_type ? `Type: ${report.choices.vehicle_types.find((t) => String(t.value) === String(filters.vehicle_type))?.label || filters.vehicle_type}` : null,
                  filters.vehicle_active !== undefined && filters.vehicle_active !== "" ? `State: ${filters.vehicle_active === "true" ? "Active" : "Inactive"}` : null,
                  filters.vehicle_search ? `Search: ${filters.vehicle_search}` : null,
                ].filter(Boolean).join(" • ") || "None"
              : [
                  filters.driver ? `Driver: ${report.choices.drivers.find((d) => String(d.value) === String(filters.driver))?.label || filters.driver}` : null,
                  filters.employment_status ? `Status: ${report.choices.employment_statuses.find((s) => String(s.value) === String(filters.employment_status))?.label || filters.employment_status}` : null,
                  filters.driver_search ? `Search: ${filters.driver_search}` : null,
                ].filter(Boolean).join(" • ") || "None"
          }
          kpis={[
            { label: "Active Vehicles", value: report.summary.active_vehicles },
            { label: "Active Drivers", value: report.summary.active_drivers },
            { label: "Assignments Confirmed", value: report.summary.assignments_confirmed },
            { label: "Completed Trips", value: report.summary.completed_trips },
            { label: "Currently Assigned Vehicles", value: report.summary.currently_assigned_vehicles },
          ]}
          breakdowns={[
            {
              title: "Distribution By Vehicle Type",
              rows: report.breakdowns.by_vehicle_type.map((b) => ({
                label: b.label,
                count: b.count,
                share: report.summary.active_vehicles > 0 ? Math.round((b.count / report.summary.active_vehicles) * 100) : 0,
              })),
            },
          ]}
          detailTitle={`${tab === "vehicles" ? "Vehicle" : "Driver"} Details`}
          recordCount={printRecords.length}
          headers={
            tab === "vehicles"
              ? [
                  "Vehicle",
                  "Identifier",
                  "Plate Number",
                  "Type",
                  "Fuel Grade",
                  "State",
                  "Capacity",
                  "Assignments",
                  "Completed Trips",
                  "Current Driver",
                ]
              : [
                  "Driver",
                  "Driver Code",
                  "Employment Status",
                  "Assignments",
                  "Completed Trips",
                  "Current Vehicle",
                  "Current Request",
                  "Confirmed At",
                ]
          }
          colStyles={
            tab === "vehicles"
              ? [
                  { width: "14%" },
                  { width: "10%" },
                  { width: "10%" },
                  { width: "12%" },
                  { width: "11%" },
                  { width: "8%" },
                  { width: "8%" },
                  { width: "8%" },
                  { width: "8%" },
                  { width: "11%" },
                ]
              : [
                  { width: "16%" },
                  { width: "11%" },
                  { width: "13%" },
                  { width: "10%" },
                  { width: "10%" },
                  { width: "15%" },
                  { width: "13%" },
                  { width: "12%" },
                ]
          }
        >
          {tab === "vehicles"
            ? (printRecords as VehicleAssignmentRow[]).map((row) => (
                <tr key={row.id}>
                  <td className="print-request-number">{row.name}</td>
                  <td>{row.identifier}</td>
                  <td>{row.plate_number || "—"}</td>
                  <td>{row.vehicle_type_label}</td>
                  <td>{row.fuel_grade_label || "—"}</td>
                  <td>
                    <span className={`print-status-pill print-status-pill--${row.is_active ? "active" : "inactive"}`}>
                      {row.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{row.passenger_capacity ? `${row.passenger_capacity} pax` : "—"}</td>
                  <td>{row.assignments}</td>
                  <td>{row.completed_trips}</td>
                  <td>{row.current_assignment?.driver?.name || "Unassigned"}</td>
                </tr>
              ))
            : (printRecords as DriverAssignmentRow[]).map((row) => {
                const confirmedDt = formatDateTime(row.current_assignment?.confirmed_at);
                return (
                  <tr key={row.id}>
                    <td className="print-request-number">{row.name}</td>
                    <td>{row.driver_code}</td>
                    <td>
                      <span className={`print-status-pill print-status-pill--${getEmploymentStatusTone(row.employment_status, row.employment_status_label)}`}>
                        {row.employment_status_label}
                      </span>
                    </td>
                    <td>{row.assignments}</td>
                    <td>{row.completed_trips}</td>
                    <td>{row.current_assignment?.vehicle?.name || "Unassigned"}</td>
                    <td>{row.current_assignment?.request_number || "—"}</td>
                    <td>{row.current_assignment ? `${confirmedDt.date} ${confirmedDt.time}` : "—"}</td>
                  </tr>
                );
              })}
        </ReportPrintSheet>
      )}
    </main>
  );
}

function VehicleTable({
  rows,
  view,
}: {
  rows: VehicleAssignmentRow[];
  view: (row: VehicleAssignmentRow) => void;
}) {
  return (
    <table className="table report-table report-table--fleet">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Truck className="th-ic" size={13} aria-hidden="true" />
              <span>Vehicle</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Layers className="th-ic" size={13} aria-hidden="true" />
              <span>Vehicle Type</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Fuel className="th-ic" size={13} aria-hidden="true" />
              <span>Fuel</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Activity className="th-ic" size={13} aria-hidden="true" />
              <span>Active State</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Hash className="th-ic" size={13} aria-hidden="true" />
              <span>Assignments</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
              <span>Completed Trips</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Sliders className="th-ic" size={13} aria-hidden="true" />
              <span>Current Assignment</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar className="th-ic" size={13} aria-hidden="true" />
              <span>Latest Assignment · Period</span>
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
        {rows.map((row) => (
          <tr key={row.id} className="report-table-row">
            <td>
              <div className="report-entity-cell">
                <div className="report-entity-main">
                  <span
                    className="report-avatar-mini report-avatar-mini--vehicle"
                    aria-hidden="true"
                  >
                    <Truck size={12} />
                  </span>
                  <span className="report-entity-name">{row.name}</span>
                </div>
                <div className="report-vehicle-badges">
                  <span className="report-entity-code">{row.identifier}</span>
                  {row.plate_number && (
                    <span className="report-plate-badge">{row.plate_number}</span>
                  )}
                </div>
              </div>
            </td>
            <td>
              <span className="report-category-chip">
                <Layers size={11} className="chip-ic" aria-hidden="true" />
                <span>{row.vehicle_type_label}</span>
              </span>
            </td>
            <td>
              <div className="report-fuel-cell">
                <div className="report-fuel-main">
                  <Fuel size={12} className="report-fuel-ic" aria-hidden="true" />
                  <span className="report-fuel-type">{row.fuel_type_label}</span>
                </div>
                {row.fuel_grade_label && (
                  <span className="report-fuel-grade">{row.fuel_grade_label}</span>
                )}
              </div>
            </td>
            <td>
              <span
                className={`report-status-pill report-status-pill--${
                  row.is_active ? "active" : "inactive"
                }`}
              >
                {row.is_active ? (
                  <CheckCircle2
                    size={11}
                    className="status-pill-icon"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    size={11}
                    className="status-pill-icon"
                    aria-hidden="true"
                  />
                )}
                <span>{row.is_active ? "Active" : "Inactive"}</span>
              </span>
            </td>
            <td>
              <span
                className={`report-num-badge ${
                  row.assignments > 0
                    ? "report-num-badge--primary"
                    : "report-num-badge--neutral"
                }`}
              >
                {row.assignments}
              </span>
            </td>
            <td>
              <span
                className={`report-num-badge ${
                  row.completed_trips > 0
                    ? "report-num-badge--success"
                    : "report-num-badge--neutral"
                }`}
              >
                {row.completed_trips}
              </span>
            </td>
            <td>
              {row.current_assignment ? (
                <div className="report-assignment-cell">
                  <span className="request-code-badge">
                    <FileText
                      size={12}
                      className="request-code-icon"
                      aria-hidden="true"
                    />
                    <span>{row.current_assignment.request_number}</span>
                  </span>
                  <div className="report-assignment-meta">
                    <span className="report-mini-pill report-mini-pill--status">
                      {row.current_assignment.execution_status_label}
                    </span>
                    {row.current_assignment.driver?.name && (
                      <span className="report-assignment-person">
                        <User size={11} aria-hidden="true" />
                        <span>{row.current_assignment.driver.name}</span>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.latest_assignment ? (
                <div className="report-assignment-cell">
                  <span className="request-code-badge">
                    <FileText
                      size={12}
                      className="request-code-icon"
                      aria-hidden="true"
                    />
                    <span>{row.latest_assignment.request_number}</span>
                  </span>
                  <span className="report-time-line">
                    <Calendar size={11} className="time-ic" aria-hidden="true" />
                    <span>{displayDate(row.latest_assignment.confirmed_at)}</span>
                  </span>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td className="text-end report-td-action">
              <button
                type="button"
                className="report-view-btn"
                onClick={() => view(row)}
              >
                <Eye size={13} aria-hidden="true" />
                <span>View</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DriverTable({
  rows,
  view,
}: {
  rows: DriverAssignmentRow[];
  view: (row: DriverAssignmentRow) => void;
}) {
  return (
    <table className="table report-table report-table--fleet">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <User className="th-ic" size={13} aria-hidden="true" />
              <span>Driver</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Tag className="th-ic" size={13} aria-hidden="true" />
              <span>Driver Code</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Activity className="th-ic" size={13} aria-hidden="true" />
              <span>Employment Status</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Hash className="th-ic" size={13} aria-hidden="true" />
              <span>Assignments</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
              <span>Completed Trips</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Sliders className="th-ic" size={13} aria-hidden="true" />
              <span>Current Assignment</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar className="th-ic" size={13} aria-hidden="true" />
              <span>Latest Assignment · Period</span>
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
        {rows.map((row) => (
          <tr key={row.id} className="report-table-row">
            <td>
              <div className="report-entity-cell">
                <div className="report-entity-main">
                  <span
                    className="report-avatar-mini report-avatar-mini--driver"
                    aria-hidden="true"
                  >
                    <User size={12} />
                  </span>
                  <span className="report-entity-name">{row.name}</span>
                </div>
              </div>
            </td>
            <td>
              <span className="report-code-chip font-monospace">
                <Tag size={11} className="chip-ic" aria-hidden="true" />
                <span>{row.driver_code}</span>
              </span>
            </td>
            <td>
              <span
                className={`report-status-pill report-status-pill--${getEmploymentStatusTone(
                  row.employment_status,
                  row.employment_status_label,
                )}`}
              >
                <CheckCircle2
                  size={11}
                  className="status-pill-icon"
                  aria-hidden="true"
                />
                <span>{row.employment_status_label}</span>
              </span>
            </td>
            <td>
              <span
                className={`report-num-badge ${
                  row.assignments > 0
                    ? "report-num-badge--primary"
                    : "report-num-badge--neutral"
                }`}
              >
                {row.assignments}
              </span>
            </td>
            <td>
              <span
                className={`report-num-badge ${
                  row.completed_trips > 0
                    ? "report-num-badge--success"
                    : "report-num-badge--neutral"
                }`}
              >
                {row.completed_trips}
              </span>
            </td>
            <td>
              {row.current_assignment ? (
                <div className="report-assignment-cell">
                  <span className="request-code-badge">
                    <FileText
                      size={12}
                      className="request-code-icon"
                      aria-hidden="true"
                    />
                    <span>{row.current_assignment.request_number}</span>
                  </span>
                  <div className="report-assignment-meta">
                    <span className="report-mini-pill report-mini-pill--status">
                      {row.current_assignment.execution_status_label}
                    </span>
                    {row.current_assignment.vehicle?.name && (
                      <span className="report-assignment-person">
                        <Truck size={11} aria-hidden="true" />
                        <span>{row.current_assignment.vehicle.name}</span>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.latest_assignment ? (
                <div className="report-assignment-cell">
                  <span className="request-code-badge">
                    <FileText
                      size={12}
                      className="request-code-icon"
                      aria-hidden="true"
                    />
                    <span>{row.latest_assignment.request_number}</span>
                  </span>
                  <span className="report-time-line">
                    <Calendar size={11} className="time-ic" aria-hidden="true" />
                    <span>{displayDate(row.latest_assignment.confirmed_at)}</span>
                  </span>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td className="text-end report-td-action">
              <button
                type="button"
                className="report-view-btn"
                onClick={() => view(row)}
              >
                <Eye size={13} aria-hidden="true" />
                <span>View</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
