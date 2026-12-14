import { useState } from "react";
import { views, href, num, type View } from "./design";
import { asOf, p, id } from "./content";
const columns = [
  ["today", "Today", "Live Explorer"],
  ["register", "Register", "Annual report"],
  ["counsel", "Counsel", "Partner’s dossier"],
  ["dispatch", "Dispatch", "Data desk"],
] as const;
const titles: Record<View, string> = {
  home: "Home",
  people: "People",
  person: "Person",
  engagement: "Engagement",
  statement: "Statement of work",
  organization: "Organization",
  specimen: "Specimen",
};
const notes: Partial<Record<View, string>> = {
  person: p.displayName,
  engagement: id,
  statement: id,
  people: "Everyone employed",
  specimen: "Type, colour and controls",
};
export function Sheet() {
  const [width, pick] = useState(1440);
  const [full, set] = useState(false);
  return (
    <main className={"sheet" + (width === 390 ? " narrow" : "") + (full ? " full" : "")}>
      <header>
        <div>
          Osorio <span> / </span> Explorer
        </div>
        <time>{asOf}</time>
      </header>
      <div className="sheetTitle">
        <h1>Design studies</h1>
        <p>
          Choose a page to open the responsive study. Use the captures to compare the same record at a fixed width.
        </p>
      </div>
      <div className="switches">
        <div>
          {[1440, 390].map((w) => (
            <button key={w} aria-pressed={width === w} onClick={() => pick(w)}>
              {w} px
            </button>
          ))}
          <button aria-pressed={full} onClick={() => set(!full)}>
            Full length
          </button>
        </div>
        <nav aria-label="Jump to page">
          {views.map((page) => (
            <a key={page} href={"#" + page}>
              {titles[page]}
            </a>
          ))}
        </nav>
      </div>
      <div className="columns">
        {columns.map(([k, name, genre]) => (
          <div key={k}>
            <strong>{name}</strong> {genre}
          </div>
        ))}
      </div>
      {views.map((page, i) => (
        <section key={page} id={page}>
          <h2>
            <span>{num(i + 1)}</span> {titles[page]} <small>{notes[page]}</small>
          </h2>
          <div className="comparisonRow">
            {columns.map(([k, name]) => {
              const image = "./screenshots/" + k + "/" + page + "-" + width + ".png";
              if (k === "today" && page === "specimen")
                return (
                  <div className="absent" key={k}>
                    Today’s Explorer has no specimen.
                  </div>
                );
              const url = k === "today" ? image : href(k, page);
              return (
                <div className="print" key={k}>
                  <a className="preview" href={url} aria-label={name + " · " + titles[page]}>
                    <img alt="" loading={i === 0 ? "eager" : "lazy"} src={image} />
                  </a>
                  <div>
                    <a href={url}>{name}</a>
                    <a href={image}>{width} px PNG</a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <footer>
        Content inventories
        <nav>
          {views
            .filter((page) => page !== "specimen")
            .map((page) => (
              <a key={page} href={"inventory-" + page + ".html"}>
                {titles[page]}
              </a>
            ))}
        </nav>
      </footer>
    </main>
  );
}
