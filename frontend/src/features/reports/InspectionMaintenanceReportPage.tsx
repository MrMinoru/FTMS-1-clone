import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Fuel,
  Gauge,
  Globe,
  Hash,
  Inbox,
  Layers,
  RefreshCw,
  Search,
  Settings2,
  Tag,
  Truck,
  User,
  Wrench,
  X,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadInspectionMaintenanceCsv,
  downloadInspectionMaintenanceXlsx,
  downloadInspectionMaintenancePdf,
  fetchInspectionMaintenanceReport,
  type InspectionMaintenanceFilters,
  type InspectionMaintenanceReport,
  type InspectionRow,
  type MaintenanceRow,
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

const initial = (): InspectionMaintenanceFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  inspection_page: 1,
  maintenance_page: 1,
  page_size: 15,
});

const displayDate = (value: string | null) =>
  value
    ? new Date(
        value.length === 10 ? `${value}T00:00:00+08:00` : value,
      ).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        ...(value.length === 10 ? {} : { timeStyle: "short" }),
      })
    : "—";

function getInspectionResultTone(label: string): string {
  const s = (label || "").toLowerCase();
  if (s.includes("pass")) return "active";
  if (s.includes("attention")) return "manual";
  if (s.includes("fail")) return "inactive";
  return "neutral";
}

function getMaintenanceStatusTone(label: string): string {
  const s = (label || "").toLowerCase();
  if (s.includes("complete") || s.includes("resolved") || s.includes("closed")) return "active";
  if (s.includes("progress") || s.includes("open") || s.includes("schedule")) return "manual";
  if (s.includes("cancel")) return "inactive";
  return "neutral";
}

