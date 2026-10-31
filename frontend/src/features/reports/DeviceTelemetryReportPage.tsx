import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Eye,
  Globe,
  Hash,
  Info,
  Layers,
  MapPin,
  Radio,
  RefreshCw,
  Satellite,
  Settings2,
  SlidersHorizontal,
  Tag,
  Truck,
  User,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadDeviceTelemetryCsv,
  downloadDeviceTelemetryXlsx,
  downloadDeviceTelemetryPdf,
  fetchDeviceTelemetryReport,
  type BindingHistoryRow,
  type DeviceSummaryRow,
  type DeviceTelemetryFilters,
  type DeviceTelemetryReport,
} from "./api";
import {
  formatDateTime,
  formatDisplayDate,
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

const initial = (): DeviceTelemetryFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  device_page: 1,
  binding_page: 1,
  page_size: 15,
});

function Field({
  name,
  text,
  icon: Icon,
}: {
  name: string;
  text: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div>
      <dt>
        {Icon && <Icon size={13} aria-hidden="true" />}
        <span>{name}</span>
      </dt>
      <dd>{text}</dd>
    </div>
  );
}

function DeviceDrawer({
  item,
  close,
}: {
  item: DeviceSummaryRow;
  close: () => void;
}) {
  const binding = item.current_binding;
  const telemetry = item.latest_telemetry;
  return (
    <ReportDrawerShell
      icon={Cpu}
      label="Device details"
      title={item.device_id}
      subtitle="Telematics hardware status & last ping"
      badge={item.registration_status_label}
      close={close}
    >
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Cpu size={15} />
          </span>
          <h3>Device</h3>
        </div>
        <dl>
          <Field name="Device ID" text={item.device_id} icon={Hash} />
          <Field name="Registry status" text={item.registration_status_label} icon={SlidersHorizontal} />
          <Field name="Registered at" text={formatDisplayDate(item.registered_at)} icon={Calendar} />
          <Field name="Historical bindings" text={String(item.binding_count)} icon={Layers} />
        </dl>
        <Link className="report-drawer-link" to="/devices" style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <ExternalLink size={14} /> <span>View Device</span>
        </Link>
      </section>
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Truck size={15} />
          </span>
          <h3>Current binding</h3>
        </div>
        {binding ? (
          <dl>
            <Field name="Vehicle" text={binding.vehicle.name} icon={Truck} />
            <Field name="Identifier" text={binding.vehicle.identifier} icon={Hash} />
            <Field name="Paired at" text={formatDisplayDate(binding.paired_at)} icon={Calendar} />
            <Field name="Paired by" text={binding.paired_by ?? "—"} icon={User} />
          </dl>
        ) : (
          <p className="report-empty-notice">Unpaired</p>
        )}
      </section>
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Radio size={15} />
          </span>
          <h3>Latest telemetry</h3>
        </div>
        {telemetry ? (
          <dl>
            <Field
              name="Recorded at"
              text={formatDisplayDate(telemetry.recorded_at)}
              icon={Clock}
            />
            <Field
              name="Received at"
              text={formatDisplayDate(telemetry.received_at)}
              icon={Calendar}
            />
            <Field
              name="Position source"
              text={telemetry.position_source_label}
              icon={Satellite}
            />
            <Field
              name="Position accuracy"
              text={
                telemetry.position_accuracy_m
                  ? `${telemetry.position_accuracy_m} m`
                  : "—"
              }
              icon={Info}
            />
            <Field
              name="OBD source"
              text={telemetry.obd_source_label ?? "No OBD Data"}
              icon={Activity}
            />
          </dl>
        ) : (
          <p className="report-empty-notice">No telemetry received</p>
        )}
      </section>
      {telemetry && (
        <section className="report-drawer-card">
          <div className="report-drawer-card-head">
            <span className="report-card-icon" aria-hidden="true">
              <MapPin size={15} />
            </span>
            <h3>Latest location</h3>
          </div>
          <dl>
            <Field name="Latitude" text={String(telemetry.latitude)} icon={MapPin} />
            <Field name="Longitude" text={String(telemetry.longitude)} icon={MapPin} />
          </dl>
        </section>
      )}
    </ReportDrawerShell>
  );
}

