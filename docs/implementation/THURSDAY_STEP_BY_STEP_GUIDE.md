# Thursday Step-by-Step Implementation Guide — UniEvents

**Student:** Mihigo Tristan Miguel (Student ID: 26449)
**Course:** Dot Net Framework (C#), AUCA — Lecturer: RUGWIZA Eric
**Task Date:** Thursday, 3 December 2026 (Executed & Verified: 4 December 2026)
**Area:** Events, Joining, and the API (Criteria C1, C2, C3, C4, I1, I4)

---

## 1. Project Folder and Tools Used

- **Working folder:** `C:\Users\Admin\Music\UniEvents-Miguel-Publish`
- **Reference specification:** `C:\Users\Admin\Downloads\UniEvents_Thursday_Code_Mihigo.docx`
- **Tools used:**
  - **ASP.NET Core Web API (`.NET 10.0`)** + **xUnit** (`dotnet build`, `dotnet test`)
  - **React 19** + **Vite 8.4.0** + **Vitest 5.1.2** (`npm test`, `npm run build`)
  - **SQL Server / SSMS** (`UniEventsDataB` on `DESKTOP-K11EPKU\SQLEXPRESS`)
  - **Git** (`git status`, `git diff`, `git diff --check`)

---

## 2. Starting Branch and Baseline State

- **Current branch:** `miguel-publish` tracking `origin/Miguel`
- **Starting commit:** `d19722e` (`Complete Wednesday UniEvents tasks`, 13 files)
- **Working tree at start:** Clean (`nothing to commit, working tree clean`)
- **Wednesday baseline preserved:**
  - `database/migrations/001_registration_mode_and_statuses.sql` and `database/UniEvents_Setup.sql`
  - `StatusBadge.jsx`, `ActionButton.jsx`, and integrations in `EventCard.jsx`, `EventFeed.jsx`, `MyEvents.jsx`, `OrganizerEvents.jsx`, and `AdminPanel.jsx`
- **Baseline checks before Thursday edits:**
  - Frontend `npm test`: **26 tests passed** across 4 test files (`Notice.test.jsx`, `StatusBadge.test.jsx`, `ActionButton.test.jsx`, `HomePage.test.jsx`).
  - Frontend `npm run build`: **Succeeded** (`41` modules, Vite `8.4.0`).
  - Backend `dotnet build backend/UniEventsAPI/UniEventsAPI.csproj --no-restore`: **Succeeded** (`0` warnings, `0` errors).
  - Backend `dotnet test backend/UniEventsAPI.Tests/UniEventsAPI.Tests.csproj --no-restore`: **0 tests executed** due to Windows Application Control blocking the pre-existing `UniEventsAPI.Tests.dll` (`0x800711C7`). *(After rebuilding the freshly compiled test assembly in Stage 10, all 24 tests executed and passed.)*

---

## 3. Implementation Stages in Chronological Order

1. **Stage 1 — Inspect & record baseline:** Inspected the project tree, Git status/commit `d19722e`, `UniEvents_Thursday_Code_Mihigo.docx`, existing frontend UI components, `001_registration_mode_and_statuses.sql`, and backend services/controllers/models.
2. **Stage 2 — Shared status config, `StatusBadge`, and `StatusLegend`:** Created `statuses.js`, `StatusLegend.jsx`, and `status.css`; updated `StatusBadge.jsx` (supporting `kind="registration" | "event"` while keeping Wednesday icons and classes), updated `EventCard.jsx` and `AdminPanel.jsx` to pass `kind="event"`, and integrated `StatusLegend` into `MyEvents.jsx`.
3. **Stage 3 — `ActionButton` + compatibility:** Updated `ActionButton.jsx` to export `ACTIONS`, `nextStudentAction()`, and `ActionButton` supporting both Thursday's `action` key API and Wednesday's `children`/`workingLabel`/`variant`/`onError` API; updated `EventFeed.jsx` to display the server's `JoinResult.message`; extended `ActionButton.test.jsx` and `StatusBadge.test.jsx`.
4. **Stage 4 — Frontend test & build:** Ran `npm test` (30 passed across 4 files) and `npm run build` (42 modules built).
5. **Stage 5 — Reconcile database migration `003`:** Created `database/migrations/003_registration_statuses.sql` reconciled with `001` and `UniEvents_Setup.sql`, adding covering index `IX_Reg_Event_Status` without conflicting with Wednesday's changes.
6. **Stage 6 — Backend models, contracts & `RegistrationRules`:** Created `RegistrationStatus.cs` and `RegistrationRules.cs`; updated `Registration.cs`, `Event.cs`, and `Contracts.cs`.
7. **Stage 7 — Backend services:** Updated `EventService.cs` (`CountSeatsTaken`, `RegistrationMode`, `GetReport`, `EventRows`) and `RegistrationService.cs` (`GetMyEvents`, `Join`, `Leave`, `PromoteFromWaitlist`, `GetAttendees`, `CheckIn`).
8. **Stage 8 — Controller:** Updated `EventsController.Join` to return `ActionResult<JoinResult>` (`{ status, message }`).
9. **Stage 9 — Backend unit tests:** Created `backend/UniEventsAPI.Tests/RegistrationRulesTests.cs`.
10. **Stage 10 — Backend build & tests:** Ran `dotnet build` (`0` errors) and `dotnet test` (**24 passed, 0 failed, 0 skipped**).
11. **Stage 11 — Regression & Git review:** Verified `git status --short`, `git diff --stat`, and `git diff --check`.
12. **Stage 12 — Documentation:** Created this guide and `docs/reports/THURSDAY_IMPLEMENTATION_REPORT.md`.

---

## 4. Every File Created or Modified

### Frontend (`frontend/src/`)
| File | Action | Purpose |
|---|---|---|
| `components/ui/statuses.js` | Created | Shared `REGISTRATION_STATUSES`, `EVENT_STATUSES`, and `describeStatus()` |
| `components/ui/StatusLegend.jsx` | Created | Accessible `<dl>` legend explaining all registration statuses |
| `components/ui/status.css` | Created | Shared light/dark styles for `StatusBadge`, `StatusLegend`, and `ActionButton` |
| `components/ui/StatusBadge.jsx` | Modified | Added `kind` (`"registration"` / `"event"`), `title` tooltip, and `statuses.js` lookup while preserving SVG icons & classes |
| `components/ui/StatusBadge.test.jsx` | Modified | Extended to 15 tests covering registration vs. event meanings, unknown/missing inputs, and `StatusLegend` |
| `components/ui/ActionButton.jsx` | Modified | Added `ACTIONS` (11 actions) and `nextStudentAction()` while keeping Wednesday `children`/`workingLabel`/`busyRef` compatibility |
| `components/ui/ActionButton.test.jsx` | Modified | Extended to 9 tests covering predefined actions, busy state, duplicate clicks, error recovery, and `nextStudentAction()` |
| `components/EventCard.jsx` | Modified | Passed `kind="event"` to `<StatusBadge />` |
| `components/AdminPanel.jsx` | Modified | Passed `kind="event"` to `<StatusBadge />` in the Report table |
| `components/MyEvents.jsx` | Modified | Added `<StatusLegend />` at the top of My Events |
| `components/EventFeed.jsx` | Modified | Displayed `result?.message` returned by `POST /api/events/{id}/join` |
| `components/EventForm.jsx` | Modified | Added `registrationMode` (`Open` / `Approval`) state initialization, accessible `<select>` with helper text, and submission in `createEvent`/`updateEvent` |
| `components/EventForm.test.jsx` | Created | 7 Vitest tests verifying default `Open`, `Approval` selection, create/edit payload preservation, safe fallback, and mode change on edit |

### Database (`database/migrations/`)
| File | Action | Purpose |
|---|---|---|
| `003_registration_statuses.sql` | Created | Reconciled, idempotent migration ensuring `RegistrationMode`, `Confirmed` default/constraint, `'Registered'` → `'Confirmed'`, and `IX_Reg_Event_Status` index |

### Backend (`backend/`)
| File | Action | Purpose |
|---|---|---|
| `UniEventsAPI/Models/RegistrationStatus.cs` | Created | Constants for `RegistrationStatus` (`Confirmed`, `Pending`, `Waitlisted`, `Cancelled`, `Rejected`) and `RegistrationModes` (`Open`, `Approval`) |
| `UniEventsAPI/Models/Registration.cs` | Modified | Default `Status` changed from `"Registered"` to `RegistrationStatus.Confirmed` |
| `UniEventsAPI/Models/Event.cs` | Modified | Added `RegistrationMode` property defaulting to `RegistrationModes.Open` |
| `UniEventsAPI/Models/Contracts.cs` | Modified | Added `RegistrationMode` to `EventRequest` (validated `Open\|Approval`) and `EventDetails`; added `JoinResult(Status, Message)` |
| `UniEventsAPI/Services/RegistrationRules.cs` | Created | Pure static business rules: `DecideJoinStatus`, `PromotedStatus`, `HoldsSeat`, `IsActive`, `CanLeave`, `JoinMessage` |
| `UniEventsAPI/Services/EventService.cs` | Modified | `CountSeatsTaken` counts `Confirmed` + `Pending`; `ApplyDetails` saves `RegistrationMode`; `EventRows` returns `RegistrationMode` & seats remaining; `GetReport` counts `Confirmed` |
| `UniEventsAPI/Services/RegistrationService.cs` | Modified | Full join/leave/waitlist-promotion/attendees/check-in logic using `RegistrationRules` inside `ChangeEvent` lock |
| `UniEventsAPI/Controllers/EventsController.cs` | Modified | `Join` returns `Ok(new JoinResult(status, RegistrationRules.JoinMessage(status)))` |
| `UniEventsAPI.Tests/RegistrationRulesTests.cs` | Created | 21 unit test cases across 9 test methods covering `RegistrationRules` |

---

## 5. Why Each Change Was Necessary

- **`statuses.js` & `kind` prop:** In UniEvents, `Pending` means two different things depending on context—for an **event**, it means *"Awaiting approval"* (by an Admin); for a **registration**, it means *"Pending approval"* (by the Organizer). Separating `EVENT_STATUSES` and `REGISTRATION_STATUSES` prevents confusing students and organizers.
- **`ActionButton` compatibility:** Wednesday consumers (`EventFeed`, `MyEvents`, `OrganizerEvents`, `AdminPanel`) already passed `children`, `variant`, and `workingLabel`, while Thursday's spec introduced `action="join"` and `nextStudentAction()`. Supporting both patterns prevented breaking any existing screen.
- **`003_registration_statuses.sql` reconciliation:** Because `001` already ran on Wednesday in `UniEventsDataB`, a naive `003` script that assumed `CK_Reg_Status` didn't exist or assumed `'Registered'` was still the constraint would conflict. Reconciling `003` makes it safe whether `001` ran or not, and adds `IX_Reg_Event_Status`.
- **Pure `RegistrationRules` class:** Isolating the decision rules from Entity Framework Core allows fast, deterministic unit tests without needing a live database or mock `DbContext`.
- **`EventForm.jsx` registration-mode selector (C1 completion):** Although the backend already saved and returned `RegistrationMode`, `EventForm.jsx` originally omitted `registrationMode` from `form` state, UI controls, and request payloads. Without this field, organizers could not create `Approval` events, and editing an existing `Approval` event would silently reset it to the backend default (`"Open"`). Initializing `registrationMode` via `initialRegistrationMode(event)` (preserving `"Approval"` or `"Open"`, falling back to `"Open"` only if missing/invalid), rendering a labelled `<select>` (`Open` / `Approval`) with `aria-describedby` helper text, and sending `registrationMode: form.registrationMode` fixes both create and edit flows.

---

## 6. Important Code Logic & How It Works

### `nextStudentAction()` (`ActionButton.jsx`)
1. If `checkedIn` is `true` → returns `null` (checked-in students cannot leave).
2. If `status === "Confirmed"` → `"leave"`.
3. If `status === "Pending"` → `"cancel-request"`.
4. If `status === "Waitlisted"` → `"leave-waitlist"`.
5. If `status === "Rejected"` → `null` (organizer declined; student cannot re-request).
6. Otherwise (no registration or `"Cancelled"`): if `seatsRemaining <= 0` → `"join-waitlist"`; else `"request"` for `Approval` or `"join"` for `Open`.

### `RegistrationRules.cs`
- `DecideJoinStatus(mode, seatsTaken, capacity)`: if `seatsTaken >= capacity`, returns `Waitlisted`; otherwise `Approval` → `Pending`, `Open` → `Confirmed`.
- `PromotedStatus(mode)`: `Approval` → `Pending`, `Open` → `Confirmed`.
- `HoldsSeat(status)`: `true` only for `Confirmed` and `Pending`.
- `IsActive(status)`: `true` for `Confirmed`, `Pending`, and `Waitlisted`.
- `CanLeave(status, checkedIn)`: `IsActive(status) && !checkedIn`.

---

## 7. How Registration Modes Work (`Open` vs `Approval`)

- **`Open` (default):** First-come, first-served. When seats are free (`seatsTaken < Capacity`), `Join` immediately gives `Confirmed`. When full, `Join` gives `Waitlisted`.
- **`Approval`:** Organizer approval required. When seats are free, `Join` gives `Pending` (which reserves the seat immediately so the organizer never over-approves beyond capacity). When full, `Join` gives `Waitlisted`.

---

## 8. How Registration Statuses Work

| Status | Holds Seat? | Active? | Meaning |
|---|---|---|---|
| `Confirmed` | Yes | Yes | Student has a confirmed seat (eligible for check-in; checked-in if `CheckInTime != null`) |
| `Pending` | Yes | Yes | Student requested an `Approval` event; seat is reserved pending organizer decision |
| `Waitlisted` | No | Yes | Event was full; student waits in FIFO order (`RegisteredAt`, `Id`) |
| `Cancelled` | No | No | Student cancelled/left; may join again later |
| `Rejected` | No | No | Organizer declined the request; `Join` blocks re-joining with HTTP `400` |

---

## 9. How Seat Counting & Waitlist Promotion Work

1. **Seat counting (`EventService.CountSeatsTaken` & `EventRows`):** Both `Confirmed` and `Pending` count as occupied seats (`SeatsRemaining = Capacity - count(Confirmed or Pending)`). `Waitlisted`, `Cancelled`, and `Rejected` do **not** occupy seats.
2. **Leaving (`RegistrationService.Leave`):**
   - Verifies `RegistrationRules.CanLeave(status, CheckInTime.HasValue)` (throws `400` if already checked in or already inactive).
   - Records `bool seatFreed = RegistrationRules.HoldsSeat(registration.Status);`.
   - Sets `registration.Status = RegistrationStatus.Cancelled;`.
   - Only if `seatFreed` is `true` (a `Confirmed` or `Pending` student left, freeing a seat) AND the event is still `Approved` and hasn't started, calls `PromoteFromWaitlist(item, ct)`.
3. **Waitlist promotion (`PromoteFromWaitlist`):** Queries `Status == Waitlisted` ordered by `RegisteredAt`, then `Id` (earliest first) and updates that single student to `RegistrationRules.PromotedStatus(item.RegistrationMode)` (`Confirmed` for `Open`, `Pending` for `Approval`).

---

## 10. How SQL Application Locks Protect Concurrent Registrations

Every `Join`, `Leave`, and `CheckIn` executes inside `EventService.ChangeEvent(id, ...)`:
1. Starts a database transaction (`BeginTransactionAsync`).
2. Calls SQL Server's `sys.sp_getapplock` on `@Resource = 'UniEvents:Event:{id}'` with `@LockMode = 'Exclusive'`, `@LockOwner = 'Transaction'`, `@LockTimeout = 5000`.
3. If two students try to grab the last seat at the exact same millisecond, SQL Server forces the second transaction to wait until the first commits or rolls back—guaranteeing the first gets `Confirmed` and the second sees `seatsTaken == Capacity` and gets `Waitlisted`.

---

## 11. Database Migration Instructions for SSMS

1. Open **SSMS** and connect to `.\SQLEXPRESS` (or `DESKTOP-K11EPKU\SQLEXPRESS`).
2. Open `C:\Users\Admin\Music\UniEvents-Miguel-Publish\database\migrations\003_registration_statuses.sql`.
3. Confirm the database dropdown says **`UniEventsDataB`**.
4. Press **F5** to execute. Confirm **Messages** prints `Migration 003 completed successfully.`
5. **Preconditions:** `UniEventsDataB` must exist (`UniEvents_Setup.sql` already run), and `dbo.Registrations.Status` must only contain recognized status values (if `001` already ran, `003` skips redundant constraint drops and adds `IX_Reg_Event_Status`).
6. **Verification queries in SSMS:**
   ```sql
   USE UniEventsDataB;
   GO
   SELECT COL_LENGTH('dbo.Events', 'RegistrationMode') AS HasRegistrationMode;
   SELECT name, definition FROM sys.check_constraints WHERE parent_object_id IN (OBJECT_ID('dbo.Events'), OBJECT_ID('dbo.Registrations'));
   SELECT name, type_desc FROM sys.indexes WHERE object_id = OBJECT_ID('dbo.Registrations') AND name = 'IX_Reg_Event_Status';
   SELECT Status, COUNT(*) AS [RowCount] FROM dbo.Registrations GROUP BY Status;
   ```

---

## 12. Exact Commands Used to Test Frontend and Backend

```powershell
# Frontend tests & production build (from frontend\)
npm test
npm run build

# Backend build & unit/startup tests (from repo root)
dotnet build backend/UniEventsAPI/UniEventsAPI.csproj --no-restore
dotnet test backend/UniEventsAPI.Tests/UniEventsAPI.Tests.csproj --no-restore
```

---

## 13. Actual Test Results

- **Frontend (`npm test`):** **5 test files passed, 37 tests passed** (`Notice.test.jsx`: 2, `StatusBadge.test.jsx`: 15, `ActionButton.test.jsx`: 9, `HomePage.test.jsx`: 4, `EventForm.test.jsx`: 7), duration `3.45s`.
- **Frontend (`npm run build`):** **Succeeded** (`42` modules transformed, Vite `8.4.0`, built in `212ms`).
- **Backend (`dotnet build`):** **Succeeded** (`0` warnings, `0` errors).
- **Backend (`dotnet test`):** **24 passed, 0 failed, 0 skipped** (`21` cases in `RegistrationRulesTests` + `3` in `ApiStartupTests`), duration `2s`. *(Note: the pre-edit baseline run had been blocked by Windows Application Control `0x800711C7` on the stale `UniEventsAPI.Tests.dll`; after rebuilding from source, all 24 tests executed and passed.)*

---

## 14. Errors Encountered and How They Were Handled

- **Windows sandbox access restriction:** Reading `.git` and writing to `C:\Users\Admin\Music\UniEvents-Miguel-Publish` from sandboxed shell commands returned `Access is denied` / `EPERM` because the active IDE workspace pointed to `Desktop`. Running authorized commands against the `Music` repo resolved this cleanly.
- **Baseline Application Control (`0x800711C7`) on pre-existing DLL:** Observed in the baseline `dotnet test` attempt before building; after compiling fresh binaries in `backend/`, `dotnet test` executed all 24 tests without disabling any Windows security feature.
- **LF/CRLF Git line-ending notice:** `git diff --check` reported zero whitespace errors; Git showed normal `LF will be replaced by CRLF` notices for edited files on Windows.

---

## 15. How to Manually Verify the Feature

1. Run `003_registration_statuses.sql` in SSMS.
2. Start `UniEventsAPI` (`https` profile in Visual Studio) and `npm run dev` in `frontend/`.
3. As Admin/Organizer, create and approve an event with `Capacity = 2`.
4. Sign in with 3 student accounts and click **Join**: the first two receive `Confirmed`, the third receives `Waitlisted` (and `EventFeed` displays the API message).
5. Have one `Confirmed` student click **Leave** in **My Events**: confirm the `Waitlisted` student is promoted to `Confirmed` in `dbo.Registrations`.
6. Update an event to `RegistrationMode = 'Approval'` in SSMS and join as a student: confirm status becomes `Pending` and `My Events` shows `StatusLegend`.

---

## 16. How to Verify Git Changes Before Committing

```powershell
cd C:\Users\Admin\Music\UniEvents-Miguel-Publish
git status --short
git diff --stat
git diff --check
```

Ensure only Thursday files + docs are listed, `miguel-publish` is still the active branch, and no temporary build artifacts or secrets are untracked. Do **not** commit or push until you have reviewed the diff and run `003_registration_statuses.sql` in SSMS.
