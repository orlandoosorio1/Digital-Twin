import { useEffect, useState } from "react";

/** How long a change takes to roll over, in milliseconds; directories.css times the motion to match. */
const ROLL_MS = 240;

/**
 * Text that rolls over when it changes, such as a count under a filter: the old text slides up and fades while the
 * new slides in after it (directories.css). The old text is hidden from assistive technology, so a live region around
 * it announces only the new. It first renders still, so the server's HTML and hydration match.
 */
export function Rolling({ children }: { children: string }) {
  const [roll, setRoll] = useState({ now: children, was: null as string | null, turn: 0 });
  // A new value starts a turn during render, so the new text never shows unrolled for a frame.
  if (roll.now !== children) setRoll({ now: children, was: roll.now, turn: roll.turn + 1 });

  useEffect(() => {
    if (roll.was === null) return;
    const done = setTimeout(() => setRoll((current) => ({ ...current, was: null })), ROLL_MS);
    return () => clearTimeout(done);
  }, [roll.turn, roll.was]);

  return (
    <span className="rolling">
      <span key={roll.turn} data-rolled={roll.turn ? "" : undefined}>
        {roll.now}
      </span>
      {roll.was !== null && (
        <span key={"was" + roll.turn} className="rolling-was" aria-hidden="true">
          {roll.was}
        </span>
      )}
    </span>
  );
}
