import { useEffect, useState } from "react";
import { getEventPage, getCategories } from "../services/EventService";
import useMyStatuses from "../hooks/useMyStatuses";
import EventCard from "./EventCard";
import StudentEventAction from "./StudentEventAction";
import Pager from "./Pager";
import Notice from "./Notice";

const PAGE_SIZE = 12;

// Approved upcoming events with search, filters and pages (Uwera, F1).
// Students see their status on every card and one button for the next step (Mihigo, C2-C4).
export default function EventFeed({ role }) {
  const isStudent = role === "Student";
  const [result, setResult] = useState(null); // { items, total, page, pageSize, totalPages }
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ keyword: "", categoryId: "", date: "" });
  const [message, setMessage] = useState(null);
  const { statusOf, reload: reloadStatuses, error: statusesError } = useMyStatuses(isStudent);

  useEffect(() => {
    if (statusesError) setMessage({ type: "error", text: statusesError });
  }, [statusesError]);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    loadPage(1, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadPage(page, f = filters) {
    try {
      setResult(await getEventPage(f, page, PAGE_SIZE));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    setMessage(null);
    loadPage(1);
  }

  function changePage(page) {
    loadPage(page);
    window.scrollTo(0, 0);
  }

  function afterAction(outcome) {
    setMessage(outcome);
    loadPage(result?.page ?? 1);
    reloadStatuses();
  }

  const events = result?.items ?? [];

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
      {result && events.length === 0 && <p className="muted">No upcoming events found.</p>}
      <div className="grid">
        {events.map((ev) => (
          <EventCard key={ev.id} event={ev}>
            {isStudent && <StudentEventAction event={ev} registration={statusOf(ev.id)} onDone={afterAction} />}
          </EventCard>
        ))}
      </div>
      <Pager result={result} onPage={changePage} label="Event pages" />
    </div>
  );
}