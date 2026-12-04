import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API must run with the "https" launch profile of UniEventsAPI
// (see UniEventsAPI/Properties/launchSettings.json). Change the port here if yours is different.
const API_TARGET = "https://localhost:7244";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser talks to Vite (same origin), and Vite forwards /api and /posters to the API.
    // So no CORS setup is needed and the self-signed https certificate is accepted (secure: false).
    proxy: {
      "/api": { target: API_TARGET, secure: false, changeOrigin: true },
      "/posters": { target: API_TARGET, secure: false, changeOrigin: true },
    },
  },
  // Front-end tests (npm test) run in a simulated browser.
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.js",
  },
});