function BindingDrawer({
  item,
  close,
}: {
  item: BindingHistoryRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      icon={Layers}
      label="Binding details"
      title={item.device.device_id}
      subtitle="Hardware assignment tracking"
      badge={item.binding_state_label}
      close={close}
    >
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Cpu size={15} />
          </span>
          <h3>Device</h3>
        </div>
        <dl>
          <Field name="Device ID" text={item.device.device_id} icon={Hash} />
          <Field
            name="Registry status"
            text={item.device.registration_status_label}
            icon={SlidersHorizontal}
          />
        </dl>
      </section>
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Truck size={15} />
          </span>
          <h3>Vehicle</h3>
        </div>
        <dl>
          <Field name="Vehicle" text={item.vehicle.name} icon={Truck} />
          <Field name="Identifier" text={item.vehicle.identifier} icon={Hash} />
        </dl>
      </section>
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <Layers size={15} />
          </span>
          <h3>Binding</h3>
        </div>
        <dl>
          <Field name="Bound at" text={formatDisplayDate(item.paired_at)} icon={Calendar} />
          <Field name="Unbound at" text={formatDisplayDate(item.unpaired_at)} icon={Calendar} />
          <Field name="State" text={item.binding_state_label} icon={Activity} />
        </dl>
      </section>
      <section className="report-drawer-card">
        <div className="report-drawer-card-head">
          <span className="report-card-icon" aria-hidden="true">
            <User size={15} />
          </span>
          <h3>Actors</h3>
        </div>
        <dl>
          <Field name="Paired by" text={item.paired_by ?? "—"} icon={User} />
          <Field name="Unpaired by" text={item.unpaired_by ?? "—"} icon={User} />
        </dl>
      </section>
    </ReportDrawerShell>
  );
}

