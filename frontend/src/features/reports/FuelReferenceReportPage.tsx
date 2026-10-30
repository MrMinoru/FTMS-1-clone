import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Eye,
  Flame,
  Fuel,
  Gauge,
  Globe,
  Hash,
  Info,
  Layers,
  RefreshCw,
  Settings2,
  SlidersHorizontal,
  Tag,
  Truck,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadFuelReferenceCsv,
  downloadFuelReferenceXlsx,
  downloadFuelReferencePdf,
  fetchFuelReferenceReport,
  type FuelReferenceFilters,
  type FuelReferenceReport,
} from "./api";
import {
  formatDisplayDate,
  getManilaDate,
  ReportDateRangeFilter,
  ReportDrawerShell,
  ReportHeaderBanner,
  ReportPaginationFooter,
  ReportPrintSheet,
  ReportRowsSelect,
  ReportSelectDropdown,
} from "./ReportCommon";

type Tab = "predictions" | "baselines" | "prices";
type PredictionRow = FuelReferenceReport["predictions"]["results"][number];
type BaselineRow = FuelReferenceReport["baselines"]["results"][number];
type PriceRow = FuelReferenceReport["prices"]["results"][number];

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

function PredictionDrawer({
  item,
  close,
}: {
  item: PredictionRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      label="Fuel prediction details"
      title={item.vehicle.name}
      subtitle="Operational fuel prediction"
      badge={item.provenance_label}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Flame size={15} />
          </div>
          <h4>Operational estimate</h4>
        </div>
        <dl>
          <Field name="Estimated rate" text={`${item.estimated_fuel_lph} L/h`} icon={Gauge} />
          <Field name="Vehicle" text={`${item.vehicle.name} · ${item.vehicle.identifier}`} icon={Truck} />
          <Field name="Input timestamp" text={formatDisplayDate(item.input_timestamp)} icon={Calendar} />
          <Field name="Predicted at" text={formatDisplayDate(item.predicted_at)} icon={Clock} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Cpu size={15} />
          </div>
          <h4>AI Model & provenance</h4>
        </div>
        <dl>
          <Field name="Model name" text={item.model_name} icon={Cpu} />
          <Field name="Model version" text={item.model_version} icon={Hash} />
          <Field name="Source mode" text={item.source_mode} icon={Zap} />
          <Field name="Provenance" text={item.provenance_label} icon={Layers} />
          <Field name="Operational source" text={item.operational_source ? "Yes (Operational)" : "No (Simulated)"} icon={CheckCircle2} />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

function BaselineDrawer({
  item,
  close,
}: {
  item: BaselineRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      label="Fleet baseline details"
      title={item.vehicle.name}
      subtitle="Reference fuel consumption baseline"
      badge={item.is_active ? "Active" : "Inactive"}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Gauge size={15} />
          </div>
          <h4>Baseline consumption</h4>
        </div>
        <dl>
          <Field name="Vehicle" text={`${item.vehicle.name} · ${item.vehicle.identifier}`} icon={Truck} />
          <Field name="Fuel type" text={item.fuel_type_label} icon={Fuel} />
          <Field name="Fuel grade" text={item.fuel_grade_label} icon={Gauge} />
          <Field name="Reference rate" text={`${item.reference_fuel_rate_lph} L/h`} icon={Flame} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <SlidersHorizontal size={15} />
          </div>
          <h4>Configuration & provenance</h4>
        </div>
        <dl>
          <Field name="Provenance" text={item.provenance_label} icon={Layers} />
          <Field name="Basis version" text={item.basis_version} icon={Hash} />
          <Field name="Status" text={item.is_active ? "Active" : "Inactive"} icon={CheckCircle2} />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

function PriceDrawer({
  item,
  close,
}: {
  item: PriceRow;
  close: () => void;
}) {
  return (
    <ReportDrawerShell
      label="Fuel price details"
      title={item.provider}
      subtitle="Reference fuel price record"
      badge={item.is_active ? "Active" : "Inactive"}
      close={close}
    >
      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Fuel size={15} />
          </div>
          <h4>Price record</h4>
        </div>
        <dl>
          <Field name="Provider" text={item.provider} icon={Layers} />
          <Field name="Fuel type" text={item.fuel_type_label} icon={Fuel} />
          <Field name="Fuel grade" text={item.fuel_grade_label} icon={Gauge} />
          <Field name="Price per liter" text={`${item.currency} ${item.price_per_liter}`} icon={Tag} />
        </dl>
      </div>

      <div className="report-drawer-card">
        <div className="report-drawer-card-head">
          <div className="report-drawer-card-icon">
            <Clock size={15} />
          </div>
          <h4>Source & validity</h4>
        </div>
        <dl>
          <Field name="Source mode" text={`${item.source_mode_label} (${item.source_mode})`} icon={SlidersHorizontal} />
          <Field name="Effective at" text={formatDisplayDate(item.effective_at)} icon={Calendar} />
          <Field name="Retrieved at" text={formatDisplayDate(item.retrieved_at)} icon={Clock} />
          <Field name="Status" text={item.is_active ? "Active" : "Inactive"} icon={CheckCircle2} />
        </dl>
      </div>
    </ReportDrawerShell>
  );
}

const initial = (): FuelReferenceFilters => ({
  date_from: getManilaDate(-29),
  date_to: getManilaDate(),
  prediction_page: 1,
  baseline_page: 1,
  price_page: 1,
  page_size: 15,
});

export default function FuelReferenceReportPage() {
  const [tab, setTab] = useState<Tab>("predictions");
  const [preset, setPreset] = useState("30");
  const [filters, setFilters] = useState<FuelReferenceFilters>(initial);
  const [report, setReport] = useState<FuelReferenceReport | null>(null);
  const [selectedPrediction, setSelectedPrediction] = useState<PredictionRow | null>(null);
  const [selectedBaseline, setSelectedBaseline] = useState<BaselineRow | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<PriceRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchFuelReferenceReport(filters)
      .then((result) => {
        if (active) setReport(result);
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
    key: keyof FuelReferenceFilters,
    value: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setFilters((current) => ({
      ...current,
      [key]: value === "" ? undefined : value,
      [`${tab.slice(0, -1)}_page`]: key.endsWith("_page") ? Number(value) : 1,
    }));
  };

  const setRange = (next: string) => {
    setPreset(next);
    if (next !== "custom") {
      setLoading(true);
      setFilters((current) => ({
        ...current,
        date_from: getManilaDate(-(Number(next) - 1)),
        date_to: getManilaDate(),
        [`${tab.slice(0, -1)}_page`]: 1,
      }));
    }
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
      const pageKey = `${tab.slice(0, -1)}_page` as keyof FuelReferenceFilters;
      const responses = await Promise.all(
        pages.map((p) =>
          fetchFuelReferenceReport({
            ...filters,
            [pageKey]: p,
            page_size: 100,
          })
        )
      );
      const allResults = tab === "predictions" ? responses.flatMap((r) => r.predictions.results) : tab === "baselines" ? responses.flatMap((r) => r.baselines.results) : responses.flatMap((r) => r.prices.results);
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
          breadcrumbLabel="Fuel Predictions & Reference Data"
          title="Fuel Predictions & Reference Data"
          subtitle="Transparency for predicted rates and configured references—operational baseline tracking"
          icon={Flame}
          exportCsvLabel="Export CSV"
          onExportCsv={() => downloadFuelReferenceCsv(tab, filters)}
          onExportXlsx={() => downloadFuelReferenceXlsx(tab, filters)}
          onExportPdf={() => downloadFuelReferencePdf(tab, filters)}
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

          {tab !== "prices" && (
            <ReportSelectDropdown
              label="Vehicle"
              icon={Truck}
              value={filters.vehicle}
              options={[
                { value: "", label: "All" },
                ...(report?.choices.vehicles || []),
              ]}
              onChange={(value) => setFilter("vehicle", value)}
            />
          )}

          {tab === "predictions" && (
            <ReportSelectDropdown
              label="Prediction source"
              icon={Zap}
              value={filters.prediction_source}
              options={[
                { value: "", label: "All" },
                ...(report?.choices.prediction_sources || []),
              ]}
              onChange={(value) => setFilter("prediction_source", value)}
            />
          )}

          {tab !== "predictions" && (
            <>
              <ReportSelectDropdown
                label="Fuel type"
                icon={Fuel}
                value={filters.fuel_type}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.fuel_types || []),
                ]}
                onChange={(value) => setFilter("fuel_type", value)}
              />
              <ReportSelectDropdown
                label="Fuel grade"
                icon={Gauge}
                value={filters.fuel_grade}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.fuel_grades || []),
                ]}
                onChange={(value) => setFilter("fuel_grade", value)}
              />
            </>
          )}

          {tab === "prices" && (
            <>
              <ReportSelectDropdown
                label="Source"
                icon={SlidersHorizontal}
                value={filters.price_source}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.price_sources || []),
                ]}
                onChange={(value) => setFilter("price_source", value)}
              />
              <ReportSelectDropdown
                label="Provider"
                icon={Layers}
                value={filters.provider}
                options={[
                  { value: "", label: "All" },
                  ...(report?.choices.providers || []),
                ]}
                onChange={(value) => setFilter("provider", value)}
              />
            </>
          )}

          <button
            className="report-reset-btn"
            title="Reset all filters"
            onClick={() => {
              setPreset("30");
              setLoading(true);
              setError("");
              setFilters(initial());
            }}
          >
            <RefreshCw size={14} /> Reset
          </button>
        </section>

        {report && (
          <>
            <section className="report-metadata">
              <span className="report-meta-chip">
                <Clock size={13} className="meta-icon" /> Generated{" "}
                {formatDisplayDate(report.meta.generated_at)} by{" "}
                {report.meta.generated_by}
              </span>
              <span className="report-meta-chip">
                <Globe size={13} className="meta-icon" /> Timezone: Asia/Manila
              </span>
              <span className="report-meta-chip">
                <Info size={13} className="meta-icon" /> Prediction basis: input timestamp · Price basis: effective timestamp
              </span>
            </section>

            <section className="report-kpis report-kpis-four" aria-label="Report summary">
              {[
                {
                  label: "Eligible Operational Predictions",
                  value: report.summary.eligible_predictions,
                },
                {
                  label: "Vehicles with Reference Baselines",
                  value: report.summary.vehicles_with_reference_baselines,
                },
                {
                  label: "Grades with Current Reference Price",
                  value: report.summary.fuel_grades_with_current_reference_price,
                },
                {
                  label: "Latest Eligible Prediction",
                  value: formatDisplayDate(report.summary.latest_eligible_prediction_at),
                },
              ].map(({ label, value }) => (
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
        <section className="report-state card">
          <p>{error}</p>
          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setLoading(true);
              setError("");
              setFilters((val) => ({ ...val }));
            }}
          >
            Retry
          </button>
        </section>
      )}

      {report && (
        <section className="report-table-card card">
          <div className="report-table-heading">
            <div className="report-table-heading-left">
              <div className="nav nav-tabs report-detail-tabs">
                <button
                  type="button"
                  className={`nav-link${tab === "predictions" ? " active" : ""}`}
                  onClick={() => setTab("predictions")}
                >
                  <Zap size={14} className="tab-ic" aria-hidden="true" />
                  <span>AI Predictions</span>
                </button>
                <button
                  type="button"
                  className={`nav-link${tab === "baselines" ? " active" : ""}`}
                  onClick={() => setTab("baselines")}
                >
                  <Database size={14} className="tab-ic" aria-hidden="true" />
                  <span>Fleet Reference Baselines</span>
                </button>
                <button
                  type="button"
                  className={`nav-link${tab === "prices" ? " active" : ""}`}
                  onClick={() => setTab("prices")}
                >
                  <Fuel size={14} className="tab-ic" aria-hidden="true" />
                  <span>Fuel Reference Prices</span>
                </button>
              </div>
              <span className="report-table-count-badge">
                {page?.count ?? 0}{" "}
                {tab === "predictions"
                  ? "Predictions"
                  : tab === "baselines"
                    ? "Baselines"
                    : "Prices"}
              </span>
            </div>

            <ReportRowsSelect
              value={filters.page_size}
              onChange={(sz) => setFilter("page_size", sz)}
            />
          </div>

          <div className="report-table-scroll table-responsive">
            {tab === "predictions" ? (
              <table className="table report-table">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Truck size={13} className="th-ic" aria-hidden="true" />
                        <span>Vehicle</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Gauge size={13} className="th-ic" aria-hidden="true" />
                        <span>Predicted L/h</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Clock size={13} className="th-ic" aria-hidden="true" />
                        <span>Input / Predicted</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Cpu size={13} className="th-ic" aria-hidden="true" />
                        <span>Model</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Zap size={13} className="th-ic" aria-hidden="true" />
                        <span>Source</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Layers size={13} className="th-ic" aria-hidden="true" />
                        <span>Provenance</span>
                      </span>
                    </th>
                    <th className="report-th-action text-end">
                      <span className="th-content justify-content-end">
                        <Settings2 size={13} className="th-ic" aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.predictions.results.map((row) => (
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
                            <span className="report-entity-name">{row.vehicle.name}</span>
                          </div>
                          <div className="report-vehicle-badges">
                            <span className="report-entity-code">{row.vehicle.identifier}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="report-metric-badge">
                          <Gauge size={12} className="metric-ic" aria-hidden="true" />
                          <span>{row.estimated_fuel_lph}</span>
                          <span className="report-metric-unit">L/h</span>
                        </div>
                      </td>
                      <td>
                        <div className="report-time-cell">
                          <span className="report-time-line">
                            <Calendar size={12} className="time-icon" aria-hidden="true" />
                            <span>{formatDisplayDate(row.input_timestamp)}</span>
                          </span>
                          <span className="report-time-line">
                            <Clock size={11} className="time-icon" aria-hidden="true" />
                            <span className="date-sub">Pred: {formatDisplayDate(row.predicted_at)}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="report-entity-cell">
                          <div className="report-entity-main">
                            <span
                              className="report-avatar-mini report-avatar-mini--model"
                              aria-hidden="true"
                            >
                              <Cpu size={12} />
                            </span>
                            <span className="report-entity-name">{row.model_name}</span>
                          </div>
                          <div className="report-vehicle-badges">
                            <span className="report-entity-code font-monospace">{row.model_version}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="report-code-chip">
                          <Zap size={11} className="chip-ic" aria-hidden="true" />
                          <span>{row.source_mode}</span>
                        </span>
                      </td>
                      <td>
                        <span
                          className={`report-status-pill ${
                            row.operational_source
                              ? "report-status-pill--active"
                              : "report-status-pill--neutral"
                          }`}
                        >
                          <Layers size={11} className="status-pill-icon" aria-hidden="true" />
                          <span>{row.provenance_label}</span>
                        </span>
                      </td>
                      <td className="report-td-action text-end">
                        <button
                          type="button"
                          className="report-view-btn"
                          onClick={() => setSelectedPrediction(row)}
                        >
                          <Eye size={13} aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : tab === "baselines" ? (
              <table className="table report-table">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Truck size={13} className="th-ic" aria-hidden="true" />
                        <span>Vehicle</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Fuel size={13} className="th-ic" aria-hidden="true" />
                        <span>Fuel</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Gauge size={13} className="th-ic" aria-hidden="true" />
                        <span>Reference L/h</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Layers size={13} className="th-ic" aria-hidden="true" />
                        <span>Provenance</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <SlidersHorizontal size={13} className="th-ic" aria-hidden="true" />
                        <span>Basis</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <CheckCircle2 size={13} className="th-ic" aria-hidden="true" />
                        <span>State</span>
                      </span>
                    </th>
                    <th className="report-th-action text-end">
                      <span className="th-content justify-content-end">
                        <Settings2 size={13} className="th-ic" aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.baselines.results.map((row) => (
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
                            <span className="report-entity-name">{row.vehicle.name}</span>
                          </div>
                          <div className="report-vehicle-badges">
                            <span className="report-entity-code">{row.vehicle.identifier}</span>
                          </div>
                        </div>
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
                        <div className="report-metric-badge">
                          <Gauge size={12} className="metric-ic" aria-hidden="true" />
                          <span>{row.reference_fuel_rate_lph}</span>
                          <span className="report-metric-unit">L/h</span>
                        </div>
                      </td>
                      <td>
                        <span className="report-category-chip">
                          <Layers size={11} className="chip-ic" aria-hidden="true" />
                          <span>{row.provenance_label}</span>
                        </span>
                      </td>
                      <td>
                        <span className="report-code-chip">
                          <SlidersHorizontal size={11} className="chip-ic" aria-hidden="true" />
                          <span>{row.basis_version}</span>
                        </span>
                      </td>
                      <td>
                        <span
                          className={`report-status-pill report-status-pill--${
                            row.is_active ? "active" : "inactive"
                          }`}
                        >
                          {row.is_active ? (
                            <CheckCircle2 size={11} className="status-pill-icon" aria-hidden="true" />
                          ) : (
                            <XCircle size={11} className="status-pill-icon" aria-hidden="true" />
                          )}
                          <span>{row.is_active ? "Active" : "Inactive"}</span>
                        </span>
                      </td>
                      <td className="report-td-action text-end">
                        <button
                          type="button"
                          className="report-view-btn"
                          onClick={() => setSelectedBaseline(row)}
                        >
                          <Eye size={13} aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="table report-table">
                <thead>
                  <tr>
                    <th>
                      <span className="th-content">
                        <Building2 size={13} className="th-ic" aria-hidden="true" />
                        <span>Provider</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Fuel size={13} className="th-ic" aria-hidden="true" />
                        <span>Fuel</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Tag size={13} className="th-ic" aria-hidden="true" />
                        <span>PHP / L</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <SlidersHorizontal size={13} className="th-ic" aria-hidden="true" />
                        <span>Source</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Clock size={13} className="th-ic" aria-hidden="true" />
                        <span>Effective / Retrieved</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <CheckCircle2 size={13} className="th-ic" aria-hidden="true" />
                        <span>State</span>
                      </span>
                    </th>
                    <th className="report-th-action text-end">
                      <span className="th-content justify-content-end">
                        <Settings2 size={13} className="th-ic" aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.prices.results.map((row) => (
                    <tr key={row.id} className="report-table-row">
                      <td>
                        <div className="report-entity-cell">
                          <div className="report-entity-main">
                            <span
                              className="report-avatar-mini report-avatar-mini--provider"
                              aria-hidden="true"
                            >
                              <Building2 size={12} />
                            </span>
                            <span className="report-entity-name">{row.provider}</span>
                          </div>
                          <div className="report-vehicle-badges">
                            <span className="report-entity-code">{row.provenance_label}</span>
                          </div>
                        </div>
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
                        <div className="report-metric-badge">
                          <Tag size={12} className="metric-ic" aria-hidden="true" />
                          <span>
                            {row.currency} {row.price_per_liter}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="report-entity-cell">
                          <div className="report-entity-main">
                            <span className="report-code-chip">
                              <SlidersHorizontal size={11} className="chip-ic" aria-hidden="true" />
                              <span>{row.source_mode_label}</span>
                            </span>
                          </div>
                          <div className="report-vehicle-badges">
                            <span className="report-entity-code font-monospace">{row.source_mode}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="report-time-cell">
                          <span className="report-time-line">
                            <Calendar size={12} className="time-icon" aria-hidden="true" />
                            <span>{formatDisplayDate(row.effective_at)}</span>
                          </span>
                          <span className="report-time-line">
                            <Clock size={11} className="time-icon" aria-hidden="true" />
                            <span className="date-sub">Retrieved: {formatDisplayDate(row.retrieved_at)}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`report-status-pill report-status-pill--${
                            row.is_active ? "active" : "inactive"
                          }`}
                        >
                          {row.is_active ? (
                            <CheckCircle2 size={11} className="status-pill-icon" aria-hidden="true" />
                          ) : (
                            <XCircle size={11} className="status-pill-icon" aria-hidden="true" />
                          )}
                          <span>{row.is_active ? "Active" : "Inactive"}</span>
                        </span>
                      </td>
                      <td className="report-td-action text-end">
                        <button
                          type="button"
                          className="report-view-btn"
                          onClick={() => setSelectedPrice(row)}
                        >
                          <Eye size={13} aria-hidden="true" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {page && !page.results.length && (
              <div className="report-empty-state">
                <p className="empty-report">
                  No{" "}
                  {tab === "predictions"
                    ? "predictions"
                    : tab === "baselines"
                      ? "fleet reference baselines"
                      : "fuel reference prices"}{" "}
                  match the current filters.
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
                  `${tab.slice(0, -1)}_page` as keyof FuelReferenceFilters,
                  p,
                )
              }
              onPageSizeChange={(sz) => setFilter("page_size", sz)}
            />
          )}
        </section>
      )}

      {selectedPrediction && (
        <PredictionDrawer
          item={selectedPrediction}
          close={() => setSelectedPrediction(null)}
        />
      )}
      {selectedBaseline && (
        <BaselineDrawer
          item={selectedBaseline}
          close={() => setSelectedBaseline(null)}
        />
      )}
      {selectedPrice && (
        <PriceDrawer
          item={selectedPrice}
          close={() => setSelectedPrice(null)}
        />
      )}

      {report && page && printRecords && (
        <ReportPrintSheet
          title={`Fuel Predictions & Reference Data — ${
            tab === "predictions"
              ? "Operational Predictions"
              : tab === "baselines"
                ? "Reference Baselines"
                : "Reference Prices"
          }`}
          periodStr={`${filters.date_from || "Start"} to ${filters.date_to || "Present"}`}
          dateBasis={
            tab === "predictions"
              ? "Input timestamp"
              : tab === "baselines"
                ? "Configured baseline"
                : "Effective timestamp"
          }
          timezone="Asia/Manila"
          generatedAt={formatDisplayDate(report.meta.generated_at)}
          generatedBy={report.meta.generated_by}
          filterSummary={
            tab === "predictions"
              ? [
                  filters.vehicle ? `Vehicle: ${filters.vehicle}` : null,
                  filters.prediction_source ? `Source: ${filters.prediction_source}` : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "None"
              : tab === "baselines"
                ? [
                    filters.vehicle ? `Vehicle: ${filters.vehicle}` : null,
                    filters.fuel_type ? `Type: ${filters.fuel_type}` : null,
                    filters.fuel_grade ? `Grade: ${filters.fuel_grade}` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "None"
                : [
                    filters.fuel_type ? `Type: ${filters.fuel_type}` : null,
                    filters.fuel_grade ? `Grade: ${filters.fuel_grade}` : null,
                    filters.price_source ? `Source: ${filters.price_source}` : null,
                    filters.provider ? `Provider: ${filters.provider}` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "None"
          }
          kpis={[
            { label: "Eligible Predictions", value: report.summary.eligible_predictions },
            {
              label: "Vehicles with Baselines",
              value: report.summary.vehicles_with_reference_baselines,
            },
            {
              label: "Grades with Current Price",
              value: report.summary.fuel_grades_with_current_reference_price,
            },
            {
              label: "Latest Prediction",
              value: formatDisplayDate(report.summary.latest_eligible_prediction_at),
            },
          ]}
          detailTitle={`${
            tab === "predictions"
              ? "Prediction"
              : tab === "baselines"
                ? "Baseline"
                : "Fuel Price"
          } Details`}
          recordCount={printRecords.length}
          headers={
            tab === "predictions"
              ? [
                  "Vehicle",
                  "Identifier",
                  "Estimated Rate",
                  "Input Time",
                  "Predicted At",
                  "Model Name",
                  "Version",
                  "Source Mode",
                  "Provenance",
                ]
              : tab === "baselines"
                ? [
                    "Vehicle",
                    "Identifier",
                    "Fuel Type",
                    "Fuel Grade",
                    "Baseline Rate",
                    "Basis Version",
                    "State",
                    "Provenance",
                  ]
                : [
                    "Provider",
                    "Fuel Type",
                    "Fuel Grade",
                    "Price / L",
                    "Currency",
                    "Source Mode",
                    "Effective At",
                    "Retrieved At",
                    "State",
                  ]
          }
          colStyles={
            tab === "predictions"
              ? [
                  { width: "14%" },
                  { width: "10%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "12%" },
                  { width: "8%" },
                  { width: "10%" },
                  { width: "10%" },
                ]
              : tab === "baselines"
                ? [
                    { width: "16%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "10%" },
                    { width: "14%" },
                  ]
                : [
                    { width: "14%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "10%" },
                    { width: "8%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "12%" },
                    { width: "8%" },
                  ]
          }
        >
          {tab === "predictions"
            ? (printRecords as PredictionRow[]).map((row) => (
                <tr key={row.id}>
                  <td className="print-request-number">{row.vehicle.name}</td>
                  <td>{row.vehicle.identifier}</td>
                  <td>{row.estimated_fuel_lph} L/h</td>
                  <td>{formatDisplayDate(row.input_timestamp)}</td>
                  <td>{formatDisplayDate(row.predicted_at)}</td>
                  <td>{row.model_name}</td>
                  <td>{row.model_version}</td>
                  <td>{row.source_mode}</td>
                  <td>
                    <span
                      className={`print-status-pill print-status-pill--${
                        row.operational_source ? "active" : "neutral"
                      }`}
                    >
                      {row.provenance_label}
                    </span>
                  </td>
                </tr>
              ))
            : tab === "baselines"
              ? (printRecords as BaselineRow[]).map((row) => (
                  <tr key={row.id}>
                    <td className="print-request-number">{row.vehicle.name}</td>
                    <td>{row.vehicle.identifier}</td>
                    <td>{row.fuel_type_label}</td>
                    <td>{row.fuel_grade_label}</td>
                    <td>{row.reference_fuel_rate_lph} L/h</td>
                    <td>{row.basis_version}</td>
                    <td>
                      <span
                        className={`print-status-pill print-status-pill--${
                          row.is_active ? "active" : "inactive"
                        }`}
                      >
                        {row.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{row.provenance_label}</td>
                  </tr>
                ))
              : (printRecords as PriceRow[]).map((row) => (
                  <tr key={row.id}>
                    <td className="print-request-number">{row.provider}</td>
                    <td>{row.fuel_type_label}</td>
                    <td>{row.fuel_grade_label}</td>
                    <td>{row.price_per_liter}</td>
                    <td>{row.currency}</td>
                    <td>{row.source_mode_label}</td>
                    <td>{formatDisplayDate(row.effective_at)}</td>
                    <td>{formatDisplayDate(row.retrieved_at)}</td>
                    <td>
                      <span
                        className={`print-status-pill print-status-pill--${
                          row.is_active ? "active" : "inactive"
                        }`}
                      >
                        {row.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
        </ReportPrintSheet>
      )}
    </main>
  );
}
