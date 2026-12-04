import { useEffect, useState } from "react";
import { getEvents, getCategories } from "../services/EventService";
import useMyStatuses from "../hooks/useMyStatuses";
import EventCard from "./EventCard";
import StudentEventAction from "./StudentEventAction";
import Notice from "./Notice";

// Approved upcoming events with search and filters.
// Students see their registration status and one action per card via useMyStatuses + StudentEventAction (Mihigo, C2-C4).
export default function EventFeed({ role }) {
  const isStudent = role === "Student";
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ keyword: "", categoryId: "", date: "" });
  const [message, setMessage] = useState(null);
  const { statusOf, reload: reloadStatuses } = useMyStatuses(isStudent);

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

  function afterAction(result) {
    setMessage(result);
    loadEvents(filters);
    reloadStatuses();
  }

  return (
    <div>
      <h2>Upcoming events</h2>
      <form className="row" onSubmit={handleSearch} role="search">
        <input
          aria-label="Search title or description"
          placeholder="Search title or description"
          value={filters.keyword}
          onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
        />
        <select
          aria-label="Category"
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
          aria-label="Date"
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
            {isStudent && (
              <StudentEventAction
                event={ev}
                registration={statusOf(ev.id)}
                onDone={afterAction}
              />
            )}
          </EventCard>
        ))}
      </div>
    </div>
  );
}
