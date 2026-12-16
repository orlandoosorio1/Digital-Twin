/** Fit the backing store to the measured CSS box without clearing it when
 * nothing changed. Geometry and full-screen fitting stay with the drawing. */
export function sizeCanvas(canvas: HTMLCanvasElement, width: number, height: number, ratio: number) {
  const pixelsWide = Math.round(width * ratio);
  const pixelsHigh = Math.round(height * ratio);
  if (!pixelsWide || !pixelsHigh) return false;
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  return true;
}
