import oxfordLogo from "../../assets/images/oxford-suites-logo.png";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  Hash,
  HelpCircle,
  Inbox,
  Layers,
  PieChart,
  Printer,
  RefreshCw,
  Settings2,
  Tag,
  User,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  downloadTransportReportCsv,
  downloadTransportReportPdf,
  downloadTransportReportXlsx,
  fetchTransportReport,
  type ReportFilterValues,
  type TransportReport,
} from "./api";

function manilaDate(offsetDays = 0) {
  const value = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const initialFilters = (): ReportFilterValues => ({
  date_from: manilaDate(-29),
  date_to: manilaDate(),
  page: 1,
  page_size: 15,
});

const localTime = (value: string) =>
  new Date(value).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  });

const presetOptions = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "custom", label: "Custom" },
];

interface DropdownOption {
  value: string | number;
  label: string;
}

interface ReportSelectDropdownProps {
  label: string;
  ariaLabel: string;
  icon?: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
}

function ReportSelectDropdown({
  label,
  ariaLabel,
  icon: Icon,
  value,
  options,
  onChange,
  className = "",
}: ReportSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | null>(null);

  const selected = options.find((opt) => String(opt.value) === String(value)) ?? options[0];
  const selectedIndex = Math.max(0, options.findIndex((opt) => String(opt.value) === String(value)));

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    const rect = rootRef.current?.getBoundingClientRect();
    setUp(!!rect && window.innerHeight - rect.bottom < 260 && rect.top > 260);
    setActive(selectedIndex);
    setClosing(false);
    setOpen(true);
  };

  const closeMenu = () => {
    if (!open) return;
    setOpen(false);
    setClosing(true);
    timer.current = window.setTimeout(() => setClosing(false), 140);
  };

  const choose = (nextVal: string | number) => {
    onChange(String(nextVal));
    closeMenu();
  };

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) closeMenu();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (options[active]) choose(options[active].value);
    } else if (e.key === "Tab") {
      closeMenu();
    }
  };

  return (
    <label className={`report-field ${className}`}>
      <span className="report-field__label">
        {Icon && <Icon size={12} className="report-field__icon" aria-hidden="true" />}
        <span>{label}</span>
      </span>

      <div
        ref={rootRef}
        className={`drv-dd${open ? " is-open" : ""}${up ? " drv-dd--up" : ""}`}
      >
        <select
          aria-label={ariaLabel}
          className="report-native-select"
          value={String(value)}
          onChange={(e) => choose(e.target.value)}
          tabIndex={-1}
        >
          {options.map((opt) => (
            <option key={String(opt.value) || "__all"} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="drv-dd__trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          title={selected?.label ?? "All"}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={onKeyDown}
        >
          <span className="drv-dd__value">{selected?.label ?? "All"}</span>
          <ChevronDown size={14} className="drv-dd__chevron" aria-hidden="true" />
        </button>

        {(open || closing) && (
          <ul
            ref={menuRef}
            className={`drv-dd__menu${closing ? " is-closing" : ""}`}
            role="listbox"
          >
            {options.map((option, idx) => (
              <li
                key={option.value || "__all"}
                role="option"
                aria-selected={String(option.value) === String(value)}
                title={option.label}
                className={`drv-dd__option${idx === active ? " is-active" : ""}${String(option.value) === String(value) ? " is-selected" : ""}`}
                style={{ animationDelay: `${Math.min(idx, 8) * 14}ms` }}
                onMouseEnter={() => setActive(idx)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option.value)}
              >
                <span>{option.label}</span>
                {String(option.value) === String(value) && <Check size={14} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </label>
  );
}

const BREAKDOWN_COLORS: Record<string, string> = {
  hms: "#8f1d35",
  "hotel-management-system": "#8f1d35",
  scms: "#167a84",
  "supply-chain-management-system": "#167a84",
  manual: "#d97706",
  "manual-staff-entry": "#d97706",
  restaurant: "#9c6239",
  "restaurant-management-system": "#9c6239",
  other: "#64748b",
  "other-subsystem": "#64748b",
  for_approval: "#d97706",
  "for-approval": "#d97706",
  needs_more_details: "#7c3aed",
  "needs-more-details": "#7c3aed",
  approved: "#228653",
  rejected: "#dc2626",
  ready_for_dispatch: "#2563eb",
  "ready-for-dispatch": "#2563eb",
  cancelled: "#64748b",
  completed: "#059669",
};

const DEFAULT_PALETTE = [
  "#8f1d35",
  "#167a84",
  "#d97706",
  "#228653",
  "#7c3aed",
  "#2563eb",
  "#9c6239",
  "#64748b",
];

function getBreakdownColor(value: string | number, index: number): string {
  const key = String(value).toLowerCase().replaceAll("_", "-");
  return BREAKDOWN_COLORS[key] || DEFAULT_PALETTE[index % DEFAULT_PALETTE.length];
}

function getSourceIcon(source: string) {
  const s = source.toLowerCase();
  if (s.includes("hotel") || s.includes("hms")) return Building2;
  if (s.includes("supply") || s.includes("scms")) return Layers;
  if (s.includes("manual") || s.includes("staff")) return User;
  if (s.includes("restaurant")) return UtensilsCrossed;
  return Globe;
}

function getStatusConfig(statusLabel: string) {
  const s = statusLabel.toLowerCase();
  if (s.includes("approved")) {
    return { icon: CheckCircle2, toneClass: "approved" };
  }
  if (s.includes("ready") || s.includes("dispatch")) {
    return { icon: CheckCircle2, toneClass: "ready-for-dispatch" };
  }
  if (s.includes("for approval")) {
    return { icon: Clock, toneClass: "for-approval" };
  }
  if (s.includes("needs") || s.includes("details")) {
    return { icon: HelpCircle, toneClass: "needs-more-details" };
  }
  if (s.includes("reject")) {
    return { icon: XCircle, toneClass: "rejected" };
  }
  if (s.includes("cancel")) {
    return { icon: XCircle, toneClass: "cancelled" };
  }
  return { icon: Activity, toneClass: "default" };
}

function getPriorityConfig(priorityLabel: string) {
  const p = priorityLabel.toLowerCase();
  if (p.includes("urgent")) {
    return { icon: AlertCircle, toneClass: "urgent" };
  }
  if (p.includes("high")) {
    return { icon: AlertTriangle, toneClass: "high" };
  }
  if (p.includes("normal")) {
    return { icon: CheckCircle2, toneClass: "normal" };
  }
  return { icon: Tag, toneClass: "low" };
}

function formatDateTimeParts(iso: string) {
  if (!iso) return { date: "—", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso, time: "" };

  const dateStr = d.toLocaleDateString("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = d.toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return { date: dateStr, time: timeStr };
}

export default function TransportRequestReportPage() {
  const [filters, setFilters] = useState<ReportFilterValues>(initialFilters);
  const [preset, setPreset] = useState("30");
  const [report, setReport] = useState<TransportReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [visualsCollapsed, setVisualsCollapsed] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printRecords, setPrintRecords] = useState<TransportReport["details"]["results"] | null>(null);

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
          fetchTransportReport({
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

  const [exportOpen, setExportOpen] = useState(false);
  const [exportClosing, setExportClosing] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const exportTimer = useRef<number | null>(null);

  const openExport = () => {
    if (exportTimer.current) window.clearTimeout(exportTimer.current);
    setExportClosing(false);
    setExportOpen(true);
  };
  const closeExport = () => {
    if (!exportOpen) return;
    setExportOpen(false);
    setExportClosing(true);
    exportTimer.current = window.setTimeout(() => setExportClosing(false), 140);
  };

  useEffect(() => () => {
    if (exportTimer.current) window.clearTimeout(exportTimer.current);
  }, []);

  useEffect(() => {
    if (!exportOpen) return;
    const outside = (e: MouseEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) closeExport();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [exportOpen]);

  useEffect(() => {
    let active = true;
    fetchTransportReport(filters)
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
    key: keyof ReportFilterValues,
    value: string | number | undefined,
  ) => {
    setLoading(true);
    setError("");
    setPrintRecords(null);
    setFilters((current) => ({
      ...current,
      [key]: value || undefined,
      page: key === "page" ? Number(value) : 1,
    }));
  };

  const choosePreset = (value: string) => {
    setPreset(value);
    if (value === "custom") return;
    const days = Number(value);
    setLoading(true);
    setError("");
    setFilters((current) => ({
      ...current,
      date_from: manilaDate(-(days - 1)),
      date_to: manilaDate(),
      page: 1,
    }));
  };

  return (
    <main className="reports-page transport-report">
      {/* Sticky Top Header Banner */}
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner reports-heading report-title-row">
            <div className="page-banner__head-left">
              <div className="page-banner__icon">
                <ClipboardList size={22} aria-hidden="true" />
              </div>
              <div className="page-banner__text">
                <nav className="page-banner__crumb-nav" aria-label="Breadcrumb">
                  <Link to="/reports" className="page-banner__back-link">
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>Reports</span>
                  </Link>
                  <span className="page-banner__crumb-sep" aria-hidden="true">/</span>
                  <span className="page-banner__crumb-current">Transport Requests</span>
                </nav>
                <h1 className="page-banner__title">Transport Request Summary</h1>
              </div>
            </div>

            <div className="report-actions">
              {/* Export Dropdown */}
              <div
                ref={exportRef}
                className={`report-export-dropdown drv-dd${exportOpen ? " is-open" : ""}`}
              >
                <button
                  type="button"
                  className="report-export-trigger"
                  onClick={() => (exportOpen ? closeExport() : openExport())}
                  aria-haspopup="menu"
                  aria-expanded={exportOpen}
                  aria-label="Export options"
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Export</span>
                  <ChevronDown size={14} className="export-chevron" aria-hidden="true" />
                </button>

                <div
                  className={`report-export-menu drv-dd__menu${exportClosing ? " is-closing" : ""}`}
                >
                  <button
                    type="button"
                    className="report-export-item"
                    aria-label="Export CSV"
                    onClick={() => {
                      downloadTransportReportCsv(filters);
                      closeExport();
                    }}
                  >
                    <div className="export-item-left">
                      <FileSpreadsheet size={15} className="export-icon--csv" aria-hidden="true" />
                      <span>Export CSV</span>
                    </div>
                    <span className="export-badge">.CSV</span>
                  </button>
                  <button
                    type="button"
                    className="report-export-item"
                    aria-label="Export Excel"
                    onClick={() => {
                      downloadTransportReportXlsx(filters);
                      closeExport();
                    }}
                  >
                    <div className="export-item-left">
                      <FileSpreadsheet size={15} className="export-icon--xlsx" aria-hidden="true" />
                      <span>Export Excel</span>
                    </div>
                    <span className="export-badge">.XLSX</span>
                  </button>
                  <button
                    type="button"
                    className="report-export-item"
                    aria-label="Export PDF"
                    onClick={() => {
                      downloadTransportReportPdf(filters);
                      closeExport();
                    }}
                  >
                    <div className="export-item-left">
                      <FileText size={15} className="export-icon--pdf" aria-hidden="true" />
                      <span>Export PDF</span>
                    </div>
                    <span className="export-badge">.PDF</span>
                  </button>
                </div>
              </div>

              <button
                className="report-print-btn"
                type="button"
                onClick={handlePrint}
                disabled={isPreparingPrint || loading}
                aria-label="Print report"
              >
                <Printer size={15} aria-hidden="true" />
                <span>{isPreparingPrint ? "Preparing…" : "Print"}</span>
              </button>
            </div>
          </header>
        </div>

        <section className="report-filters" aria-label="Report filters">
        <ReportSelectDropdown
          label="Date range"
          ariaLabel="Date range"
          icon={Calendar}
          value={preset}
          options={presetOptions}
          onChange={(val) => choosePreset(val)}
        />

        {preset === "custom" && (
          <>
            <label className="report-field">
              <span className="report-field__label">
                <Calendar size={12} className="report-field__icon" aria-hidden="true" />
                <span>From</span>
              </span>
              <input
                className="report-control-input"
                type="date"
                value={filters.date_from}
                onChange={(event) => setFilter("date_from", event.target.value)}
              />
            </label>
            <label className="report-field">
              <span className="report-field__label">
                <Calendar size={12} className="report-field__icon" aria-hidden="true" />
                <span>To</span>
              </span>
              <input
                className="report-control-input"
                type="date"
                value={filters.date_to}
                onChange={(event) => setFilter("date_to", event.target.value)}
              />
            </label>
          </>
        )}

        <ReportSelectDropdown
          label="Source"
          ariaLabel="source"
          icon={Building2}
          value={String(filters.source ?? "")}
          options={[{ value: "", label: "All" }, ...(report?.choices.sources || [])]}
          onChange={(val) => setFilter("source", val)}
        />

        <ReportSelectDropdown
          label="Request type"
          ariaLabel="request_type"
          icon={Tag}
          value={String(filters.request_type ?? "")}
          options={[{ value: "", label: "All" }, ...(report?.choices.request_types || [])]}
          onChange={(val) => setFilter("request_type", val)}
        />

        <ReportSelectDropdown
          label="Status"
          ariaLabel="status"
          icon={CheckCircle2}
          value={String(filters.status ?? "")}
          options={[{ value: "", label: "All" }, ...(report?.choices.statuses || [])]}
          onChange={(val) => setFilter("status", val)}
        />

        <ReportSelectDropdown
          label="Priority"
          ariaLabel="priority"
          icon={AlertTriangle}
          value={String(filters.priority ?? "")}
          options={[{ value: "", label: "All" }, ...(report?.choices.priorities || [])]}
          onChange={(val) => setFilter("priority", val)}
        />

        <button
          className="report-reset-btn report-reset"
          type="button"
          onClick={() => {
            setPreset("30");
            setLoading(true);
            setError("");
            setFilters(initialFilters());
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
                <Clock size={12} className="text-muted" aria-hidden="true" />
                <span>
                  Generated {localTime(report.meta.generated_at)} by{" "}
                  {report.meta.generated_by}
                </span>
              </span>
              <span className="report-meta-chip">
                <Globe size={12} className="text-muted" aria-hidden="true" />
                <span>Timezone: {report.meta.timezone}</span>
              </span>
              <span className="report-meta-chip">
                <Calendar size={12} className="text-muted" aria-hidden="true" />
                <span>Date basis: Created at</span>
              </span>
            </section>

            {/* KPI status cards - preserved exactly as required */}
            <section className="report-kpis" aria-label="Report summary">
              {[
                ["Requests Created", report.summary.requests_created],
                ["Approved", report.summary.approved],
                ["Rejected", report.summary.rejected],
                ["Cancelled", report.summary.cancelled],
                [
                  "Currently Dispatch Ready",
                  report.summary.currently_dispatch_ready,
                ],
              ].map(([label, value]) => (
                <article key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </article>
              ))}
            </section>
            <div className="report-footnote small text-muted px-1 pt-1 pb-2">
              * Note: <strong>Approved ({report.summary.approved})</strong> reflects requests approved within this period (e.g. {report.breakdowns.by_status.find(s => String(s.value).toLowerCase() === "approved")?.count ?? 0} currently with status &ldquo;Approved&rdquo;, and {report.summary.currently_dispatch_ready} advanced to &ldquo;Ready for dispatch&rdquo;).
            </div>
          </>
        )}
      </div>

      {loading && <LoadingIndicator variant="card" message="Loading report…" />}
      {!loading && error && (
        <section className="report-state">
          <p>{error}</p>
          <button
            className="btn btn-outline-secondary"
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setFilters((current) => ({ ...current }));
            }}
          >
            Retry
          </button>
        </section>
      )}
      {!loading && report && (
        <div className="report-scrollable-body">
          <section className="report-visuals">
            <article className={`breakdown-unified-card${visualsCollapsed ? " is-collapsed" : ""}`}>
              {/* Single Unified Header */}
              <div className="breakdown-unified-head">
                <div className="breakdown-unified-title-group">
                  <div className="breakdown-unified-icon">
                    <PieChart size={16} aria-hidden="true" />
                  </div>
                  <div className="breakdown-unified-title-text">
                    <h2>Distribution Breakdowns</h2>
                    <span className="breakdown-unified-subtitle">By source & current status</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="breakdown-toggle-pill"
                  onClick={() => setVisualsCollapsed((prev) => !prev)}
                  aria-expanded={!visualsCollapsed}
                  aria-label={visualsCollapsed ? "Expand distribution breakdown" : "Collapse distribution breakdown"}
                >
                  <span>{visualsCollapsed ? "Show breakdown" : "Hide breakdown"}</span>
                  {visualsCollapsed ? (
                    <ChevronDown size={14} aria-hidden="true" />
                  ) : (
                    <ChevronUp size={14} aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Single Unified Collapsible Body */}
              {!visualsCollapsed && (
                <div className="breakdown-unified-body">
                  {[
                    {
                      title: "By source",
                      icon: Layers,
                      rows: report.breakdowns.by_source,
                    },
                    {
                      title: "By current status",
                      icon: Activity,
                      rows: report.breakdowns.by_status,
                    },
                  ].map((col) => {
                    const total = report.summary.requests_created || 1;
                    const activeRows = col.rows.filter((r) => r.count > 0);
                    const ColIcon = col.icon;

                    return (
                      <div key={col.title} className="breakdown-section">
                        <div className="breakdown-section-head">
                          <div className="breakdown-section-title">
                            <ColIcon size={14} className="breakdown-head-icon" aria-hidden="true" />
                            <h3>{col.title}</h3>
                          </div>
                          <span className="breakdown-card-badge">
                            {col.rows.reduce((sum, r) => sum + r.count, 0)} Total
                          </span>
                        </div>

                        {/* Segmented Distribution Bar */}
                        <div className="breakdown-segments-bar" aria-hidden="true">
                          {activeRows.length > 0 ? (
                            activeRows.map((row, idx) => {
                              const color = getBreakdownColor(row.value, idx);
                              const widthPct = (row.count / total) * 100;
                              return (
                                <div
                                  key={row.value}
                                  className="breakdown-segment-slice"
                                  style={{ width: `${widthPct}%`, backgroundColor: color }}
                                  title={`${row.label}: ${row.count} (${Math.round(widthPct)}%)`}
                                />
                              );
                            })
                          ) : (
                            <div className="breakdown-segment-slice is-empty" />
                          )}
                        </div>

                        {/* Metrics 2-column Grid */}
                        <div className="breakdown-grid">
                          {col.rows.map((row, idx) => {
                            const color = getBreakdownColor(row.value, idx);
                            const pct = Math.round((row.count / total) * 100);
                            const isZero = row.count === 0;

                            return (
                              <div
                                key={row.value}
                                className={`breakdown-grid-item${isZero ? " is-zero" : ""}`}
                              >
                                <div className="breakdown-item-main">
                                  <span className="breakdown-item-label" title={row.label}>
                                    <span
                                      className="breakdown-item-dot"
                                      style={{ backgroundColor: isZero ? "#d1c7bc" : color }}
                                      aria-hidden="true"
                                    />
                                    <span className="breakdown-item-text">{row.label}</span>
                                  </span>
                                  <span className="breakdown-item-values">
                                    <strong className="breakdown-item-count">{row.count}</strong>
                                    <small className="breakdown-item-pct">{pct}%</small>
                                  </span>
                                </div>
                                <div className="breakdown-micro-track">
                                  <div
                                    className="breakdown-micro-fill"
                                    style={{
                                      width: `${(row.count / total) * 100}%`,
                                      backgroundColor: isZero ? "transparent" : color,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          </section>

          <section className="report-table-card card">
            <div className="report-table-heading">
              <div className="report-table-heading-left">
                <div className="report-table-icon-wrap">
                  <ClipboardList size={18} aria-hidden="true" />
                </div>
                <div className="report-table-title-group">
                  <h2>Request details</h2>
                  <span className="report-table-count-badge">
                    {report.details.count} matching requests
                  </span>
                </div>
              </div>

              <div className="report-table-rows-select">
                <span className="rows-label">Rows</span>
                <div className="rows-select-wrap">
                  <select
                    className="report-rows-select"
                    aria-label="Rows per page"
                    value={filters.page_size}
                    onChange={(event) =>
                      setFilter("page_size", Number(event.target.value))
                    }
                  >
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <ChevronDown size={13} className="rows-select-chevron" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="report-table-scroll table-responsive">
              <table className="table report-table">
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
                        <Building2 className="th-ic" size={13} aria-hidden="true" />
                        <span>Source</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Layers className="th-ic" size={13} aria-hidden="true" />
                        <span>Type / Category</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <AlertTriangle className="th-ic" size={13} aria-hidden="true" />
                        <span>Priority</span>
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
                        <span>Scheduled Pickup</span>
                      </span>
                    </th>
                    <th>
                      <span className="th-content">
                        <Clock className="th-ic" size={13} aria-hidden="true" />
                        <span>Created</span>
                      </span>
                    </th>
                    <th className="text-end">
                      <span className="th-content th-content--end">
                        <Settings2 className="th-ic" size={13} aria-hidden="true" />
                        <span>Action</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.details.results.map((row) => {
                    const SourceIcon = getSourceIcon(row.source_label);
                    const statusCfg = getStatusConfig(row.status_label);
                    const StatusIcon = statusCfg.icon;
                    const priorityCfg = getPriorityConfig(row.priority_label);
                    const PriorityIcon = priorityCfg.icon;
                    const pickupDt = formatDateTimeParts(row.scheduled_pickup_at);
                    const createdDt = formatDateTimeParts(row.created_at);

                    return (
                      <tr key={row.id} className="report-table-row">
                        <td className="report-td-request">
                          <span className="request-code-badge">
                            <FileText size={12} className="request-code-icon" aria-hidden="true" />
                            <span>{row.request_number}</span>
                          </span>
                        </td>
                        <td>
                          <span className="report-source-pill">
                            <SourceIcon size={12} className="source-pill-icon" aria-hidden="true" />
                            <span>{row.source_label}</span>
                          </span>
                        </td>
                        <td>
                          <div className="report-type-cell">
                            <div className="report-type-title">
                              <Tag size={12} className="type-icon" aria-hidden="true" />
                              <strong>{row.request_type_label}</strong>
                            </div>
                            {row.request_category_label && (
                              <span className="report-category-chip">
                                {row.request_category_label}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`report-priority-pill report-priority-pill--${priorityCfg.toneClass}`}
                          >
                            <PriorityIcon size={11} className="priority-pill-icon" aria-hidden="true" />
                            <span>{row.priority_label}</span>
                          </span>
                        </td>
                        <td>
                          <span
                            className={`report-status-pill report-status-pill--${statusCfg.toneClass}`}
                          >
                            <StatusIcon size={12} className="status-pill-icon" aria-hidden="true" />
                            <span>{row.status_label}</span>
                          </span>
                        </td>
                        <td className="report-td-date">
                          <div className="report-date-cell">
                            <div className="report-date-line">
                              <Calendar size={12} className="date-icon" aria-hidden="true" />
                              <span className="date-main">{pickupDt.date}</span>
                            </div>
                            {pickupDt.time && (
                              <span className="date-sub">{pickupDt.time}</span>
                            )}
                          </div>
                        </td>
                        <td className="report-td-date">
                          <div className="report-date-cell">
                            <div className="report-date-line">
                              <Clock size={12} className="date-icon" aria-hidden="true" />
                              <span className="date-main">{createdDt.date}</span>
                            </div>
                            {createdDt.time && (
                              <span className="date-sub">{createdDt.time}</span>
                            )}
                          </div>
                        </td>
                        <td className="text-end">
                          <Link
                            to={`/transport-requests/${row.id}`}
                            className="report-view-link"
                          >
                            <Eye size={13} aria-hidden="true" />
                            <span>View</span>
                            <ArrowUpRight size={12} className="view-arrow" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!report.details.results.length && (
                <div className="empty-report">
                  <Inbox size={32} className="empty-report-icon" aria-hidden="true" />
                  <p>No requests match these filters.</p>
                </div>
              )}
            </div>

            <footer className="report-table-footer">
              <div className="pagination-info">
                <span>
                  Page {report.details.page} of {report.details.total_pages || 1}
                </span>
                <span className="pagination-count-total">
                  ({report.details.count} total records)
                </span>
              </div>
              <div className="report-table-pagination-btns">
                <button
                  className="report-page-btn"
                  type="button"
                  disabled={report.details.page <= 1}
                  onClick={() => setFilter("page", report.details.page - 1)}
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  className="report-page-btn"
                  type="button"
                  disabled={report.details.page >= report.details.total_pages}
                  onClick={() => setFilter("page", report.details.page + 1)}
                >
                  <span>Next</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      {/* Dedicated Print View (Mounted ONLY when printing) */}
      {report && printRecords && (
        <div className="report-print-sheet" aria-hidden="true">
          <header className="print-head-block">
            <img
              src={oxfordLogo}
              alt="Oxford Suites Makati"
              className="print-logo"
            />
            <div className="print-head-info">
              <h1 className="print-company-name">Oxford Suites Makati</h1>
              <h2 className="print-report-title">Transport Request Summary</h2>
              <div className="print-meta-grid">
                <span>
                  <strong>Report Period:</strong> {filters.date_from} &ndash; {filters.date_to}
                </span>
                <span>
                  <strong>Date Basis:</strong> Created at
                </span>
                <span>
                  <strong>Timezone:</strong> {report.meta.timezone}
                </span>
                <span>
                  <strong>Generated:</strong> {localTime(report.meta.generated_at)} by {report.meta.generated_by}
                </span>
                <span>
                  <strong>Active Filters:</strong>{" "}
                  {[
                    filters.source ? `Source: ${filters.source}` : "Source: All",
                    filters.request_type ? `Type: ${filters.request_type}` : "Type: All",
                    filters.status ? `Status: ${filters.status}` : "Status: All",
                    filters.priority ? `Priority: ${filters.priority}` : "Priority: All",
                  ].join(" | ")}
                </span>
              </div>
            </div>
          </header>

          <section className="print-kpis" aria-label="Print summary metrics">
            <div className="print-kpi-card">
              <strong>{report.summary.requests_created}</strong>
              <span>Requests Created</span>
            </div>
            <div className="print-kpi-card">
              <strong>{report.summary.approved}*</strong>
              <span>Approved*</span>
            </div>
            <div className="print-kpi-card">
              <strong>{report.summary.rejected}</strong>
              <span>Rejected</span>
            </div>
            <div className="print-kpi-card">
              <strong>{report.summary.cancelled}</strong>
              <span>Cancelled</span>
            </div>
            <div className="print-kpi-card">
              <strong>{report.summary.currently_dispatch_ready}</strong>
              <span>Currently Dispatch Ready</span>
            </div>
          </section>

          <p className="print-footnote">
            * Note: Approved ({report.summary.approved}) includes requests approved within this period (e.g. currently {report.breakdowns.by_status.find(s => String(s.value).toLowerCase() === "approved")?.count ?? 0} with status &ldquo;Approved&rdquo; and {report.summary.currently_dispatch_ready} advanced to &ldquo;Ready for dispatch&rdquo;).
          </p>

          <section className="print-breakdowns">
            <div className="print-breakdown-section">
              <h3>Distribution By Source System</h3>
              <table className="print-breakdown-table">
                <thead>
                  <tr>
                    <th>Source System</th>
                    <th className="text-center">Count</th>
                    <th className="text-center">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {report.breakdowns.by_source.map((b) => (
                    <tr key={b.value}>
                      <td>{b.label}</td>
                      <td className="text-center"><strong>{b.count}</strong></td>
                      <td className="text-center">
                        {report.summary.requests_created > 0
                          ? `${Math.round((b.count / report.summary.requests_created) * 100)}%`
                          : "0%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="print-breakdown-section">
              <h3>Distribution By Current Status</h3>
              <table className="print-breakdown-table">
                <thead>
                  <tr>
                    <th>Current Status</th>
                    <th className="text-center">Count</th>
                    <th className="text-center">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {report.breakdowns.by_status.map((b) => (
                    <tr key={b.value}>
                      <td>{b.label}</td>
                      <td className="text-center"><strong>{b.count}</strong></td>
                      <td className="text-center">
                        {report.summary.requests_created > 0
                          ? `${Math.round((b.count / report.summary.requests_created) * 100)}%`
                          : "0%"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="print-table-wrap">
            <h3 className="print-table-title">
              Request Details ({(printRecords || report.details.results).length} records)
            </h3>
            <table className="print-detail-table">
              <thead>
                <tr>
                  <th style={{ width: "13%" }}>Request Number</th>
                  <th style={{ width: "13%" }}>Source System</th>
                  <th style={{ width: "11%" }}>Request Type</th>
                  <th style={{ width: "12%" }}>Category</th>
                  <th style={{ width: "7%" }}>Priority</th>
                  <th style={{ width: "11%" }}>Current Status</th>
                  <th style={{ width: "16%" }}>Scheduled Pickup</th>
                  <th style={{ width: "17%" }}>Created At</th>
                </tr>
              </thead>
              <tbody>
                {(printRecords || report.details.results).map((row) => {
                  const statusCfg = getStatusConfig(row.status_label);
                  const pickupDt = formatDateTimeParts(row.scheduled_pickup_at);
                  const createdDt = formatDateTimeParts(row.created_at);

                  return (
                    <tr key={row.id}>
                      <td className="print-request-number">{row.request_number}</td>
                      <td>{row.source_label}</td>
                      <td>{row.request_type_label}</td>
                      <td>{row.request_category_label || "—"}</td>
                      <td>{row.priority_label}</td>
                      <td>
                        <span className={`print-status-pill print-status-pill--${statusCfg.toneClass}`}>
                          {row.status_label}
                        </span>
                      </td>
                      <td>
                        {pickupDt.date} {pickupDt.time ? `• ${pickupDt.time}` : ""}
                      </td>
                      <td>
                        {createdDt.date} {createdDt.time ? `• ${createdDt.time}` : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={8} className="print-tfoot-cell">
                    <div className="print-footer-content">
                      <span>Confidential &ndash; Oxford Suites Makati Internal Use Only</span>
                      <span>Fleet &amp; Transportation Management System</span>
                      <span>Transport Request Summary</span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </section>
        </div>
      )}

    </main>
  );
}
