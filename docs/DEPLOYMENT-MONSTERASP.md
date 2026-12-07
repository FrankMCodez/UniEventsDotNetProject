# Hosting on MonsterASP.NET (Frank)

UniEvents runs as **one website**: the ASP.NET Core API also serves the built React app from `wwwroot`.
The database is the free **MSSQL** database that comes with the MonsterASP.NET free plan.

```
Browser ──► MonsterASP.NET website (IIS: UniEventsAPI + React in wwwroot) ──► MonsterASP MSSQL database
```

Free plan limits that matter here: 1 website, 1 database (1 GB), 256 MB RAM, a free `*.runasp.net` address,
EU data centre, HTTPS only on request (support ticket), meant for testing - fine for a course demo.

## One-time set-up

1. **Account** - sign up for free at <https://www.monsterasp.net> (no credit card).
2. **Website** - Control Panel > **Websites** > **Create website**. Pick a free address such as
   `unievents.runasp.net`. Note the **site ID** (`siteXXXXX`).
3. **HTTPS** - open a support ticket asking for HTTPS on your free address (MFA codes and passwords
   should not travel over plain HTTP).
4. **Database** - Control Panel > **Databases** > **Create database** > **MSSQL**. Write down the
   **server**, **database name**, **login** and **password** it shows.
5. **Tables and demo data** - in SSMS connect to that server with SQL Server Authentication (tick
   *Trust server certificate*). In the toolbar pick **your** database, open `database\hosted_database.sql`
   and press **Execute**. (It is the setup script plus both demo-data scripts, without `CREATE DATABASE`/`USE`.)
6. **Web Deploy on your PC** - install it (Typical) from <https://aka.ms/webdeploydownload>.
7. **Turn Web Deploy on** - Control Panel > Websites > your site > **Deploy** > *Visual Studio access* card >
   **WebDeploy: Enabled**. Keep the page open: it shows the **password**.
8. **Production settings** - copy `deploy\appsettings.Production.template.json` to
   `deploy\appsettings.Production.json` and replace the four `PASTE_...` values with the database details
   from step 4. This file is in `.gitignore`: it holds passwords and is **never committed**.
   The publish script fills in a random `Jwt:Key` the first time.

## Publish (every time you want the site updated)

Stop the API if it runs in Visual Studio, then from the UniEvents folder:

```powershell
.\tools\publish-monsterasp.ps1 -Site siteXXXXX
```

It asks for the Web Deploy password, builds the React app, publishes the API in Release mode, puts the
React app into `wwwroot`, adds `appsettings.Production.json` and uploads only what changed (about 2 minutes
the first time). Uploaded posters (`Uploads`) and the data-protection keys (`App_Data`) on the server are
never deleted by a new publish.

## Check

- `https://unievents.runasp.net/` opens the home page
- `https://unievents.runasp.net/api/events` returns `{ "items": [...] }`
- Sign in as `aline.kamikazi@student.auca.test` / `Demo@2026` and open **Dashboard**
- Sign in as `admin@unievents.test` / `Demo@2026` - it asks you to set up MFA first

## If something goes wrong

| What you see | Likely cause | Fix |
|---|---|---|
| "HTTP Error 500.30" | The app could not start: usually a wrong connection string or missing `Jwt:Key` | Check `deploy\appsettings.Production.json`, publish again. Control Panel > Websites > Logs shows the error |
| `/api/events` gives 500 | Database tables missing or wrong login | Run `database\hosted_database.sql` on the hosted database |
| Upload fails "ERROR_USER_UNAUTHORIZED" | Wrong site ID or password, or WebDeploy disabled | Check the Deploy page; use the **Test connection** button there |
| Upload times out | Port 8172 blocked by the network | Try another network (e.g. phone hotspot) |
| Upload fails because a file is in use | The site was busy | Run the script again (it takes the site offline during the copy) |
| After a restart, staff cannot sign in with their MFA code | Keys were lost | Make sure `DataProtection:KeysFolder` is in the production settings, then reset MFA for that account in SSMS: `UPDATE dbo.Users SET TwoFactorEnabled = 0, TotpSecret = NULL, RecoveryCodes = NULL, LastTotpStep = NULL WHERE Email = '...'` |
