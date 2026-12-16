/** Canvas background colour (Bootstrap's dark theme body colour). */
export const BACKGROUND = "#212529"

/** Body colours, chosen to be distinguishable from each other and to stand out on BACKGROUND. */
export const PALETTE = [
  "#ffd43b", // yellow
  "#4dabf7", // blue
  "#ff6b6b", // red
  "#69db7c", // green
  "#da77f2", // violet
  "#ffa94d", // orange
  "#3bc9db", // cyan
  "#f783ac", // pink
] as const

/** The colour of the Body at `index` in its Scene: the next palette colour, wrapping round. */
export function bodyColour(index: number): string {
  return PALETTE[index % PALETTE.length]
}

/** Opacity (0–255) of point `index` in a trail of `length` points, oldest first: older points are fainter. */
export function trailAlpha(index: number, length: number): number {
  return ((index + 1) / length) * 255
}
