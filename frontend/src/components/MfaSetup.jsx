import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getMfaStatus, setupMfa, enableMfa, disableMfa } from "../services/AuthService";
import Notice from "./Notice";
import "./Mfa.css";

export default function MfaSetup({ required = false, onEnabled, onDone }) {
  const [status, setStatus] = useState(null); // { enabled, canDisable }
  const [step, setStep] = useState("intro"); // intro -> scan -> codes
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getMfaStatus()
      .then(setStatus)
      .catch((err) => setMessage({ type: "error", text: err.message }));
  }, []);

  async function run(action) {
    setMessage(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  const start = () =>
    run(async () => {
      setSetup(await setupMfa());
      setStep("scan");
    });

  const enable = (e) => {
    e.preventDefault();
    return run(async () => {
      const result = await enableMfa(code);
      setRecoveryCodes(result.recoveryCodes);
      setStatus({ ...status, enabled: true });
      onEnabled?.(); // staff can use their pages from now on
      setCode("");
      setStep("codes");
    });
  };

  const turnOff = (e) => {
    e.preventDefault();
    return run(async () => {
      await disableMfa(code);
      setStatus({ ...status, enabled: false });
      setSetup(null);
      setCode("");
      setStep("intro");
      setMessage({ type: "ok", text: "Two-step verification is turned off." });
    });
  };

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      setMessage({ type: "ok", text: "Recovery codes copied." });
    } catch {
      setMessage({ type: "error", text: "Could not copy. Please write the codes down." });
    }
  }

  return (
    <div className="panel narrow">
      <h2>Two-step verification</h2>
      <div aria-live="assertive">
        <Notice message={message} />
      </div>

      {required && status && !status.enabled && (
        <div role="alert">
          <Notice
            message={{
              type: "error",
              text: "Admin and Organizer accounts must turn on two-step verification before they can use their pages.",
            }}
          />
        </div>
      )}
      {!status && !message && <p className="muted">Loading...</p>}

      {status && step === "codes" && (
        <>
          <p>
            <strong>Two-step verification is on.</strong> Save these recovery codes now. Each works once if you
            lose your phone. They will not be shown again.
          </p>
          <ul className="mfa-codes" aria-label="Recovery codes">
            {recoveryCodes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <button type="button" className="secondary" onClick={copyCodes}>
            Copy codes
          </button>
          <label className="mfa-check">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I have saved these
            codes
          </label>
          <button disabled={!saved} onClick={onDone}>
            Done
          </button>
        </>
      )}

      {status && step !== "codes" && status.enabled && (
        <>
          <p className="notice ok">
            Two-step verification is <strong>on</strong> for your account.
          </p>
          {status.canDisable ? (
            <form onSubmit={turnOff}>
              <label htmlFor="mfa-off-code" className="field-label">
                Code from your authenticator app, or a recovery code
              </label>
              <input id="mfa-off-code" value={code} onChange={(e) => setCode(e.target.value)} required />
              <button type="submit" className="danger" disabled={busy} aria-busy={busy}>
                {busy ? "Checking..." : "Turn off two-step verification"}
              </button>
            </form>
          ) : (
            <p className="muted">It is required for Admin and Organizer accounts, so it cannot be turned off.</p>
          )}
        </>
      )}

      {status && !status.enabled && step === "intro" && (
        <>
          <p>
            Protect your account with a 6-digit code from an authenticator app such as Google Authenticator or
            Microsoft Authenticator. It is required for Admin and Organizer accounts and optional for students.
          </p>
          <button onClick={start} disabled={busy} aria-busy={busy}>
            {busy ? "Starting..." : "Set up authenticator app"}
          </button>
        </>
      )}

      {status && !status.enabled && step === "scan" && setup && (
        <>
          <p>1. Open your authenticator app and scan this QR code.</p>
          <div className="mfa-qr">
            <QRCodeSVG value={setup.otpAuthUri} size={180} marginSize={2} title="QR code for your authenticator app" />
          </div>
          <p>Cannot scan? Choose "Enter a setup key" in your app and type this key (time based):</p>
          <p className="mfa-key">{setup.secret.match(/.{1,4}/g).join(" ")}</p>
          <p>2. Type the 6-digit code your app shows now.</p>
          <form onSubmit={enable}>
            <label htmlFor="mfa-setup-code" className="field-label">
              6-digit code from your authenticator app
            </label>
            <input
              id="mfa-setup-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
            <button type="submit" disabled={busy} aria-busy={busy}>
              {busy ? "Checking..." : "Turn on two-step verification"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}