import { useState } from "react";
import { login, loginMfa, register } from "../services/AuthService";
import Notice from "./Notice";
import "./Mfa.css";

export default function Login({ onLogin, notice }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [message, setMessage] = useState(notice || null);
  // Step 2 (MFA) state
  const [mfaToken, setMfaToken] = useState(null);
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    try {
      if (isRegister) await register(form.fullName, form.email, form.password);
      const result = await login(form.email, form.password);
      if (result.mfaRequired) {
        setMfaToken(result.mfaToken); // go to the code step
        return;
      }
      onLogin(result);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleCodeSubmit(e) {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const session = await loginMfa(mfaToken, code);
      onLogin(session);
        } catch (err) {
      setMessage({ type: "error", text: err.message });
      setCode("");
      // The 5-minute ticket expired: go back to the password step.
      if (/expired|sign in again/i.test(err.message)) {
        setMfaToken(null);
        setUseRecovery(false);
      }
    } finally {
      setBusy(false);
    }
  }

  function backToPassword() {
    setMfaToken(null);
    setCode("");
    setUseRecovery(false);
    setMessage(null);
    setForm({ ...form, password: "" });
  }

  if (mfaToken) {
    return (
      <div className="panel narrow">
        <h2>Two-step verification</h2>
        <div aria-live="assertive">
          <Notice message={message} />
        </div>
        <form onSubmit={handleCodeSubmit}>
          <label htmlFor="mfa-code" className="field-label">
            {useRecovery ? "Recovery code" : "6-digit code from your authenticator app"}
          </label>
          <input
            id="mfa-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode={useRecovery ? "text" : "numeric"}
            autoComplete={useRecovery ? "off" : "one-time-code"}
            autoFocus
            required
          />
          <button type="submit" disabled={busy} aria-busy={busy}>
            {busy ? "Verifying..." : "Verify"}
          </button>
        </form>
        <p className="muted">
          <button
            type="button"
            className="link"
            onClick={() => {
              setUseRecovery(!useRecovery);
              setCode("");
              setMessage(null);
            }}
          >
            {useRecovery ? "Use my authenticator app instead" : "Use a recovery code instead"}
          </button>
        </p>
        <p className="muted">
          <button type="button" className="link" onClick={backToPassword}>
            Back to sign in
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="panel narrow">
      <h2>{isRegister ? "Create a student account" : "Sign in"}</h2>
      <Notice message={message} />
      <form onSubmit={handleSubmit}>
        {isRegister && (
          <input
            placeholder="Full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Password (at least 8 characters)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          minLength={8}
          required
        />
        <button type="submit">{isRegister ? "Register" : "Login"}</button>
      </form>
      <p className="muted">
        {isRegister ? "Already have an account?" : "New student?"}{" "}
        <button className="link" onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? "Sign in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}