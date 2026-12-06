import { useEffect, useMemo, useState } from "react";
import { getEvents, getCategories, joinEvent } from "../../services/EventService";
import Notice from "../Notice";
import FeaturedCarousel from "./FeaturedCarousel";
import EventTile from "./EventTile";
import { Icon, categoryIcon } from "./icons";
import { sortByDate } from "./format";
import "./home.css";

const EMPTY_FILTERS = { keyword: "", venue: "", date: "", categoryId: "" };

// The public landing page: the first page everyone sees when UniEvents opens.
// user = signed-in account or null; onSignIn(text) opens the sign-in page with a short note.
export default function HomePage({ user, onSignIn, onOpenMyEvents }) {
  const [allEvents, setAllEvents] = useState([]);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [status, setStatus] = useState("loading"); // loading | ready | offline
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getCategories().then((list) => setCategories(list ?? [])).catch(() => { });
    load(EMPTY_FILTERS, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(f, everything = false) {
    setStatus("loading");
    try {
      const list = sortByDate(
        (await getEvents({ keyword: f.keyword.trim(), categoryId: f.categoryId, date: f.date })) ?? []
      );
      setEvents(list);
      if (everything) setAllEvents(list);
      else setAllEvents((prev) => prev.map((e) => list.find((x) => x.id === e.id) ?? e));
      setStatus("ready");
    } catch (err) {
      setStatus("offline");
      setMessage({ type: "error", text: err.message });
    }
  }

  const venues = useMemo(() => [...new Set(allEvents.map((e) => e.venue))].sort(), [allEvents]);
  const shown = filters.venue ? events.filter((e) => e.venue === filters.venue) : events;
  const featured = allEvents.slice(0, 5);
  const seatsOpen = allEvents.reduce((sum, e) => sum + Math.max(0, e.seatsRemaining), 0);
  const filtering = Object.values(filters).some(Boolean);
  const canJoin = !user || user.role === "Student";

  function search(e) {
    e.preventDefault();
    setMessage(null);
    load(filters);
  }

  function pickCategory(categoryId) {
    const next = { ...filters, categoryId };
    setFilters(next);
    load(next);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    load(EMPTY_FILTERS, true);
  }

  async function handleJoin(event) {
    if (!user) {
      onSignIn(`Sign in with your AUCA student account to join "${event.title}".`, event);
      return;
    }
    try {
      await joinEvent(event.id);
      setMessage({ type: "ok", text: `You're in! "${event.title}" is now in My Events.` });
      load(filters);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="home">
      {/* ---------- Hero with search ---------- */}
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">Adventist University of Central Africa</p>
          <h1>What's happening on campus?</h1>
          <p className="lead">
            Lectures, worship, sports, club nights and career fairs at AUCA — find them in one place and
            save your seat in one click.
          </p>

          <form className="search-bar" onSubmit={search} role="search">
            <label className="field grow">
              <Icon name="search" />
              <input aria-label="Search events" placeholder="Search events, talks or clubs"
                value={filters.keyword} onChange={(e) => setFilters({ ...filters, keyword: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Where</span>
              <select aria-label="Venue" value={filters.venue}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}>
                <option value="">All campus venues</option>
                {venues.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">When</span>
              <input type="date" aria-label="Date" value={filters.date}
                onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
            </label>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>

          <div className="chips" role="group" aria-label="Categories">
            <button type="button" className={`chip ${filters.categoryId === "" ? "active" : ""}`}
              onClick={() => pickCategory("")}>
              <Icon name="all" size={16} />All events
            </button>
            {categories.map((c) => (
              <button type="button" key={c.id}
                className={`chip ${String(filters.categoryId) === String(c.id) ? "active" : ""}`}
                onClick={() => pickCategory(String(c.id))}>
                <Icon name={categoryIcon(c.name)} size={16} />{c.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap">
        <Notice message={message} />
        {message?.type === "ok" && user?.role === "Student" && (
          <button type="button" className="btn btn-ghost" onClick={onOpenMyEvents}>Open My Events</button>
        )}

        {/* ---------- Featured ticket ---------- */}
        {!filtering && <FeaturedCarousel events={featured} canJoin={canJoin} onJoin={handleJoin} />}

        {/* ---------- Numbers ---------- */}
        {status === "ready" && allEvents.length > 0 && (
          <section className="stats" aria-label="UniEvents in numbers">
            <div><strong>{allEvents.length}</strong><span>upcoming events</span></div>
            <div><strong>{categories.length || "—"}</strong><span>categories</span></div>
            <div><strong>{venues.length}</strong><span>campus venues</span></div>
            <div><strong>{seatsOpen}</strong><span>seats still open</span></div>
          </section>
        )}

        {/* ---------- Event grid ---------- */}
        <section id="upcoming" className="section">
          <div className="section-head">
            <div>
              <h2>{filtering ? "Search results" : "Happening soon"}</h2>
              <p className="muted">
                {filtering ? `${shown.length} event(s) match your search.` : "Approved events open to AUCA students."}
              </p>
            </div>
            {filtering && <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear search</button>}
          </div>

          {status === "loading" && (
            <div className="tiles" aria-busy="true">
              {[1, 2, 3].map((n) => <div key={n} className="tile skeleton" />)}
            </div>
          )}
          {status === "offline" && (
            <div className="empty">
              <h3>Events can't be loaded right now</h3>
              <p className="muted">Please try again in a moment.</p>
            </div>
          )}
          {status === "ready" && shown.length === 0 && (
            <div className="empty">
              <h3>No events found</h3>
              <p className="muted">
                {filtering ? "Try another category, date or venue." : "New events appear here as soon as they are approved."}
              </p>
            </div>
          )}
          {status === "ready" && shown.length > 0 && (
            <div className="tiles">
              {shown.map((ev) => <EventTile key={ev.id} event={ev} canJoin={canJoin} onJoin={handleJoin} />)}
            </div>
          )}
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="section">
          <h2>How it works</h2>
          <ol className="steps">
            <li><Icon name="search" size={22} /><strong>Find an event</strong><span>Browse by category, date or venue.</span></li>
            <li><Icon name="user" size={22} /><strong>Sign in</strong><span>Use your AUCA student account.</span></li>
            <li><Icon name="seat" size={22} /><strong>Save your seat</strong><span>One click — seats are limited.</span></li>
            <li><Icon name="check" size={22} /><strong>Check in</strong><span>The organiser marks you present at the door.</span></li>
          </ol>
        </section>

        {/* ---------- Organisers ---------- */}
        {!user && (
          <section className="organisers">
            <div>
              <h2>Organising a club or department event?</h2>
              <p>Submit it on UniEvents. Once the admin team approves it, every AUCA student can see it and join.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => onSignIn("Sign in as an organiser to create an event.")}>
              Sign in to create an event
            </button>
          </section>
        )}
      </div>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <p className="logo">Uni<span>Events</span></p>
            <p className="muted">Campus events for the Adventist University of Central Africa, Kigali, Rwanda.</p>
          </div>
          <div>
            <p className="footer-title">Explore</p>
            <a href="#upcoming">Upcoming events</a>
            <a href="#how">How it works</a>
          </div>
          <div>
            <p className="footer-title">Project</p>
            <p className="muted">Dot Net Framework group project · AUCA</p>
            <p className="muted">ASP.NET Core Web API · React</p>
          </div>
        </div>
        <p className="wrap copyright">© {new Date().getFullYear()} UniEvents · AUCA</p>
      </footer>
    </div>
  );
}
