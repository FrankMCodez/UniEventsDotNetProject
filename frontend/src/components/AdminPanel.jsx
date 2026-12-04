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

function PendingEvents() {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState(null);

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

  function handleReject(id) {
    const reason = window.prompt("Reason for rejecting this event:");
    if (reason && reason.trim()) return handle(() => rejectEvent(id, reason), "Event rejected.");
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
            <ActionButton variant="danger" onClick={() => handleReject(event.id)} workingLabel="Rejecting...">
              Reject
            </ActionButton>
          </EventCard>
        ))}
      </div>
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
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option>Student</option>
          <option>Organizer</option>
          <option>Admin</option>
        </select>
      </td>
      <td>
        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
      </td>
      <td>
        <ActionButton onClick={save} workingLabel="Saving...">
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
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Active</th>
            <th />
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

  function handleRename(c) {
    const newName = window.prompt("New name:", c.name);
    if (newName && newName.trim()) run(() => renameCategory(c.id, newName), "Category renamed.");
  }

  return (
    <div>
      <Notice message={message} />
      <form className="row" onSubmit={handleAdd}>
        <input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        <button type="submit">Add</button>
      </form>
      <table>
        <tbody>
          {categories.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td className="actions">
                <button className="secondary" onClick={() => handleRename(c)}>
                  Rename
                </button>
                <ActionButton
                  variant="danger"
                  onClick={() => run(() => deleteCategory(c.id), "Category deleted.")}
                  workingLabel="Deleting..."
                >
                  Delete
                </ActionButton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
        <thead>
          <tr>
            <th>Event</th>
            <th>Status</th>
            <th>Registered</th>
            <th>Attended</th>
            <th>Attendance rate</th>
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
  ["categories", "Categories", Categories],
  ["report", "Report", Report],
];

export default function AdminPanel() {
  const [tab, setTab] = useState("pending");
  const Current = TABS.find((t) => t[0] === tab)[2];
  return (
    <div>
      <h2>Admin</h2>
      <div className="tabs sub">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <Current key={tab} />
    </div>
  );
}
