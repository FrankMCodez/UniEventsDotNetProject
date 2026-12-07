import { useEffect, useId, useRef, useState } from "react";
import Avatar from "./ui/Avatar";
import ThemeToggle from "./ui/ThemeToggle";
import "./AccountMenu.css";

// Frank - account menu in the top bar: avatar button -> name, e-mail and role, quick links,
// the dark/light switch and Sign out. Click outside or press Escape to close it.
const LINKS = {
  Student: [["dashboard", "My dashboard"], ["my", "My events"], ["organizer", "Become an organizer"], ["security", "Security & MFA"]],
  Organizer: [["dashboard", "Organizer workspace"], ["organized", "My events"], ["create", "Create event"], ["security", "Security & MFA"]],
  Admin: [["dashboard", "Admin overview"], ["admin", "Manage"], ["activity", "Activity log"], ["security", "Security & MFA"]],
};

export default function AccountMenu({ user, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (key) => {
    setOpen(false);
    onNavigate(key);
  };

  return (
    <div className="account" ref={wrapRef}>
      <button type="button" ref={buttonRef} className="account-button" aria-expanded={open} aria-controls={panelId}
        aria-label={`Account menu for ${user.fullName}`} onClick={() => setOpen((v) => !v)}>
        <Avatar name={user.fullName} size={36} />
        <span className="account-button-name">{user.fullName.split(" ")[0]}</span>
        <svg className="account-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>

      <div id={panelId} className="account-panel" hidden={!open}>
        <div className="account-head">
          <Avatar name={user.fullName} size={48} />
          <div>
            <strong>{user.fullName}</strong>
            {user.email && <span>{user.email}</span>}
            <span className={`role-chip role-${user.role.toLowerCase()}`}>{user.role}</span>
          </div>
        </div>
        <ul className="account-links">
          {(LINKS[user.role] ?? LINKS.Student).map(([key, label]) => (
            <li key={key}><button type="button" onClick={() => go(key)}>{label}</button></li>
          ))}
        </ul>
        <div className="account-theme">
          <ThemeToggle label />
        </div>
        <button type="button" className="account-signout" onClick={() => { setOpen(false); onLogout(); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sign out
        </button>
      </div>
    </div>
  );
}
