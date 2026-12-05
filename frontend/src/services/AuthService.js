import { request, saveSession } from "./api";

// POST /api/auth/login
//  -> { token, user, mfaRequired, mfaToken, mustEnrollMfa }
// When mfaRequired is true there is no token yet, so we must NOT save a session.
export async function login(email, password) {
  const data = await request("/api/auth/login", { method: "POST", body: { email, password } });
  if (data.token) saveSession(data);
  return data;
}

// POST /api/auth/login/mfa  -> { token, user }   (step 2 of sign-in)
export async function loginMfa(mfaToken, code) {
  const data = await request("/api/auth/login/mfa", { method: "POST", body: { mfaToken, code } });
  saveSession(data);
  return data;
}

// POST /api/auth/register  (always creates a Student)
export function register(fullName, email, password) {
  return request("/api/auth/register", { method: "POST", body: { fullName, email, password } });
}

// POST /api/auth/mfa/setup  -> { otpAuthUri, secret }
export function setupMfa() {
  return request("/api/auth/mfa/setup", { method: "POST" });
}

// POST /api/auth/mfa/enable  -> { recoveryCodes: [...] }
export function enableMfa(code) {
  return request("/api/auth/mfa/enable", { method: "POST", body: { code } });
}

// GET /api/auth/mfa  -> { enabled, canDisable }
export function getMfaStatus() {
  return request("/api/auth/mfa");
}

// POST /api/auth/mfa/disable  (students only; needs a current code or a recovery code)
export function disableMfa(code) {
  return request("/api/auth/mfa/disable", { method: "POST", body: { code } });
}