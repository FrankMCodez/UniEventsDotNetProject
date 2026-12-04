import { useEffect, useState } from "react";
import { getEvents, getCategories, joinEvent } from "../services/EventService";
import EventCard from "./EventCard";
import Notice from "./Notice";
import ActionButton from "./ui/ActionButton";

// Approved upcoming events with search and filters. Students also get a Join button.
export default function EventFeed({ role }) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ keyword: "", categoryId: "", date: "" });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    loadEvents(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadEvents(f) {
    try {
      setEvents(await getEvents(f));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    setMessage(null);
    loadEvents(filters);
  }

  async function handleJoin(id) {
    try {
      const result = await joinEvent(id);
      setMessage({ type: "ok", text: result?.message ?? "You joined the event. It is now in My Events." });
      loadEvents(filters);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div>
      <h2>Upcoming events</h2>
      <form className="row" onSubmit={handleSearch}>
        <input
          placeholder="Search title or description"
          value={filters.keyword}
          onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
        />
        <select
          value={filters.categoryId}
          onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters({ ...filters, date: e.target.value })}
        />
        <button type="submit">Search</button>
      </form>
      <Notice message={message} />
      {events.length === 0 && <p className="muted">No upcoming events found.</p>}
      <div className="grid">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev}>
            {role === "Student" && (
              <ActionButton
                onClick={() => handleJoin(ev.id)}
                disabled={ev.seatsRemaining <= 0}
                workingLabel="Joining..."
              >
                {ev.seatsRemaining <= 0 ? "Full" : "Join"}
              </ActionButton>
            )}
          </EventCard>
        ))}
      </div>
    </div>
  );
}
