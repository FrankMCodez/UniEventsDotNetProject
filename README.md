# UniEvents — AUCA Campus Event Platform

**UniEvents** lets students of the Adventist University of Central Africa (AUCA) find campus events and save a seat in one
click, lets clubs and departments publish and run their events, and lets administrators approve events and keep the
platform safe.

AUCA · *Dot Net Framework (C#)* group project · Lecturer: **RUGWIZA Eric** · December 2026

**Live site:** <http://unieventsg10.runasp.net> · every demo account's password is `Demo@2026` ([accounts](#demo-accounts))

![Architecture](docs/diagrams/architecture.png)

---

## Contents
1. [Features](#features)
2. [Team and contributions](#team-and-contributions)
3. [Technology](#technology)
4. [Repository layout](#repository-layout)
5. [Run it on your computer](#run-it-on-your-computer)
6. [Demo accounts](#demo-accounts)
7. [Tests and quality checks](#tests-and-quality-checks)
8. [Hosting](#hosting)
9. [Git workflow](#git-workflow)
10. [Documents](#documents)

---

## Features

### Visitors (no account)
- Home page with the next campus events, search by keyword, venue and date
- Browse every approved event; pressing **Join** opens a sign-in dialog and joins straight after signing in

### Students
- **Dashboard**: next event with a QR ticket and *Add to calendar*, semester goal (events attended),
  recommended events, my registrations, my interests by category
- Join, leave or request a seat; join the **waiting list** when an event is full and move up automatically
- Clear status on every event: *Confirmed*, *Pending approval*, *Waitlisted*, *Declined*, *Attended*
- Ask to become an organizer (an admin decides)

### Organizers
- **Organizer workspace**: seats taken, check-in rate, waiting lists, check-ins by hour, most active members,
  and everything that needs attention
- Create and edit events with a poster; choose **Open** (first come, first served) or **Approval** (organizer accepts
  each request)
- Accept or decline join requests; check students in at the door by name

### Administrators
- **Admin overview**: users, live events, confirmed seats, pending approvals, top events, registrations over 7 days,
  check-in rate, organizer requests, security summary and the latest activity
- Approve or reject events (with a reason), manage users and roles, manage categories, decide organizer requests
- Full **activity log** with filters (sign-ins, failed sign-ins, approvals, joins, check-ins …)

### For everyone
- **Dark and light mode** (follows the computer's setting until you choose), account menu with avatar
- Works with keyboard and screen readers; accessible dialogs instead of browser pop-ups
- Adapts to phone, tablet and desktop screens

### Security
- Passwords stored as salted PBKDF2 hashes; sign-in with a 1-hour JWT token
- **Two-step sign-in (MFA)** with an authenticator app and recovery codes — **required** for organizers and admins
- Sign-in rate limits, security headers (CSP, X-Frame-Options …), session ends when the browser closes or after
  15 idle minutes
- Every important action is written to the activity log

---

## Team and contributions

| Member | ID | Branch | Tasks |
|---|---|---|---|
| **Shimirwa Muyoboke Frank** | 23245 | `frankm1` | A1 architecture diagram, A5 separation of layers · G1 accessibility, G2 dark/light mode, G3/G4 event card, G6 responsive layout, G7 accessible dialogs, dashboards redesign and account menu · H1–H2 hosting and deployment, H3 evaluation · I3 integration and demo data, I7 rehearsal |
| **Mohammed Ibrahim Mohammed Ali** | 29519 | `mohammed` | A2 use case diagram · B1–B4 accounts, guest browsing, organizer requests · E1–E4, E6 security: MFA, sessions, sign-in limits, security headers |
| **Mihigo Tristan Miguel** | 26449 | `Miguel` | A4 Web API · A6 · C1–C4 joining options, registration statuses, status colours, action buttons, join requests and check-in · I2 API documentation (Swagger, `.http` file) |
| **Uwera Joyeuse** | 26074 | `joyeuse` | A3 data flow diagram · D1–D3 dashboard data · E5 activity log · F1–F3 performance: paging, Server-Timing, indexes |

A detailed report is in [`docs/UniEvents_SectionA_Contributions.docx`](docs/UniEvents_SectionA_Contributions.docx).

---

## Technology

| Layer | Technology |
|---|---|
| Back end | ASP.NET Core **Web API** (.NET 10, C#), Entity Framework Core, JWT authentication, Otp.NET (MFA) |
| Front end | **React 19** + **Vite**, plain CSS with theme variables, Vitest + Testing Library |
| Database | **SQL Server** (Express locally, MSSQL on the host) |
| Tooling | Visual Studio 2026 (back end), VS Code (front end), SSMS, Git + GitHub Actions |
| Hosting | MonsterASP.NET (one website serves the API and the React app) — Azure App Service also supported |

The browser talks to one address: the API serves the built React app from `wwwroot`, so there is no CORS set-up and
the security headers cover the whole site. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Repository layout

```
UniEvents/
├── UniEvents.slnx                  ← open in Visual Studio (API + tests)
├── backend/
│   ├── UniEventsAPI/               ← ASP.NET Core Web API (.NET 10)
│   └── UniEventsAPI.Tests/         ← xUnit tests for the API
├── frontend/                       ← React + Vite app — open this folder in VS Code
├── database/
│   ├── UniEvents_Setup.sql         ← creates the database and all 5 tables (run first)
│   ├── seed/demo_data.sql          ← 5 demo accounts and events
│   ├── seed/more_demo_data.sql     ← 45 students, 4 organizers, 25 events in every status
│   ├── hosted_database.sql         ← all three above in one file, for a hosted database
│   └── migrations/                 ← update scripts for an older local database
├── deploy/                         ← production settings template (real settings are never committed)
├── tools/
│   ├── publish-monsterasp.ps1      ← build and publish to MonsterASP.NET
│   └── measure-performance.ps1     ← API timing measurements
├── docs/                           ← architecture, API, deployment, evaluation, checklists
├── .github/workflows/              ← CI on every push and pull request; Azure deployment
└── check.ps1                       ← build + all tests; run before every push
```

---

## Run it on your computer

### What you need
- **Visual Studio 2026** with the *ASP.NET and web development* workload (includes the .NET 10 SDK)
- **SQL Server Express** and **SQL Server Management Studio (SSMS)**
- **VS Code** and **Node.js 22 LTS**
- **Git**

### 1. Get the code
```powershell
git clone https://github.com/FrankMCodez/UniEventsDotNetProject.git UniEvents
cd UniEvents
```

### 2. Create the database (SSMS)
Run these three scripts in order (open each one and press **Execute**):
1. `database\UniEvents_Setup.sql` — creates `UniEventsDataB` and its tables
2. `database\seed\demo_data.sql` — demo accounts and events
3. `database\seed\more_demo_data.sql` — a fuller set of students, events and registrations (optional)

Already have an older `UniEventsDataB`? Drop it first (`DROP DATABASE UniEventsDataB;`) and run the three scripts again,
or see [database/migrations/README.md](database/migrations/README.md).

### 3. Connection string (only if your SQL Server is not `.\SQLEXPRESS`)
Do **not** edit `appsettings.json`. Set it only on your computer:
```powershell
cd backend\UniEventsAPI
dotnet user-secrets set "ConnectionStrings:UniEvents" "Server=YOURPC\SQLEXPRESS;Initial Catalog=UniEventsDataB;Integrated Security=True;TrustServerCertificate=True;"
```

### 4. Start the API (Visual Studio)
Open `UniEvents.slnx`, choose the **https** profile, press **F5**.
The API runs on <https://localhost:7244> (Swagger: <https://localhost:7244/swagger>).

### 5. Start the front end (VS Code)
```powershell
cd frontend
npm install      # first time, and after every pull
npm run dev
```
Open <http://localhost:5173>. Vite forwards `/api` and `/posters` to the API.

---

## Demo accounts

Password for every account: **`Demo@2026`**

| Role | E-mail | Good for showing |
|---|---|---|
| Admin | `admin@unievents.test` | Admin overview, approvals, organizer requests, activity log |
| Organizer | `techclub@unievents.test` | Full events with waiting lists, past check-ins, join requests |
| Organizer | `organizer@unievents.test` | Creating an event, Approval mode |
| Student | `aline.kamikazi@student.auca.test` | Student dashboard, ticket, registrations |
| Student | `aline@unievents.test` | Confirmed, pending and waitlisted seats |
| Student | `eric@unievents.test` | A waiting organizer request |

Admins and organizers are asked to set up two-step sign-in (MFA) with an authenticator app at their first sign-in.
More student accounts: any `firstname.lastname@student.auca.test` from `database/seed/more_demo_data.sql`.

---

## Tests and quality checks

| What | How | Result |
|---|---|---|
| Back end | `dotnet test UniEvents.slnx` (or *Test → Run All Tests*) | xUnit tests: accounts, MFA, security, events, registration rules, paging, dashboards and timing, hosting |
| Front end | `npm test` in `frontend` | 89 tests (components, dashboards, services) |
| Everything | `.\check.ps1` | Builds and runs all tests; push only on **ALL CHECKS PASSED** |
| CI | GitHub Actions on every push and pull request | Same checks, merge blocked when red |
| Lighthouse (home page) | [docs/EVALUATION.md](docs/EVALUATION.md) | Performance 100 · Accessibility 100 · SEO 100 (mobile and desktop) |
| API speed | `.\tools\measure-performance.ps1` | Every request under 90 ms on average |
| Full flow | [docs/INTEGRATION-CHECKLIST.md](docs/INTEGRATION-CHECKLIST.md) | 20 steps across all roles |

---

## Hosting

The live site runs on **MonsterASP.NET** (free plan): one website for the API and the React app, plus an MSSQL database.

```powershell
.\tools\publish-monsterasp.ps1 -Site site115157
```
builds the React app, publishes the API, adds the production settings and uploads only what changed.
Full set-up and troubleshooting: [docs/DEPLOYMENT-MONSTERASP.md](docs/DEPLOYMENT-MONSTERASP.md).
Azure App Service is also supported: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Production secrets (database password, JWT key) live only in `deploy/appsettings.Production.json` on the publisher's
computer — that file is in `.gitignore` and is never committed.

---

## Git workflow

1. `git checkout main` → `git pull origin main` → `git checkout <your-branch>` → `git merge main`
2. Work only on your own branch and your own task files
3. Run `.\check.ps1` — push **only** when it prints `ALL CHECKS PASSED` (stop the API in Visual Studio first)
4. `git add .` → `git commit -m "C2: show waitlist position"` → `git push`
5. Open a pull request into `main`; another member reviews it; merge when CI is green

Never commit `bin/`, `obj/`, `node_modules/`, `dist/`, `publish/`, passwords or personal connection strings
(`.gitignore` already blocks these).

---

## Documents

| Document | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, use cases, data flow, layers (Section A) |
| [docs/API.md](docs/API.md) | Every API endpoint and the role it needs |
| [docs/EVALUATION.md](docs/EVALUATION.md) | Lighthouse, API timings, usability test (SUS), accessibility |
| [docs/INTEGRATION-CHECKLIST.md](docs/INTEGRATION-CHECKLIST.md) | Full-flow test with demo accounts |
| [docs/DEPLOYMENT-MONSTERASP.md](docs/DEPLOYMENT-MONSTERASP.md) | Hosting on MonsterASP.NET |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hosting on Azure App Service |
| [database/migrations/README.md](database/migrations/README.md) | Updating an older local database |
| [frontend/README.md](frontend/README.md) | Front-end folder map |
