/** Diameter in px of a star-mass Body (mass 250), which sets the scale for every Body. */
const starMass = 250
const starDiameter = 140
/** No Body is drawn smaller than this, so light Bodies stay visible and easy to grab. */
const minDiameter = 32

/**
 * On-screen radius in px of a Body of the given mass, as if every Body had the same density:
 * the radius grows with the cube root of mass, down to a minimum size.
 */
export function bodyRadius(mass: number): number {
  return Math.max(minDiameter, starDiameter * Math.cbrt(mass / starMass)) / 2
}

/** Whether a point (e.g. the mouse) lies on a Body as drawn, using the same radius as drawing. */
export function isPointOnBody(
  body: { mass: number; position: { x: number; y: number } },
  point: { x: number; y: number },
): boolean {
  return Math.hypot(point.x - body.position.x, point.y - body.position.y) < bodyRadius(body.mass)
}
