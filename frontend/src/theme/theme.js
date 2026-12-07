import { useSyncExternalStore } from "react";

// G2 - dark and light mode (Frank).
// One shared store: every switch on the page (top bar, account menu) shows the same theme at once,
// other open tabs follow, and until the user chooses, the computer's own setting is followed live.
const STORAGE_KEY = "unievents-theme";
const listeners = new Set();

function readSaved() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null; // storage blocked
  }
}

function systemTheme() {
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function getInitialTheme() {
  return readSaved() ?? systemTheme();
}

export function applyTheme(theme) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  // A short colour fade so the switch feels smooth; removed again so normal hovers stay instant.
  root.classList.add("theme-fading");
  root.dataset.theme = theme;
  window.clearTimeout(applyTheme.timer);
  applyTheme.timer = window.setTimeout(() => root.classList.remove("theme-fading"), 260);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b1533" : "#ffffff");
  listeners.forEach((notify) => notify());
}

export function setTheme(theme) {
  applyTheme(theme); // the page changes in the same click, before React re-renders
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function toggleTheme() {
  setTheme(currentTheme() === "dark" ? "light" : "dark");
}

function currentTheme() {
  return document.documentElement.dataset.theme || getInitialTheme();
}

function subscribe(notify) {
  listeners.add(notify);
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) applyTheme(e.newValue);
  };
  const media = window.matchMedia?.("(prefers-color-scheme: light)");
  const onSystem = () => {
    if (!readSaved()) applyTheme(systemTheme());
  };
  window.addEventListener("storage", onStorage);
  media?.addEventListener?.("change", onSystem);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
    media?.removeEventListener?.("change", onSystem);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "dark");
  return [theme, toggleTheme];
}
