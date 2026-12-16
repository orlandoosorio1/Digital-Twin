// A scene can stop, continue, or skip a refresh without advancing its own
// clock. The overview uses the last option to limit its gentle idle spin.
export type FrameResult = boolean | "skip" | void;

export function drawingFrames(
  surface: Element,
  paint: (time: number, previous: number) => FrameResult,
  onMotionChange: (reduced: boolean) => void,
) {
  const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let visible = true;
  let live = true;
  let request: number | null = null;
  let last = 0;

  function wake() {
    if (live && visible && request === null) request = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    request = null;
    if (!live) return;
    const again = paint(now, last);
    if (again !== "skip") last = again && visible ? now : 0;
    if (again) wake();
  }

  function cancel() {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
  }

  function motion() {
    if (!live) return;
    onMotionChange(media?.matches ?? false);
    wake();
  }

  const visibility =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          if (!live) return;
          // This observer tracks one surface. A quick scroll can queue both edges.
          visible = entries.at(-1)?.isIntersecting ?? true;
          if (visible) wake();
          else {
            cancel();
            last = 0;
          }
        });

  // A window moved to another display can keep exactly the same CSS size.
  let density: MediaQueryList | undefined;
  function watchDensity() {
    if (!live) return;
    density?.removeEventListener("change", watchDensity);
    density = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    density?.addEventListener("change", watchDensity);
    wake();
  }

  visibility?.observe(surface);
  media?.addEventListener("change", motion);
  watchDensity();
  return {
    reduced: media?.matches ?? false,
    wake,
    // Full-screen layout changes must redraw before the browser can display
    // a new size with the previous frame stretched over it.
    drawNow(now: number) {
      cancel();
      draw(now);
    },
    dispose() {
      live = false;
      cancel();
      visibility?.disconnect();
      media?.removeEventListener("change", motion);
      density?.removeEventListener("change", watchDensity);
    },
  };
}
