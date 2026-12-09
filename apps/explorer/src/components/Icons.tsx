import type { ReactNode } from "react";

/** Decorative magnifier for the labelled search trigger. */
export function SearchIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

function ControlIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Decorative plus for a labelled zoom-in control. */
export const PlusIcon = () => (
  <ControlIcon>
    <path d="M12 5v14M5 12h14" />
  </ControlIcon>
);

/** Decorative minus for a labelled zoom-out control. */
export const MinusIcon = () => (
  <ControlIcon>
    <path d="M5 12h14" />
  </ControlIcon>
);

/** Decorative globe for a labelled control that shows the whole globe again. */
export const GlobeIcon = () => (
  <ControlIcon>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4c2.5 2.4 2.5 13.6 0 16M12 4c-2.5 2.4-2.5 13.6 0 16" />
  </ControlIcon>
);

/** Decorative rings for a labelled control that shows the whole reporting orbit again. */
export const OrbitIcon = () => (
  <ControlIcon>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3.5" />
    <circle cx="12" cy="12" r="0.6" fill="currentColor" />
  </ControlIcon>
);
