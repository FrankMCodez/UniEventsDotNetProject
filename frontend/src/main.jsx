import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./theme/theme.css";
import "./index.css";
import { applyTheme, getInitialTheme } from "./theme/theme";

// Set dark/light before the first paint, so the page does not flash in the wrong colours.
applyTheme(getInitialTheme());

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
