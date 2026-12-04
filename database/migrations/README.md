# Database update scripts

`UniEvents_Setup.sql` creates the database. Each script here adds one member's changes on top of it.

| Script | Owner | Adds |
|---|---|---|
| `002_mfa_and_organizer_requests.sql` | Mohammed | MFA and organizer-request columns on Users |
| `003_registration_statuses.sql` | Mihigo | Registration mode; Confirmed / Pending / Waitlisted / Cancelled / Rejected |
| `004_activity_logs.sql` | Uwera | ActivityLogs table and speed indexes |

**Every member, after every `git pull origin main`:** open each new script in SSMS and press **Execute**, in number order.
Every script is safe to run again, so when in doubt, run them all.

**Adding a script:** use the next number (`005_...sql`), start with `USE UniEventsDataB;`, and check before you
create or change anything (`IF COL_LENGTH(...) IS NULL`, `IF NOT EXISTS (...)`), so it can be run twice.
