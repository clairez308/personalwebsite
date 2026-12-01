// One five-point star, shared by the hero's zoom star (SVG) and the mask that
// punches the same star-shaped hole through the hero. Keeping one source means
// the hole always lines up with the star it grows out of.

export const STAR_INNER_RATIO = 0.4;

export function starPoints(cx = 50, cy = 50, outer = 48, ratio = STAR_INNER_RATIO): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : outer * ratio;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}
