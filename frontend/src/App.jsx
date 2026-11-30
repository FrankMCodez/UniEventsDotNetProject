import { useEffect, useState } from "react";
import { getSession, clearSession } from "./services/api";
import Login from "./components/Login";
import EventFeed from "./components/EventFeed";
import MyEvents from "./components/MyEvents";
import OrganizerEvents from "./components/OrganizerEvents";
import EventForm from "./components/EventForm";
import AdminPanel from "./components/AdminPanel";

// Menu per role: [page key, label]
const MENU = {
  Student: [["events", "Events"], ["my", "My Events"]],
  Organizer: [["events", "Browse Events"], ["organized", "My Events"], ["create", "Create Event"]],
  Admin: [["admin", "Admin"]],
};

export default function App() {
  const [session, setSession] = useState(getSession());
  const [page, setPage] = useState(null);
  const [flash, setFlash] = useState(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const handler = () => {
      setSession(null);
      setExpired(true);
    };
    window.addEventListener("session-expired", handler);
    return () => window.removeEventListener("session-expired", handler);
  }, []);

  function handleLogin(newSession) {
    setSession(newSession);
    setPage(null);
    setExpired(false);
  }

  function logout() {
    clearSession();
    setSession(null);
    setPage(null);
  }

  if (!session) {
    const notice = expired ? { type: "error", text: "Your session ended. Please sign in again." } : null;
    return (
      <div className="app">
        <h1 className="brand">UniEvents</h1>
        <Login onLogin={handleLogin} notice={notice} />
      </div>
    );
  }

  const user = session.user;
  const menu = MENU[user.role] ?? MENU.Student;
  const current = page ?? menu[0][0];

  return (
    <div className="app">
      <header>
        <h1 className="brand">UniEvents</h1>
        <div>
          <span className="muted">
            {user.fullName} ({user.role})
          </span>{" "}
          <button className="secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>
      <nav className="tabs">
        {menu.map(([key, label]) => (
          <button key={key} className={current === key ? "active" : ""} onClick={() => { setFlash(null); setPage(key); }}>
            {label}
          </button>
        ))}
      </nav>
      <main>
        {current === "events" && <EventFeed role={user.role} />}
        {current === "my" && <MyEvents />}
        {current === "organized" && <OrganizerEvents key={flash} initialMessage={flash} />}
        {current === "create" && (
          <EventForm
            onDone={(text) => {
              setFlash(text);
              setPage("organized");
            }}
          />
        )}
        {current === "admin" && <AdminPanel />}
      </main>
    </div>
  );
}
