import { useEffect, useRef, useState } from "react";
import { getSession, clearSession, saveSession } from "./services/api";
import SiteHeader from "./components/SiteHeader";
import HomePage from "./components/home/HomePage";
import Login from "./components/Login";
import EventFeed from "./components/EventFeed";
import MyEvents from "./components/MyEvents";
import OrganizerEvents from "./components/OrganizerEvents";
import EventForm from "./components/EventForm";
import AdminPanel from "./components/AdminPanel";
import StudentDashboard from "./components/dashboard/StudentDashboard";
import OrganizerDashboard from "./components/dashboard/OrganizerDashboard";
import AdminDashboard from "./components/dashboard/AdminDashboard";
import ActivityLogPage from "./components/dashboard/ActivityLogPage";
import MfaSetup from "./components/MfaSetup";

// Extra menu items per role (Home is always first). [page key, label]
const MENU = {
  Student: [["dashboard", "Dashboard"], ["events", "Events"], ["my", "My Events"], ["security", "Security"]],
  Organizer: [["dashboard", "Dashboard"], ["events", "Browse Events"], ["organized", "My Events"], ["create", "Create Event"], ["security", "Security"]],
  Admin: [["dashboard", "Dashboard"], ["admin", "Admin"], ["activity", "Activity log"], ["security", "Security"]],
};

export default function App() {
  const [session, setSession] = useState(getSession());
  const [view, setView] = useState("home"); // the home page always opens first
  const [flash, setFlash] = useState(null);
  const [loginNotice, setLoginNotice] = useState(null);
  const mainRef = useRef(null); // G1 (Frank)
  const firstRender = useRef(true);
  const [mfaRequired, setMfaRequired] = useState(Boolean(getSession()?.mustEnrollMfa)); // Mohammed (E4)

  useEffect(() => {
    const handler = () => {
      setSession(null);
      setLoginNotice({ type: "error", text: "Your session ended. Please sign in again." });
      setView("login");
    };
    // Mohammed (E4): the API said "set up MFA first"
    const mfaHandler = () => {
      setMfaRequired(true);
      setView("security");
    };
    window.addEventListener("session-expired", handler);
    window.addEventListener("mfa-required", mfaHandler);
    return () => {
      window.removeEventListener("session-expired", handler);
      window.removeEventListener("mfa-required", mfaHandler);
    };
  }, []);

  function navigate(key) {
    setFlash(null);
    setView(key);
    window.scrollTo(0, 0);
  }

  function openSignIn(text) {
    setLoginNotice(typeof text === "string" ? { type: "ok", text } : null);
    navigate("login");
  }

  function handleLogin(newSession) {
    setSession(newSession);
    setLoginNotice(null);
    setMfaRequired(Boolean(newSession.mustEnrollMfa));
    navigate(newSession.mustEnrollMfa ? "security" : "home"); // Mohammed (E4): staff set up MFA first
  }

  // Mohammed (E4): MFA is now on, so staff can use their pages.
  function handleMfaEnabled() {
    setMfaRequired(false);
    const updated = { ...session, mustEnrollMfa: false };
    saveSession(updated);
    setSession(updated);
  }

  function logout() {
    clearSession();
    setSession(null);
    setMfaRequired(false);
    navigate("home");
  }

  function logout() {
    clearSession();
    setSession(null);
    navigate("home");
  }

  const user = session?.user ?? null;
  const items = [["home", "Home"], ...(user ? MENU[user.role] ?? MENU.Student : [])];
  // Signed-out visitors can only see Home and Sign in.
  const current = !user && view !== "login" ? "home" : view;

  // G1 (Frank): after changing page, move keyboard and screen-reader focus to the new content.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [current]);

  return (
    <>
      <SiteHeader user={user} items={items} current={current} onNavigate={navigate}
        onSignIn={() => openSignIn()} onLogout={logout} />

      <main id="main" ref={mainRef} tabIndex={-1}>
        {current === "home" ? (
          <HomePage key={user?.id ?? "guest"} user={user} onSignIn={openSignIn} onOpenMyEvents={() => navigate("my")} />
        ) : (
          <div className="app">
            {current === "login" && <Login key={loginNotice?.text ?? "login"} onLogin={handleLogin} notice={loginNotice} />}
            {current === "events" && <EventFeed role={user.role} />}
            {current === "my" && <MyEvents />}
            {current === "organized" && <OrganizerEvents key={flash} initialMessage={flash} />}
            {current === "create" && (
              <EventForm
                onDone={(text) => {
                  setFlash(text);
                  setView("organized");
                }}
              />
            )}
            {current === "admin" && <AdminPanel />}
            {current === "dashboard" && user.role === "Student" && <StudentDashboard onOpenMyEvents={() => navigate("my")} />}
            {current === "dashboard" && user.role === "Organizer" && <OrganizerDashboard />}
            {current === "dashboard" && user.role === "Admin" && <AdminDashboard onOpenActivity={() => navigate("activity")} />}
            {current === "activity" && <ActivityLogPage />}
            {current === "security" && (
              <MfaSetup required={mfaRequired} onEnabled={handleMfaEnabled} onDone={() => navigate("home")} />
            )}
          </div>
        )}
      </main>
    </>
  );
}
