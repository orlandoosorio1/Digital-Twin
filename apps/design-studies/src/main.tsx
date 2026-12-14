import "./sheet.css";
import "./common.css";
import "./layout.css";
import "./register.css";
import "./annual.css";
import "./counsel.css";
import "./dispatch.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { lookup } from "./pages";
const { title, body } = lookup(
  location.pathname
    .split("/")
    .pop()!
    .replace(/\.html$/, ""),
);
document.title = title;
const root = document.getElementById("root")!;
if (root.hasChildNodes()) hydrateRoot(root, body);
else createRoot(root).render(body);
