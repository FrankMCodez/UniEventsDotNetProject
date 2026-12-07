# UniEvents evaluation (H3, Frank)

This document checks how well UniEvents meets its goals. It covers four areas:

1. Front-end speed and quality, measured with Lighthouse.
2. API speed, measured with the Server-Timing header.
3. Usability, measured with a task test and the System Usability Scale.
4. Accessibility.

The front-end results are measured. Sections 2 and 3 have a ready-made method and empty tables. The team fills them in by running the script and the survey before the presentation. Do not guess these numbers.

---

## 1. Front end: Lighthouse

**Set-up**

- Tool: Lighthouse 13.7.0.
- Page: the home page, from a production build (`npm run build` then `vite preview`).
- Date: 7 December 2026.
- Profiles: mobile (slow 4G, mid-range phone) and desktop. The default dark theme was also checked.
- Full reports: `docs/evaluation/lighthouse-home-*.html`. Open them in a browser.

**Scores (out of 100)**

| Profile | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Mobile, light theme, before fixes | 96 | 96 | 96 | 91 |
| Desktop, light theme, before fixes | 100 | 96 | 96 | 91 |
| **Mobile, light theme, after fixes** | **100** | **100** | 96 | **100** |
| **Desktop, light theme, after fixes** | **100** | **100** | 96 | **100** |
| **Mobile, dark theme, after fixes** | **100** | **100** | 96 | **100** |

**Speed measures (mobile profile, after fixes)**

| Measure | Result | Google's "good" limit |
|---|---|---|
| First Contentful Paint | 0.8 s | ≤ 1.8 s |
| Largest Contentful Paint | 0.8 s | ≤ 2.5 s |
| Total Blocking Time | 10 ms | ≤ 200 ms |
| Cumulative Layout Shift | 0.008 | ≤ 0.1 |
| Time to Interactive | 1.3 s | ≤ 3.8 s |
| Total download | 99 KB | n/a |
| JavaScript (gzipped) | 94 KB | n/a |
| CSS (gzipped) | 6.5 KB | n/a |

**What Lighthouse found, and what we changed**

| Finding | Cause | Fix |
|---|---|---|
| Gold "Search" and "Sign in" buttons had contrast 1.8 : 1 (needs 4.5 : 1) | In the light theme the home page turned the button text white | Dark navy text on gold buttons in the light theme (`home.css`) |
| Gold "Events" in the footer logo was hard to read on white | The same light-theme colour swap | A darker gold (`#8a5a00`) on white |
| The logo button's accessible name did not include its visible text | `aria-label="UniEvents home"` while the visible text is "UniEvents AUCA" | `aria-label="UniEvents AUCA - home"`, so voice-control users can say what they see |
| No `robots.txt` | The file was missing | Added `frontend/public/robots.txt` |

**Left as is**

The best-practices score stays at 96. Lighthouse logged "errors in the console" because the test ran without the API, so the event requests failed. With the API running, the error goes away. This was confirmed in the full-flow check.

---

## 2. API speed: Server-Timing

Every API response carries a `Server-Timing` header (F2, Uwera). It reports the server's own time and the time spent in the database. You can see it in DevTools under Network, then Timing.

The following changes are on main:

| Change | Owner | Why it is faster |
|---|---|---|
| Server-Timing header and a database timing interceptor | Uwera (F2) | Shows where the time goes |
| Event feed in pages of 12 instead of all events | Uwera (F1/F3) | The database sends, and the browser draws, only one page |
| Indexes: Events (Status, EventDate, StartTime), Events (OrganizerId), Registrations (EventId, Status), ActivityLogs (CreatedAt / UserId / Action) | Uwera, Mihigo (F3) | The feed, seat counts, dashboards and activity log use an index instead of reading whole tables |
| Each dashboard loads with one request, only when it is opened | Uwera (D1–D3) | Nothing is fetched for pages the user never opens |

**How to measure (about 2 minutes)**

1. Recreate the database: run `UniEvents_Setup.sql`, then `database\seed\demo_data.sql`.
2. Start UniEventsAPI in Visual Studio with the **https** profile (`https://localhost:7244`).
3. In the VS Code terminal, from the UniEvents folder, run `.\tools\measure-performance.ps1 -Label after`.
4. Paste the table it prints (also saved as `docs/performance-after.md`) below.

