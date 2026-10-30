import { FormEvent, useCallback, useEffect, useState } from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import { useAuth } from "../../contexts/AuthContext";
import { hasCapability } from "../../services/auth";
import {
  getPartnerFuelPrices,
  recordPartnerFuelPrice,
  type PartnerFuelGrade,
  type PartnerFuelPriceSettings,
} from "../../services/fuelPartnerPrices";
import {
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Droplet,
  Fuel,
  Gauge,
  History,
  Info,
  PlusCircle,
  Save,
  Sparkles,
} from "lucide-react";

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
  });

export default function FuelPartnerPriceSettings() {
  const { user } = useAuth();
  const canEdit = hasCapability(user, "SYSTEM_SETTINGS", "MANAGE_PRICES");
  const [data, setData] = useState<PartnerFuelPriceSettings | null>(null);
  const [grade, setGrade] = useState<PartnerFuelGrade | "">("");
  const [price, setPrice] = useState("");
  const [effectiveAt, setEffectiveAt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      setData(await getPartnerFuelPrices(signal));
      setError("");
    } catch (failure) {
      if (!(failure instanceof DOMException && failure.name === "AbortError"))
        setError("Preferred fuel partner prices are unavailable.");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!grade || !price || !effectiveAt) return;
    setBusy(true);
    setError("");
    try {
      await recordPartnerFuelPrice({
        fuel_grade: grade,
        price_per_liter: price,
        effective_at: new Date(effectiveAt).toISOString(),
      });
      setGrade("");
      setPrice("");
      setEffectiveAt("");
      await load();
    } catch {
      setError("Unable to record the Shell reference price.");
    } finally {
      setBusy(false);
    }
  };

  const getFuelGradeStyle = (gradeCode: string) => {
    if (gradeCode.includes("DIESEL")) {
      return {
        badgeClass: "fuel-grade-badge--diesel",
        icon: <Gauge size={18} className="fuel-type-icon diesel" />,
      };
    }
    return {
      badgeClass: "fuel-grade-badge--gasoline",
      icon: <Droplet size={18} className="fuel-type-icon gasoline" />,
    };
  };

  return (
    <section className="settings-panel fuel-partner-settings">
      <header className="settings-panel-header">
        <div className="fuel-partner-header-left">
          <div className="panel-title-icon-box fuel-icon-box">
            <Fuel size={20} />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <h2>Preferred Fuel Partner</h2>
              <span className="badge-partner-official">
                <Sparkles size={11} aria-hidden="true" />
                <span>Shell Philippines</span>
              </span>
            </div>
            <p>
              Shell reference prices used for estimated dispatch fuel cost. They do not affect recommendation ranking.
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div className="alert alert-danger m-2 py-1 px-2 small" role="alert">
          {error}
        </div>
      )}

      {!data && !error && (
        <div className="settings-loading">
          <LoadingIndicator variant="card" message="Loading Shell reference prices…" />
        </div>
      )}

      {data && (
        <>
          <div className="fuel-partner-products">
            {data.products.map((product) => {
              const { badgeClass, icon } = getFuelGradeStyle(product.fuel_grade);
              return (
                <article key={product.fuel_grade} className={`fuel-product-card ${badgeClass}`}>
                  <div className="fuel-card-header">
                    <div className="fuel-card-icon-title">
                      <div className="fuel-icon-wrap">{icon}</div>
                      <div>
                        <strong className="fuel-product-title">{product.label}</strong>
                        <div className="fuel-vehicle-count">
                          <Car size={13} aria-hidden="true" />
                          <small>{product.vehicle_count} fleet vehicles</small>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="fuel-card-body">
                    {product.current_price ? (
                      <div className="fuel-partner-price fuel-partner-price--active">
                        <div className="price-tag">
                          <strong>₱{product.current_price.price_per_liter}/L</strong>
                        </div>
                        <div className="effective-timestamp">
                          <Clock size={11} aria-hidden="true" />
                          <small>Effective {dateTime(product.current_price.effective_at)}</small>
                        </div>
                      </div>
                    ) : (
                      <div className="fuel-partner-price fuel-partner-price--empty">
                        <strong className="unconfigured-label">Not configured</strong>
                        <small className="unconfigured-sub">No recent Shell price recorded</small>
                      </div>
                    )}

                    {product.history.length > 1 && (
                      <details className="fuel-history-details">
                        <summary>
                          <History size={12} aria-hidden="true" />
                          <span>Recent history</span>
                        </summary>
                        <div className="fuel-history-list">
                          {product.history.map((item) => (
                            <div key={item.id} className="fuel-history-item">
                              <span className="history-price">₱{item.price_per_liter}/L</span>
                              <span className="history-dot">·</span>
                              <span className="history-date">{dateTime(item.effective_at)}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {canEdit && (
            <div className="fuel-partner-form-wrapper">
              <form className="fuel-partner-form" onSubmit={submit}>
                <div className="fuel-form-header">
                  <div className="fuel-form-header-title">
                    <PlusCircle size={16} className="text-maroon" />
                    <h3>Record Shell Reference Price</h3>
                  </div>
                  <small className="text-muted">
                    Prices are recorded with effective timestamps and used strictly for dispatch cost estimates.
                  </small>
                </div>

                <div className="fuel-form-grid">
                  <label className="form-label">
                    <span>Fuel Grade</span>
                    <select
                      className="form-select"
                      required
                      value={grade}
                      onChange={(event) => setGrade(event.target.value as PartnerFuelGrade | "")}
                    >
                      <option value="">Select grade</option>
                      {data.products.map((product) => (
                        <option key={product.fuel_grade} value={product.fuel_grade}>
                          {product.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-label">
                    <span>Price per Liter (PHP)</span>
                    <div className="input-group-currency">
                      <input
                        className="form-control"
                        required
                        inputMode="decimal"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        placeholder="Enter factual PHP/L price"
                      />
                    </div>
                  </label>

                  <label className="form-label">
                    <span>Effective Date / Time</span>
                    <input
                      className="form-control"
                      required
                      type="datetime-local"
                      max={new Date().toISOString().slice(0, 16)}
                      value={effectiveAt}
                      onChange={(event) => setEffectiveAt(event.target.value)}
                    />
                  </label>
                </div>

                <div className="fuel-form-actions">
                  <button className="btn btn-sm btn-primary record-price-btn" disabled={busy}>
                    <Save size={14} aria-hidden="true" />
                    <span>{busy ? "Recording…" : "Record Price"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}
    </section>
  );
}
