# Full-flow integration check (I3 - Frank)

Run it once on a laptop after the last merge, and once on the hosted site before the presentation.
**Before you start:** recreate the database (`UniEvents_Setup.sql`, then `database\seed\demo_data.sql`).
Demo accounts, all with password **`Demo@2026`**:

| Account | Role | Notes |
|---|---|---|
| `admin@unievents.test` | Admin | Sets up MFA at first sign-in |
| `organizer@unievents.test` | Organizer | Sets up MFA at first sign-in; owns the 5 demo events |
| `aline@unievents.test` | Student | Confirmed, Pending and Waitlisted registrations |
| `eric@unievents.test` | Student | Has asked to become an organizer |
| `sandrine@unievents.test` | Student | Confirmed in three events |

Mark each row ✅ or ❌ and send any ❌ to its owner straight away.

| # | Step | Expected | Owner | Laptop | Hosted |
|---|---|---|---|---|---|
| 1 | Open the site without signing in | Home page first; dark/light switch works and is remembered | Frank | | |
| 2 | Events as a guest, press **Join** on Career Fair | Sign-in dialog; after signing in as Aline the join happens on the same page | Mohammed | | |
| 3 | Sign in as `admin@unievents.test` | Sent to Security; QR code and 6-digit code switch MFA on | Mohammed | | |
| 4 | Sign out, sign in as admin again | Asked for the 6-digit code | Mohammed | | |
| 5 | Wrong password 6 times within a minute | The 6th attempt is refused ("too many attempts") | Mohammed | | |
| 6 | Admin > Organizer requests | Eric's request with his reason; Approve works | Mohammed | | |
| 7 | Organizer creates an event with a poster, mode **Approval** | Saved once, status "Awaiting approval", poster shows | Mihigo | | |
| 8 | Admin approves it; also approve "Intro to Cloud Computing" | Both appear on Events for everyone | Mihigo / Uwera | | |
| 9 | Organizer > Join requests for "Inter-Faculty Football Final" | Aline and Eric are Pending; Approve makes them Confirmed | Mihigo | | |
| 10 | A new student joins "Friday Vespers" (full) | Joins the waiting list (Waitlisted) | Mihigo | | |
| 11 | A confirmed student leaves Vespers | The first waitlisted student becomes Confirmed | Mihigo | | |
| 12 | Organizer > Check-in, search a name, Check in | The student is marked as attended | Mihigo | | |
| 13 | Dashboards for student, organizer and admin | Numbers match the demo data; no errors | Uwera | | |
| 14 | Admin > Activity log, filter **SignInFailed** | The failed sign-ins from step 5 | Uwera | | |
| 15 | Events page: next/previous page | Pages move; counts are right | Uwera | | |
| 16 | DevTools > Network > `/api/events` | `Server-Timing` header, compressed response, security headers | Uwera / Mohammed | | |
| 17 | Keyboard only: Tab through sign-in and a dialog | Skip link, visible focus, Escape closes dialogs, no browser pop-ups | Frank | | |
| 18 | Leave the site idle 13 minutes | "Are you still there?" warning, signed out at 15 | Mohammed | | |
| 19 | Close the browser tab and reopen the site | Signed out (session is per tab) | Mohammed | | |
| 20 | `.\check.ps1` on the merged main | ALL CHECKS PASSED | Frank | | |

## If a step fails

| Symptom | Likely cause | Fix |
|---|---|---|
| "Invalid object name 'ActivityLogs'" or "Invalid column name 'OrganizerRequestReason'" | Old database | Drop it, run `UniEvents_Setup.sql` again (or `migrations\004_...sql`) |
| Back end can't connect to SQL Server | Connection string points at another member's PC | `appsettings.json` must say `Server=.\\SQLEXPRESS` |
| Demo sign-in says the password is wrong | `demo_data.sql` was not run | Run it after the setup script |
| Front end shows "network error" | Back end not running | Start UniEventsAPI in Visual Studio first, then `npm run dev` |
