import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { canAdopt } from "./entry";
import { prepareAccess } from "./requirements";
import { adoptPrerenderedSections } from "./components/OnThisPage";

// Match the original production cascade, including the three feature sheets ahead of the base rules.
import "./styles/welcome.css";
import "./styles/simulation-environment.css";
import "./styles/simulations.css";
import "./styles/foundation.css";
import "./styles/styles.css";
import "./styles/overview.css";
import "./styles/directories.css";
import "./styles/records.css";
import "./styles/orbit.css";
import "./styles/department-globes.css";

export async function mountExplorer() {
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
  // matches the path and query. A filter, selection or unknown parameter needs a fresh view.
  const here = window.location.pathname.replace(/(.)\/+$/, "$1");
  const adopt = canAdopt(root.dataset.route, here, window.location.search);
  const pending = prepareAccess(here, window.location.search);
  if (pending) {
    try {
      await pending;
    } catch {
      // A complete static page is still readable when a chunk fails. A fresh
      // view can present the rejected import inside the usual route boundary.
      if (adopt) {
        document.documentElement.removeAttribute("data-arrive");
        return;
      }
    }
  }
  if (adopt) {
    adoptPrerenderedSections(here);
    hydrateRoot(root, app);
  } else {
    createRoot(root).render(app);
  }
}