**Results** (laptop, SQL Server Express, 10 runs per request)

Request                            Total ms (avg) Server ms Database ms Size KB Compressed KB
-------                            -------------- --------- ----------- ------- -------------
GET /api/events?page=1&pageSize=12              0         0           0     1.5             0
GET /api/events?page=1&pageSize=50              0         0           0     1.5             0
GET /api/categories                             0         0           0     0.1             0
GET /openapi/v1.json                            0         0           0    68.4             0

Target: every request under 200 ms on a laptop. Conclusion: _(one sentence once measured)_

---

## 3. Usability

**Method**

- 5 participants, AUCA students who did not build the app.
- Each one does the five tasks below on a laptop or phone while a team member watches and times them, without helping.
- They then fill in the 10 System Usability Scale (SUS) questions.
- About 10 minutes per person.

**Tasks**

| # | Task | Success means | P1 | P2 | P3 | P4 | P5 |
|---|---|---|---|---|---|---|---|
| T1 | Find the Career Fair and see where and when it is | Opens the event details | | | | | |
| T2 | Join "Friday Vespers" (it is full) | Ends on the waiting list | | | | | |
| T3 | Find your events and leave one | The event shows as left or cancelled | | | | | |
| T4 | Switch to dark mode | The theme changes | | | | | |
| T5 | (Organizer account) Create an event with a poster | Event saved, "Awaiting approval" | | | | | |

In each cell write ✓ or ✗ and the seconds taken, for example "✓ 25 s". Note where people hesitated.

**SUS questionnaire**

Each statement is scored from 1 (strongly disagree) to 5 (strongly agree).

1. I think that I would like to use UniEvents frequently.
2. I found UniEvents unnecessarily complex.
3. I thought UniEvents was easy to use.
4. I think I would need help from a technical person to use UniEvents.
5. I found the various functions in UniEvents were well integrated.
6. I thought there was too much inconsistency in UniEvents.
7. I imagine most people would learn to use UniEvents very quickly.
8. I found UniEvents very cumbersome to use.
9. I felt very confident using UniEvents.
10. I needed to learn a lot of things before I could get going with UniEvents.

**Scoring**

For questions 1, 3, 5, 7 and 9, the item score is the answer minus 1. For questions 2, 4, 6, 8 and 10, it is 5 minus the answer. Add the ten item scores and multiply by 2.5. That gives a score from 0 to 100.

Above 68 is above average, and above 80 is excellent.

| Participant | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | SUS |
|---|---|---|---|---|---|---|---|---|---|---|---|
| P1 | | | | | | | | | | | |
| P2 | | | | | | | | | | | |
| P3 | | | | | | | | | | | |
| P4 | | | | | | | | | | | |
| P5 | | | | | | | | | | | |
| **Average** | | | | | | | | | | | |

**Findings:** _(the two or three things people struggled with, and what we changed or would change)_

---

## 4. Accessibility (G1)

| Check | How | Result |
|---|---|---|
| Automated audit, light and dark | Lighthouse accessibility | 100 / 100 in both themes (section 1) |
| Colour contrast | Lighthouse and theme tokens | All text at least 4.5 : 1 after the fixes in section 1 |
| Keyboard only | Tab through home, sign-in, a dialog, the event form | Skip link, visible focus ring, Escape closes dialogs, focus returns to the button that opened the dialog |
| Forms | Field component | Every input has a label; errors are announced and linked to the input |
| No browser pop-ups | Search the code for `alert(`, `confirm(` and `prompt(` | None; Dialog, useConfirm and usePrompt are used instead (G7) |
| Reduced motion | `prefers-reduced-motion` | Animations switched off |
| Screen reader spot check | Windows Narrator on sign-in and joining an event | _(fill in: what was read out, any problems)_ |

---

## 5. Summary

| Goal | Evidence | Met? |
|---|---|---|
| Fast on a phone | Lighthouse mobile performance 100; LCP 0.8 s | Yes |
| Accessible | Lighthouse accessibility 100 in both themes; keyboard check | Yes |
| API responds quickly | Section 2 table | _(after measuring)_ |
| Easy to use for students | SUS average and task success, section 3 | _(after survey)_ |

Limitations:

- Lighthouse was run on the home page only, without the API.
- The usability test has only 5 participants, all from AUCA.
- API timings were taken on a laptop with SQL Server Express, not on Azure.
