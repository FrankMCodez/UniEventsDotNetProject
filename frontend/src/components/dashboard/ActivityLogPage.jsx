import { useEffect, useState } from "react";
import { getActivity } from "../../services/AdminService";
import Pager from "../Pager";
import Notice from "../Notice";
import "./dashboard.css";

// The same names as ActivityActions.cs on the server.
const ACTIONS = [
  "SignedIn", "SignInFailed", "Registered", "MfaEnabled", "MfaDisabled",
  "EventCreated", "EventUpdated", "EventCancelled", "EventApproved", "EventRejected",
  "JoinedEvent", "LeftEvent", "RequestApproved", "RequestRejected", "CheckedIn", "UserUpdated",
];

// E5 (Uwera) - admin: who did what and when, 20 rows per page, filter by action.
export default function ActivityLogPage() {
  const [action, setAction] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load(1, action);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action]);

  async function load(page, currentAction = action) {
    try {
      setResult(await getActivity({ action: currentAction, page, pageSize: 20 }));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="dashboard">
      <h2>Activity log</h2>
      <div className="activity-filter">
        <label htmlFor="activity-action">
          Show
          <select id="activity-action" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      </div>
      <Notice message={message} />
      {result && (
        <div className="attendees">
          <table>
            <caption className="sr-only">Activity log</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Action</th>
                <th scope="col">User</th>
                <th scope="col">On</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.createdAt).toLocaleString()}</td>
                  <td>{a.action}</td>
                  <td>{a.userName ?? <span className="muted">—</span>}</td>
                  <td>{a.entityType ? `${a.entityType} ${a.entityId ?? ""}` : ""}</td>
                  <td>{a.details}</td>
                </tr>
              ))}
              {result.items.length === 0 && (
                <tr><td colSpan={5} className="muted">Nothing recorded for this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <Pager result={result} onPage={(p) => load(p)} label="Activity log pages" />
    </div>
  );
}