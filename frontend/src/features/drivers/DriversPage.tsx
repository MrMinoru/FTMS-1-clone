import {
  type CSSProperties,
  FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "../../contexts/AuthContext";
import { humanize as words } from "../../utils/text";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  StatusBadge,
  driverEmploymentTone,
  driverEligibilityTone,
} from "../../components/common/StatusBadge";
import {
  createDriver,
  createDriverDocument,
  driverDocumentTypes,
  editDriver,
  eligibilityStatuses,
  employmentStatuses,
  getDriverDocuments,
  getDrivers,
  type Driver,
  type DriverDocument,
} from "../../services/drivers";
import { ApiError } from "../../services/api";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Award,
  BadgeCheck,
  Briefcase,
  Cable,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Contact,
  Eye,
  FileText,
  FilterX,
  FolderOpen,
  Gauge,
  Hash,
  HeartPulse,
  Inbox,
  Info,
  LayoutDashboard,
  Link2,
  Loader2,
  Mail,
  Moon,
  Pencil,
  Phone,
  Route,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Sun,
  Tag,
  Timer,
  Upload,
  User,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

const DRIVER_PAGE_SIZE = 20;
const SAFETY_HISTORY_PAGE_SIZE = 10;
const WEEK_DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const shown = (value: string | null) => value || "Not linked";
const saveError = (error: unknown) => {
  if (!(error instanceof ApiError))
    return "Unable to save the Driver. Please try again.";
  if (error.status === 403)
    return "Your staff session changed or does not have permission. Refresh and sign in again.";
  if (typeof error.body === "object" && error.body !== null) {
    if ("detail" in error.body && typeof error.body.detail === "string")
      return error.body.detail;
    const messages = Object.entries(error.body).flatMap(([field, value]) => {
      const details = Array.isArray(value)
        ? value.filter((item): item is string => typeof item === "string")
        : typeof value === "string"
          ? [value]
          : [];
      return details.map((detail) => `${words(field)}: ${detail}`);
    });
    if (messages.length) return messages.join(" ");
  }
  return "Unable to save the Driver. Review the account details and try again.";
};

const TAB_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  eligibility: BadgeCheck,
  credentials: Contact,
  safety: ShieldCheck,
  documents: FileText,
};
const scoreTone = (score: number | null | undefined) =>
  score === null || score === undefined
    ? "none"
    : score >= 80
      ? "good"
      : score >= 60
        ? "fair"
        : "poor";
const isNight = (driver: Driver) => /night/i.test(driver.shift_label ?? "");

/* ------------------------------------------------------------------ */
/* Small UI helpers                                                    */
/* ------------------------------------------------------------------ */

function ScoreRing({ score, large = false }: { score: number | null; large?: boolean }) {
  const value = Math.max(0, Math.min(100, score ?? 0));
  return (
    <span
      className={`score-ring score-ring--${scoreTone(score)}${large ? " score-ring--lg" : ""}`}
      style={{ "--pct": `${value}%` } as CSSProperties}
    >
      <b>{score ?? "—"}</b>
    </span>
  );
}

function StateMessage({
  icon: Icon,
  title,
  text,
  tone = "neutral",
  role,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  tone?: "neutral" | "danger";
  role?: string;
}) {
  return (
    <div className={`driver-state driver-state--${tone}`} role={role}>
      <span className="driver-state__icon">
        <Icon size={22} aria-hidden="true" />
      </span>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
    </div>
  );
}

/**
 * Positions drawers to the right of the sidebar by measuring the page's
 * `.content` container, so the backdrop never covers the sidebar.
 */
function useContentLeft(active: boolean, anchor: RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!active) return;
    const host = anchor.current?.closest(".content") as HTMLElement | null;
    if (!host) return;
    const update = () => setLeft(Math.max(0, Math.round(host.getBoundingClientRect().left)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [active, anchor]);
  return left;
}

type DropdownOption = { value: string; label: string };

