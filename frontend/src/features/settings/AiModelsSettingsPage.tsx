import { useEffect, useState } from "react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  getFuelModelInfo,
  getFuelReadiness,
  type FuelModelInfo,
  type FuelReadiness,
} from "../fuel-analytics/api";
import {
  getMaintenanceModelInfo,
  getMaintenanceReadiness,
  type MaintenanceModelInfo,
  type MaintenanceReadiness,
} from "../maintenance/api";
import SettingsLayout, { SettingsStatus } from "./SettingsLayout";
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Fuel,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Wrench,
  XCircle,
} from "lucide-react";

type Models = {
  fuel: FuelModelInfo;
  fuelReadiness: FuelReadiness;
  maintenance: MaintenanceModelInfo;
  maintenanceReadiness: MaintenanceReadiness;
};

const YesNo = ({ value }: { value: boolean }) => (
  <span className={`settings-yesno settings-yesno--${value ? "yes" : "no"}`}>
    {value ? <CheckCircle2 size={12} aria-hidden="true" /> : <XCircle size={12} aria-hidden="true" />}
    <span className={value ? "settings-yes" : "settings-no"}>{value ? "Yes" : "No"}</span>
  </span>
);

export default function AiModelsSettingsPage() {
  const [models, setModels] = useState<Models | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  const loadData = (signal?: AbortSignal) => {
    setState("loading");
    Promise.all([
      getFuelModelInfo(signal),
      getFuelReadiness(signal),
      getMaintenanceModelInfo(signal),
      getMaintenanceReadiness(signal),
    ])
      .then(([fuel, fuelReadiness, maintenance, maintenanceReadiness]) => {
        setModels({ fuel, fuelReadiness, maintenance, maintenanceReadiness });
        setState("ready");
      })
      .catch((error) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setState("error");
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <SettingsLayout>
      {state === "loading" ? (
        <LoadingIndicator variant="card" message="Loading AI / ML model status…" />
      ) : state === "error" || !models ? (
        <section className="settings-panel settings-error-panel" role="alert">
          <div className="error-state-card">
            <div className="error-state-icon-wrap">
              <AlertTriangle size={32} />
            </div>
            <div className="error-state-content">
              <strong>Model status unavailable</strong>
              <p>Fuel and maintenance technical information could not be loaded.</p>
              <small className="text-muted d-block mt-1">
                The machine learning model metadata service or edge telemetry provider may be temporarily offline.
              </small>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 mt-2"
              onClick={() => loadData()}
            >
              <RefreshCw size={13} />
              <span>Retry Connection</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="settings-models">
          {/* Fuel Analytics Model */}
          <section className="settings-panel model-card">
            <header className="settings-panel-header">
              <div className="fuel-partner-header-left">
                <div className="panel-title-icon-box fuel-ai-icon-box">
                  <Fuel size={20} />
                </div>
                <div>
                  <small className="model-eyebrow">
                    <Sparkles size={11} aria-hidden="true" />
                    <span>AI / ML model status</span>
                  </small>
                  <h2>Fuel Analytics Model</h2>
                </div>
              </div>
              <SettingsStatus value={models.fuel.availability === "available" ? "Available" : "Blocked"} />
            </header>

            <dl className="model-specs-grid">
              <div>
                <dt>Identity / version</dt>
                <dd className="spec-highlight">
                  {models.fuel.model_name} · {models.fuel.model_version}
                </dd>
              </div>
              <div>
                <dt>Model type</dt>
                <dd>{models.fuel.model_type}</dd>
              </div>
              <div>
                <dt>Model role</dt>
                <dd>{models.fuel.model_role}</dd>
              </div>
              <div>
                <dt>Target</dt>
                <dd className="target-code-tag">{models.fuel.target}</dd>
              </div>
              <div>
                <dt>Prediction semantics</dt>
                <dd>{models.fuel.prediction_semantics}</dd>
              </div>
              <div>
                <dt>Input readiness</dt>
                <dd className="input-readiness-pill">
                  {models.fuelReadiness.inputs.filter((item) => item.status === "available").length} /{" "}
                  {models.fuelReadiness.inputs.length} available
                </dd>
              </div>
            </dl>

            <div className="model-features-section">
              <span className="features-label">Feature Vector Inputs:</span>
              <div className="settings-features">
                {models.fuel.features.map((feature) => (
                  <span key={feature} className="feature-pill">
                    {feature}
                  </span>
                ))}
              </div>
            </div>

            <div className="model-note-box">
              <Info size={14} className="text-maroon me-1" aria-hidden="true" />
              <p className="settings-note mb-0">{models.fuel.accuracy_note}</p>
            </div>
          </section>

          {/* Maintenance Prediction Model */}
          <section className="settings-panel model-card">
            <header className="settings-panel-header">
              <div className="fuel-partner-header-left">
                <div className="panel-title-icon-box maintenance-ai-icon-box">
                  <Wrench size={20} />
                </div>
                <div>
                  <small className="model-eyebrow">
                    <Sparkles size={11} aria-hidden="true" />
                    <span>AI / ML model status</span>
                  </small>
                  <h2>Maintenance Prediction Model</h2>
                </div>
              </div>
              <SettingsStatus
                value={models.maintenanceReadiness.production_ready ? "Available" : "Blocked"}
              />
            </header>

            <dl className="model-specs-grid">
              <div>
                <dt>Deployment state</dt>
                <dd className="spec-highlight">{models.maintenanceReadiness.deployment_state}</dd>
              </div>
              <div>
                <dt>Production ready</dt>
                <dd>
                  <YesNo value={models.maintenanceReadiness.production_ready} />
                </dd>
              </div>
              <div>
                <dt>Direct OBD feed allowed</dt>
                <dd>
                  <YesNo value={models.maintenanceReadiness.direct_obd_feed_allowed} />
                </dd>
              </div>
              <div>
                <dt>Unit scaling verified</dt>
                <dd>
                  <YesNo value={models.maintenanceReadiness.unit_scaling_verified} />
                </dd>
              </div>
              <div>
                <dt>Vehicle compatibility verified</dt>
                <dd>
                  <YesNo value={models.maintenanceReadiness.vehicle_compatibility_verified} />
                </dd>
              </div>
              <div>
                <dt>Identity / version</dt>
                <dd className="spec-highlight">
                  {models.maintenance.model_name} · {models.maintenance.model_version}
                </dd>
              </div>
              <div>
                <dt>Model type</dt>
                <dd>XGBoost binary classification</dd>
              </div>
              <div>
                <dt>Threshold</dt>
                <dd>{models.maintenance.decision_threshold}</dd>
              </div>
              <div>
                <dt>Score semantics</dt>
                <dd>{models.maintenance.score_semantics}</dd>
              </div>
            </dl>

            <div className="model-features-section">
              <span className="features-label">Trained Features:</span>
              <div className="settings-features">
                {models.maintenance.features.map((feature) => (
                  <span key={feature} className="feature-pill">
                    {feature}
                  </span>
                ))}
              </div>
            </div>

            {models.maintenanceReadiness.blocking_reason && (
              <div className="model-blocking-box">
                <ShieldAlert size={15} className="text-warning me-2" aria-hidden="true" />
                <p className="settings-blocking mb-0">
                  <strong>Blocking reason:</strong> {models.maintenanceReadiness.blocking_reason}
                </p>
              </div>
            )}

            <div className="model-review-box">
              <UserCheck size={15} className="text-maroon me-2" aria-hidden="true" />
              <p className="settings-note mb-0">
                <strong>Human review:</strong> Mechanic confirmation required. No specific component
                diagnosis or remaining useful life estimation.
              </p>
            </div>
          </section>
        </div>
      )}
    </SettingsLayout>
  );
}