export default function DeviceTelemetryReportPage() {
  const [filters, setFilters] = useState<DeviceTelemetryFilters>(initial);
  const [preset, setPreset] = useState("30");
  const [tab, setTab] = useState<"devices" | "bindings">("devices");
  const [report, setReport] = useState<DeviceTelemetryReport | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<DeviceSummaryRow | null>(
    null,
  );
  const [selectedBinding, setSelectedBinding] =
    useState<BindingHistoryRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchDeviceTelemetryReport(filters)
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
    key: keyof DeviceTelemetryFilters,
    next: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setFilters((old) => ({
      ...old,
      [key]: next === "" ? undefined : next,
      [tab === "devices" ? "device_page" : "binding_page"]: key.endsWith(
        "_page",
      )
        ? Number(next)
        : 1,
    }));
  };

  const setRange = (next: string) => {
    setPreset(next);
    if (next !== "custom") {
      setLoading(true);
      setFilters((old) => ({
        ...old,
        date_from: getManilaDate(-(Number(next) - 1)),
        date_to: getManilaDate(),
        device_page: 1,
        binding_page: 1,
      }));
    }
  };

  const page = tab === "devices" ? report?.devices : report?.bindings;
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
      const pageKey = tab === "devices" ? "device_page" : "binding_page";
      const responses = await Promise.all(
        pages.map((p) =>
          fetchDeviceTelemetryReport({
            ...filters,
            [pageKey]: p,
            page_size: 100,
          })
        )
      );
      const allResults = tab === "devices" ? responses.flatMap((r) => r.devices.results) : responses.flatMap((r) => r.bindings.results);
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

  return (
    <main className="reports-page transport-report">
      <div className="transport-sticky-header">
        <ReportHeaderBanner
          breadcrumbLabel="Device & Telemetry Availability"
          title="Device & Telemetry Availability"
          subtitle="Truthful telemetry signal availability, device pairing history, and hardware provenance"
          icon={Radio}
          exportCsvLabel={`Export ${tab === "devices" ? "Device Summary" : "Binding History"} CSV`}
          onExportCsv={() => downloadDeviceTelemetryCsv(tab, filters)}
          onExportXlsx={() => downloadDeviceTelemetryXlsx(tab, filters)}
          onExportPdf={() => downloadDeviceTelemetryPdf(tab, filters)}
          onPrint={handlePrint}
        />

        <section className="report-filters" aria-label="Report filters">
          <ReportDateRangeFilter
            preset={preset}
            onPresetChange={setRange}
            dateFrom={filters.date_from}
            dateTo={filters.date_to}
            onDateFromChange={(val) => setFilter("date_from", val)}
            onDateToChange={(val) => setFilter("date_to", val)}
          />

          {tab === "devices" ? (
            <>
              <ReportSearchInput
                ariaLabel="Device search"
                placeholder="Device or current vehicle"
                value={filters.device_search ?? ""}
                onChange={(val) => setFilter("device_search", val)}
              />
              <ReportSelectDropdown
                label="Registry state"
                icon={Cpu}
                value={filters.registry_status}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.registry_statuses || []),
                ]}
                onChange={(next) => setFilter("registry_status", next)}
              />
              <ReportSelectDropdown
                label="Binding state"
                icon={Layers}
                value={filters.binding_state}
                options={[
                  { value: "", label: "All" },
                  { value: "PAIRED", label: "Paired" },
                  { value: "UNPAIRED", label: "Unpaired" },
                ]}
                onChange={(next) => setFilter("binding_state", next)}
              />
              <ReportSelectDropdown
                label="Telemetry state"
                icon={Radio}
                value={filters.telemetry_state}
                options={[
                  { value: "", label: "All" },
                  { value: "RECEIVED", label: "Telemetry Received" },
                  { value: "NO_TELEMETRY", label: "No Telemetry" },
                ]}
                onChange={(next) => setFilter("telemetry_state", next)}
              />
              <ReportSelectDropdown
                label="Position source"
                icon={Satellite}
                value={filters.position_source}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.position_sources || []),
                ]}
                onChange={(next) => setFilter("position_source", next)}
              />
              <ReportSelectDropdown
                label="OBD source"
                icon={Activity}
                value={filters.obd_source}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.obd_sources || []),
                ]}
                onChange={(next) => setFilter("obd_source", next)}
              />
              <ReportSelectDropdown
                label="Vehicle"
                icon={Truck}
                value={filters.vehicle}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.vehicles || []),
                ]}
                onChange={(next) => setFilter("vehicle", next)}
              />
            </>
          ) : (
            <>
              <ReportSearchInput
                ariaLabel="Binding search"
                placeholder="Device or vehicle"
                value={filters.binding_search ?? ""}
                onChange={(val) => setFilter("binding_search", val)}
              />
              <ReportSelectDropdown
                label="Device"
                icon={Cpu}
                value={filters.binding_device}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.devices || []),
                ]}
                onChange={(next) => setFilter("binding_device", next)}
              />
              <ReportSelectDropdown
                label="Vehicle"
                icon={Truck}
                value={filters.binding_vehicle}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.vehicles || []),
                ]}
                onChange={(next) => setFilter("binding_vehicle", next)}
              />
              <ReportSelectDropdown
                label="Binding state"
                icon={Layers}
                value={filters.binding_history_state}
                options={[
                  { value: "", label: "All" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "HISTORICAL", label: "Historical" },
                ]}
                onChange={(next) => setFilter("binding_history_state", next)}
              />
            </>
          )}

          <button
            className="report-reset-btn report-reset"
            type="button"
            title="Reset all filters"
            onClick={() => {
              setPreset("30");
              setLoading(true);
              setFilters(initial());
            }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </section>

        {!loading && report && (
          <>
            <section className="report-metadata">
              <span className="report-meta-chip">
                <Clock size={13} className="meta-icon" /> Generated{" "}
                {formatDisplayDate(report.meta.generated_at)} by {report.meta.generated_by}
              </span>
              <span className="report-meta-chip">
                <Globe size={13} className="meta-icon" /> Timezone: Asia/Manila
              </span>
              <span className="report-meta-chip">
                <Info size={13} className="meta-icon" /> Period telemetry basis: recorded at · binding basis: paired at
              </span>
              <span className="report-meta-chip">
                <SlidersHorizontal size={13} className="meta-icon" /> Current state is not date-filtered
              </span>
            </section>

            <section className="report-kpis" aria-label="Report summary">
              {[
                ["Registered Devices", report.summary.registered_devices],
                ["Paired Devices", report.summary.paired_devices],
                ["Unpaired Devices", report.summary.unpaired_devices],
                ["Retired Devices", report.summary.retired_devices],
                ["No Telemetry", report.summary.no_telemetry],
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
        <section className="report-state card">
          <p>{error}</p>
          <button
            className="btn btn-outline-secondary"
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

      {report && (
        <div className="report-scrollable-body">
          <ReportUnifiedBreakdownCard
            title="Telemetry Availability & Binding Breakdown"
            subtitle="Distribution by telemetry state, current binding, position source, and OBD source"
            sections={[
              {
                title: "Telemetry Availability",
                rows: report.breakdowns.availability,
              },
              {
                title: "Current Device Binding",
                rows: report.breakdowns.binding_state,
              },
              {
                title: "Latest Position Source",
                rows: report.breakdowns.position_sources,
              },
              {
                title: "Latest OBD Source",
                rows: report.breakdowns.obd_sources,
              },
            ]}
          />

          <section className="report-table-card card">
            <div className="report-table-heading">
              <div className="report-table-heading-left">
                <div className="nav nav-tabs report-detail-tabs">
                  <button
                    type="button"
                    className={`nav-link${tab === "devices" ? " active" : ""}`}
                    onClick={() => setTab("devices")}
                  >
                    <Cpu size={14} className="tab-ic" aria-hidden="true" />
                    <span>Devices</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-link${tab === "bindings" ? " active" : ""}`}
                    onClick={() => setTab("bindings")}
                  >
                    <Layers size={14} className="tab-ic" aria-hidden="true" />
                    <span>Binding History</span>
                  </button>
                </div>
                <span className="report-table-count-badge">
                  {page?.count ?? 0} matching {tab === "devices" ? "devices" : "bindings"}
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
              {tab === "devices" ? (
                <DeviceTable
                  rows={report.devices.results}
                  view={setSelectedDevice}
                />
              ) : (
                <BindingTable
                  rows={report.bindings.results}
                  view={setSelectedBinding}
                />
              )}
              {page && !page.results.length && (
                <div className="report-empty-state">
                  <p className="empty-report">
                    No {tab === "devices" ? "devices" : "binding history"} match
                    the current filters.
                  </p>
                </div>
              )}
            </div>

            {page && page.count > 0 && (
              <ReportPaginationFooter
                page={page.page}
                totalPages={page.total_pages || 1}
                pageSize={page.page_size}
                totalCount={page.count}
                onPageChange={(p) =>
                  setFilter(
                    tab === "devices" ? "device_page" : "binding_page",
                    p,
                  )
                }
                onPageSizeChange={(sz) => setFilter("page_size", sz)}
              />
            )}
          </section>
        </div>
      )}

      {selectedDevice && (
        <DeviceDrawer
          item={selectedDevice}
          close={() => setSelectedDevice(null)}
        />
      )}
      {selectedBinding && (
        <BindingDrawer
          item={selectedBinding}
          close={() => setSelectedBinding(null)}
        />
      )}

      {report && page && printRecords && (
        <ReportPrintSheet
          title={`Device & Telemetry Availability — ${
            tab === "devices" ? "Device Summary" : "Binding History"
          }`}
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis={tab === "devices" ? "Telemetry recorded at" : "Binding paired at"}
          timezone="Asia/Manila"
          generatedAt={formatDisplayDate(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            tab === "devices"
              ? [
                  filters.registry_status ? `Registry: ${filters.registry_status}` : null,
                  filters.binding_state ? `Binding: ${filters.binding_state}` : null,
                  filters.telemetry_state ? `Telemetry: ${filters.telemetry_state}` : null,
                  filters.position_source ? `Pos: ${filters.position_source}` : null,
                  filters.obd_source ? `OBD: ${filters.obd_source}` : null,
                  filters.vehicle ? `Vehicle: ${filters.vehicle}` : null,
                  filters.device_search ? `Search: ${filters.device_search}` : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "None"
              : [
                  filters.binding_device ? `Device: ${filters.binding_device}` : null,
                  filters.binding_vehicle ? `Vehicle: ${filters.binding_vehicle}` : null,
                  filters.binding_history_state ? `State: ${filters.binding_history_state}` : null,
                  filters.binding_search ? `Search: ${filters.binding_search}` : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "None"
          }
          kpis={[
            { label: "Registered Devices", value: report.summary.registered_devices },
            { label: "Paired Devices", value: report.summary.paired_devices },
            { label: "Unpaired Devices", value: report.summary.unpaired_devices },
            { label: "Retired Devices", value: report.summary.retired_devices },
            { label: "No Telemetry", value: report.summary.no_telemetry },
          ]}
          breakdowns={[
            {
              title: "Telemetry Signal Availability",
              rows: report.breakdowns.availability.map((b) => ({
                label: b.label,
                count: b.count,
                share:
                  report.summary.registered_devices > 0
                    ? Math.round((b.count / report.summary.registered_devices) * 100)
                    : 0,
              })),
            },
            {
              title: "Device Binding States",
              rows: report.breakdowns.binding_state.map((b) => ({
                label: b.label,
                count: b.count,
                share:
                  report.summary.registered_devices > 0
                    ? Math.round((b.count / report.summary.registered_devices) * 100)
                    : 0,
              })),
            },
          ]}
          detailTitle={`${tab === "devices" ? "Device Summary" : "Binding History"} Details`}
          recordCount={printRecords.length}
          headers={
            tab === "devices"
              ? [
                  "Device ID",
                  "Registry State",
                  "Registered At",
                  "Binding State",
                  "Current Vehicle",
                  "Telemetry State",
                  "Latest Telemetry",
                  "Position Source",
                  "Total Bindings",
                ]
              : [
                  "Device ID",
                  "Vehicle",
                  "Identifier",
                  "Binding State",
                  "Paired At",
                  "Unpaired At",
                  "Paired By",
                  "Unpaired By",
                ]
          }
          colStyles={
            tab === "devices"
              ? [
                  { width: "12%" },
                  { width: "10%" },
                  { width: "12%" },
                  { width: "10%" },
                  { width: "14%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "11%" },
                  { width: "7%" },
                ]
              : [
                  { width: "13%" },
                  { width: "15%" },
                  { width: "10%" },
                  { width: "12%" },
                  { width: "14%" },
                  { width: "14%" },
                  { width: "11%" },
                  { width: "11%" },
                ]
          }
        >
          {tab === "devices"
            ? (printRecords as DeviceSummaryRow[]).map((row) => {
                const regDt = formatDateTime(row.registered_at);
                const telDt = formatDateTime(row.latest_telemetry?.recorded_at);

                return (
                  <tr key={row.id}>
                    <td className="print-request-number">{row.device_id}</td>
                    <td>
                      <span
                        className={`print-status-pill print-status-pill--${
                          row.registration_status === "ACTIVE"
                            ? "active"
                            : row.registration_status === "RETIRED"
                              ? "inactive"
                              : "neutral"
                        }`}
                      >
                        {row.registration_status_label}
                      </span>
                    </td>
                    <td>{regDt.date} {regDt.time}</td>
                    <td>{row.binding_state_label}</td>
                    <td>{row.current_binding?.vehicle?.name || "Unassigned"}</td>
                    <td>{row.telemetry_state_label}</td>
                    <td>{row.latest_telemetry ? `${telDt.date} ${telDt.time}` : "None"}</td>
                    <td>{row.latest_telemetry?.position_source_label || "—"}</td>
                    <td>{row.binding_count}</td>
                  </tr>
                );
              })
            : (printRecords as BindingHistoryRow[]).map((row) => {
                const pairedDt = formatDateTime(row.paired_at);
                const unpairedDt = formatDateTime(row.unpaired_at);

                return (
                  <tr key={row.id}>
                    <td className="print-request-number">{row.device.device_id}</td>
                    <td>{row.vehicle.name}</td>
                    <td>{row.vehicle.identifier}</td>
                    <td>
                      <span
                        className={`print-status-pill print-status-pill--${
                          row.binding_state === "PAIRED" ? "in-progress" : "neutral"
                        }`}
                      >
                        {row.binding_state_label}
                      </span>
                    </td>
                    <td>{pairedDt.date} {pairedDt.time}</td>
                    <td>{row.unpaired_at ? `${unpairedDt.date} ${unpairedDt.time}` : "Active"}</td>
                    <td>{row.paired_by || "—"}</td>
                    <td>{row.unpaired_by || "—"}</td>
                  </tr>
                );
              })}
        </ReportPrintSheet>
      )}
    </main>
  );
}

function DeviceTable({
  rows,
  view,
}: {
  rows: DeviceSummaryRow[];
  view: (row: DeviceSummaryRow) => void;
}) {
  return (
    <table className="table report-table">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Cpu size={13} className="th-ic" aria-hidden="true" />
              <span>Device</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <SlidersHorizontal size={13} className="th-ic" aria-hidden="true" />
              <span>Registry State</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Truck size={13} className="th-ic" aria-hidden="true" />
              <span>Current Vehicle</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Layers size={13} className="th-ic" aria-hidden="true" />
              <span>Binding State</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar size={13} className="th-ic" aria-hidden="true" />
              <span>Last Telemetry</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Satellite size={13} className="th-ic" aria-hidden="true" />
              <span>Position Source</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Activity size={13} className="th-ic" aria-hidden="true" />
              <span>OBD Source</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Radio size={13} className="th-ic" aria-hidden="true" />
              <span>Telemetry State</span>
            </span>
          </th>
          <th className="text-end report-th-action">
            <span className="th-content th-content--end">
              <Settings2 size={13} className="th-ic" aria-hidden="true" />
              <span>Action</span>
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="report-table-row">
            <td>
              <span className="report-code-chip font-monospace">
                <Cpu size={11} className="chip-ic" aria-hidden="true" />
                <span>{row.device_id}</span>
              </span>
            </td>
            <td>
              <span className="report-status-pill report-status-pill--neutral">
                {row.registration_status_label}
              </span>
            </td>
            <td>
              {row.current_binding?.vehicle ? (
                <div className="report-entity-cell">
                  <div className="report-entity-main">
                    <span
                      className="report-avatar-mini report-avatar-mini--vehicle"
                      aria-hidden="true"
                    >
                      <Truck size={12} />
                    </span>
                    <span className="report-entity-name">{row.current_binding.vehicle.name}</span>
                  </div>
                  <div className="report-vehicle-badges">
                    <span className="report-entity-code font-monospace">
                      {row.current_binding.vehicle.identifier}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              <span className={`report-status-pill report-status-pill--${row.binding_state === "PAIRED" ? "active" : "manual"}`}>
                <CheckCircle2 size={11} className="status-pill-icon" aria-hidden="true" />
                <span>{row.binding_state_label}</span>
              </span>
            </td>
            <td>
              {row.latest_telemetry?.recorded_at ? (
                <span className="report-time-line">
                  <Calendar size={11} className="time-ic" aria-hidden="true" />
                  <span>{formatDisplayDate(row.latest_telemetry.recorded_at)}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.latest_telemetry?.position_source_label ? (
                <span className="report-category-chip">
                  <Satellite size={11} className="chip-ic" aria-hidden="true" />
                  <span>{row.latest_telemetry.position_source_label}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.latest_telemetry?.obd_source_label ? (
                <span className="report-category-chip">
                  <Activity size={11} className="chip-ic" aria-hidden="true" />
                  <span>{row.latest_telemetry.obd_source_label}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              <span
                className={`report-status-pill report-status-pill--${
                  row.latest_telemetry ? "active" : "neutral"
                }`}
              >
                <Radio size={11} className="status-pill-icon" aria-hidden="true" />
                <span>
                  {row.latest_telemetry
                    ? "Telemetry Received"
                    : "No telemetry received"}
                </span>
              </span>
            </td>
            <td className="text-end report-td-action">
              <button
                type="button"
                className="report-view-btn"
                onClick={() => view(row)}
                title="View device details"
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

function BindingTable({
  rows,
  view,
}: {
  rows: BindingHistoryRow[];
  view: (row: BindingHistoryRow) => void;
}) {
  return (
    <table className="table report-table">
      <thead>
        <tr>
          <th>
            <span className="th-content">
              <Cpu size={13} className="th-ic" aria-hidden="true" />
              <span>Device</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Truck size={13} className="th-ic" aria-hidden="true" />
              <span>Vehicle</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar size={13} className="th-ic" aria-hidden="true" />
              <span>Bound At</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Calendar size={13} className="th-ic" aria-hidden="true" />
              <span>Unbound At</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <Layers size={13} className="th-ic" aria-hidden="true" />
              <span>State</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <User size={13} className="th-ic" aria-hidden="true" />
              <span>Paired By</span>
            </span>
          </th>
          <th>
            <span className="th-content">
              <User size={13} className="th-ic" aria-hidden="true" />
              <span>Unpaired By</span>
            </span>
          </th>
          <th className="text-end report-th-action">
            <span className="th-content th-content--end">
              <Settings2 size={13} className="th-ic" aria-hidden="true" />
              <span>Action</span>
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="report-table-row">
            <td>
              <span className="report-code-chip font-monospace">
                <Cpu size={11} className="chip-ic" aria-hidden="true" />
                <span>{row.device.device_id}</span>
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
              <span className="report-time-line">
                <Calendar size={11} className="time-ic" aria-hidden="true" />
                <span>{formatDisplayDate(row.paired_at)}</span>
              </span>
            </td>
            <td>
              {row.unpaired_at ? (
                <span className="report-time-line">
                  <Calendar size={11} className="time-ic" aria-hidden="true" />
                  <span>{formatDisplayDate(row.unpaired_at)}</span>
                </span>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              <span className={`report-status-pill report-status-pill--${row.binding_state === "ACTIVE" ? "active" : "neutral"}`}>
                <CheckCircle2 size={11} className="status-pill-icon" aria-hidden="true" />
                <span>{row.binding_state_label}</span>
              </span>
            </td>
            <td>
              {row.paired_by ? (
                <div className="report-inspector-cell">
                  <span
                    className="report-avatar-mini report-avatar-mini--driver"
                    aria-hidden="true"
                  >
                    <User size={12} />
                  </span>
                  <span>{row.paired_by}</span>
                </div>
              ) : (
                <span className="report-empty-cell">—</span>
              )}
            </td>
            <td>
              {row.unpaired_by ? (
                <div className="report-inspector-cell">
                  <span
                    className="report-avatar-mini report-avatar-mini--driver"
                    aria-hidden="true"
                  >
                    <User size={12} />
                  </span>
                  <span>{row.unpaired_by}</span>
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
                title="View binding details"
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
