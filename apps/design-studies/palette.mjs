// Full-severity Machado, Oliveira & Fernandes matrices on linear sRGB.
// Compare practice pairs in OKLab after clipping back into display gamut.
const simulations = {
  typical: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
function lab(hex, m) {
  const rgb = hex
    .replace("#", "")
    .match(/../g)
    .map((s) => {
      const x = parseInt(s, 16) / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
  const [r, g, b] = [0, 3, 6].map((i) =>
    Math.min(
      1,
      Math.max(
        0,
        rgb.reduce((v, x, j) => v + m[i + j] * x, 0),
      ),
    ),
  );
  const l = Math.cbrt(0.412221 * r + 0.536333 * g + 0.051446 * b),
    a = Math.cbrt(0.211903 * r + 0.6807 * g + 0.107397 * b),
    s = Math.cbrt(0.088302 * r + 0.281719 * g + 0.629979 * b);
  return [
    0.210454 * l + 0.793618 * a - 0.004072 * s,
    1.977998 * l - 2.428592 * a + 0.450594 * s,
    0.025904 * l + 0.782772 * a - 0.808676 * s,
  ];
}
export function distances(colors) {
  return Object.entries(simulations).map(([name, m]) => {
    const coords = colors.map((c) => lab(c, m));
    let min = Infinity,
      pair;
    coords.forEach((a, i) =>
      coords.slice(0, i).forEach((b, j) => {
        const dist = Math.hypot(...a.map((x, k) => x - b[k]));
        if (dist < min) {
          min = dist;
          pair = [colors[j], colors[i]];
        }
      }),
    );
    return { name, min, pair };
  });
}
