import { useTheme } from "../../theme/theme";
import "./ui.css";

// G2 - the dark/light switch. A real switch (role="switch"): the thumb slides at once on click,
// Space/Enter work, and every switch on the page stays in step.
// compact: icon-only (used in the top bar on phones); label: text beside it (used in the account menu).
export default function ThemeToggle({ label = false }) {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  const next = dark ? "light" : "dark";
  return (
    <button type="button" role="switch" aria-checked={dark} className={`theme-switch ${dark ? "is-dark" : "is-light"}`}
      onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <span className="theme-switch-track" aria-hidden="true">
        <span className="theme-switch-thumb">
          {dark ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round"><circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          )}
        </span>
      </span>
      {label && <span className="theme-switch-text">{dark ? "Dark mode" : "Light mode"}</span>}
    </button>
  );
}
