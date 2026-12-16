import { Link } from "react-router";

export function ClosingBand() {
  return (
    <section className="closing-band on-field" aria-labelledby="closing-title">
      <div className="frame">
        <h2 className="visually-hidden" id="closing-title">
          Company records
        </h2>
        <nav aria-label="Explore the data">
          {["People", "Engagements", "Systems", "Documents"].map((name) => (
            <Link key={name} to={"/" + name.toLowerCase()}>
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
