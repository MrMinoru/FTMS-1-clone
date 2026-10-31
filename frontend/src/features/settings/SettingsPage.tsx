import { Link } from "react-router-dom";
import SettingsLayout, { SettingsStatus } from "./SettingsLayout";
import {
  Bot,
  BrainCircuit,
  ChevronRight,
  Cpu,
  Fuel,
  KeyRound,
  Layers,
  Link2,
  LockKeyhole,
  Radio,
  Settings2,
  ShieldCheck,
  Sliders,
  Sparkles,
} from "lucide-react";

const categories = [
  {
    to: "/settings/security",
    name: "Security",
    description: "Sign-in protection, passwords, two-factor authentication, and staff sessions.",
    status: "Available" as const,
    icon: ShieldCheck,
    colorTheme: "security",
    tags: ["Two-Factor MFA", "Password Controls", "Session Safety"],
  },
  {
    to: "/settings/operational-rules",
    name: "Operational Rules",
    description: "Dispatch, number coding, fuel pricing, and geofence operational rule controls.",
    status: "Planned" as const,
    icon: Sliders,
    colorTheme: "rules",
    tags: ["Shell Reference Fuel", "MMDA Number Coding", "Dispatch Controls"],
  },
  {
    to: "/settings/integrations",
    name: "Integrations",
    description: "Subsystem connection status, MQTT broker telemetry, and Redis queue monitoring.",
    status: "Status unavailable" as const,
    icon: Link2,
    colorTheme: "integrations",
    tags: ["PMS / RMS Connector", "TomTom Navigation", "MQTT Telematics"],
  },
  {
    to: "/settings/ai-models",
    name: "AI / ML Models",
    description: "Technical model identity, training dataset info, feature inputs, and readiness.",
    status: "Available" as const,
    icon: BrainCircuit,
    colorTheme: "ai",
    tags: ["Fuel Estimator (XGBoost)", "Maintenance Classifier", "OBD Telemetry"],
  },
];

export default function SettingsPage() {
  return (
    <SettingsLayout>
      <section className="settings-panel" aria-labelledby="settings-overview-title">
        <header className="settings-panel-header">
          <div className="settings-panel-header__main">
            <div>
              <span className="eyebrow">
                <Sparkles size={12} aria-hidden="true" />
                <span>Overview</span>
              </span>
              <h2 id="settings-overview-title">Settings Overview</h2>
            </div>
            <p className="settings-panel-subtitle">
              Centralized controls for system policies, operational parameters, external integrations, and AI models.
            </p>
          </div>
        </header>

        <div className="settings-summary-strip">
          <div className="summary-chip">
            <ShieldCheck size={16} className="text-maroon" />
            <span>Staff Authentication Active</span>
          </div>
          <div className="summary-chip">
            <Fuel size={16} className="text-amber" />
            <span>Shell Partner Reference Pricing</span>
          </div>
          <div className="summary-chip">
            <Radio size={16} className="text-cyan" />
            <span>5 External Connectors</span>
          </div>
          <div className="summary-chip">
            <Cpu size={16} className="text-purple" />
            <span>Machine Learning Telemetry</span>
          </div>
        </div>

        <div className="settings-category-list">
          {categories.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                to={item.to}
                key={item.to}
                className={`settings-category-card settings-category-card--${item.colorTheme}`}
              >
                <div className={`category-icon-box category-icon-box--${item.colorTheme}`}>
                  <Icon size={22} />
                </div>
                <div className="category-text">
                  <div className="category-header-line">
                    <strong>{item.name}</strong>
                    <div className="category-tags">
                      {item.tags.map((tag) => (
                        <span key={tag} className="category-tag-pill">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p>{item.description}</p>
                </div>
                <div className="category-meta">
                  <SettingsStatus value={item.status} />
                  <div className="category-chevron-wrapper">
                    <ChevronRight size={16} className="category-chevron" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </SettingsLayout>
  );
}
