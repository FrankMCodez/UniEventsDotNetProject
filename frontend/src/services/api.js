// Shared helper used by every service file.
// API_URL is empty on purpose: requests such as "/api/events" go to the Vite dev server,
// which forwards them to the Web API (see vite.config.js).
export const API_URL = "";

// E3 (Mohammed): the session lives in sessionStorage, so it ends when the browser is closed.
const SESSION_KEY = "session";
try {
  localStorage.removeItem(SESSION_KEY); // remove sessions saved by older versions
} catch {
  // storage blocked
}

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

// E3: when the 1-hour sign-in token runs out (milliseconds since 1970), or null.
export function tokenExpiresAt(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function readError(data, status) {
  if (data?.detail) return data.detail;
  if (data?.errors) {
    const first = Object.values(data.errors).flat()[0];
    if (first) return first;
  }
  if (data?.title) return data.title;
  if (status === 401) return "Please sign in again.";
  if (status === 403) return "You are not allowed to do this.";
  return `Request failed (${status}).`;
}

// request(path, { method, body, form })
//  - body: a JS object, sent as JSON
//  - form: a FormData object (used for the poster upload)
// Returns the parsed JSON, or null when the API answers 204 No Content.
export async function request(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const session = getSession();
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  let payload;
  if (form) {
    payload = form; // the browser sets the multipart Content-Type itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new Error("Cannot reach the API. Is UniEventsAPI running (https profile)?");
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && session) {
      clearSession();
      window.dispatchEvent(new Event("session-expired"));
    }
    // E4 (Mohammed): an Admin or Organizer without MFA is sent to the Security page.
    if (res.status === 403 && data?.title === "mfa-setup-required") {
      window.dispatchEvent(new Event("mfa-required"));
    }
    throw new Error(readError(data, res.status));
  }
  return data;
}
