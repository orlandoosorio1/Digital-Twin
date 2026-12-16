import { GlobeIcon, MinusIcon, OrbitIcon, PlusIcon } from "./Icons";

type Props = {
  drawing: "globe" | "orbit";
  zoomed: boolean;
  closest: boolean;
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
};

/** Keep the buttons focusable at both ends of the range. Each drawing's
 * controller limits the next step to its own camera bounds. */
export function ZoomControls({ drawing, zoomed, closest, zoomIn, zoomOut, reset }: Props) {
  return (
    <div className={drawing + "-controls"} role="group" aria-label={drawing === "globe" ? "Globe zoom" : "Orbit zoom"}>
      <button type="button" aria-label="Zoom in" aria-disabled={closest} onClick={zoomIn}>
        <PlusIcon />
      </button>
      <button type="button" aria-label="Zoom out" aria-disabled={!zoomed} onClick={zoomOut}>
        <MinusIcon />
      </button>
      <button type="button" aria-label={"Show the whole " + drawing} aria-disabled={!zoomed} onClick={reset}>
        {drawing === "globe" ? <GlobeIcon /> : <OrbitIcon />}
      </button>
    </div>
  );
}
