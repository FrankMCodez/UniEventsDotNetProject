import "./SiteHeader.css";

// Top bar shown on every page. items = [[key, label], ...]
export default function SiteHeader({ user, items, current, onNavigate, onSignIn, onLogout }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button type="button" className="logo-button" onClick={() => onNavigate("home")} aria-label="UniEvents home">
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
          {user ? (
            <>
              <span className="who">{user.fullName}<small>{user.role}</small></span>
              <button type="button" className="btn-pill outline" onClick={onLogout}>Sign out</button>
            </>
          ) : (
            <button type="button" className="btn-pill" onClick={onSignIn}>Sign in</button>
          )}
        </div>
      </div>
    </header>
  );
}
