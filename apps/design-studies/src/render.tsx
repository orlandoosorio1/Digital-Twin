import { renderToString } from "react-dom/server";
import { lookup, routes } from "./pages";
export function render() {
  return ["index", ...Object.keys(routes())].map((path) => {
    const { title, body } = lookup(path);
    return { path, title, html: renderToString(body) };
  });
}
