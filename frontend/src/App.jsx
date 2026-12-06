import { useEffect, useRef, useState } from "react";
import { getSession, clearSession, saveSession, tokenExpiresAt } from "./services/api";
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
import BecomeOrganizer from "./components/BecomeOrganizer";
import IdleWarning from "./components/IdleWarning";
import useIdleTimeout from "./hooks/useIdleTimeout";
import Dialog from "./components/ui/Dialog";
import Notice from "./components/Notice";
import { joinEvent } from "./services/EventService";

// Extra menu items per role (Home is always first). [page key, label]
const MENU = {
  Student: [["dashboard", "Dashboard"], ["events", "Events"], ["my", "My Events"], ["organizer", "Become an organizer"], ["security", "Security"]],
  Organizer: [["dashboard", "Dashboard"], ["events", "Browse Events"], ["organized", "My Events"], ["create", "Create Event"], ["security", "Security"]],
  Admin: [["dashboard", "Dashboard"], ["admin", "Admin"], ["activity", "Activity log"], ["security", "Security"]],
};

const GUEST_MENU = [["events", "Events"]]; // B2 (Mohammed): visitors can browse events

export default function App() {
  const [session, setSession] = useState(getSession());
  const [view, setView] = useState("home"); // the home page always opens first
  const [flash, setFlash] = useState(null);
  const [loginNotice, setLoginNotice] = useState(null);
  const [authDialog, setAuthDialog] = useState(null); // B2: { notice, event } while a visitor signs in to join
  const [notice, setNotice] = useState(null);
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
    setNotice(null);
    setView(key);
    window.scrollTo(0, 0);
  }

  // B2 (Mohammed): a visitor who clicks Join signs in inside a dialog and stays on the same page.
  // The header's "Sign in" button (no event) still opens the sign-in page.
  function openSignIn(text, event) {
    const note = typeof text === "string" ? { type: "ok", text } : null;
    if (event) {
      setAuthDialog({ notice: note, event });
      return;
    }
    setLoginNotice(note);
    navigate("login");
  }

  // E3 (Mohammed): sign out and explain why.
  function expire(text) {
    clearSession();
    setSession(null);
    setMfaRequired(false);
    setLoginNotice({ type: "error", text });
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
  // B2 (Mohammed): signed in from the dialog -> do the join the visitor asked for, stay on this page.
  async function handleDialogLogin(newSession) {
    const event = authDialog?.event;
    setAuthDialog(null);
    if (newSession.user.role !== "Student") {
      handleLogin(newSession); // staff set up MFA or go home; they cannot join events
      setNotice({ type: "ok", text: "You are signed in. Only student accounts can join events." });
      return;
    }
    let outcome = null;
    if (event) {
      try {
        const result = await joinEvent(event.id);
        outcome = { type: "ok", text: result?.message ?? `Done: "${event.title}".` };
      } catch (err) {
        outcome = { type: "error", text: err.message };
      }
    }
    setSession(newSession); // after the join, so the page loads fresh seat counts and statuses
    setLoginNotice(null);
    setNotice(outcome);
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
  const items = [["home", "Home"], ...(user ? MENU[user.role] ?? MENU.Student : GUEST_MENU)];
  // Visitors can see Home, Events and the sign-in page.
  const current = !user && !["login", "events"].includes(view) ? "home" : view;

  // E3 (Mohammed): sign out after 15 minutes without activity (warning after 13).
  const idle = useIdleTimeout({
    enabled: Boolean(user),
    onTimeout: () => expire("You were signed out after 15 minutes without activity."),
  });

  // E3 (Mohammed): sign out when the 1-hour token runs out.
  useEffect(() => {
    const expiresAt = session?.token ? tokenExpiresAt(session.token) : null;
    if (!expiresAt) return undefined;
    const timer = setTimeout(
      () => expire("Your session ended after 1 hour. Please sign in again."),
      Math.max(0, expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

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
        <Notice message={notice} />
        {current === "home" ? (
          <HomePage key={user?.id ?? "guest"} user={user} onSignIn={openSignIn} onOpenMyEvents={() => navigate("my")} />
        ) : (
          <div className="app">
            {current === "login" && <Login key={loginNotice?.text ?? "login"} onLogin={handleLogin} notice={loginNotice} />}
            {current === "events" && <EventFeed key={user?.id ?? "guest"} role={user?.role} onSignIn={openSignIn} />}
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
            {current === "organizer" && <BecomeOrganizer />}
            {current === "security" && (
              <MfaSetup required={mfaRequired} onEnabled={handleMfaEnabled} onDone={() => navigate("home")} />
            )}
          </div>
        )}
      </main>
      <Dialog open={Boolean(authDialog)} title="Sign in to join" onClose={() => setAuthDialog(null)}>
        {authDialog && <Login key="join-dialog" onLogin={handleDialogLogin} notice={authDialog.notice} />}
      </Dialog>
      <IdleWarning open={idle.warning} secondsLeft={idle.secondsLeft} onStay={idle.stayActive} onSignOut={logout} />
    </>
  );
}
