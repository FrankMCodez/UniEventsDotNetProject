# Database update scripts

`UniEvents_Setup.sql` is the **full, current** database. It already contains every change below.

**Simplest (recommended before the demo):** drop the old database and run the setup script, then the demo data.

```sql
DROP DATABASE UniEventsDataB;   -- in SSMS, connected to master
```
Then run, in this order: `database\UniEvents_Setup.sql`, then `database\seed\demo_data.sql`.

**If you must keep the data you have:** run these scripts in number order instead. Each one checks before it changes
anything, so it is safe to run twice.

| Script | Owner | Adds |
|---|---|---|
| `001_registration_mode_and_statuses.sql` | Mihigo | Events.RegistrationMode; first version of the new registration statuses |
| `003_registration_statuses.sql` | Mihigo | Confirmed / Pending / Waitlisted / Cancelled / Rejected; seat-count index |
| `004_activity_logs_and_organizer_reason.sql` | Frank (integration) | Users.OrganizerRequestReason, ActivityLogs table, speed indexes |

There is no 002: Mohammed's MFA and organizer-request columns went straight into the setup script. A database made
before 5 December is missing them, so drop it and recreate it rather than patching it.

**Adding a script:** use the next number (`005_...sql`), start with `USE UniEventsDataB;`, check before you create or
change anything (`IF COL_LENGTH(...) IS NULL`, `IF NOT EXISTS (...)`), and add the same change to `UniEvents_Setup.sql`.
