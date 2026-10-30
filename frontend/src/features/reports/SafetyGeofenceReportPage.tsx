import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Globe,
  Hash,
  Inbox,
  Layers,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Settings2,
  Shield,
  ShieldAlert,
  Sliders,
  Tag,
  Truck,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadSafetyGeofenceCsv,
  downloadSafetyGeofenceXlsx,
  downloadSafetyGeofencePdf,
  fetchSafetyGeofenceReport,
  type GeofenceEventRow,
  type SafetyEventRow,
  type SafetyGeofenceFilters,
  type SafetyGeofenceReport,
  type SosEventRow,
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

const initial = (): SafetyGeofenceFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  safety_page: 1,
  geofence_page: 1,
  sos_page: 1,
  page_size: 15,
});

const displayDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const value = (n?: number | null, unit = "") =>
  n === null || n === undefined ? "—" : `${n}${unit}`;

function SafetyDrawer({
  item,
  close,
}: {
  item: SafetyEventRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      label="Safety event details"
      title={item.event_type_label}
      subtitle="Operational Safety Event"
      badge={item.event_type_label}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <AlertTriangle size={15} />
          </div>
          <h4>Operational event</h4>
        </div>
        <dl>
          <Field name="Event ID" text={item.event_id} icon={Hash} />
          <Field name="Event type" text={item.event_type_label} icon={AlertTriangle} />
          <Field name="Occurred at" text={displayDate(item.occurred_at)} icon={Clock} />
          <Field name="Provenance" text={item.provenance} icon={Radio} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Truck size={15} />
          </div>
          <h4>Attribution</h4>
        </div>
        <dl>
          <Field
            name="Driver"
            text={`${item.driver.name} · ${item.driver.code}`}
            icon={User}
          />
          <Field
            name="Vehicle"
            text={`${item.vehicle.name} · ${item.vehicle.identifier}`}
            icon={Truck}
          />
          <Field name="Device ID" text={item.device_id} icon={Cpu} />
          <Field
            name="Assignment"
            text={`Request ${item.assignment.request_number}`}
            icon={Layers}
          />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Radio size={15} />
          </div>
          <h4>Linked telemetry provenance</h4>
        </div>
        <dl>
          <Field name="Position source" text={item.position_source_label} icon={Radio} />
          <Field name="OBD source" text={item.obd_source_label ?? "—"} icon={Activity} />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

function SosDrawer({ item, close }: { item: SosEventRow; close: () => void }) {
  return (
    <ReportDrawerShell
      label="SOS activity details"
      title={`SOS · ${item.status_label}`}
      subtitle="Emergency vehicle activation"
      badge={item.status_label}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon" style={{ background: "#fee2e2", color: "#b91c1c" }}>
            <AlertOctagon size={15} />
          </div>
          <h4>Emergency event</h4>
        </div>
        <dl>
          <Field name="Status" text={item.status_label} icon={AlertOctagon} />
          <Field name="Source" text={item.source_label} icon={Radio} />
          <Field name="Activated at" text={displayDate(item.activated_at)} icon={Clock} />
          <Field name="Cleared at" text={displayDate(item.cleared_at)} icon={Clock} />
          <Field name="Device" text={item.device.device_id} icon={Cpu} />
          <Field
            name="Vehicle"
            text={
              item.vehicle
                ? `${item.vehicle.name} · ${item.vehicle.identifier}`
                : "Not resolved"
            }
            icon={Truck}
          />
          <Field
            name="Driver"
            text={
              item.driver
                ? `${item.driver.code} · ${item.driver.name}`
                : "Not resolved"
            }
            icon={User}
          />
          <Field name="Location" text={item.location_label} icon={MapPin} />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

function GeofenceDrawer({
  item,
  close,
}: {
  item: GeofenceEventRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      label="Geofence activity details"
      title={item.display_classification}
      subtitle="Geofence crossing event"
      badge={item.event_type_label}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Tag size={15} />
          </div>
          <h4>Event</h4>
        </div>
        <dl>
          <Field name="Event" text={item.event_type_label} icon={Tag} />
          <Field name="Classification" text={item.display_classification} icon={ShieldAlert} />
          <Field name="Occurred at" text={displayDate(item.occurred_at)} icon={Clock} />
          <Field name="Created at" text={displayDate(item.created_at)} icon={Clock} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <MapPin size={15} />
          </div>
          <h4>Geofence</h4>
        </div>
        <dl>
          <Field name="Name" text={item.geofence.name} icon={MapPin} />
          <Field name="Category" text={item.geofence.category_label} icon={Layers} />
          <Field name="Boundary type" text={item.geofence.shape_type_label} icon={Globe} />
          <Field
            name="Radius"
            text={value(item.geofence.radius_meters, " m")}
            icon={Sliders}
          />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Truck size={15} />
          </div>
          <h4>Vehicle / Location</h4>
        </div>
        <dl>
          <Field name="Vehicle" text={item.vehicle.name} icon={Truck} />
          <Field name="Identifier" text={item.vehicle.identifier} icon={Hash} />
          <Field name="Latitude" text={String(item.latitude)} icon={MapPin} />
          <Field name="Longitude" text={String(item.longitude)} icon={MapPin} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Radio size={15} />
          </div>
          <h4>Source telemetry</h4>
        </div>
        <dl>
          <Field name="Telemetry event ID" text={item.telemetry.event_id} icon={Hash} />
          <Field
            name="Recorded at"
            text={displayDate(item.telemetry.recorded_at)}
            icon={Clock}
          />
          <Field
            name="Position source"
            text={item.telemetry.position_source_label}
            icon={Radio}
          />
          <Field
            name="OBD source"
            text={item.telemetry.obd_source_label ?? "—"}
            icon={Activity}
          />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

function Field({
  name,
  text,
  icon: Icon,
}: {
  name: string;
  text: string;
  icon?: LucideIcon;
}) {
  return (
    <div>
      <dt>
        {Icon && <Icon size={12} className="drawer-dt-ic" aria-hidden="true" />}
        <span>{name}</span>
      </dt>
      <dd>{text}</dd>
    </div>
  );
}

export default function SafetyGeofenceReportPage() {
  const [filters, setFilters] = useState<SafetyGeofenceFilters>(initial);
  const [preset, setPreset] = useState("30");
  const [tab, setTab] = useState<"safety" | "geofence" | "sos">("safety");
  const [report, setReport] = useState<SafetyGeofenceReport | null>(null);
  const [selectedSafety, setSelectedSafety] = useState<SafetyEventRow | null>(
    null,
  );
  const [selectedGeofence, setSelectedGeofence] =
    useState<GeofenceEventRow | null>(null);
  const [selectedSos, setSelectedSos] = useState<SosEventRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchSafetyGeofenceReport(filters)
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
    key: keyof SafetyGeofenceFilters,
    value: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [key]: value || undefined,
      [tab === "safety"
        ? "safety_page"
        : tab === "geofence"
          ? "geofence_page"
          : "sos_page"]: 1,
    }));
  };

  const setPage = (value: number) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [tab === "safety"
        ? "safety_page"
        : tab === "geofence"
          ? "geofence_page"
          : "sos_page"]: value,
    }));
  };

  const page =
    tab === "safety"
      ? report?.safety_events
      : tab === "geofence"
        ? report?.geofence_activity
        : report?.sos_activity;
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
      const pageKey =
        tab === "safety" ? "safety_page" : tab === "geofence" ? "geofence_page" : "sos_page";
      const responses = await Promise.all(
        pages.map((p) =>
          fetchSafetyGeofenceReport({
            ...filters,
            [pageKey]: p,
            page_size: 100,
          })
        )
      );
      const allResults =
        tab === "safety"
          ? responses.flatMap((r) => r.safety_events.results)
          : tab === "geofence"
            ? responses.flatMap((r) => r.geofence_activity.results)
            : responses.flatMap((r) => r.sos_activity.results);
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
        safety_page: 1,
        geofence_page: 1,
        sos_page: 1,
      }));
    }
  };

  return (
    <main className="reports-page transport-report">
      {/* Sticky Top Header Wrap */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <ReportHeaderBanner
            icon={ShieldAlert}
            title="Safety, Geofence & SOS Activity"
            crumbCurrent="Safety, Geofence & SOS Activity"
            exportCsvLabel={
              tab === "safety"
                ? "Export Safety Events CSV"
                : tab === "geofence"
                  ? "Export Geofence Activity CSV"
                  : "Export SOS Activity CSV"
            }
            onExportCsv={() => downloadSafetyGeofenceCsv(tab, filters)}
            onExportXlsx={() => downloadSafetyGeofenceXlsx(tab, filters)}
            onExportPdf={() => downloadSafetyGeofencePdf(tab, filters)}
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

          {tab === "safety" ? (
            <>
              <ReportSearchInput
                label="Search"
                ariaLabel="Safety search"
                placeholder="Vehicle or device"
                value={filters.safety_search ?? ""}
                onChange={(val) => setFilter("safety_search", val)}
              />

              <ReportSelectDropdown
                label="Event type"
                ariaLabel="safety_event_type"
                icon={AlertTriangle}
                value={String(filters.safety_event_type ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.safety_event_types || [])]}
                onChange={(val) => setFilter("safety_event_type", val)}
              />

              <ReportSelectDropdown
                label="Vehicle"
                ariaLabel="safety_vehicle"
                icon={Truck}
                value={String(filters.safety_vehicle ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
                onChange={(val) => setFilter("safety_vehicle", val)}
              />

              <ReportSelectDropdown
                label="Driver"
                ariaLabel="safety_driver"
                icon={User}
                value={String(filters.safety_driver ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.drivers || [])]}
                onChange={(val) => setFilter("safety_driver", val)}
              />

              <ReportSelectDropdown
                label="Position source"
                ariaLabel="position_source"
                icon={Radio}
                value={String(filters.position_source ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.position_sources || [])]}
                onChange={(val) => setFilter("position_source", val)}
              />

              <ReportSelectDropdown
                label="OBD source"
                ariaLabel="obd_source"
                icon={Activity}
                value={String(filters.obd_source ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.obd_sources || [])]}
                onChange={(val) => setFilter("obd_source", val)}
              />
            </>
          ) : tab === "geofence" ? (
            <>
              <ReportSearchInput
                label="Search"
                ariaLabel="Geofence search"
                placeholder="Geofence or vehicle"
                value={filters.geofence_search ?? ""}
                onChange={(val) => setFilter("geofence_search", val)}
              />

              <ReportSelectDropdown
                label="Event type"
                ariaLabel="geofence_event_type"
                icon={Tag}
                value={String(filters.geofence_event_type ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.geofence_event_types || [])]}
                onChange={(val) => setFilter("geofence_event_type", val)}
              />

              <ReportSelectDropdown
                label="Category"
                ariaLabel="category"
                icon={Layers}
                value={String(filters.category ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.categories || [])]}
                onChange={(val) => setFilter("category", val)}
              />

              <ReportSelectDropdown
                label="Geofence"
                ariaLabel="geofence"
                icon={MapPin}
                value={String(filters.geofence ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.geofences || [])]}
                onChange={(val) => setFilter("geofence", val)}
              />

              <ReportSelectDropdown
                label="Vehicle"
                ariaLabel="geofence_vehicle"
                icon={Truck}
                value={String(filters.geofence_vehicle ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
                onChange={(val) => setFilter("geofence_vehicle", val)}
              />

              <ReportSelectDropdown
                label="Position source"
                ariaLabel="geofence_position_source"
                icon={Radio}
                value={String(filters.geofence_position_source ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.position_sources || [])]}
                onChange={(val) => setFilter("geofence_position_source", val)}
              />
            </>
          ) : (
            <>
              <ReportSelectDropdown
                label="Status"
                ariaLabel="sos_status"
                icon={AlertOctagon}
                value={String(filters.sos_status ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.sos_statuses || [])]}
                onChange={(val) => setFilter("sos_status", val)}
              />

              <ReportSelectDropdown
                label="Vehicle"
                ariaLabel="sos_vehicle"
                icon={Truck}
                value={String(filters.sos_vehicle ?? "")}
                options={[{ value: "", label: "All" }, ...(report?.choices.vehicles || [])]}
                onChange={(val) => setFilter("sos_vehicle", val)}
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
                <span>Safety basis: operational event · Geofence/SOS basis: occurred/activated at</span>
              </span>
              <span className="report-meta-chip">
                <Calendar size={12} className="meta-icon" aria-hidden="true" />
                <span>
                  Date range: {report.meta.date_from}–{report.meta.date_to}
                </span>
              </span>
            </section>

            <section
              className="report-kpis report-kpis-six"
              aria-label="Report summary"
            >
              {[
                ["Safety Events", report.summary.safety_events],
                ["Harsh Braking", report.summary.harsh_braking],
                ["Harsh Acceleration", report.summary.harsh_acceleration],
                ["Sharp Turns", report.summary.sharp_turns],
                ["Restricted Entries", report.summary.restricted_entries],
                ["Geofence Activity", report.summary.geofence_activity],
                ["SOS Activations", report.summary.sos_activations],
                ["Active SOS", report.summary.active_sos],
              ].map(([label, count]) => (
                <article key={label}>
                  <strong>{count}</strong>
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
            subtitle="By event classifications, position sources & geofence activity"
            sections={[
              {
                title: "Safety Event Types",
                icon: AlertTriangle,
                rows: report.breakdowns.safety_types,
                total: report.summary.safety_events,
              },
              {
                title: "Position Source",
                icon: Radio,
                rows: report.breakdowns.position_sources,
                total: report.summary.safety_events,
              },
              {
                title: "Entry / Exit Activity",
                icon: MapPin,
                rows: report.breakdowns.geofence_events,
                total: report.summary.geofence_activity,
              },
              {
                title: "Restricted Entries by Geofence",
                icon: ShieldAlert,
                rows: report.breakdowns.restricted_by_geofence,
                total: report.summary.restricted_entries,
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
                    className={`nav-link${tab === "safety" ? " active" : ""}`}
                    onClick={() => setTab("safety")}
                  >
                    <ShieldAlert size={14} className="tab-ic" aria-hidden="true" />
                    <span>Safety Events</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-link${tab === "geofence" ? " active" : ""}`}
                    onClick={() => setTab("geofence")}
                  >
                    <MapPin size={14} className="tab-ic" aria-hidden="true" />
                    <span>Geofence Activity</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-link${tab === "sos" ? " active" : ""}`}
                    onClick={() => setTab("sos")}
                  >
                    <AlertOctagon size={14} className="tab-ic" aria-hidden="true" />
                    <span>SOS Activity</span>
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
              {tab === "safety" ? (
                <SafetyTable
                  rows={report.safety_events.results}
                  view={setSelectedSafety}
                />
              ) : tab === "geofence" ? (
                <GeofenceTable
                  rows={report.geofence_activity.results}
                  view={setSelectedGeofence}
                />
              ) : (
                <SosTable rows={report.sos_activity.results} view={setSelectedSos} />
              )}

              {page && !page.results.length && (
                <div className="empty-report">
                  <Inbox size={32} className="empty-report-icon" aria-hidden="true" />
                  <p>
                    No{" "}
                    {tab === "safety"
                      ? "operational safety events"
                      : tab === "geofence"
                        ? "geofence activity"
                        : "SOS activity"}{" "}
                    match the selected range and filters.
                  </p>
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

      {selectedSafety && (
        <SafetyDrawer
          item={selectedSafety}
          close={() => setSelectedSafety(null)}
        />
      )}
      {selectedGeofence && (
        <GeofenceDrawer
          item={selectedGeofence}
          close={() => setSelectedGeofence(null)}
        />
      )}
      {selectedSos && <SosDrawer item={selectedSos} close={() => setSelectedSos(null)} />}

      {report && page && printRecords && (
        <ReportPrintSheet
          title={`Safety, Geofence & SOS Activity — ${
            tab === "safety" ? "Safety Events" : tab === "geofence" ? "Geofence Activity" : "SOS Activity"
          }`}
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis={
            tab === "safety"
              ? "Operational event occurred"
              : tab === "geofence"
                ? "Geofence event occurred"
                : "SOS activated at"
          }
          timezone="Asia/Manila"
          generatedAt={displayDate(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            tab === "safety"
              ? [
                  filters.safety_event_type
                    ? `Type: ${report.choices.safety_event_types.find((t) => String(t.value) === String(filters.safety_event_type))?.label || filters.safety_event_type}`
                    : null,
                  filters.safety_vehicle
                    ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.safety_vehicle))?.label || filters.safety_vehicle}`
                    : null,
                  filters.safety_driver
                    ? `Driver: ${report.choices.drivers.find((d) => String(d.value) === String(filters.safety_driver))?.label || filters.safety_driver}`
                    : null,
                  filters.position_source
                    ? `Pos: ${report.choices.position_sources.find((p) => String(p.value) === String(filters.position_source))?.label || filters.position_source}`
                    : null,
                  filters.safety_search ? `Search: ${filters.safety_search}` : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "None"
              : tab === "geofence"
                ? [
                    filters.geofence_event_type
                      ? `Type: ${report.choices.geofence_event_types.find((t) => String(t.value) === String(filters.geofence_event_type))?.label || filters.geofence_event_type}`
                      : null,
                    filters.category
                      ? `Category: ${report.choices.categories.find((c) => String(c.value) === String(filters.category))?.label || filters.category}`
                      : null,
                    filters.geofence
                      ? `Fence: ${report.choices.geofences.find((g) => String(g.value) === String(filters.geofence))?.label || filters.geofence}`
                      : null,
                    filters.geofence_vehicle
                      ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.geofence_vehicle))?.label || filters.geofence_vehicle}`
                      : null,
                    filters.geofence_search ? `Search: ${filters.geofence_search}` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "None"
                : [
                    filters.sos_status
                      ? `Status: ${report.choices.sos_statuses.find((s) => String(s.value) === String(filters.sos_status))?.label || filters.sos_status}`
                      : null,
                    filters.sos_vehicle
                      ? `Vehicle: ${report.choices.vehicles.find((v) => String(v.value) === String(filters.sos_vehicle))?.label || filters.sos_vehicle}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "None"
          }
          kpis={[
            { label: "Safety Events", value: report.summary.safety_events },
            { label: "Harsh Braking", value: report.summary.harsh_braking },
            { label: "Harsh Acceleration", value: report.summary.harsh_acceleration },
            { label: "Sharp Turns", value: report.summary.sharp_turns },
            { label: "Restricted Entries", value: report.summary.restricted_entries },
            { label: "Geofence Activity", value: report.summary.geofence_activity },
            { label: "SOS Activations", value: report.summary.sos_activations },
            { label: "Active SOS", value: report.summary.active_sos },
          ]}
          breakdowns={[
            {
              title: "Safety Event Types",
              rows: report.breakdowns.safety_types.map((b) => ({
                label: b.label,
                count: b.count,
                share:
                  report.summary.safety_events > 0
                    ? Math.round((b.count / report.summary.safety_events) * 100)
                    : 0,
              })),
            },
            {
              title: "Entry / Exit Activity",
              rows: report.breakdowns.geofence_events.map((b) => ({
                label: b.label,
                count: b.count,
                share:
                  report.summary.geofence_activity > 0
                    ? Math.round((b.count / report.summary.geofence_activity) * 100)
                    : 0,
              })),
            },
          ]}
          detailTitle={`${
            tab === "safety" ? "Safety Event" : tab === "geofence" ? "Geofence Activity" : "SOS Activity"
          } Details`}
          recordCount={printRecords.length}
          headers={
            tab === "safety"
              ? [
                  "Time",
                  "Event Type",
                  "Driver",
                  "Driver Code",
                  "Vehicle",
                  "Identifier",
                  "Device ID",
                  "Position Source",
                  "OBD Source",
                ]
              : tab === "geofence"
                ? [
                    "Time",
                    "Geofence",
                    "Category",
                    "Shape",
                    "Vehicle",
                    "Identifier",
                    "Event",
                    "Position Source",
                  ]
                : [
                    "Activated At",
                    "Cleared At",
                    "Status",
                    "Source",
                    "Device ID",
                    "Vehicle",
                    "Driver",
                    "Location",
                  ]
          }
          colStyles={
            tab === "safety"
              ? [
                  { width: "13%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "9%" },
                  { width: "12%" },
                  { width: "9%" },
                  { width: "11%" },
                  { width: "11%" },
                  { width: "11%" },
                ]
              : tab === "geofence"
                ? [
                    { width: "13%" },
                    { width: "15%" },
                    { width: "12%" },
                    { width: "10%" },
                    { width: "14%" },
                    { width: "10%" },
                    { width: "12%" },
                    { width: "14%" },
                  ]
                : [
                    { width: "14%" },
                    { width: "14%" },
                    { width: "10%" },
                    { width: "10%" },
                    { width: "12%" },
                    { width: "14%" },
                    { width: "12%" },
                    { width: "14%" },
                  ]
          }
        >
          {tab === "safety"
            ? (printRecords as SafetyEventRow[]).map((row) => {
                const dt = formatDateTime(row.occurred_at);
                return (
                  <tr key={row.id}>
                    <td className="print-request-number">
                      {dt.date} {dt.time}
                    </td>
                    <td>
                      <span className="print-status-pill print-status-pill--harsh">
                        {row.event_type_label}
                      </span>
                    </td>
                    <td>{row.driver.name}</td>
                    <td>{row.driver.code}</td>
                    <td>{row.vehicle.name}</td>
                    <td>{row.vehicle.identifier}</td>
                    <td>{row.device_id}</td>
                    <td>{row.position_source_label}</td>
                    <td>{row.obd_source_label || "—"}</td>
                  </tr>
                );
              })
            : tab === "geofence"
              ? (printRecords as GeofenceEventRow[]).map((row) => {
                  const dt = formatDateTime(row.occurred_at);
                  return (
                    <tr key={row.id}>
                      <td className="print-request-number">
                        {dt.date} {dt.time}
                      </td>
                      <td>{row.geofence.name}</td>
                      <td>{row.geofence.category_label}</td>
                      <td>{row.geofence.shape_type_label}</td>
                      <td>{row.vehicle.name}</td>
                      <td>{row.vehicle.identifier}</td>
                      <td>
                        <span className="print-status-pill print-status-pill--in-progress">
                          {row.event_type_label}
                        </span>
                      </td>
                      <td>{row.telemetry.position_source_label}</td>
                    </tr>
                  );
                })
              : (printRecords as SosEventRow[]).map((row) => {
                  const actDt = formatDateTime(row.activated_at);
                  const clrDt = formatDateTime(row.cleared_at);
                  return (
                    <tr key={row.id}>
                      <td className="print-request-number">
                        {actDt.date} {actDt.time}
                      </td>
                      <td>{row.cleared_at ? `${clrDt.date} ${clrDt.time}` : "Active"}</td>
                      <td>
                        <span
                          className={`print-status-pill print-status-pill--${
                            row.status === "ACTIVE" ? "harsh" : "completed"
                          }`}
                        >
                          {row.status_label}
                        </span>
                      </td>
                      <td>{row.source_label}</td>
                      <td>{row.device.device_id}</td>
                      <td>{row.vehicle ? `${row.vehicle.name} (${row.vehicle.identifier})` : "—"}</td>
                      <td>{row.driver ? `${row.driver.name} (${row.driver.code})` : "—"}</td>
                      <td>{row.location_label}</td>
                    </tr>
                  );
                })}
        </ReportPrintSheet>
      )}
    </main>
  );
}

function SafetyTable({
  rows,
  view,
}: {
  rows: SafetyEventRow[];
  view: (row: SafetyEventRow) => void;
}) {
  return (
    <table className="table report-table">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Clock className="th-ic" size={13} aria-hidden="true" />
              <span>Time</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <AlertTriangle className="th-ic" size={13} aria-hidden="true" />
              <span>Type</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <User className="th-ic" size={13} aria-hidden="true" />
              <span>Driver / Assignment</span>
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
              <Cpu className="th-ic" size={13} aria-hidden="true" />
              <span>Device</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Radio className="th-ic" size={13} aria-hidden="true" />
              <span>Provenance</span>
            </span>
          </th>
          <th className="report-th-action text-end">
            <span className="th-content justify-content-end">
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
                <Clock size={12} className="report-time-ic" aria-hidden="true" />
                <span>{displayDate(row.occurred_at)}</span>
              </span>
            </td>
            <td>
              <span className="report-status-pill report-status-pill-warning">
                <AlertTriangle size={11} aria-hidden="true" />
                <span>{row.event_type_label}</span>
              </span>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <User size={13} />
                </span>
                <div className="report-main-info">
                  <span className="report-primary-text">{row.driver.name}</span>
                  <span className="report-sub-text">
                    {row.driver.code} · {row.assignment.request_number}
                  </span>
                </div>
              </div>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <Truck size={13} />
                </span>
                <div className="report-main-info">
                  <span className="report-primary-text">{row.vehicle.name}</span>
                  <span className="report-sub-text">{row.vehicle.identifier}</span>
                </div>
              </div>
            </td>
            <td>
              <span className="report-code-chip">{row.device_id}</span>
            </td>
            <td>
              <div className="report-main-info">
                <span className="report-category-chip">
                  <Radio size={11} aria-hidden="true" />
                  <span>{row.position_source_label}</span>
                </span>
                <span className="report-sub-text">OBD: {row.obd_source_label ?? "—"}</span>
              </div>
            </td>
            <td className="report-td-action text-end">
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

function SosTable({
  rows,
  view,
}: {
  rows: SosEventRow[];
  view: (row: SosEventRow) => void;
}) {
  return (
    <table className="table report-table">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Clock className="th-ic" size={13} aria-hidden="true" />
              <span>Activated</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <AlertOctagon className="th-ic" size={13} aria-hidden="true" />
              <span>Status</span>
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
              <User className="th-ic" size={13} aria-hidden="true" />
              <span>Driver</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Cpu className="th-ic" size={13} aria-hidden="true" />
              <span>Device / Source</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <MapPin className="th-ic" size={13} aria-hidden="true" />
              <span>Location</span>
            </span>
          </th>
          <th className="report-th-action text-end">
            <span className="th-content justify-content-end">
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
              <div className="report-main-info">
                <span className="report-time-line">
                  <Clock size={12} className="report-time-ic" aria-hidden="true" />
                  <span>{displayDate(row.activated_at)}</span>
                </span>
                <span className="report-sub-text">Cleared: {displayDate(row.cleared_at)}</span>
              </div>
            </td>
            <td>
              <span className={`report-status-pill ${row.status === "ACTIVE" ? "report-status-pill-danger" : "report-status-pill-neutral"}`}>
                <AlertOctagon size={11} aria-hidden="true" />
                <span>{row.status_label}</span>
              </span>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <Truck size={13} />
                </span>
                <div className="report-main-info">
                  <span className="report-primary-text">{row.vehicle?.name ?? "Not resolved"}</span>
                  {row.vehicle?.identifier && (
                    <span className="report-sub-text">{row.vehicle.identifier}</span>
                  )}
                </div>
              </div>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <User size={13} />
                </span>
                <div className="report-main-info">
                  <span className="report-primary-text">{row.driver?.name ?? "Not resolved"}</span>
                  {row.driver?.code && (
                    <span className="report-sub-text">{row.driver.code}</span>
                  )}
                </div>
              </div>
            </td>
            <td>
              <div className="report-main-info">
                <span className="report-code-chip">{row.device.device_id}</span>
                <span className="report-sub-text">{row.source_label}</span>
              </div>
            </td>
            <td>
              <span className="report-primary-text">{row.location_label}</span>
            </td>
            <td className="report-td-action text-end">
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

function GeofenceTable({
  rows,
  view,
}: {
  rows: GeofenceEventRow[];
  view: (row: GeofenceEventRow) => void;
}) {
  return (
    <table className="table report-table">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Clock className="th-ic" size={13} aria-hidden="true" />
              <span>Time</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Tag className="th-ic" size={13} aria-hidden="true" />
              <span>Event</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <MapPin className="th-ic" size={13} aria-hidden="true" />
              <span>Geofence</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Layers className="th-ic" size={13} aria-hidden="true" />
              <span>Category</span>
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
              <MapPin className="th-ic" size={13} aria-hidden="true" />
              <span>Location</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Radio className="th-ic" size={13} aria-hidden="true" />
              <span>Provenance</span>
            </span>
          </th>
          <th className="report-th-action text-end">
            <span className="th-content justify-content-end">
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
                <Clock size={12} className="report-time-ic" aria-hidden="true" />
                <span>{displayDate(row.occurred_at)}</span>
              </span>
            </td>
            <td>
              <div className="report-main-info">
                <span className="report-status-pill report-status-pill-info">
                  <Tag size={11} aria-hidden="true" />
                  <span>{row.event_type_label}</span>
                </span>
                {row.display_classification === "Restricted Zone Entry" && (
                  <span className="report-status-pill report-status-pill-danger" style={{ marginTop: "4px" }}>
                    <AlertTriangle size={11} aria-hidden="true" />
                    <span>Restricted Zone Entry</span>
                  </span>
                )}
              </div>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <MapPin size={13} />
                </span>
                <span className="report-primary-text">{row.geofence.name}</span>
              </div>
            </td>
            <td>
              <span className="report-category-chip">
                <Layers size={11} aria-hidden="true" />
                <span>{row.geofence.category_label}</span>
              </span>
            </td>
            <td>
              <div className="report-entity-cell">
                <span className="report-avatar-mini" aria-hidden="true">
                  <Truck size={13} />
                </span>
                <div className="report-main-info">
                  <span className="report-primary-text">{row.vehicle.name}</span>
                  <span className="report-sub-text">{row.vehicle.identifier}</span>
                </div>
              </div>
            </td>
            <td>
              <span className="report-code-chip">
                {row.latitude.toFixed(3)}, {row.longitude.toFixed(3)}
              </span>
            </td>
            <td>
              <div className="report-main-info">
                <span className="report-primary-text">{row.telemetry.position_source_label}</span>
                <span className="report-sub-text">OBD: {row.telemetry.obd_source_label ?? "—"}</span>
              </div>
            </td>
            <td className="report-td-action text-end">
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