function Drawer({
  item,
  close,
}: {
  item: InspectionRow | MaintenanceRow;
  close: () => void;
}) {
  const inspection = "checklist" in item;

  return (
    <ReportDrawerShell
      icon={inspection ? ClipboardCheck : Wrench}
      label={`${inspection ? "Inspection" : "Maintenance"} details`}
      title={inspection ? item.inspection_type_label : item.title}
      subtitle={inspection ? "Vehicle inspection" : "Maintenance record"}
      badge={inspection ? item.result_label : item.status_label}
      close={close}
    >
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Truck size={15} />
          </span>
          <h3>Vehicle</h3>
        </div>
        <dl>
          <div>
            <dt>
              <Truck size={13} aria-hidden="true" />
              <span>Name</span>
            </dt>
            <dd>{item.vehicle.name}</dd>
          </div>
          <div>
            <dt>
              <Hash size={13} aria-hidden="true" />
              <span>Identifier</span>
            </dt>
            <dd className="font-monospace">{item.vehicle.identifier}</dd>
          </div>
        </dl>
      </section>

      {inspection ? (
        <>
          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <ClipboardCheck size={15} />
              </span>
              <h3>Inspection</h3>
            </div>
            <dl>
              <div>
                <dt>
                  <Calendar size={13} aria-hidden="true" />
                  <span>Date</span>
                </dt>
                <dd>{displayDate(item.inspection_date)}</dd>
              </div>
              <div>
                <dt>
                  <Tag size={13} aria-hidden="true" />
                  <span>Type</span>
                </dt>
                <dd>{item.inspection_type_label}</dd>
              </div>
              <div>
                <dt>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>Result</span>
                </dt>
                <dd>{item.result_label}</dd>
              </div>
              <div>
                <dt>
                  <User size={13} aria-hidden="true" />
                  <span>Inspector</span>
                </dt>
                <dd>{item.inspector}</dd>
              </div>
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <Gauge size={15} />
              </span>
              <h3>Readings</h3>
            </div>
            <dl>
              <div>
                <dt>
                  <Gauge size={13} aria-hidden="true" />
                  <span>Odometer</span>
                </dt>
                <dd className="font-monospace">
                  {item.odometer_km !== null && item.odometer_km !== undefined
                    ? `${item.odometer_km} km`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt>
                  <Fuel size={13} aria-hidden="true" />
                  <span>Fuel level</span>
                </dt>
                <dd className="font-monospace">
                  {item.fuel_level_percent !== null && item.fuel_level_percent !== undefined
                    ? `${item.fuel_level_percent}%`
                    : "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <CheckCircle2 size={15} />
              </span>
              <h3>Checklist</h3>
            </div>
            <dl>
              {Object.entries(item.checklist).map(([key, value]) => (
                <div key={key}>
                  <dt>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>{key.replaceAll("_", " ")}</span>
                  </dt>
                  <dd>{value.label}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <AlertTriangle size={15} />
              </span>
              <h3>Issues</h3>
            </div>
            <dl>
              <div>
                <dt>
                  <AlertTriangle size={13} aria-hidden="true" />
                  <span>Issues found</span>
                </dt>
                <dd>{item.issues_found || "—"}</dd>
              </div>
              <div>
                <dt>
                  <FileText size={13} aria-hidden="true" />
                  <span>Notes</span>
                </dt>
                <dd>{item.notes || "—"}</dd>
              </div>
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <Wrench size={15} />
              </span>
              <h3>Related maintenance</h3>
            </div>
            {item.related_maintenance.length ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {item.related_maintenance.map((row) => (
                  <span key={row.id} style={{ fontSize: "13px", fontWeight: 600 }}>
                    {row.title} · {row.status_label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="report-empty-notice">—</p>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <Wrench size={15} />
              </span>
              <h3>Maintenance</h3>
            </div>
            <dl>
              <div>
                <dt>
                  <Layers size={13} aria-hidden="true" />
                  <span>Source</span>
                </dt>
                <dd>{item.source_label}</dd>
              </div>
              <div>
                <dt>
                  <Activity size={13} aria-hidden="true" />
                  <span>Status</span>
                </dt>
                <dd>{item.status_label}</dd>
              </div>
              <div>
                <dt>
                  <Calendar size={13} aria-hidden="true" />
                  <span>Created at</span>
                </dt>
                <dd>{displayDate(item.created_at)}</dd>
              </div>
              <div>
                <dt>
                  <User size={13} aria-hidden="true" />
                  <span>Creator</span>
                </dt>
                <dd>{item.creator}</dd>
              </div>
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <Clock size={15} />
              </span>
              <h3>Schedule</h3>
            </div>
            <dl>
              <div>
                <dt>
                  <Calendar size={13} aria-hidden="true" />
                  <span>Scheduled</span>
                </dt>
                <dd>{displayDate(item.scheduled_at)}</dd>
              </div>
              <div>
                <dt>
                  <Clock size={13} aria-hidden="true" />
                  <span>Started</span>
                </dt>
                <dd>{displayDate(item.started_at)}</dd>
              </div>
              <div>
                <dt>
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <span>Completed</span>
                </dt>
                <dd>{displayDate(item.completed_at)}</dd>
              </div>
            </dl>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <ClipboardCheck size={15} />
              </span>
              <h3>Related inspection</h3>
            </div>
            <p>
              {item.linked_inspection
                ? `${displayDate(item.linked_inspection.inspection_date)} · ${item.linked_inspection.type_label} · ${item.linked_inspection.result_label}`
                : "—"}
            </p>
          </section>

          <section className="report-drawer-card">
            <div className="report-drawer-card-head">
              <span className="report-card-icon" aria-hidden="true">
                <FileText size={15} />
              </span>
              <h3>Details</h3>
            </div>
            <p>{item.notes || "—"}</p>
          </section>
        </>
      )}
    </ReportDrawerShell>
  );
}

export default function InspectionMaintenanceReportPage() {
  const [filters, setFilters] = useState<InspectionMaintenanceFilters>(initial);
  const [preset, setPreset] = useState("30");
  const [tab, setTab] = useState<"inspections" | "maintenance">("inspections");
  const [report, setReport] = useState<InspectionMaintenanceReport | null>(null);
  const [selected, setSelected] = useState<InspectionRow | MaintenanceRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchInspectionMaintenanceReport(filters)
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
    key: keyof InspectionMaintenanceFilters,
    value: string | number,
  ) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [key]: value || undefined,
      [tab === "inspections" ? "inspection_page" : "maintenance_page"]: 1,
    }));
  };

  const setPage = (value: number) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [tab === "inspections" ? "inspection_page" : "maintenance_page"]: value,
    }));
  };

  const page = report?.[tab];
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
          fetchInspectionMaintenanceReport({
            ...filters,
            [tab === "inspections" ? "inspection_page" : "maintenance_page"]: p,
            page_size: 100,
          })
        )
      );
      const allResults = tab === "inspections" ? responses.flatMap((r) => r.inspections.results) : responses.flatMap((r) => r.maintenance.results);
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

  const setRange = (value: string) => {
    setPreset(value);
    if (value !== "custom") {
      setLoading(true);
      setFilters((old) => ({
        ...old,
        date_from: getManilaDate(-(Number(value) - 1)),
        date_to: getManilaDate(),
        inspection_page: 1,
        maintenance_page: 1,
      }));
    }
  };

  return (
    <main className="reports-page transport-report">
      {/* Sticky Top Header Wrap */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <ReportHeaderBanner
            icon={Wrench}
            title="Inspection & Maintenance"
            crumbCurrent="Inspection & Maintenance"
            exportCsvLabel={`Export ${tab === "inspections" ? "Inspections" : "Maintenance"} CSV`}
            onExportCsv={() => downloadInspectionMaintenanceCsv(tab, filters)}
            onExportXlsx={() => downloadInspectionMaintenanceXlsx(tab, filters)}
            onExportPdf={() => downloadInspectionMaintenancePdf(tab, filters)}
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

          {tab === "inspections" ? (
            <>
              <ReportSearchInput
                label="Search"
                ariaLabel="Search"
                placeholder="Vehicle or inspector"
                value={filters.inspection_search ?? ""}
                onChange={(val) => setFilter("inspection_search", val)}
              />

              <ReportSelectDropdown
                label="Vehicle"
                ariaLabel="inspection_vehicle"
                icon={Truck}
                value={String(filters.inspection_vehicle ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
                onChange={(val) => setFilter("inspection_vehicle", val)}
              />

              <ReportSelectDropdown
                label="Type"
                ariaLabel="inspection_type"
                icon={Tag}
                value={String(filters.inspection_type ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.inspection_types || [])]}
                onChange={(val) => setFilter("inspection_type", val)}
              />

              <ReportSelectDropdown
                label="Result"
                ariaLabel="inspection_result"
                icon={CheckCircle2}
                value={String(filters.inspection_result ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.inspection_results || [])]}
                onChange={(val) => setFilter("inspection_result", val)}
              />
            </>
          ) : (
            <>
              <ReportSelectDropdown
                label="Vehicle"
                ariaLabel="maintenance_vehicle"
                icon={Truck}
                value={String(filters.maintenance_vehicle ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
                onChange={(val) => setFilter("maintenance_vehicle", val)}
              />

              <ReportSelectDropdown
                label="Status"
                ariaLabel="maintenance_status"
                icon={Activity}
                value={String(filters.maintenance_status ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.maintenance_statuses || [])]}
                onChange={(val) => setFilter("maintenance_status", val)}
              />

              <ReportSelectDropdown
                label="Source"
                ariaLabel="maintenance_source"
                icon={Layers}
                value={String(filters.maintenance_source ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.maintenance_sources || [])]}
                onChange={(val) => setFilter("maintenance_source", val)}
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
        {report && (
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
                <span>Inspection basis: inspection date · Maintenance basis: created at</span>
              </span>
            </section>

            <section className="report-kpis report-kpis-six" aria-label="Report summary">
              {[
                ["Inspections", report.summary.inspections],
                ["Passed", report.summary.passed],
                ["Needs Attention", report.summary.needs_attention],
                ["Failed", report.summary.failed],
                [
                  "Active Maintenance · Current",
                  report.summary.active_maintenance,
                ],
                ["Completed Maintenance", report.summary.completed_maintenance],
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

      {loading && !report && <LoadingIndicator variant="card" message="Loading report…" />}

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
      {report && (
        <div className="report-scrollable-body">
          {/* Unified Expandable Breakdown Card */}
          <ReportUnifiedBreakdownCard
            title="Distribution Breakdowns"
            subtitle="By inspection outcomes, attention areas & maintenance status"
            sections={[
              {
                title: "Inspection Results",
                icon: CheckCircle2,
                rows: report.breakdowns.inspection_results,
                total: report.summary.inspections,
              },
              {
                title: "Checklist Attention Areas",
                icon: AlertTriangle,
                rows: report.breakdowns.checklist_attention,
                total: report.summary.inspections,
              },
              {
                title: "Current Maintenance Status",
                icon: Activity,
                rows: report.breakdowns.maintenance_status,
                total: report.summary.active_maintenance + report.summary.completed_maintenance,
              },
              {
                title: "Maintenance Source",
                icon: Layers,
                rows: report.breakdowns.maintenance_source,
                total: report.summary.active_maintenance + report.summary.completed_maintenance,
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
                    className={`nav-link${tab === "inspections" ? " active" : ""}`}
                    onClick={() => setTab("inspections")}
                  >
                    <ClipboardCheck size={14} className="tab-ic" aria-hidden="true" />
                    <span>Inspections</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-link${tab === "maintenance" ? " active" : ""}`}
                    onClick={() => setTab("maintenance")}
                  >
                    <Wrench size={14} className="tab-ic" aria-hidden="true" />
                    <span>Maintenance</span>
                  </button>
                </div>
                <span className="report-table-count-badge">
                  {page?.count || 0} matching {tab}
                </span>
              </div>

              {page && (
                <ReportRowsSelect
                  value={filters.page_size}
                  onChange={(size) => setFilter("page_size", size)}
                />
              )}
            </div>

            <div className="report-table-scroll table-responsive">
              {tab === "inspections" ? (
                <InspectionTable
                  rows={report.inspections.results}
                  view={setSelected}
                />
              ) : (
                <MaintenanceTable
                  rows={report.maintenance.results}
                  view={setSelected}
                />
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
                onPageChange={setPage}
              />
            )}
          </section>
        </div>
      )}

      {selected && <Drawer item={selected} close={() => setSelected(null)} />}

      {report && page && printRecords && (
        <ReportPrintSheet
          title={`Inspection & Maintenance — ${tab === "inspections" ? "Inspections" : "Maintenance"}`}
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis={tab === "inspections" ? "Inspection date" : "Created at"}
          timezone="Asia/Manila"
          generatedAt={displayDate(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            tab === "inspections"
              ? [
                  filters.inspection_vehicle ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.inspection_vehicle))?.label || filters.inspection_vehicle}` : null,
                  filters.inspection_type ? `Type: ${report.choices.inspection_types.find((t) => String(t.value) === String(filters.inspection_type))?.label || filters.inspection_type}` : null,
                  filters.inspection_result ? `Result: ${report.choices.inspection_results.find((r) => String(r.value) === String(filters.inspection_result))?.label || filters.inspection_result}` : null,
                  filters.inspection_search ? `Search: ${filters.inspection_search}` : null,
                ].filter(Boolean).join(" • ") || "None"
              : [
                  filters.maintenance_vehicle ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.maintenance_vehicle))?.label || filters.maintenance_vehicle}` : null,
                  filters.maintenance_status ? `Status: ${report.choices.maintenance_statuses.find((s) => String(s.value) === String(filters.maintenance_status))?.label || filters.maintenance_status}` : null,
                  filters.maintenance_source ? `Source: ${report.choices.maintenance_sources.find((s) => String(s.value) === String(filters.maintenance_source))?.label || filters.maintenance_source}` : null,
                ].filter(Boolean).join(" • ") || "None"
          }
          kpis={[
            { label: "Inspections Performed", value: report.summary.inspections },
            { label: "Passed Inspections", value: report.summary.passed },
            { label: "Needs Attention", value: report.summary.needs_attention },
            { label: "Failed Inspections", value: report.summary.failed },
            { label: "Active Maintenance", value: report.summary.active_maintenance },
            { label: "Completed Maintenance", value: report.summary.completed_maintenance },
          ]}
          breakdowns={[
            {
              title: "Distribution By Inspection Results",
              rows: report.breakdowns.inspection_results.map((b) => ({
                label: b.label,
                count: b.count,
                share: report.summary.inspections > 0 ? Math.round((b.count / report.summary.inspections) * 100) : 0,
              })),
            },
            {
              title: "Distribution By Maintenance Status",
              rows: report.breakdowns.maintenance_status.map((b) => ({
                label: b.label,
                count: b.count,
                share:
                  report.summary.active_maintenance + report.summary.completed_maintenance > 0
                    ? Math.round(
                        (b.count /
                          (report.summary.active_maintenance + report.summary.completed_maintenance)) *
                          100,
                      )
                    : 0,
              })),
            },
          ]}
          detailTitle={`${tab === "inspections" ? "Inspection" : "Maintenance"} Details`}
          recordCount={printRecords.length}
          headers={
            tab === "inspections"
              ? [
                  "Date",
                  "Vehicle",
                  "Identifier",
                  "Type",
                  "Result",
                  "Inspector",
                  "Odometer",
                  "Fuel Level",
                  "Exceptions",
                ]
              : [
                  "Created At",
                  "Vehicle",
                  "Identifier",
                  "Title",
                  "Source",
                  "Status",
                  "Scheduled",
                  "Completed",
                  "Creator",
                ]
          }
          colStyles={
            tab === "inspections"
              ? [
                  { width: "12%" },
                  { width: "14%" },
                  { width: "10%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "14%" },
                  { width: "9%" },
                  { width: "8%" },
                  { width: "9%" },
                ]
              : [
                  { width: "12%" },
                  { width: "13%" },
                  { width: "10%" },
                  { width: "16%" },
                  { width: "11%" },
                  { width: "11%" },
                  { width: "10%" },
                  { width: "10%" },
                  { width: "7%" },
                ]
          }
        >
          {tab === "inspections"
            ? (printRecords as InspectionRow[]).map((row) => (
                <tr key={row.id}>
                  <td className="print-request-number">{displayDate(row.inspection_date)}</td>
                  <td>{row.vehicle.name}</td>
                  <td>{row.vehicle.identifier}</td>
                  <td>{row.inspection_type_label}</td>
                  <td>
                    <span
                      className={`print-status-pill print-status-pill--${getInspectionResultTone(
                        row.result_label,
                      )}`}
                    >
                      {row.result_label}
                    </span>
                  </td>
                  <td>{row.inspector}</td>
                  <td>{row.odometer_km ? `${row.odometer_km.toLocaleString()} km` : "—"}</td>
                  <td>{row.fuel_level_percent !== null ? `${row.fuel_level_percent}%` : "—"}</td>
                  <td>{row.exception_count}</td>
                </tr>
              ))
            : (printRecords as MaintenanceRow[]).map((row) => {
                const createdDt = formatDateTime(row.created_at);
                const schedDt = formatDateTime(row.scheduled_at);
                const compDt = formatDateTime(row.completed_at);

                return (
                  <tr key={row.id}>
                    <td className="print-request-number">
                      {createdDt.date} {createdDt.time}
                    </td>
                    <td>{row.vehicle.name}</td>
                    <td>{row.vehicle.identifier}</td>
                    <td>{row.title}</td>
                    <td>{row.source_label}</td>
                    <td>
                      <span
                        className={`print-status-pill print-status-pill--${getMaintenanceStatusTone(
                          row.status_label,
                        )}`}
                      >
                        {row.status_label}
                      </span>
                    </td>
                    <td>{row.scheduled_at ? `${schedDt.date} ${schedDt.time}` : "—"}</td>
                    <td>{row.completed_at ? `${compDt.date} ${compDt.time}` : "—"}</td>
                    <td>{row.creator}</td>
                  </tr>
                );
              })}
        </ReportPrintSheet>
      )}
    </main>
  );
}

function InspectionTable({
  rows,
  view,
}: {
  rows: InspectionRow[];
  view: (row: InspectionRow) => void;
}) {
  return (
    <table className="table report-table report-table--inspection">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Calendar className="th-ic" size={13} aria-hidden="true" />
              <span>Inspection Date</span>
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
              <Tag className="th-ic" size={13} aria-hidden="true" />
              <span>Type</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
              <span>Result</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <User className="th-ic" size={13} aria-hidden="true" />
              <span>Inspector</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Gauge className="th-ic" size={13} aria-hidden="true" />
              <span>Odometer</span>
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
              <AlertTriangle className="th-ic" size={13} aria-hidden="true" />
              <span>Exceptions</span>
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
        {rows.map((row) => {
          const resultTone = getInspectionResultTone(row.result_label);
          return (
            <tr key={row.id} className="report-table-row">
              <td>
                <span className="report-time-line">
                  <Calendar size={11} className="time-ic" aria-hidden="true" />
                  <span>{displayDate(row.inspection_date)}</span>
                </span>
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
                    <span className="report-entity-code font-monospace">
                      {row.vehicle.identifier}
                    </span>
                  </div>
                </div>
              </td>
              <td>
                <span className="report-category-chip">
                  <Tag size={11} className="chip-ic" aria-hidden="true" />
                  <span>{row.inspection_type_label}</span>
                </span>
              </td>
              <td>
                <span className={`report-status-pill report-status-pill--${resultTone}`}>
                  {resultTone === "active" ? (
                    <CheckCircle2 size={11} className="status-pill-icon" aria-hidden="true" />
                  ) : resultTone === "manual" ? (
                    <AlertTriangle size={11} className="status-pill-icon" aria-hidden="true" />
                  ) : (
                    <AlertCircle size={11} className="status-pill-icon" aria-hidden="true" />
                  )}
                  <span>{row.result_label}</span>
                </span>
              </td>
              <td>
                <div className="report-inspector-cell">
                  <span
                    className="report-avatar-mini report-avatar-mini--driver"
                    aria-hidden="true"
                  >
                    <User size={12} />
                  </span>
                  <span>{row.inspector}</span>
                </div>
              </td>
              <td>
                {row.odometer_km !== null && row.odometer_km !== undefined ? (
                  <span className="report-metric-badge font-monospace">
                    <Gauge size={11} className="metric-ic" aria-hidden="true" />
                    <span>{`${row.odometer_km} km`}</span>
                  </span>
                ) : (
                  <span className="report-empty-cell">—</span>
                )}
              </td>
              <td>
                {row.fuel_level_percent !== null && row.fuel_level_percent !== undefined ? (
                  <span className="report-metric-badge font-monospace">
                    <Fuel size={11} className="metric-ic" aria-hidden="true" />
                    <span>{`${row.fuel_level_percent}%`}</span>
                  </span>
                ) : (
                  <span className="report-empty-cell">—</span>
                )}
              </td>
              <td>
                <span
                  className={`report-num-badge ${
                    row.exception_count > 0
                      ? "report-num-badge--primary"
                      : "report-num-badge--neutral"
                  }`}
                >
                  {row.exception_count}
                </span>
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
          );
        })}
      </tbody>
    </table>
  );
}

function MaintenanceTable({
  rows,
  view,
}: {
  rows: MaintenanceRow[];
  view: (row: MaintenanceRow) => void;
}) {
  return (
    <table className="table report-table report-table--inspection">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Calendar className="th-ic" size={13} aria-hidden="true" />
              <span>Created</span>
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
              <Wrench className="th-ic" size={13} aria-hidden="true" />
              <span>Title</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Layers className="th-ic" size={13} aria-hidden="true" />
              <span>Source</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Activity className="th-ic" size={13} aria-hidden="true" />
              <span>Status</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar className="th-ic" size={13} aria-hidden="true" />
              <span>Scheduled</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <CheckCircle2 className="th-ic" size={13} aria-hidden="true" />
              <span>Completed</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <ClipboardCheck className="th-ic" size={13} aria-hidden="true" />
              <span>Linked Inspection</span>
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
              <span className="report-time-line">
                <Calendar size={11} className="time-ic" aria-hidden="true" />
                <span>{displayDate(row.created_at)}</span>
              </span>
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
                  <span className="report-entity-code font-monospace">
                    {row.vehicle.identifier}
                  </span>
                </div>
              </div>
            </td>
            <td className="fw-semibold">
              <span className="report-primary-text">{row.title}</span>
            </td>
            <td>
              <span className="report-category-chip">
                <Layers size={11} className="chip-ic" aria-hidden="true" />
                <span>{row.source_label}</span>
              </span>
            </td>
            <td>
              <span
                className={`report-status-pill report-status-pill--${getMaintenanceStatusTone(
                  row.status_label,
                )}`}
              >
                <CheckCircle2
                  size={11}
                  className="status-pill-icon"
                  aria-hidden="true"
                />
                <span>{row.status_label}</span>
              </span>
            </td>
            <td>
              {row.scheduled_at ? (
                <span className="report-time-line">
                  <Calendar size={11} className="time-ic" aria-hidden="true" />
                  <span>{displayDate(row.scheduled_at)}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.completed_at ? (
                <span className="report-time-line">
                  <Calendar size={11} className="time-ic" aria-hidden="true" />
                  <span>{displayDate(row.completed_at)}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.linked_inspection ? (
                <div className="report-assignment-cell">
                  <span className="request-code-badge">
                    <FileText
                      size={12}
                      className="request-code-icon"
                      aria-hidden="true"
                    />
                    <span>{displayDate(row.linked_inspection.inspection_date)}</span>
                  </span>
                  {row.linked_inspection.type_label && (
                    <span className="report-sub-text">
                      {row.linked_inspection.type_label} · {row.linked_inspection.result_label}
                    </span>
                  )}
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
