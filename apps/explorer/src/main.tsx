import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import "./foundation.css";
import "./styles.css";
import "./overview.css";
import "./directories.css";
import "./records.css";

export function mountExplorer() {
  const root = document.getElementById("root");
  if (!root) throw new Error("The page has no #root element.");

  // Early builds used hash URLs (#/people/EMP-000006). Rewrite any such link to its clean form, so old bookmarks and
  // shared links still open the right page.
  if (window.location.hash.startsWith("#/")) {
    window.history.replaceState(null, "", window.location.hash.slice(1));
  }

  // Clean URLs (/people/EMP-000006). The host must answer every path with index.html: see vercel.json.
  createRoot(root).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
