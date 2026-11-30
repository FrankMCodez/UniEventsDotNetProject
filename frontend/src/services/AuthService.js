import { request, saveSession } from "./api";

// POST /api/auth/login  ->  { token, user: { id, fullName, email, role, isActive } }
export async function login(email, password) {
  const data = await request("/api/auth/login", { method: "POST", body: { email, password } });
  saveSession(data);
  return data;
}

// POST /api/auth/register  (always creates a Student)
export function register(fullName, email, password) {
  return request("/api/auth/register", { method: "POST", body: { fullName, email, password } });
}
