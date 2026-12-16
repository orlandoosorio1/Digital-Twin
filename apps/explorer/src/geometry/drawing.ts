/** Numeric conventions shared by the two zoomable drawings. */
export const tenth = (n: number) => Math.round(n * 10) / 10;
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const isWhole = (zoom: number) => zoom < 1.0001;
