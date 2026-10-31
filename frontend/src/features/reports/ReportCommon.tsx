import oxfordLogo from "../../assets/images/oxford-suites-logo.png";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  PieChart,
  Printer,
  Search,
  X,
} from "lucide-react";

export interface DropdownOption {
  value: string | number;
  label: string;
}

export const REPORT_PRESET_OPTIONS: DropdownOption[] = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "custom", label: "Custom" },
];

export function getManilaDate(offset = 0): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(Date.now() + offset * 86400000));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatDateTime(value?: string | null): { date: string; time: string } {
  if (!value) return { date: "—", time: "" };
  const d = new Date(value);
  if (isNaN(d.getTime())) return { date: value, time: "" };
  return {
    date: d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Manila",
    }),
    time: d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Manila",
    }),
  };
}

export function formatDisplayDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const BREAKDOWN_PALETTE = [
  "#8f1d35",
  "#167a84",
  "#d97706",
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#dc2626",
  "#475569",
  "#ca8a04",
  "#0891b2",
  "#9333ea",
  "#ea580c",
];

export function getBreakdownColor(key: string | number, idx: number): string {
  const k = String(key).toLowerCase().replace(/[_\s-]+/g, "-");
  if (k.includes("approved") || k.includes("pass") || k.includes("active") || k.includes("completed")) return "#059669";
  if (k.includes("pending") || k.includes("attention") || k.includes("open") || k.includes("warning") || k.includes("leave")) return "#d97706";
  if (k.includes("rejected") || k.includes("fail") || k.includes("cancel") || k.includes("harsh") || k.includes("retired") || k.includes("inactive")) return "#dc2626";
  if (k.includes("progress") || k.includes("transit") || k.includes("paired") || k.includes("gnss")) return "#2563eb";
  if (k.includes("telemetry") || k.includes("received")) return "#167a84";
  return BREAKDOWN_PALETTE[idx % BREAKDOWN_PALETTE.length];
}

/* ==========================================================================
   ReportExportDropdown Component (drv-dd)
   ========================================================================== */
export interface ExportOption {
  label: string;
  ariaLabel?: string;
  badge?: string;
  icon?: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  iconClass?: string;
  onClick: () => void;
}

