import { useState } from "react";
import { login, register } from "../services/AuthService";
import Notice from "./Notice";

export default function Login({ onLogin, notice }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [message, setMessage] = useState(notice || null);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    try {
      if (isRegister) await register(form.fullName, form.email, form.password);
      const session = await login(form.email, form.password);
      onLogin(session);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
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
