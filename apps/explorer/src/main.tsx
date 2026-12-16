import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { adoptPrerenderedSections } from "./components/OnThisPage";
import "./foundation.css";
import "./styles.css";
import "./overview.css";
import "./directories.css";
import "./records.css";
import "./orbit.css";
import "./department-globes.css";

export function mountExplorer() {
  const root = document.getElementById("root");
  if (!root) throw new Error("The page has no #root element.");

  // Early builds used hash URLs (#/people/EMP-000006). Rewrite any such link to its clean form, so old bookmarks and
  // shared links still open the right page.
  if (window.location.hash.startsWith("#/")) {
    window.history.replaceState(null, "", window.location.hash.slice(1));
  }

  // Clean URLs (/people/EMP-000006). The host must answer every path with HTML: see vercel.json.
  const app = (
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );

  // Built pages arrive already rendered for their address (plugins/prerender.ts). The app adopts that HTML when it
  // was rendered for this very address. Otherwise, as for a filtered list, search results or an unknown address, the
  // host sent the nearest page or the empty shell, and the app renders afresh, replacing whatever HTML was there.
  const here = window.location.pathname.replace(/(.)\/+$/, "$1");
  if (root.dataset.route === here && !window.location.search) {
    adoptPrerenderedSections(here);
    hydrateRoot(root, app);
  } else {
    createRoot(root).render(app);
  }
}