export function ReportExportDropdown({
  label = "Export",
  options,
}: {
  label?: string;
  options: ExportOption[];
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setClosing(false);
    setOpen(true);
  };

  const closeMenu = () => {
    if (!open) return;
    setOpen(false);
    setClosing(true);
    timer.current = window.setTimeout(() => setClosing(false), 140);
  };

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) closeMenu();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  return (
    <div
      ref={ref}
      className={`report-export-dropdown drv-dd${open ? " is-open" : ""}`}
    >
      <button
        type="button"
        className="report-export-trigger"
        onClick={() => (open ? closeMenu() : openMenu())}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Export options"
      >
        <Download size={15} aria-hidden="true" />
        <span>{label}</span>
        <ChevronDown size={14} className="export-chevron" aria-hidden="true" />
      </button>

      <div
        className={`report-export-menu drv-dd__menu${closing ? " is-closing" : ""}`}
      >
        {options.map((opt, i) => {
          const Icon = opt.icon || FileSpreadsheet;
          return (
            <button
              key={i}
              type="button"
              className="report-export-item"
              aria-label={opt.ariaLabel || opt.label}
              onClick={() => {
                opt.onClick();
                closeMenu();
              }}
            >
              <div className="export-item-left">
                <Icon
                  size={15}
                  className={opt.iconClass || "export-icon--csv"}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </div>
              {opt.badge && <span className="export-badge">{opt.badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   ReportHeaderBanner Component
   ========================================================================== */
interface ReportHeaderBannerProps {
  icon: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  title: string;
  crumbCurrent?: string;
  breadcrumbLabel?: string;
  subtitle?: string;
  exportCsvLabel?: string;
  onExportCsv?: () => void;
  onExportXlsx?: () => void;
  onExportPdf?: () => void;
  exportOptions?: ExportOption[];
  onPrint?: () => void;
  extraActions?: ReactNode;
}

export function ReportHeaderBanner({
  icon: Icon,
  title,
  crumbCurrent,
  breadcrumbLabel,
  subtitle,
  exportCsvLabel = "Export CSV",
  onExportCsv,
  onExportXlsx,
  onExportPdf,
  exportOptions,
  onPrint,
  extraActions,
}: ReportHeaderBannerProps) {
  const currentCrumb = crumbCurrent || breadcrumbLabel || title;

  const resolvedExportOptions: ExportOption[] | null = useMemo(() => {
    if (exportOptions) return exportOptions;
    if (!onExportCsv) return null;

    let subject = "";
    if (exportCsvLabel) {
      subject = exportCsvLabel
        .replace(/^Export\s+/i, "")
        .replace(/\s+CSV$/i, "")
        .trim();
    }

    const csvLabel = exportCsvLabel || "Export CSV";
    const excelLabel = subject ? `Export ${subject} Excel` : "Export Excel";
    const pdfLabel = subject ? `Export ${subject} PDF` : "Export PDF";

    return [
      {
        label: csvLabel,
        ariaLabel: csvLabel,
        badge: ".CSV",
        icon: FileSpreadsheet,
        iconClass: "export-icon--csv",
        onClick: onExportCsv,
      },
      {
        label: excelLabel,
        ariaLabel: excelLabel,
        badge: ".XLSX",
        icon: FileSpreadsheet,
        iconClass: "export-icon--xlsx",
        onClick: onExportXlsx || onExportCsv,
      },
      {
        label: pdfLabel,
        ariaLabel: pdfLabel,
        badge: ".PDF",
        icon: FileText,
        iconClass: "export-icon--pdf",
        onClick: onExportPdf || (() => window.print()),
      },
    ];
  }, [exportOptions, onExportCsv, onExportXlsx, onExportPdf, exportCsvLabel]);

  return (
    <header className="page-banner reports-heading report-title-row">
      <div className="page-banner__head-left">
        <div className="page-banner__icon">
          <Icon size={22} aria-hidden="true" />
        </div>
        <div className="page-banner__text">
          <nav className="page-banner__crumb-nav" aria-label="Breadcrumb">
            <Link to="/reports" className="page-banner__back-link">
              <ChevronLeft size={13} aria-hidden="true" />
              <span>Reports</span>
            </Link>
            <span className="page-banner__crumb-sep" aria-hidden="true">/</span>
            <span className="page-banner__crumb-current">{currentCrumb}</span>
          </nav>
          <h1 className="page-banner__title">{title}</h1>
          {subtitle && <span className="page-banner__subtitle">{subtitle}</span>}
        </div>
      </div>

      <div className="report-actions">
        {extraActions}
        {resolvedExportOptions && (
          <ReportExportDropdown options={resolvedExportOptions} />
        )}
        <button
          className="report-print-btn"
          type="button"
          onClick={onPrint || (() => window.print())}
          aria-label="Print report"
        >
          <Printer size={15} aria-hidden="true" />
          <span>Print</span>
        </button>
      </div>
    </header>
  );
}

/* ==========================================================================
   ReportSelectDropdown Component (drv-dd)
   ========================================================================== */
export interface ReportSelectDropdownProps {
  label: string;
  ariaLabel?: string;
  icon?: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  value?: string | number;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
}

export function ReportSelectDropdown({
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
          aria-label={`Filter by ${label}`}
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

/* ==========================================================================
   ReportSearchInput Component
   ========================================================================== */
export function ReportSearchInput({
  label = "Search",
  ariaLabel = "Search",
  placeholder = "Search...",
  value,
  onChange,
}: {
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="report-field">
      <span className="report-field__label">
        <Search size={12} className="report-field__icon" aria-hidden="true" />
        <span>{label}</span>
      </span>
      <input
        className="report-control-input"
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/* ==========================================================================
   ReportDateRangeFilter Component
   ========================================================================== */
export function ReportDateRangeFilter({
  preset,
  dateFrom,
  dateTo,
  onPresetChange,
  onDateFromChange,
  onDateToChange,
}: {
  preset: string;
  dateFrom: string;
  dateTo: string;
  onPresetChange: (val: string) => void;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
}) {
  return (
    <>
      <ReportSelectDropdown
        label="Date range"
        ariaLabel="Date range"
        icon={Calendar}
        value={preset}
        options={REPORT_PRESET_OPTIONS}
        onChange={onPresetChange}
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
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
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
              value={dateTo}
              onChange={(e) => onDateToChange(e.target.value)}
            />
          </label>
        </>
      )}
    </>
  );
}

/* ==========================================================================
   ReportUnifiedBreakdownCard Component
   ========================================================================== */
export interface BreakdownRowItem {
  value: string | number;
  label: string;
  count: number;
}

export interface BreakdownColumn {
  title: string;
  icon?: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  rows: BreakdownRowItem[];
  total?: number;
}

export function ReportUnifiedBreakdownCard({
  title = "Distribution Breakdowns",
  subtitle = "By operational metrics and status",
  sections,
  initialCollapsed = false,
}: {
  title?: string;
  subtitle?: string;
  sections: BreakdownColumn[];
  initialCollapsed?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  return (
    <section className="report-visuals">
      <article className={`breakdown-unified-card card${collapsed ? " is-collapsed" : ""}`}>
        <header className="breakdown-unified-head">
          <div className="breakdown-unified-title-group">
            <div className="breakdown-unified-icon">
              <PieChart size={15} aria-hidden="true" />
            </div>
            <div className="breakdown-unified-title-text">
              <h2>{title}</h2>
              {subtitle && <span className="breakdown-unified-subtitle">{subtitle}</span>}
            </div>
          </div>

          <button
            type="button"
            className="breakdown-toggle-pill"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
          >
            <span>{collapsed ? "Show breakdown" : "Hide breakdown"}</span>
            <ChevronDown
              size={13}
              style={{
                transform: collapsed ? "rotate(0deg)" : "rotate(180deg)",
                transition: "transform 0.2s ease",
              }}
              aria-hidden="true"
            />
          </button>
        </header>

        {!collapsed && (
          <div className="breakdown-unified-body">
            {sections.map((sec, secIdx) => {
              const rows = sec.rows || [];
              const secSum = rows.reduce((sum, r) => sum + r.count, 0);
              const total = sec.total ?? (secSum > 0 ? secSum : 1);
              const activeRows = rows.filter((r) => r.count > 0);
              const SecIcon = sec.icon ?? PieChart;

              return (
                <div key={sec.title || secIdx} className="breakdown-section">
                  <div className="breakdown-section-head">
                    <div className="breakdown-section-title">
                      <SecIcon size={14} className="breakdown-head-icon" aria-hidden="true" />
                      <h3>{sec.title}</h3>
                    </div>
                    <span className="breakdown-card-badge">{secSum} Total</span>
                  </div>

                  <div className="breakdown-segments-bar" aria-hidden="true">
                    {activeRows.length > 0 ? (
                      activeRows.map((row, idx) => {
                        const color = getBreakdownColor(row.value, idx);
                        const widthPct = (row.count / total) * 100;
                        return (
                          <div
                            key={String(row.value)}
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

                  <div className="breakdown-grid">
                    {rows.map((row, idx) => {
                      const color = getBreakdownColor(row.value, idx);
                      const pct = Math.round((row.count / total) * 100);
                      const isZero = row.count === 0;

                      return (
                        <div
                          key={String(row.value)}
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
  );
}

/* ==========================================================================
   ReportPaginationFooter Component
   ========================================================================== */
export function ReportPaginationFooter({
  page,
  totalPages,
  count,
  totalCount,
  pageSize,
  onPageSizeChange,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  count?: number;
  totalCount?: number;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  onPageChange: (p: number) => void;
}) {
  const effectiveCount = totalCount ?? count ?? 0;
  return (
    <footer className="report-table-footer">
      <div className="pagination-info">
        <span>
          Page {page} of {totalPages || 1}
        </span>
        <span className="pagination-count-total">({effectiveCount} total records)</span>
      </div>
      {pageSize !== undefined && onPageSizeChange && (
        <ReportRowsSelect value={pageSize} onChange={onPageSizeChange} />
      )}
      <div className="report-table-pagination-btns">
        <button
          className="report-page-btn"
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>Previous</span>
        </button>
        <button
          className="report-page-btn"
          type="button"
          disabled={page >= (totalPages || 1)}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

/* ==========================================================================
   ReportRowsSelect Component
   ========================================================================== */
export function ReportRowsSelect({
  value = 15,
  onChange,
  options = [15, 25, 50],
}: {
  value?: number;
  onChange: (val: number) => void;
  options?: number[];
}) {
  return (
    <div className="report-table-rows-select">
      <span className="rows-label">Rows</span>
      <div className="rows-select-wrap">
        <select
          className="report-rows-select"
          aria-label="Rows per page"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown size={13} className="rows-select-chevron" aria-hidden="true" />
      </div>
    </div>
  );
}

/* ==========================================================================
   ReportDrawerShell Component
   ========================================================================== */
export function ReportDrawerShell({
  label,
  title,
  subtitle,
  badge,
  icon: DrawerIcon,
  close,
  children,
}: {
  label: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
  close: () => void;
  children: ReactNode;
}) {
  const [drawerLeft, setDrawerLeft] = useState<number | undefined>(undefined);

  useEffect(() => {
    const update = () => {
      const host = document.querySelector(".content") as HTMLElement | null;
      if (host) {
        setDrawerLeft(Math.max(0, Math.round(host.getBoundingClientRect().left)));
      }
    };
    update();
    const host = document.querySelector(".content") as HTMLElement | null;
    let observer: ResizeObserver | null = null;
    if (host) {
      observer = new ResizeObserver(update);
      observer.observe(host);
    }
    window.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  return (
    <div
      className="report-drawer-backdrop"
      style={drawerLeft !== undefined ? { left: drawerLeft } : undefined}
      onMouseDown={close}
    >
      <aside
        className="report-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="report-drawer-head">
          {DrawerIcon && (
            <span className="report-drawer-avatar" aria-hidden="true">
              <DrawerIcon size={22} />
            </span>
          )}
          <div className="report-drawer-title-group">
            {subtitle && <small className="report-drawer-subtitle">{subtitle}</small>}
            <h2 className="report-drawer-title">{title}</h2>
            {badge && <span className="report-drawer-badge">{badge}</span>}
          </div>
          <button
            type="button"
            className="report-drawer-close-btn"
            aria-label="Close details"
            onClick={close}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="report-drawer-body">{children}</div>
      </aside>
    </div>
  );
}

/* ==========================================================================
   ReportPrintSheet Component
   Dedicated high-quality printable document sheet for Oxford Suites Makati reports
   ========================================================================== */
export interface PrintBreakdown {
  title: string;
  rows: Array<{ label: string; count: number; share: string | number }>;
}

export interface ReportPrintSheetProps {
  title: string;
  periodStr: string;
  dateBasis?: string;
  timezone?: string;
  generatedAt?: string;
  generatedBy?: string;
  filterSummary?: string;
  kpis?: Array<{ label: string; value: string | number }>;
  footnote?: string;
  breakdowns?: PrintBreakdown[];
  detailTitle?: string;
  recordCount: number;
  headers: string[];
  colStyles?: Array<React.CSSProperties>;
  children: ReactNode;
}

export function ReportPrintSheet({
  title,
  periodStr,
  dateBasis = "Event timestamp",
  timezone = "Asia/Manila",
  generatedAt,
  generatedBy = "admin",
  filterSummary = "None",
  kpis,
  footnote,
  breakdowns,
  detailTitle = "Details",
  recordCount,
  headers,
  colStyles,
  children,
}: ReportPrintSheetProps) {
  return (
    <div className="report-print-sheet" aria-hidden="true">
      <header className="print-head-block">
        <img
          src={oxfordLogo}
          alt="Oxford Suites Makati"
          className="print-logo"
        />
        <div className="print-head-info">
          <h1 className="print-company-name">Oxford Suites Makati</h1>
          <h2 className="print-report-title">{title}</h2>
          <div className="print-meta-grid">
            <span>
              <strong>Report Period:</strong> {periodStr}
            </span>
            <span>
              <strong>Date Basis:</strong> {dateBasis}
            </span>
            <span>
              <strong>Timezone:</strong> {timezone}
            </span>
            {generatedAt && (
              <span>
                <strong>Generated:</strong> {generatedAt} by {generatedBy}
              </span>
            )}
            <span>
              <strong>Active Filters:</strong> {filterSummary}
            </span>
          </div>
        </div>
      </header>

      {kpis && kpis.length > 0 && (
        <section className="print-kpis" aria-label="Print summary metrics">
          {kpis.map((kpi, idx) => (
            <div className="print-kpi-card" key={idx}>
              <strong>{kpi.value}</strong>
              <span>{kpi.label}</span>
            </div>
          ))}
        </section>
      )}

      {footnote && <p className="print-footnote">* Note: {footnote}</p>}

      {breakdowns && breakdowns.length > 0 && (
        <section className="print-breakdowns">
          {breakdowns.map((bk, idx) => (
            <div className="print-breakdown-section" key={idx}>
              <h3>{bk.title}</h3>
              <table className="print-breakdown-table">
                <thead>
                  <tr>
                    <th>Item / Category</th>
                    <th className="text-center">Count</th>
                    <th className="text-center">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {bk.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td>{row.label}</td>
                      <td className="text-center"><strong>{row.count}</strong></td>
                      <td className="text-center">{row.share}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      <section className="print-table-wrap">
        <h3 className="print-table-title">
          {detailTitle} ({recordCount} records)
        </h3>
        <table className="print-detail-table">
          <thead>
            <tr>
              {headers.map((h, idx) => (
                <th key={idx} style={colStyles?.[idx]}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {children}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={headers.length} className="print-tfoot-cell">
                <div className="print-footer-content">
                  <span>Confidential &ndash; Oxford Suites Makati Internal Use Only</span>
                  <span>Fleet &amp; Transportation Management System</span>
                  <span>{title}</span>
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  );
}

