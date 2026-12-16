import { DEFAULT_G, DEFAULT_SOFTENING, pairwiseForces, sumForces, type BodyState } from "../physics/physics"

/** One read-only value shown in the panel for the selected Body. */
export interface Readout {
  label: string
  value: number
  unit: string
}

const magnitude = (v: { x: number; y: number }) => Math.hypot(v.x, v.y)

/**
 * Live values for `body`, computed from the Scene as it is now (so they stay right while paused
 * and after a drag). Units are simulation units: px, one step counts as one second, and u for force.
 */
export function bodyReadouts(
  bodies: readonly BodyState[],
  body: BodyState,
  G: number = DEFAULT_G,
  softening: number = DEFAULT_SOFTENING,
): Readout[] {
  const index = bodies.indexOf(body)
  const netForce = index < 0 ? { x: 0, y: 0 } : sumForces(pairwiseForces(bodies, G, softening)[index])
  const force = magnitude(netForce)
  return [
    { label: "Speed", value: magnitude(body.velocity), unit: "px/s" },
    { label: "Acceleration", value: force / body.mass, unit: "px/s²" },
    { label: "Net force", value: force, unit: "u" },
  ]
}
