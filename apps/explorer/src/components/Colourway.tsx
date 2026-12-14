import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

const options = ["ultramarine", "green", "aubergine"];

/** Temporary review control. The first option is also the CSS and static HTML default. */
export function Colourway() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [review, setReview] = useState(false);
  const [current, setCurrent] = useState(options[0]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const query = params.get("colourway");
    const root = document.documentElement;
    let choice = root.dataset.colourway;
    try {
      choice = sessionStorage.getItem("colourway") ?? choice;
      if (query && options.includes(query)) sessionStorage.setItem("colourway", query);
    } catch {
      // A blocked storage API still allows previews and in-app navigation.
    }
    if (query && options.includes(query)) choice = query;
    root.dataset.colourway = choice && options.includes(choice) ? choice : "ultramarine";
    setCurrent(root.dataset.colourway);
    setReview(params.has("review"));
  }, [search]);

  if (!review) return null;
  return (
    <select
      aria-label="Review colourway"
      className="colourway"
      value={current}
      onChange={(event) => {
        const params = new URLSearchParams(search);
        params.set("colourway", event.target.value);
        navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
      }}
    >
      {options.map((key) => (
        <option key={key} value={key}>
          {key === "green" ? "Bottle green" : key[0]!.toUpperCase() + key.slice(1)}
        </option>
      ))}
    </select>
  );
}
