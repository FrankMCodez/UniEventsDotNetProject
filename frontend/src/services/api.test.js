import { describe, it, expect, vi, afterEach } from "vitest";
import { request, saveSession, getSession, clearSession, tokenExpiresAt } from "./api";

// Mohammed - E4: the front end reacts to "set up MFA first" and to sign-in limits.
function fakeFetch(status, body) {
  return vi.fn().mockResolvedValue({ ok: status < 400, status, text: () => Promise.resolve(JSON.stringify(body)) });
}

describe("api request (Mohammed - E4/E6)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends staff to the Security page when the API says MFA is required", async () => {
    vi.stubGlobal("fetch", fakeFetch(403, { title: "mfa-setup-required", detail: "Turn on two-step verification first." }));
    const listener = vi.fn();
    window.addEventListener("mfa-required", listener);
    await expect(request("/api/admin/users")).rejects.toThrow("Turn on two-step verification first.");
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("mfa-required", listener);
  });

  it("shows the API's message when there are too many sign-in attempts", async () => {
    vi.stubGlobal("fetch", fakeFetch(429, { detail: "Too many attempts. Please wait a minute and try again." }));
    await expect(request("/api/auth/login", { method: "POST", body: {} })).rejects.toThrow("Too many attempts");
  });
});


describe("session storage (Mohammed - E3)", () => {
  it("keeps the session in sessionStorage, not localStorage", () => {
    saveSession({ token: "t", user: { id: 1 } });
    expect(JSON.parse(sessionStorage.getItem("session")).token).toBe("t");
    expect(localStorage.getItem("session")).toBeNull();
    expect(getSession().user.id).toBe(1);
    clearSession();
    expect(getSession()).toBeNull();
  });

  it("reads the expiry time from the sign-in token", () => {
    const payload = btoa(JSON.stringify({ exp: 1_800_000_000 })).replace(/=+$/, "");
    expect(tokenExpiresAt(`header.${payload}.signature`)).toBe(1_800_000_000_000);
    expect(tokenExpiresAt("not-a-token")).toBeNull();
  });
});