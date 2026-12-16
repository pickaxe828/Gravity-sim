import { DEFAULT_G, DEFAULT_SOFTENING, pairwiseForces, sumForces, type BodyState } from "../physics/physics"
import { unitsFor, type Units } from "../presets/units"

/** One read-only value shown in the panel for the selected Body. */
export interface Readout {
  label: string
  value: number
  unit: string
}

const magnitude = (v: { x: number; y: number }) => Math.hypot(v.x, v.y)

/**
 * Live values for `body`, computed from the Scene as it is now (so they stay right while paused
 * and after a drag), in `units`: real units for a Real-data preset, simulation units (px/s, px/s², u) otherwise.
 */
export function bodyReadouts(
  bodies: readonly BodyState[],
  body: BodyState,
  G: number = DEFAULT_G,
  softening: number = DEFAULT_SOFTENING,
  units: Units = unitsFor(),
): Readout[] {
  const index = bodies.indexOf(body)
  const netForce = index < 0 ? { x: 0, y: 0 } : sumForces(pairwiseForces(bodies, G, softening)[index])
  const force = magnitude(netForce)
  return [
    { label: "Speed", value: units.speed.show(magnitude(body.velocity)), unit: units.speed.unit },
    { label: "Acceleration", value: units.acceleration.show(force / body.mass), unit: units.acceleration.unit },
    { label: "Net force", value: units.force.show(force), unit: units.force.unit },
  ]
}
