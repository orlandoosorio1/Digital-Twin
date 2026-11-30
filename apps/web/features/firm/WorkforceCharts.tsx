import styles from "./dashboard.module.css";

type Bucket = { id?: string; name: string; headcount: number };

type ChartProps = {
  dimension: "department" | "office";
  pending: boolean;
  buckets: Bucket[];
  selected: string;
  scope: string[];
  onChange: (value: string) => void;
};

export function WorkforceChart({ dimension, pending, buckets, selected, scope, onChange }: ChartProps) {
  // The API ranks every bucket, including empty ones, against the other filters.
  const largest = buckets[0]?.headcount || 1;
  const headingId = dimension + "-chart-heading";

  return <section className={styles.chart} data-dimension={dimension} aria-labelledby={headingId}>
    <header className={styles.chartHeader}>
      <h2 id={headingId}>By {dimension}</h2>
      <span>{pending ? "Updating…" : "Employees"}</span>
    </header>
    <p className={styles.scope}>{[dimension === "department" ? "All departments" : "All offices", ...scope].join(" · ")}</p>
    <ul className={styles.bars}>
      {buckets.map(bucket => {
        const value = bucket.id ?? bucket.name;
        const active = selected === value;
        const count = bucket.headcount.toLocaleString("en-US");
        return <li key={value}>
          <button type="button" className={styles.barButton} aria-pressed={active}
            aria-label={pending ? bucket.name : `${bucket.name}, ${count} ${bucket.headcount === 1 ? "employee" : "employees"}`}
            onClick={() => onChange(active ? "" : value)}>
            <span className={styles.barName}>{bucket.name}</span>
            <span className={styles.barTrack} aria-hidden="true">
              {!pending && <span style={{ width: (100 * bucket.headcount / largest) + "%" }} />}
            </span>
            <span className={styles.barValue}>{pending ? "…" : count}</span>
          </button>
        </li>;
      })}
    </ul>
  </section>;
}
