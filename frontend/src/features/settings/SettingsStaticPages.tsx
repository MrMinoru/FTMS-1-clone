import { FormEvent, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ApiError } from "../../services/api";
import { useHistory } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  changePassword,
  confirmTwoFactor,
  disableTwoFactor,
  startTwoFactorSetup,
  twoFactorStatus,
  type TwoFactorSetup,
  type TwoFactorStatus,
} from "../../services/auth";
import SettingsLayout, { SettingsStatus } from "./SettingsLayout";
import NumberCodingSettings from "./NumberCodingSettings";
import FuelPartnerPriceSettings from "./FuelPartnerPriceSettings";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Key,
  KeyRound,
  Laptop,
  Layers,
  Link2,
  Lock,
  Mail,
  MapPin,
  Navigation,
  QrCode,
  Radio,
  Route,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Truck,
  UtensilsCrossed,
} from "lucide-react";

const PlannedRow = ({
  title,
  children,
  icon: Icon = Clock,
}: {
  title: string;
  children: string;
  icon?: typeof Clock;
}) => (
  <article className="settings-row settings-row--planned">
    <div className="settings-row-icon-title">
      <div className="planned-icon-wrap">
        <Icon size={18} aria-hidden="true" />
      </div>
      <div>
        <strong>{title}</strong>
        <small>{children}</small>
      </div>
    </div>
    <SettingsStatus value="Planned" />
  </article>
);

