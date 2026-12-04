# UniEvents — Architecture and Code Base (Section A)

| Item | What it covers | Owner (task allocation) | File |
|---|---|---|---|
| A1 | Architecture diagram | Shimirwa Muyoboke Frank | `diagrams/architecture.png` |
| A2 | Use case diagram | Mohammed Ibrahim Mohammed Ali | `diagrams/use-case.png` |
| A3 | Data flow diagrams (level 0 and 1) | Uwera Joyeuse | `diagrams/dfd-level0.png`, `diagrams/dfd-level1.png` |
| A4 | ASP.NET Core Web API back end | Mihigo Tristan Miguel | `backend/UniEventsAPI`, [API.md](API.md) |
| A5 | Separate front end, back end, database and UI | Shimirwa Muyoboke Frank | repository layout, `diagrams/erd.png` |

The diagram sources are in `diagrams/src/*.dot` (Graphviz). To change a diagram, edit its `.dot` file and run
`dot -Tpng -Gdpi=170 architecture.dot -o ../architecture.png` (Graphviz: `winget install Graphviz.Graphviz`).

---

## A1 — Architecture

![Architecture](diagrams/architecture.png)

UniEvents is a three-tier system:

1. **Presentation tier — `frontend/`** (React 19 + Vite, edited in VS Code). Screens: sign in / register, event feed,
   my events, organizer events, admin panel. All calls to the server go through `src/services/` and carry the
   sign-in token (JWT) in the `Authorization` header.
2. **Application tier — `backend/UniEventsAPI/`** (ASP.NET Core Web API on .NET 10, edited in Visual Studio).
   A request passes through four layers:
   - *Middleware*: HTTPS, error handling (ProblemDetails), JWT authentication, role authorization.
   - *Controllers*: the REST endpoints — `Auth`, `Events`, `Categories`, `Admin`.
   - *Services*: the business rules — accounts, events, registrations (with a per-event lock so an event is never over-filled), poster storage.
   - *Data access*: `ApiContext` (Entity Framework Core).
3. **Data tier — `database/`** (SQL Server, database `UniEventsDataB`). Tables: Users, Events, EventCategories, Registrations.
   Poster images are stored as files; only their path is kept in the database.

## A2 — Use cases

![Use cases](diagrams/use-case.png)

| Actor | Can do |
|---|---|
| Visitor (not signed in) | Register, browse approved events, view event details |
| Student | Sign in, join event, leave event, view my events |
| Organizer | Create / edit / cancel event, upload poster, view attendees, check in attendees |
| Admin | Approve or reject events (with reason), manage users and roles, manage categories, view reports |

Roles are enforced by the API with `[Authorize(Roles = "...")]`, not only hidden in the UI.

## A3 — Data flow

**Level 0 (context):** the whole system as one process and the three external users.

![DFD level 0](diagrams/dfd-level0.png)

**Level 1:** five processes and five data stores.

![DFD level 1](diagrams/dfd-level1.png)

| Process | Reads | Writes |
|---|---|---|
| 1.0 Register & sign in | D1 Users | D1 Users |
| 2.0 Manage events & posters | D3 EventCategories | D2 Events, D5 Poster files |
| 3.0 Review & approve events | D2 Events (Pending) | D2 Events (Approved / Rejected) |
| 4.0 Join / leave & check in | D2 Events (capacity, status), D4 Registrations | D4 Registrations |
| 5.0 Administer users, categories, reports | D4 Registrations | D1 Users, D3 EventCategories |

## A4 — ASP.NET Core Web API

The back end is an ASP.NET Core **Web API** (controllers returning JSON), as the course requires.
The full list of endpoints, with the role needed for each, is in [API.md](API.md).
Swagger UI is available at `https://localhost:7244/swagger` when the API runs in Development.

## A5 — Separation of front end, back end, database and UI

![Database tables](diagrams/erd.png)

| Part | Folder | Tool | Runs on | Talks to |
|---|---|---|---|---|
| UI / front end | `frontend/` | VS Code | http://localhost:5173 | API only, via `/api` (Vite proxy) |
| Back end | `backend/UniEventsAPI/` | Visual Studio (`UniEvents.slnx`) | https://localhost:7244 | Database via EF Core |
| Tests | `backend/UniEventsAPI.Tests/`, `frontend/src/**/*.test.jsx` | both | `.\check.ps1` | — |
| Database | `database/UniEvents_Setup.sql` | SSMS | SQL Server | — |

Rules that keep the parts separate:
- The front end never connects to the database; it only calls the API.
- The API never returns HTML; it returns JSON, so any client (web, mobile) could use it.
- The database is created only by the script in `database/`, so everyone has the same tables.
- Each part can be built and tested on its own (`dotnet test`, `npm test`).
