# Deployment (H1)

UniEvents runs as **one Azure App Service**: the ASP.NET Core Web API also serves the built React app
from `wwwroot`, so the browser talks to one address (no CORS) and the security headers cover both.
The database is **Azure SQL**.

```
Browser ──HTTPS──► Azure App Service (UniEventsAPI + React in wwwroot) ──► Azure SQL (UniEventsDataB)
                                     └─► /home/data/posters (uploaded posters, kept between deployments)
```

## One-time set-up (Frank)

1. **Azure SQL:** connect with SSMS to `<server>.database.windows.net`. Run `database/UniEvents_Setup.sql`
   *without* its `CREATE DATABASE` / `USE` lines, then each script in `database/migrations/` without its `USE` line.
2. **App Service > Settings > Environment variables > App settings**

   | Name | Value |
   |---|---|
   | `ASPNETCORE_ENVIRONMENT` | `Production` |
   | `Jwt__Key` | a random text of at least 64 characters (never the one used on a laptop) |
   | `Posters__Folder` | `/home/data/posters` |

3. **App Service > Settings > Environment variables > Connection strings:** name `UniEvents`, type `SQLAzure`,
   value = the ADO.NET connection string of the database, with the password filled in.
4. **App Service > Settings > Configuration > General settings:** turn **SCM Basic Auth Publishing Credentials** on
   (needed for the publish profile), then **Overview > Download publish profile**.
5. **GitHub > Settings > Secrets and variables > Actions**
   - Secret `AZURE_WEBAPP_PUBLISH_PROFILE` = the whole content of the downloaded `.PublishSettings` file
   - Variable `AZURE_WEBAPP_NAME` = the App Service name (e.g. `unievents-api-fm`)

## Deploy

GitHub > **Actions** > **Deploy to Azure** > **Run workflow** (branch `main`).
The workflow tests the front end and the API, builds both, and deploys. It takes about 4 minutes.

## First admin on Azure

Register on the hosted site, then in SSMS (Azure SQL):

```sql
UPDATE dbo.Users SET Role = 'Admin' WHERE Email = 'your.email@auca.ac.rw';
```

Sign in again: as an Admin you are asked to turn on two-step sign-in first (E4).

## Check after each deployment

- `https://<app>.azurewebsites.net/` opens the home page (dark/light switch works)
- `https://<app>.azurewebsites.net/api/events` returns `{ "items": [...], "total": ... }`
- Browser DevTools > Network > any `/api` request > Headers: `Content-Security-Policy`, `X-Frame-Options` and `Server-Timing` are present
