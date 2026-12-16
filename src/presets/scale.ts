/**
 * Scale: how simulation quantities correspond to real ones, for a Real-data preset.
 * Plain data, so readouts and edit fields can convert px, steps and mass units into real units.
 *
 * Simulation units: distance in px, time in physics steps (STEPS_PER_SECOND steps per second on screen),
 * mass in the app's mass units. Velocities are therefore px per step, not px per second.
 */

import { STEPS_PER_SECOND } from "../physics/timestep"

/** Seconds in a day. */
export const DAY = 86_400

export interface Scale {
  /** Real metres represented by one px. */
  metresPerPx: number
  /** Real seconds that pass during one physics step. */
  secondsPerStep: number
  /** Real kilograms represented by one mass unit. */
  kgPerMassUnit: number
}

/** Real seconds that pass during `steps` physics steps. */
export function realSeconds(steps: number, scale: Scale): number {
  return steps * scale.secondsPerStep
}

/** Real seconds that pass during one second of running simulation on screen. */
export function realSecondsPerScreenSecond(scale: Scale): number {
  return scale.secondsPerStep * STEPS_PER_SECOND
}
