# UniEvents — Campus Event Platform

AUCA · Dot Net Framework (C#) group project · Lecturer: RUGWIZA Eric

| Member | ID |
|---|---|
| Uwera Joyeuse | 26074 |
| Shimirwa Muyoboke Frank | 23245 |
| Mohammed Ibrahim Mohammed Ali | 29519 |
| Mihigo Tristan Miguel | 26449 |

## What is in this repository

```
UniEvents/
├── UniEvents.slnx              ← open this in Visual Studio (back end + tests)
├── backend/
│   ├── UniEventsAPI/           ← ASP.NET Core Web API (.NET 10)
│   └── UniEventsAPI.Tests/     ← xUnit tests for the API
├── frontend/                   ← React + Vite app — open this folder in VS Code
├── database/UniEvents_Setup.sql← creates the database, tables and categories
├── docs/                       ← proposal, checklist, task allocation
├── .github/workflows/ci.yml    ← GitHub runs the same checks on every push
└── check.ps1                   ← run before every push
```

## Design documents

- [Architecture, use cases, data flow (Section A)](docs/ARCHITECTURE.md)
- [API endpoints](docs/API.md)

![Architecture](docs/diagrams/architecture.png)

## What you need installed

- **Visual Studio 2026** (workload: *ASP.NET and web development*) — includes the .NET 10 SDK
- **SQL Server Express** + **SQL Server Management Studio (SSMS)**
- **VS Code** and **Node.js 22 LTS**
- **Git**

## First-time setup (each member, once)

### 1. Clone
```powershell
git clone https://github.com/FrankMCodez/UniEventsDotNetProject.git UniEvents
cd UniEvents
git checkout <your-branch>
```

### 2. Database (SSMS)
1. Open `database/UniEvents_Setup.sql` in SSMS and press **Execute**. It creates `UniEventsDataB` if it does not exist.
2. Then run every script in `database/migrations/` **in number order** (`002_…`, `003_…`, `004_…`).
   Each one is safe to run again. Repeat this after every `git pull origin main` — see `database/migrations/README.md`.

### 3. Your own connection string (User Secrets — never committed)
`appsettings.json` uses `Server=.\SQLEXPRESS`. If your SQL Server has a different name, **do not edit appsettings.json** — set it only on your computer:

```powershell
cd backend\UniEventsAPI
dotnet user-secrets set "ConnectionStrings:UniEvents" "Server=YOURPC\SQLEXPRESS;Initial Catalog=UniEventsDataB;Integrated Security=True;TrustServerCertificate=True;"
```
(In Visual Studio: right-click **UniEventsAPI → Manage User Secrets**.)

### 4. First admin account
Register normally in the app, then promote yourself:
```powershell
cd backend\UniEventsAPI
dotnet run -- bootstrap-admin your.email@auca.ac.rw
```

## Running the project

**Back end — Visual Studio:** open `UniEvents.slnx`, choose the **https** profile, press **F5**.
API runs on https://localhost:7244 (Swagger: https://localhost:7244/swagger).

**Front end — VS Code:** open the `frontend` folder, then in the terminal:
```powershell
npm install      # first time only
npm run dev
```
Open http://localhost:5173. Vite forwards `/api` and `/posters` to the API.

## Tests

| Where | Command |
|---|---|
| Back end (Visual Studio: *Test → Run All Tests*) | `dotnet test UniEvents.slnx` |
| Front end (VS Code terminal in `frontend`) | `npm test` |
| Everything | `.\check.ps1` |

## Git workflow (avoid conflicts)

1. `git pull` before you start working.
2. Work only on your own branch and your own task files.
3. Run `.\check.ps1` — push **only** when it prints `ALL CHECKS PASSED`.
4. `git add .` → `git commit -m "B2: add registration status"` → `git push`.
5. Open a Pull Request into `main`; another member reviews it before merging.

Never commit: `bin/`, `obj/`, `node_modules/`, `dist/`, passwords, or your personal connection string (`.gitignore` already blocks these).
