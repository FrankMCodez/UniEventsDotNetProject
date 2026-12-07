import Avatar from "../ui/Avatar";
import "./board.css";

// Frank - building blocks shared by the three dashboards (admin, organizer, student).
// Every chart also has a text description (aria-label), so screen readers get the numbers too.

export function DashboardShell({ title, subtitle, actions, sections, current, onNavigate, children }) {
  return (
    <div className="board">
      <aside className="board-side" aria-label="Dashboard shortcuts">
        <p className="board-brand">UNIEVENTS<span>.</span></p>
        {sections.map(([heading, links]) => (
          <nav key={heading} aria-label={heading}>
            <p className="board-side-title">{heading}</p>
            <ul>
              {links.map(([key, label]) => (
                <li key={key + label}>
                  <button type="button" className={current === key ? "active" : ""}
                    aria-current={current === key ? "page" : undefined} onClick={() => onNavigate?.(key)}>
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </aside>
      <div className="board-main">
        <header className="board-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="board-actions">{actions}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

export function Card({ title, subtitle, className = "", action, children }) {
  return (
    <section className={`board-card ${className}`}>
      {(title || action) && (
        <div className="board-card-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

// tone: up (green arrow), warn (amber), muted
export function Kpi({ label, value, note, tone = "muted" }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      {note && (
        <span className={`kpi-note kpi-${tone}`}>
          {tone === "up" && <span aria-hidden="true">▲ </span>}
          {note}
        </span>
      )}
    </div>
  );
}

// A 270-degree ring, like a speedometer. value / total, with a big number in the middle.
export function Gauge({ value, total, label, caption }) {
  const pct = total > 0 ? Math.min(100, Math.round((100 * value) / total)) : 0;
  const arc = "M 43.4 156.6 A 80 80 0 1 1 156.6 156.6";
  return (
    <figure className="gauge" role="img" aria-label={`${label}: ${value} of ${total} (${pct}%)`}>
      <svg viewBox="0 0 200 175" aria-hidden="true">
        <path d={arc} className="gauge-track" pathLength="100" />
        {pct > 0 && <path d={arc} className="gauge-fill" pathLength="100" strokeDasharray={`${pct} 100`} />}
      </svg>
      <figcaption>
        <strong>{value.toLocaleString()}</strong>
        <span>{caption ?? `of ${total.toLocaleString()} · ${pct}%`}</span>
      </figcaption>
    </figure>
  );
}

// Vertical bars on a faint track. items = [{ label, value }]
export function Bars({ items, label, unit = "" }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bars" role="img"
      aria-label={`${label}: ${items.map((i) => `${i.label} ${i.value}${unit}`).join(", ")}`}>
      {items.map((i) => (
        <div className="bars-col" key={i.label} title={`${i.label}: ${i.value}${unit}`}>
          <span className="bars-num">{i.value}</span>
          <span className="bars-track"><span className="bars-fill" style={{ height: `${(i.value / max) * 100}%` }} /></span>
          <span className="bars-label">{i.label}</span>
        </div>
      ))}
    </div>
  );
}

// Top three, with gold, silver and bronze rings. items = [{ name, value }]
export function Podium({ items, unit }) {
  const rings = ["gold", "silver", "bronze"];
  return (
    <ol className="podium">
      {items.slice(0, 3).map((item, index) => (
        <li key={item.name}>
          <span className="podium-avatar">
            <Avatar name={item.name} size={78} ring={rings[index]} />
            <span className={`podium-rank rank-${rings[index]}`} aria-label={`Rank ${index + 1}`}>{index + 1}</span>
          </span>
          <span className="podium-name">{item.name}</span>
          <strong className="podium-value">{item.value.toLocaleString()}</strong>
          {unit && <span className="sr-only"> {unit}</span>}
        </li>
      ))}
    </ol>
  );
}

export function Meter({ value, total, tone }) {
  const pct = total > 0 ? Math.min(100, (100 * value) / total) : 0;
  return (
    <span className={`meter meter-${tone ?? (pct >= 100 ? "full" : "ok")}`} role="img"
      aria-label={`${Math.round(pct)}% full`}>
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Empty({ children }) {
  return <p className="board-empty">{children}</p>;
}

export function Loading({ title }) {
  return (
    <div className="board board-loading" aria-busy="true">
      <div className="board-main">
        <h2>{title}</h2>
        <div className="kpi-row">{[1, 2, 3, 4].map((n) => <div key={n} className="kpi skeleton" />)}</div>
        <div className="board-grid"><div className="board-card skeleton tall" /><div className="board-card skeleton tall" /></div>
      </div>
    </div>
  );
}

// "2h ago", "3 days ago", "Yesterday"
export function timeAgo(when, now = Date.now()) {
  if (!when) return "";
  const minutes = Math.round((now - new Date(when).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export function clock(when) {
  return new Date(when).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// "2026-12-11" -> "Fri 11 Dec"
export function shortDate(isoDay) {
  if (!isoDay) return "";
  const [y, m, d] = isoDay.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function daysFromToday(isoDay, now = new Date()) {
  const [y, m, d] = isoDay.slice(0, 10).split("-").map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}