export function SecuritySettingsPage() {
  const history = useHistory();
  const { user } = useAuth();
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [disableMethod, setDisableMethod] = useState<"totp" | "recovery">("totp");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    twoFactorStatus()
      .then(setStatus)
      .catch(() => setError("Security status is unavailable."));
  }, []);

  const beginSetup = async () => {
    setBusy(true);
    setError("");
    setRecoveryCodes(null);
    try {
      setSetup(await startTwoFactorSetup());
    } catch {
      setError("Unable to start authenticator setup.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await confirmTwoFactor(code);
      setRecoveryCodes(result.recovery_codes);
      setSetup(null);
      setCode("");
      setStatus(await twoFactorStatus());
    } catch {
      setError("Unable to verify the authenticator code.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await disableTwoFactor(disablePassword, disableMethod, disableCode);
      setDisablePassword("");
      setDisableCode("");
      setRecoveryCodes(null);
      setSetup(null);
      setStatus(await twoFactorStatus());
    } catch (failure) {
      setError(
        failure instanceof ApiError
          ? "Unable to disable two-factor authentication."
          : "Unable to disable two-factor authentication.",
      );
    } finally {
      setBusy(false);
    }
  };

  const change = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      await changePassword(currentPassword, newPassword, confirmPassword);
      history.replace("/login");
    } catch (failure) {
      const body =
        failure instanceof ApiError && failure.body && typeof failure.body === "object"
          ? (failure.body as Record<string, unknown>)
          : {};
      const currentErrors = body.current_password;
      setPasswordError(
        Array.isArray(currentErrors)
          ? String(currentErrors[0])
          : "Unable to change password. Check the password requirements.",
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <SettingsLayout>
      <section className="settings-panel">
        <header className="settings-panel-header">
          <div className="fuel-partner-header-left">
            <div className="panel-title-icon-box security-icon-box">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2>Security</h2>
              <p>Manage staff sign-in credentials, multi-factor authentication, and account protection policies.</p>
            </div>
          </div>
        </header>

        <div className="settings-rows">
          {/* Two-Factor Authentication Card */}
          <article className="settings-row settings-row--expanded settings-card-auth">
            <div className="settings-card-head">
              <div className="settings-card-head-title">
                <div className="card-icon-avatar card-icon-avatar--shield">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <strong>Two-Factor Authentication</strong>
                  <small>Authenticator-app verification protects staff sign-in.</small>
                </div>
              </div>
              <SettingsStatus value={status?.enabled ? "Configured" : "Disabled"} />
            </div>

            {error && (
              <div className="alert alert-danger small mt-2 mb-0" role="alert">
                <AlertCircle size={14} className="me-1" />
                {error}
              </div>
            )}

            {!status && !error && (
              <LoadingIndicator size="sm" variant="card" message="Loading security status…" />
            )}

            {status && !status.enabled && !setup && (
              <div className="mt-3">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                  onClick={beginSetup}
                  disabled={busy}
                >
                  <QrCode size={14} />
                  <span>Set up authenticator</span>
                </button>
              </div>
            )}

            {setup && (
              <div className="settings-two-factor-setup mt-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <QrCode size={16} className="text-maroon" />
                  <span className="fw-bold small">Scan Authenticator QR Code</span>
                </div>
                <div className="bg-white p-2 d-inline-block border rounded shadow-sm">
                  <QRCodeSVG value={setup.provisioning_uri} size={156} />
                </div>
                <p className="small mt-2 mb-1 text-muted">
                  Scan this QR code with your authenticator app, or enter this manual key:
                </p>
                <div className="d-flex align-items-center gap-2 manual-key-box">
                  <code className="d-block small text-break p-1 bg-light border rounded">
                    {setup.manual_setup_key}
                  </code>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary py-0 px-2"
                    onClick={() => {
                      navigator.clipboard?.writeText(setup.manual_setup_key);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2000);
                    }}
                    title="Copy setup key"
                  >
                    <Copy size={12} className="me-1" />
                    <small>{copiedKey ? "Copied" : "Copy"}</small>
                  </button>
                </div>
                <form className="d-flex flex-wrap gap-2 mt-3" onSubmit={confirm}>
                  <input
                    aria-label="Authenticator code"
                    className="form-control form-control-sm"
                    style={{ maxWidth: "13rem" }}
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    required
                  />
                  <button className="btn btn-sm btn-primary" disabled={busy}>
                    Confirm setup
                  </button>
                </form>
              </div>
            )}

            {status?.enabled && (
              <div className="security-badges-row mt-3">
                <div className="security-info-chip">
                  <Calendar size={13} className="text-muted" />
                  <span className="small">
                    Enabled{status.enabled_at ? ` on ${new Date(status.enabled_at).toLocaleDateString()}` : ""}. Recovery codes remaining: {status.recovery_codes_remaining}.
                  </span>
                </div>
              </div>
            )}

            {(status?.required || user?.role === "FLEET_ADMIN" || user?.role === "FLEET_MANAGER") &&
              status?.enabled && (
                <div className="security-role-pill mt-2">
                  <ShieldAlert size={14} className="text-maroon" />
                  <span className="small">MFA is required for this role.</span>
                </div>
              )}

            {recoveryCodes && (
              <div className="alert alert-warning small mt-3 mb-0" role="alert">
                <div className="d-flex align-items-center gap-1 mb-1">
                  <KeyRound size={14} />
                  <strong>Store these recovery codes securely now.</strong>
                </div>
                <span>They will not be shown again.</span>
                <div className="mt-2 font-monospace recovery-code-box">
                  {recoveryCodes.join("\n")}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary mt-2 d-inline-flex align-items-center gap-1"
                  onClick={() => navigator.clipboard?.writeText(recoveryCodes.join("\n"))}
                >
                  <Copy size={12} />
                  <span>Copy all</span>
                </button>
              </div>
            )}

            {status?.enabled &&
              !status.required &&
              user?.role !== "FLEET_ADMIN" &&
              user?.role !== "FLEET_MANAGER" && (
                <form className="d-flex flex-wrap gap-2 align-items-end mt-3 disable-mfa-box" onSubmit={disable}>
                  <label className="small">
                    Current password
                    <input
                      aria-label="Current password"
                      type="password"
                      className="form-control form-control-sm"
                      value={disablePassword}
                      onChange={(event) => setDisablePassword(event.target.value)}
                      required
                    />
                  </label>
                  <label className="small">
                    Second factor
                    <input
                      aria-label="Disable two-factor code"
                      className="form-control form-control-sm"
                      value={disableCode}
                      onChange={(event) => setDisableCode(event.target.value)}
                      required
                    />
                  </label>
                  <select
                    aria-label="Second factor method"
                    className="form-select form-select-sm"
                    style={{ maxWidth: "10rem" }}
                    value={disableMethod}
                    onChange={(event) => setDisableMethod(event.target.value as "totp" | "recovery")}
                  >
                    <option value="totp">Authenticator</option>
                    <option value="recovery">Recovery code</option>
                  </select>
                  <button className="btn btn-sm btn-outline-danger" disabled={busy}>
                    Disable 2FA
                  </button>
                </form>
              )}
          </article>

          {/* Change Password Card */}
          <article className="settings-row settings-row--expanded settings-card-password">
            <div className="settings-card-head">
              <div className="settings-card-head-title">
                <div className="card-icon-avatar card-icon-avatar--key">
                  <KeyRound size={18} />
                </div>
                <div>
                  <strong>Change Password</strong>
                  <small>Changing your password signs you out of FTMS on all sessions.</small>
                </div>
              </div>
              <SettingsStatus value="Available" />
            </div>

            <form className="d-flex flex-column gap-2 mt-3 password-form-grid" style={{ maxWidth: "26rem" }} onSubmit={change}>
              <label className="small form-label mb-1">
                <span>Current password</span>
                <div className="input-with-icon-wrapper">
                  <Lock size={15} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    aria-label="Change current password"
                    type={showCurrentPw ? "text" : "password"}
                    autoComplete="current-password"
                    className="form-control form-control-sm with-prefix"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn-toggle-pw"
                    onClick={() => setShowCurrentPw(!showCurrentPw)}
                    aria-label={showCurrentPw ? "Hide password" : "Show password"}
                  >
                    {showCurrentPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              <label className="small form-label mb-1">
                <span>New password</span>
                <div className="input-with-icon-wrapper">
                  <Key size={15} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    aria-label="Change new password"
                    type={showNewPw ? "text" : "password"}
                    autoComplete="new-password"
                    className="form-control form-control-sm with-prefix"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn-toggle-pw"
                    onClick={() => setShowNewPw(!showNewPw)}
                    aria-label={showNewPw ? "Hide password" : "Show password"}
                  >
                    {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              <label className="small form-label mb-1">
                <span>Confirm new password</span>
                <div className="input-with-icon-wrapper">
                  <Key size={15} className="input-prefix-icon" aria-hidden="true" />
                  <input
                    aria-label="Confirm new password"
                    type={showConfirmPw ? "text" : "password"}
                    autoComplete="new-password"
                    className="form-control form-control-sm with-prefix"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="btn-toggle-pw"
                    onClick={() => setShowConfirmPw(!showConfirmPw)}
                    aria-label={showConfirmPw ? "Hide password" : "Show password"}
                  >
                    {showConfirmPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              {passwordError && (
                <div className="alert alert-danger small mb-0 mt-1" role="alert">
                  <AlertCircle size={14} className="me-1" />
                  {passwordError}
                </div>
              )}

              <button
                className="btn btn-sm btn-primary align-self-start mt-2 d-inline-flex align-items-center gap-1"
                disabled={passwordBusy}
              >
                <Lock size={13} />
                <span>{passwordBusy ? "Changing…" : "Change password"}</span>
              </button>
            </form>
          </article>

          {/* Active Sessions */}
          <PlannedRow title="Active Sessions" icon={Laptop}>
            Session visibility and revocation are not yet available.
          </PlannedRow>
        </div>
      </section>
    </SettingsLayout>
  );
}

export function OperationalRulesSettingsPage() {
  return (
    <SettingsLayout>
      <div className="settings-models">
        <FuelPartnerPriceSettings />
        <NumberCodingSettings />
        <section className="settings-panel other-rules-panel">
          <header className="settings-panel-header">
            <div className="fuel-partner-header-left">
              <div className="panel-title-icon-box rules-icon-box">
                <Sliders size={20} />
              </div>
              <div>
                <h2>Other Operational Rules</h2>
                <p>System automation constraints and transport policy guidelines.</p>
              </div>
            </div>
          </header>
          <div className="settings-rows">
            <PlannedRow title="Dispatch Rules" icon={Truck}>
              Human dispatch confirmation remains mandatory; no automatic dispatch control is available.
            </PlannedRow>
            <PlannedRow title="Routing Rules" icon={Route}>
              Routing configuration controls are not available yet.
            </PlannedRow>
            <PlannedRow title="Geofence Rules" icon={MapPin}>
              Geofence configuration controls are not available in System Settings yet.
            </PlannedRow>
          </div>
        </section>
      </div>
    </SettingsLayout>
  );
}

const integrationsList = [
  {
    name: "Hotel Management System",
    note: "Trusted service-to-service authentication is not configured.",
    icon: Building2,
    tag: "PMS Guest Sync",
    type: "not-configured",
    colorTheme: "hotel",
  },
  {
    name: "Restaurant Management System",
    note: "Trusted service-to-service authentication is not configured.",
    icon: UtensilsCrossed,
    tag: "Dining Transport",
    type: "not-configured",
    colorTheme: "restaurant",
  },
  {
    name: "TomTom Services",
    note: "A safe frontend configuration-status endpoint is not available.",
    icon: Navigation,
    tag: "Traffic & Routing API",
    type: "unavailable",
    colorTheme: "tomtom",
  },
  {
    name: "Email / Staff Invitations",
    note: "A safe frontend configuration-status endpoint is not available.",
    icon: Mail,
    tag: "SMTP Notifications",
    type: "unavailable",
    colorTheme: "email",
  },
  {
    name: "MQTT / Telematics",
    note: "A safe frontend broker-status endpoint is not available.",
    icon: Radio,
    tag: "OBD-II Stream Broker",
    type: "unavailable",
    colorTheme: "mqtt",
  },
] as const;

export function IntegrationsSettingsPage() {
  return (
    <SettingsLayout>
      <section className="settings-panel integrations-panel">
        <header className="settings-panel-header">
          <div className="fuel-partner-header-left">
            <div className="panel-title-icon-box integrations-icon-box">
              <Link2 size={20} />
            </div>
            <div>
              <h2>Integrations</h2>
              <p>Subsystem connectors, hardware brokers, and third-party platform communication status.</p>
            </div>
          </div>
        </header>

        <div className="settings-rows integrations-grid">
          {integrationsList.map((item) => {
            const Icon = item.icon;
            const statusValue = item.type === "not-configured" ? "Not configured" : "Status unavailable";
            return (
              <article className="settings-row integration-card" key={item.name}>
                <div className="integration-card-header">
                  <div className={`integration-icon-avatar integration-icon-avatar--${item.colorTheme}`}>
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <SettingsStatus value={statusValue} />
                </div>
                <div className="integration-card-body">
                  <div className="integration-title-line">
                    <strong className="integration-card-title">{item.name}</strong>
                  </div>
                  <p className="integration-note">{item.note}</p>
                </div>
                <div className="integration-card-footer">
                  <span className="integration-tag-chip">{item.tag}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </SettingsLayout>
  );
}
