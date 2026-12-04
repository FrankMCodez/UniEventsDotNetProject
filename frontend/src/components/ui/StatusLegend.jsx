import StatusBadge from "./StatusBadge";
import { REGISTRATION_STATUSES } from "./statuses";
import "./status.css";

// C3 - explains the registration colour code (shown on My Events and in the presentation).
export default function StatusLegend() {
  return (
    <dl className="status-legend" aria-label="Registration status legend">
      {Object.entries(REGISTRATION_STATUSES).map(([status, info]) => (
        <div key={status}>
          <dt>
            <StatusBadge status={status} kind="registration" />
          </dt>
          <dd>{info.meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
