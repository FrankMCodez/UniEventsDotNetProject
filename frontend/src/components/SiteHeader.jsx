import "./SiteHeader.css";
import ThemeToggle from "./ui/ThemeToggle";
import AccountMenu from "./AccountMenu";

// Top bar shown on every page. items = [[key, label], ...]
export default function SiteHeader({ user, items, current, onNavigate, onSignIn, onLogout }) {
  return (
    <header className="site-header">
      {/* G1 (Frank): keyboard users can jump straight past the menu */}
      <a className="skip-link" href="#main">Skip to main content</a>
      <div className="site-header-inner">
        <button type="button" className="logo-button" onClick={() => onNavigate("home")} aria-label="UniEvents AUCA - home">
          <span className="logo-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span className="logo">Uni<span>Events</span></span>
          <span className="logo-tag">AUCA</span>
        </button>
        <nav className="site-nav" aria-label="Main">
          {items.map(([key, label]) => (
            <button type="button" key={key} className={current === key ? "active" : ""}
              aria-current={current === key ? "page" : undefined} onClick={() => onNavigate(key)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="site-user">
          <ThemeToggle />
          {/* Frank: signed in -> avatar with the account menu (also has the switch and Sign out) */}
          {user ? (
            <AccountMenu user={user} onNavigate={onNavigate} onLogout={onLogout} />
          ) : (
            <button type="button" className="btn-pill" onClick={onSignIn}>Sign in</button>
          )}
        </div>
      </div>
    </header>
  );
}