/** Animated replacement for the native <select>. Works controlled or inside a <form> (via `name`). */
function Dropdown({
  options,
  value,
  defaultValue = "",
  onChange,
  icon: Icon,
  name,
  ariaLabel,
  className = "",
}: {
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  icon?: LucideIcon;
  name?: string;
  ariaLabel: string;
  className?: string;
}) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | null>(null);
  const selected = options.find((option) => option.value === current);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === current));

  const openMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    const rect = rootRef.current?.getBoundingClientRect();
    setUp(!!rect && window.innerHeight - rect.bottom < 280 && rect.top > 280);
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
  const choose = (next: string) => {
    setInner(next);
    onChange?.(next);
    closeMenu();
  };

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeMenu();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!open) return;
    menuRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(options.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (options[active]) choose(options[active].value);
    } else if (event.key === "Tab") {
      closeMenu();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`drv-dd${open ? " is-open" : ""}${up ? " drv-dd--up" : ""} ${className}`}
    >
      <select
        aria-label={ariaLabel}
        name={name}
        value={current}
        onChange={(e) => choose(e.target.value)}
        tabIndex={-1}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="drv-dd__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
      >
        {Icon && <Icon size={15} className="drv-dd__icon" aria-hidden="true" />}
        <span className="drv-dd__value">{selected?.label ?? ""}</span>
        <ChevronDown size={15} className="drv-dd__chevron" aria-hidden="true" />
      </button>
      {(open || closing) && (
        <ul
          ref={menuRef}
          className={`drv-dd__menu${closing ? " is-closing" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option, index) => (
            <li
              key={option.value || "__all"}
              role="option"
              aria-selected={option.value === current}
              className={`drv-dd__option${index === active ? " is-active" : ""}${option.value === current ? " is-selected" : ""}`}
              style={{ animationDelay: `${Math.min(index, 8) * 14}ms` }}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option.value)}
            >
              <span>{option.label}</span>
              {option.value === current && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterField({
  label,
  icon: Icon,
  className = "",
  children,
}: {
  label: string;
  icon: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`drivers-field ${className}`}>
      <span className="drivers-field__label">
        <Icon size={12} aria-hidden="true" />
        {label}
      </span>
      {children}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function DriversPage() {
  const { user } = useAuth();
  const pageRef = useRef<HTMLElement>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [count, setCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [previousPage, setPreviousPage] = useState<string | null>(null);
  const [selected, setSelected] = useState<Driver | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [result, setResult] = useState<{
    query: string;
    status: "ready" | "error";
  } | null>(null);
  const [search, setSearch] = useState("");
  const [employment, setEmployment] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [shift, setShift] = useState("");
  const [restDay, setRestDay] = useState("");
  const [tab, setTab] = useState("overview");
  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [documents, setDocuments] = useState<DriverDocument[]>([]);
  const [safetyHistoryPage, setSafetyHistoryPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const drawerLeft = useContentLeft(detailOpen || formMode !== null, pageRef);
  const query = new URLSearchParams({
    page: String(pageNumber),
    page_size: String(DRIVER_PAGE_SIZE),
  });
  if (search.trim()) query.set("search", search.trim());
  if (employment) query.set("employment_status", employment);
  if (eligibility) query.set("eligibility_status", eligibility);
  if (shift) query.set("work_shift", shift);
  if (restDay) query.set("rest_day", restDay);
  const queryKey = query.toString();
  // The list is ready only once the latest query has resolved, so any filter
  // or page change shows the loading state again without an extra render pass.
  const state: "loading" | "ready" | "error" =
    result?.query === queryKey ? result.status : "loading";
  useEffect(() => {
    const controller = new AbortController();
    getDrivers(queryKey, controller.signal)
      .then((page) => {
        setDrivers(page.results);
        setCount(page.count);
        setNextPage(page.next);
        setPreviousPage(page.previous);
        setSelected(
          (current) =>
            page.results.find((item) => item.id === current?.id) ??
            page.results[0] ??
            null,
        );
        setResult({ query: queryKey, status: "ready" });
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError"))
          setResult({ query: queryKey, status: "error" });
      });
    return () => controller.abort();
  }, [queryKey]);
  useEffect(() => {
    if (!detailOpen || tab !== "documents" || !selected) return;
    const controller = new AbortController();
    getDriverDocuments(selected.id, controller.signal).then((page) =>
      setDocuments(page.results),
    );
    return () => controller.abort();
  }, [selected, tab, detailOpen]);
  // Escape closes the top-most drawer.
  useEffect(() => {
    if (!detailOpen && !formMode) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (formMode) setFormMode(null);
      else setDetailOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [detailOpen, formMode]);

  const safetyHistoryPages = selected
    ? Math.max(
        1,
        Math.ceil(selected.safety_history.length / SAFETY_HISTORY_PAGE_SIZE),
      )
    : 1;
  // Clamped so switching drivers never leaves the pager outside its range.
  const safetyHistoryIndex = Math.min(safetyHistoryPage, safetyHistoryPages) - 1;
  const selectDriver = (driver: Driver) => {
    setSelected(driver);
    setSafetyHistoryPage(1);
  };
  const openDetail = (driver: Driver) => {
    selectDriver(driver);
    setTab("overview");
    setDetailOpen(true);
  };
  const openEdit = (driver: Driver) => {
    selectDriver(driver);
    setFormError(null);
    setFormMode("edit");
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const data = new FormData(event.currentTarget);
      let saved: Driver;
      if (formMode === "edit" && selected) {
        saved = await editDriver(selected.id, data);
      } else {
        const created = await createDriver(data);
        saved = created;
        setNotice(
          created.onboarding.email_status === "SENT"
            ? "Driver created. Mobile account provisioned and setup email sent."
            : created.onboarding.email_status === "NOT_SENT_MISSING_EMAIL"
              ? "Driver and mobile account created, but no setup email was sent because the driver email is missing."
              : "Driver and mobile account created, but the setup email could not be sent.",
        );
      }
      setDrivers((items) =>
        formMode === "edit"
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...items],
      );
      selectDriver(saved);
      setFormMode(null);
    } catch (error) {
      setFormError(saveError(error));
    } finally {
      setSaving(false);
    }
  };
  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setUploading(true);
    try {
      const saved = await createDriverDocument(
        selected.id,
        new FormData(event.currentTarget),
      );
      setDocuments((items) => [saved, ...items]);
      event.currentTarget.reset();
    } finally {
      setUploading(false);
    }
  };

  const employmentOptions: DropdownOption[] = [
    { value: "", label: "All statuses" },
    ...employmentStatuses.map((value) => ({ value, label: words(value) })),
  ];
  const eligibilityOptions: DropdownOption[] = [
    { value: "", label: "All eligibility" },
    ...eligibilityStatuses.map((value) => ({ value, label: words(value) })),
  ];
  const shiftOptions: DropdownOption[] = [
    { value: "", label: "All shifts" },
    { value: "DAY", label: "Day" },
    { value: "NIGHT", label: "Night" },
  ];
  const restDayOptions: DropdownOption[] = [
    { value: "", label: "All days" },
    ...WEEK_DAYS.map((day) => ({ value: day, label: words(day) })),
  ];
  const canEdit = user?.role !== "DISPATCHER";

  return (
    <section ref={pageRef} className="drivers-page drivers-page--workspace">
      <div className="transport-sticky-header">
        <div className="page-banner-sticky">
          <header className="page-banner">
            <div className="page-banner__icon">
              <Users />
            </div>
            <div className="page-banner__text">
              <p className="page-banner__crumb">Fleet &amp; Safety / Drivers</p>
              <h1 className="page-banner__title">Drivers &amp; Safety Scores</h1>
            </div>
            {user?.role === "FLEET_ADMIN" && (
              <button
                className="btn btn-primary drivers-add-btn"
                onClick={() => {
                  setFormError(null);
                  setFormMode("add");
                }}
              >
                + Add Driver
              </button>
            )}
          </header>
        </div>
      </div>
      {notice && (
        <p className="drivers-notice" role="status">
          {notice}
        </p>
      )}

      {/* ---------------- Toolbar ---------------- */}
      <div className="drivers-toolbar">
        <FilterField label="Search" icon={Search} className="drivers-search">
          <span className="drivers-control">
            <Search size={15} aria-hidden="true" />
            <input
              className="form-control"
              aria-label="Search drivers"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageNumber(1);
              }}
              placeholder="Name or driver code"
            />
            {search && (
              <button
                type="button"
                className="drivers-control__clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setPageNumber(1);
                }}
              >
                <X size={13} />
              </button>
            )}
          </span>
        </FilterField>
        <FilterField label="Employment" icon={Briefcase}>
          <Dropdown
            ariaLabel="Employment status"
            icon={Briefcase}
            options={employmentOptions}
            value={employment}
            onChange={(v) => {
              setEmployment(v);
              setPageNumber(1);
            }}
          />
        </FilterField>
        <FilterField label="Eligibility" icon={BadgeCheck}>
          <Dropdown
            ariaLabel="Eligibility"
            icon={BadgeCheck}
            options={eligibilityOptions}
            value={eligibility}
            onChange={(v) => {
              setEligibility(v);
              setPageNumber(1);
            }}
          />
        </FilterField>
        <FilterField label="Shift" icon={Clock}>
          <Dropdown
            ariaLabel="Shift"
            icon={Clock}
            options={shiftOptions}
            value={shift}
            onChange={(v) => {
              setShift(v);
              setPageNumber(1);
            }}
          />
        </FilterField>
        <FilterField label="Rest day" icon={CalendarOff}>
          <Dropdown
            ariaLabel="Rest day"
            icon={CalendarOff}
            options={restDayOptions}
            value={restDay}
            onChange={(v) => {
              setRestDay(v);
              setPageNumber(1);
            }}
          />
        </FilterField>
        {(search || employment || eligibility || shift || restDay) && (
          <button
            type="button"
            className="drivers-reset"
            onClick={() => {
              setSearch("");
              setEmployment("");
              setEligibility("");
              setShift("");
              setRestDay("");
              setPageNumber(1);
            }}
          >
            <FilterX size={14} />
            Reset
          </button>
        )}
      </div>

      {/* ---------------- Table ---------------- */}
      <section className="drivers-table-card" aria-label="Driver registry">
        <header className="drivers-table-card__head">
          <strong>
            <Users size={15} />
            Driver registry
          </strong>
          <span className="driver-count">{count} drivers</span>
        </header>
        <div className="drivers-table-scroll">
          {state === "loading" && (
            <LoadingIndicator variant="card" message="Loading drivers…" />
          )}
          {state === "error" && (
            <StateMessage
              icon={AlertCircle}
              tone="danger"
              role="alert"
              title="Unable to load drivers."
              text="Check your connection and try again."
            />
          )}
          {state === "ready" && drivers.length === 0 && (
            <StateMessage
              icon={Inbox}
              title="No driver records available."
              text="Try changing or resetting the filters."
            />
          )}
          {drivers.length > 0 && (
            <table className="drivers-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Contact</th>
                  <th>Employment</th>
                  <th>Eligibility</th>
                  <th>Shift</th>
                  <th>Rest days</th>
                  <th className="is-center">Safety</th>
                  <th className="is-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver, index) => (
                  <tr
                    key={driver.id}
                    className={detailOpen && selected?.id === driver.id ? "is-active" : ""}
                    style={{ animationDelay: `${Math.min(index, 12) * 16}ms` }}
                    tabIndex={0}
                    onClick={() => openDetail(driver)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && event.target === event.currentTarget)
                        openDetail(driver);
                    }}
                  >
                    <td>
                      <div className="drv-person">
                        <span
                          className={`driver-avatar driver-avatar--${driverEmploymentTone[driver.employment_status] ?? "neutral"}`}
                        >
                          {driver.first_name[0]}
                          {driver.last_name[0]}
                        </span>
                        <span className="drv-person__text">
                          <strong>{driver.full_name}</strong>
                          <small>
                            <Hash size={10} />
                            {driver.driver_code}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="drv-contact">
                        <span>
                          <Phone size={12} />
                          {driver.contact_number || <em>Not recorded</em>}
                        </span>
                        <span>
                          <Mail size={12} />
                          {driver.email || <em>Not recorded</em>}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge
                        status={driver.employment_status}
                        tone={driverEmploymentTone[driver.employment_status] ?? "neutral"}
                      />
                    </td>
                    <td>
                      <StatusBadge
                        status={driver.eligibility_status}
                        tone={driverEligibilityTone[driver.eligibility_status] ?? "neutral"}
                      />
                    </td>
                    <td>
                      <div className="drv-shift">
                        <span className="drv-shift__icon">
                          {isNight(driver) ? <Moon size={14} /> : <Sun size={14} />}
                        </span>
                        <span>
                          <strong>{driver.shift_label}</strong>
                          <small>{driver.shift_hours}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="drv-rest">
                        <CalendarOff size={12} />
                        {driver.weekly_rest_days.map((day) => words(day).slice(0, 3)).join(", ") || "—"}
                      </span>
                    </td>
                    <td className="is-center">
                      <ScoreRing score={driver.safety_score} />
                    </td>
                    <td className="is-right">
                      <div className="drv-actions">
                        <button
                          type="button"
                          className="drv-icon-btn"
                          aria-label={`View ${driver.full_name}`}
                          title="View details"
                          onClick={(event) => {
                            event.stopPropagation();
                            openDetail(driver);
                          }}
                        >
                          <Eye size={15} />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            className="drv-icon-btn drv-icon-btn--primary"
                            aria-label={`Edit ${driver.full_name}`}
                            title="Edit driver"
                            onClick={(event) => {
                              event.stopPropagation();
                              openEdit(driver);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {state === "ready" && (
          <nav className="request-pagination driver-pagination" aria-label="Driver pages">
            <span className="driver-pagination__info">
              Showing {count ? (pageNumber - 1) * DRIVER_PAGE_SIZE + 1 : 0}–
              {Math.min(pageNumber * DRIVER_PAGE_SIZE, count)} of {count}
            </span>
            <div>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={!previousPage}
                onClick={() => setPageNumber((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <span className="driver-pagination__page">
                Page {pageNumber} of {Math.max(1, Math.ceil(count / DRIVER_PAGE_SIZE))}
              </span>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={!nextPage}
                onClick={() => setPageNumber((value) => value + 1)}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* ---------------- Detail drawer ---------------- */}
      {detailOpen && selected && (
        <div
          className="driver-drawer-backdrop"
          style={{ left: drawerLeft }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailOpen(false);
          }}
        >
          <aside
            className="driver-detail-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.full_name} details`}
          >
            <header className="driver-detail-drawer__head">
              <span
                className={`driver-avatar driver-avatar--${driverEmploymentTone[selected.employment_status] ?? "neutral"}`}
              >
                {selected.first_name[0]}
                {selected.last_name[0]}
              </span>
              <div className="driver-title">
                <h2>{selected.full_name}</h2>
                <small>
                  <Hash size={11} />
                  {selected.driver_code}
                </small>
                <span className="driver-title__badges">
                  <StatusBadge
                    status={selected.employment_status}
                    tone={driverEmploymentTone[selected.employment_status] ?? "neutral"}
                  />
                  <StatusBadge
                    status={selected.eligibility_status}
                    tone={driverEligibilityTone[selected.eligibility_status] ?? "neutral"}
                  />
                </span>
              </div>
              <span className="driver-safety-score" aria-label="Driver safety score">
                <small>Safety score</small>
                <ScoreRing score={selected.safety_score} />
              </span>
              {canEdit && (
                <button
                  className="btn btn-primary driver-edit-btn"
                  onClick={() => {
                    setFormError(null);
                    setFormMode("edit");
                  }}
                >
                  <Pencil size={13} />
                  Edit
                </button>
              )}
              <button
                type="button"
                className="driver-drawer__close driver-drawer__close--light"
                aria-label="Close driver details"
                onClick={() => setDetailOpen(false)}
              >
                <X size={18} />
              </button>
            </header>
            <nav className="nav nav-pills driver-tabs" role="tablist">
              {["overview", "eligibility", "credentials", "safety", "documents"].map((value) => {
                const TabIcon = TAB_ICONS[value];
                return (
                  <button
                    key={value}
                    role="tab"
                    className={`nav-link${tab === value ? " active" : ""}`}
                    aria-selected={tab === value}
                    onClick={() => setTab(value)}
                  >
                    <TabIcon size={15} />
                    {words(value)}
                  </button>
                );
              })}
            </nav>
            <div className="driver-tab-panel">
              {tab === "overview" && (
                <>
                  <DriverData
                    title="Identity"
                    icon={UserRound}
                    values={[
                      ["Driver code", selected.driver_code, Hash],
                      ["Full name", selected.full_name, User],
                      ["Contact number", selected.contact_number || "Not recorded", Phone],
                      ["Email", selected.email || "Not recorded", Mail],
                      ["Employment status", words(selected.employment_status), Briefcase],
                      ["Date hired", selected.date_hired || "Not recorded", CalendarDays],
                    ]}
                  />
                  <DriverData
                    title="Integration References"
                    icon={Cable}
                    values={[
                      ["HR reference", shown(selected.external_hr_id), Link2],
                      ["Driver Mobile account", shown(selected.linked_user_display), Smartphone],
                    ]}
                  />
                  <DriverData
                    title="FTMS Local Development Schedule"
                    icon={CalendarClock}
                    values={[
                      ["Shift", selected.shift_label, isNight(selected) ? Moon : Sun],
                      ["Hours", selected.shift_hours, Clock],
                      ["Rest days", selected.weekly_rest_days.map(words).join(", "), CalendarOff],
                      ["Schedule status", words(selected.schedule_status), CalendarCheck],
                    ]}
                  />
                </>
              )}
              {tab === "eligibility" && (
                <>
                  {selected.eligibility_reasons.length > 0 ? (
                    <ul className="driver-eligibility-reasons">
                      {selected.eligibility_reasons.map((reason) => (
                        <li key={reason}>
                          <AlertTriangle size={15} />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    selected.eligibility_status === "ELIGIBLE" && (
                      <div className="driver-eligible-note">
                        <CheckCircle2 size={18} />
                        <span>
                          <strong>Ready for assignment</strong>
                          <small>No blocking issues found for this driver.</small>
                        </span>
                      </div>
                    )
                  )}
                  <DriverData
                    title="Readiness evidence"
                    icon={BadgeCheck}
                    values={[
                      ["Employment status", words(selected.employment_status), Briefcase],
                      ["License number", selected.license_number || "Missing", Contact],
                      ["License expiry", selected.license_expiry_date || "Missing", CalendarClock],
                      [
                        "Medical certificate expiry",
                        selected.medical_certificate_expiry_date || "Missing",
                        HeartPulse,
                      ],
                    ]}
                  />
                </>
              )}
              {tab === "credentials" && (
                <DriverData
                  title="Driver License & Medical Readiness"
                  icon={Contact}
                  values={[
                    ["Number", selected.license_number || "Missing", Contact],
                    ["Category", selected.license_category || "Missing", Award],
                    ["License codes", selected.license_codes || "Missing", Tag],
                    ["Issue date", selected.license_issue_date || "Missing", CalendarDays],
                    ["Expiry date", selected.license_expiry_date || "Missing", CalendarClock],
                    [
                      "Medical certificate expiry",
                      selected.medical_certificate_expiry_date || "Missing",
                      Stethoscope,
                    ],
                  ]}
                />
              )}
              {tab === "safety" &&
                (selected.safety_score_source === "DEMO_SEED" ? (
                  <div className="driver-safety-profile">
                    <div className="driver-safety-hero">
                      <ScoreRing score={selected.safety_score} large />
                      <span>
                        <h3><ShieldCheck size={14} />Safety Score</h3>
                        <small><Info size={11} />Demo safety dataset</small>
                      </span>
                    </div>
                    <div className="driver-safety-summary">
                      <span><i><Route size={16} /></i><b>{selected.safety_completed_trips}</b><small>Completed Trips</small></span>
                      <span><i><Timer size={16} /></i><b>{selected.safety_driving_hours}</b><small>Driving Hours</small></span>
                      <span><i><AlertTriangle size={16} /></i><b>{selected.safety_event_count}</b><small>Safety Events</small></span>
                    </div>
                    <h3 className="driver-safety-history-title"><Activity size={14} />Safety History</h3>
                    {selected.safety_history.length ? (
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th><CalendarClock size={12} />Date / Time</th>
                              <th><AlertTriangle size={12} />Event</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selected.safety_history
                              .slice(
                                safetyHistoryIndex * SAFETY_HISTORY_PAGE_SIZE,
                                (safetyHistoryIndex + 1) * SAFETY_HISTORY_PAGE_SIZE,
                              )
                              .map((event) => (
                                <tr key={event.id}>
                                  <td>{new Date(event.occurred_at).toLocaleString()}</td>
                                  <td>{event.event_label}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                        <div className="driver-safety-pagination">
                          <button className="btn btn-outline-secondary" type="button" disabled={safetyHistoryIndex === 0} onClick={() => setSafetyHistoryPage(safetyHistoryIndex)}><ChevronLeft size={13} />Previous</button>
                          <span>Page {safetyHistoryIndex + 1} of {safetyHistoryPages}</span>
                          <button className="btn btn-outline-secondary" type="button" disabled={safetyHistoryIndex + 1 >= safetyHistoryPages} onClick={() => setSafetyHistoryPage(safetyHistoryIndex + 2)}>Next<ChevronRight size={13} /></button>
                        </div>
                      </div>
                    ) : (
                      <p className="driver-safety-none"><CheckCircle2 size={15} />No recorded safety events</p>
                    )}
                  </div>
                ) : selected.safety_score !== null ? (
                  <div className="driver-safety-profile">
                    <div className="driver-safety-hero">
                      <ScoreRing score={selected.safety_score} large />
                      <span>
                        <h3><ShieldCheck size={14} />Safety Score</h3>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="driver-safety-empty">
                    <span className="driver-state__icon"><Gauge size={22} /></span>
                    <h3>Safety Score</h3>
                    <strong>—</strong>
                    <b>Not yet scored</b>
                    <p>Safety scoring will become available when validated driving-behavior and incident inputs are integrated.</p>
                  </div>
                ))}
              {tab === "documents" && (
                <>
                  <div className="driver-documents">
                    {documents.length === 0 ? (
                      <StateMessage
                        icon={FolderOpen}
                        title="No driver documents recorded."
                        text="Uploaded licenses and certificates will appear here."
                      />
                    ) : (
                      documents.map((document) => (
                        <article key={document.id}>
                          <span className="driver-doc__icon">
                            <FileText size={18} />
                          </span>
                          <div>
                            <strong>{document.title}</strong>
                            <small>
                              {words(document.document_type)} ·{" "}
                              {document.reference_number || "No reference"}
                            </small>
                          </div>
                          <a
                            className="button btn btn-outline-secondary driver-doc__view"
                            href={document.download_url}
                          >
                            <Eye size={14} />
                            View
                          </a>
                        </article>
                      ))
                    )}
                  </div>
                  {canEdit && (
                    <form className="driver-upload" onSubmit={upload}>
                      <h3 className="driver-upload__title">
                        <Upload size={14} />
                        Upload a document
                      </h3>
                      <Dropdown
                        name="document_type"
                        ariaLabel="Document type"
                        icon={Tag}
                        defaultValue={driverDocumentTypes[0]}
                        options={driverDocumentTypes.map((value) => ({ value, label: words(value) }))}
                      />
                      <span className="driver-upload__control">
                        <FileText size={14} />
                        <input
                          className="form-control"
                          name="title"
                          aria-label="Document title"
                          placeholder="Document title"
                          required
                        />
                      </span>
                      <input
                        className="driver-upload__file"
                        name="file"
                        aria-label="Document file"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        required
                      />
                      <button className="btn btn-primary" disabled={uploading}>
                        {uploading ? <Loader2 size={14} className="driver-spin" /> : <Upload size={14} />}
                        {uploading ? "Uploading…" : "Upload Document"}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ---------------- Add / Edit drawer ---------------- */}
      {formMode && (
        <div
          className="driver-drawer-backdrop driver-drawer-backdrop--form"
          style={{ left: drawerLeft }}
        >
          <aside
            className="driver-form-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={formMode === "add" ? "Add Driver" : "Edit Driver"}
          >
            <header>
              <span className="driver-drawer__icon">
                {formMode === "add" ? <Users size={20} /> : <Pencil size={20} />}
              </span>
              <div className="driver-drawer__title">
                <h2>{formMode === "add" ? "Add Driver" : "Edit Driver"}</h2>
                <small>
                  {formMode === "add"
                    ? "Create a driver record and provision a mobile account."
                    : selected
                      ? `${selected.full_name} · ${selected.driver_code}`
                      : ""}
                </small>
              </div>
              <button
                type="button"
                className="driver-drawer__close"
                aria-label="Close driver form"
                onClick={() => setFormMode(null)}
              >
                <X size={18} />
              </button>
            </header>
            <DriverForm
              driver={formMode === "edit" ? selected : null}
              superAdmin={user?.role === "FLEET_ADMIN"}
              onSubmit={save}
              onCancel={() => setFormMode(null)}
              saving={saving}
              error={formError}
            />
          </aside>
        </div>
      )}
    </section>
  );
}

function DriverData({
  title,
  icon: TitleIcon,
  values,
}: {
  title: string;
  icon?: LucideIcon;
  values: [string, string, LucideIcon?][];
}) {
  const missing = new Set(["Missing", "Not recorded", "Not linked"]);
  return (
    <section className="driver-data">
      <h3>
        {TitleIcon && (
          <span className="driver-data__icon">
            <TitleIcon size={14} />
          </span>
        )}
        {title}
      </h3>
      <dl>
        {values.map(([label, value, FieldIcon]) => (
          <div key={label}>
            <dt>
              {FieldIcon && <FieldIcon size={11} />}
              {label}
            </dt>
            <dd className={missing.has(value) ? "driver-value--missing" : ""}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Field({
  label,
  icon: FieldIcon,
  custom = false,
  children,
}: {
  label: string;
  icon: LucideIcon;
  /** Use for custom controls (e.g. Dropdown) that must not sit inside a <label>. */
  custom?: boolean;
  children: ReactNode;
}) {
  const body = (
    <>
      <span className="driver-field__label">{label}</span>
      <span className="driver-field__control">
        <FieldIcon size={14} />
        {children}
      </span>
    </>
  );
  return custom ? (
    <div className="form-label driver-field">{body}</div>
  ) : (
    <label className="form-label driver-field">{body}</label>
  );
}

function DriverForm({
  driver,
  superAdmin,
  onSubmit,
  onCancel,
  saving,
  error,
}: {
  driver: Driver | null;
  superAdmin: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  saving: boolean;
  error: string | null;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const initials = driver
    ? `${driver.first_name[0]}${driver.last_name[0]}`
    : "";
  return (
    <form className="driver-form" onSubmit={onSubmit}>
      <fieldset>
        <legend><UserRound size={14} />Identity</legend>
        <Field label="Driver code" icon={Hash}>
          <input className="form-control" name="driver_code" required defaultValue={driver?.driver_code} />
        </Field>
        <Field label="First name" icon={User}>
          <input className="form-control" name="first_name" required defaultValue={driver?.first_name} />
        </Field>
        <Field label="Middle name" icon={User}>
          <input className="form-control" name="middle_name" defaultValue={driver?.middle_name} />
        </Field>
        <Field label="Last name" icon={User}>
          <input className="form-control" name="last_name" required defaultValue={driver?.last_name} />
        </Field>
        <Field label="Contact number" icon={Phone}>
          <input className="form-control" name="contact_number" defaultValue={driver?.contact_number} />
        </Field>
        <Field label="Email" icon={Mail}>
          <input className="form-control" name="email" type="email" defaultValue={driver?.email} />
        </Field>
        <div className="driver-photo-field">
          <span className="driver-photo-preview">
            {photoPreview ? (
              <img src={photoPreview} alt="Photo preview" />
            ) : initials ? (
              initials
            ) : (
              <Camera size={22} />
            )}
          </span>
          <label className="form-label">
            Photo
            <input
              ref={fileRef}
              name="photo"
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setPhotoPreview(URL.createObjectURL(file));
                } else {
                  setPhotoPreview(null);
                }
              }}
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend><Contact size={14} />Driver License &amp; Medical Readiness</legend>
        <Field label="License number" icon={Contact}>
          <input className="form-control" name="license_number" defaultValue={driver?.license_number} />
        </Field>
        <Field label="Category" icon={Award}>
          <input className="form-control" name="license_category" defaultValue={driver?.license_category} />
        </Field>
        <Field label="License codes" icon={Tag}>
          <input className="form-control" name="license_codes" defaultValue={driver?.license_codes} />
        </Field>
        <Field label="Issue date" icon={CalendarDays}>
          <input className="form-control" name="license_issue_date" type="date" defaultValue={driver?.license_issue_date ?? ""} />
        </Field>
        <Field label="Expiry date" icon={CalendarClock}>
          <input className="form-control" name="license_expiry_date" type="date" defaultValue={driver?.license_expiry_date ?? ""} />
        </Field>
        <Field label="Medical expiry" icon={Stethoscope}>
          <input className="form-control" name="medical_certificate_expiry_date" type="date" defaultValue={driver?.medical_certificate_expiry_date ?? ""} />
        </Field>
      </fieldset>
      {superAdmin && (
        <fieldset>
          <legend><Cable size={14} />Employment &amp; Integration</legend>
          <Field label="Employment status" icon={Briefcase} custom>
            <Dropdown
              name="employment_status"
              ariaLabel="Employment status"
              defaultValue={driver?.employment_status ?? "ACTIVE"}
              options={employmentStatuses.map((value) => ({ value, label: words(value) }))}
            />
          </Field>
          <Field label="Date hired" icon={CalendarDays}>
            <input className="form-control" name="date_hired" type="date" defaultValue={driver?.date_hired ?? ""} />
          </Field>
          <Field label="External HR ID" icon={Link2}>
            <input className="form-control" name="external_hr_id" defaultValue={driver?.external_hr_id ?? ""} />
          </Field>
          {driver ? (
            <Field label="Linked user ID" icon={Smartphone}>
              <input className="form-control" name="linked_user" type="number" defaultValue={driver.linked_user ?? ""} />
            </Field>
          ) : (
            <p className="driver-form__hint">
              <Smartphone size={15} />
              Driver Mobile account will be provisioned automatically.
            </p>
          )}
        </fieldset>
      )}
      {error && (
        <p className="message message--error alert alert-danger driver-form__error" role="alert">
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      <footer>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
          <X size={14} />
          Cancel
        </button>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? <Loader2 size={14} className="driver-spin" /> : <Save size={14} />}
          {saving ? "Saving…" : "Save Driver"}
        </button>
      </footer>
    </form>
  );
}
