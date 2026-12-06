import { useEffect, useState } from "react";
import {
  getPendingEvents,
  approveEvent,
  rejectEvent,
  getUsers,
  updateUser,
  addCategory,
  renameCategory,
  deleteCategory,
  getReport,
} from "../services/AdminService";
import { getCategories } from "../services/EventService";
import EventCard from "./EventCard";
import Notice from "./Notice";
import StatusBadge from "./ui/StatusBadge";
import ActionButton from "./ui/ActionButton";
import useConfirm from "./ui/useConfirm";
import usePrompt from "./ui/usePrompt";
import OrganizerRequestsPanel from "./OrganizerRequestsPanel";

function PendingEvents() {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState(null);
  const [promptDialog, prompt] = usePrompt();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setItems(await getPendingEvents());
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handle(action, success) {
    try {
      await action();
      setMessage({ type: "ok", text: success });
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  // G7 (Frank): an accessible dialog instead of the browser's prompt()
  async function handleReject(event) {
    const reason = await prompt({
      title: `Reject "${event.title}"?`,
      label: "Reason for the organizer",
      hint: "The organizer sees this reason and can fix the event.",
      confirmLabel: "Reject event",
      tone: "danger",
    });
    if (reason) handle(() => rejectEvent(event.id, reason), "Event rejected.");
  }

  return (
    <div>
      <Notice message={message} />
      {items.length === 0 && <p className="muted">No events are waiting for approval.</p>}
      <div className="grid">
        {items.map(({ event }) => (
          <EventCard key={event.id} event={event}>
            <ActionButton
              onClick={() => handle(() => approveEvent(event.id), "Event approved.")}
              workingLabel="Approving..."
            >
              Approve
            </ActionButton>
            <ActionButton variant="danger" onClick={() => handleReject(event)} workingLabel="Rejecting...">
              Reject
            </ActionButton>
          </EventCard>
        ))}
      </div>
      {promptDialog}
    </div>
  );
}

function UserRow({ user, onSaved, onError }) {
  const [role, setRole] = useState(user.role);
  const [isActive, setIsActive] = useState(user.isActive);

  async function save() {
    try {
      await updateUser(user.id, role, isActive);
      onSaved(`${user.fullName} updated.`);
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <tr>
      <td>{user.fullName}</td>
      <td>{user.email}</td>
      <td>
        <select aria-label={`Role of ${user.fullName}`} value={role} onChange={(e) => setRole(e.target.value)}>
          <option>Student</option>
          <option>Organizer</option>
          <option>Admin</option>
        </select>
      </td>
      <td>
        <input type="checkbox" aria-label={`${user.fullName} is active`} checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)} />
      </td>
      <td>
        <ActionButton onClick={save} workingLabel="Saving..." aria-label={`Save ${user.fullName}`}>
          Save
        </ActionButton>
      </td>
    </tr>
  );
}

function Users() {
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setUsers(await getUsers());
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div>
      <Notice message={message} />
      <table>
        <caption className="sr-only">Users</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Role</th>
            <th scope="col">Active</th>
            <th scope="col"><span className="sr-only">Save</span></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              onSaved={(text) => {
                setMessage({ type: "ok", text });
                load();
              }}
              onError={(text) => setMessage({ type: "error", text })}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Categories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState(null);
  const [promptDialog, prompt] = usePrompt();
  const [confirmDialog, confirm] = useConfirm();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setCategories(await getCategories());
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function run(action, success) {
    try {
      await action();
      setMessage({ type: "ok", text: success });
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    await run(() => addCategory(name), "Category added.");
    setName("");
  }

  // G7 (Frank): accessible dialogs instead of prompt() and an unconfirmed delete
  async function handleRename(c) {
    const newName = await prompt({ title: "Rename category", label: "New name", initialValue: c.name, maxLength: 80 });
    if (newName && newName !== c.name) run(() => renameCategory(c.id, newName), "Category renamed.");
  }

  async function handleDelete(c) {
    const ok = await confirm({
      title: `Delete "${c.name}"?`,
      message: "Categories that are used by events cannot be deleted.",
      confirmLabel: "Delete category",
      tone: "danger",
    });
    if (ok) run(() => deleteCategory(c.id), "Category deleted.");
  }

  return (
    <div>
      <Notice message={message} />
      <form className="row" onSubmit={handleAdd}>
        <input aria-label="New category name" placeholder="New category name" value={name}
          onChange={(e) => setName(e.target.value)} required maxLength={80} />
        <button type="submit">Add</button>
      </form>
      <table>
        <caption className="sr-only">Categories</caption>
        <tbody>
          {categories.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td className="actions">
                <button className="secondary" onClick={() => handleRename(c)} aria-label={`Rename ${c.name}`}>
                  Rename
                </button>
                <ActionButton
                  variant="danger"
                  onClick={() => handleDelete(c)}
                  workingLabel="Deleting..."
                  aria-label={`Delete ${c.name}`}
                >
                  Delete
                </ActionButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {promptDialog}
      {confirmDialog}
    </div>
  );
}

function Report() {
  const [report, setReport] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    getReport()
      .then(setReport)
      .catch((err) => setMessage({ type: "error", text: err.message }));
  }, []);

  if (!report) return <Notice message={message} />;
  return (
    <div>
      <p>
        <strong>{report.totalEvents}</strong> events · <strong>{report.totalRegistrations}</strong> registrations ·{" "}
        <strong>{report.totalAttended}</strong> attended
      </p>
      <table>
        <caption className="sr-only">Attendance per event</caption>
        <thead>
          <tr>
            <th scope="col">Event</th>
            <th scope="col">Status</th>
            <th scope="col">Registered</th>
            <th scope="col">Attended</th>
            <th scope="col">Attendance rate</th>
          </tr>
        </thead>
        <tbody>
          {report.events.map((e) => (
            <tr key={e.eventId}>
              <td>{e.title}</td>
              <td><StatusBadge status={e.status} kind="event" /></td>
              <td>{e.registrations}</td>
              <td>{e.attended}</td>
              <td>{e.attendanceRatePercent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const TABS = [
  ["pending", "Pending events", PendingEvents],
  ["users", "Users", Users],
  ["organizers", "Organizer requests", OrganizerRequestsPanel], // B3 (Mohammed)
  ["categories", "Categories", Categories],
  ["report", "Report", Report],
];

export default function AdminPanel() {
  const [tab, setTab] = useState("pending");
  const Current = TABS.find((t) => t[0] === tab)[2];
  return (
    <div>
      <h2>Admin</h2>
      <div className="tabs sub" role="group" aria-label="Admin sections">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <Current key={tab} />
    </div>
  );
}
