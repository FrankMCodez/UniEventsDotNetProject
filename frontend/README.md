# UniEvents client (React + Vite)

Front end for the UniEvents Web API (UniEventsAPI).

## Run it
1. Start UniEventsAPI in Visual Studio with the **https** launch profile (https://localhost:7244).
   If your port is different, change `API_TARGET` in `vite.config.js`.
2. In a terminal inside this folder:
   ```
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

## Folder map
- `src/services/api.js`         fetch helper: adds the JWT token, reads errors, handles empty (204) answers
- `src/services/AuthService.js` login, register
- `src/services/EventService.js` events, join/leave, organizer actions, poster upload, check-in
- `src/services/AdminService.js` approve/reject, users, categories, report
- `src/App.jsx`                 login gate + menu per role (Student, Organizer, Admin)
- `src/components/`             one file per screen

## How the browser reaches the API
The browser only talks to Vite (http://localhost:5173). Vite forwards `/api` and `/posters`
to the Web API (see `vite.config.js`), so no CORS setup is needed.
