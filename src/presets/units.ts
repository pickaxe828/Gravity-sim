/**
 * The units the panel shows and takes: one set for a Real-data preset (via its Scale) and one for Illustrative
 * presets (simulation units). Readouts and edit fields both go through here, so they always agree.
 *
 * The Scene stores velocities in px per physics step and accelerations in px per step², so even simulation
 * units are converted to per-second values with STEPS_PER_SECOND.
 */

import { STEPS_PER_SECOND } from "../physics/timestep"
import type { Scale } from "./scale"

/** One quantity as the panel shows it: its unit, and conversions between the Scene's value and the shown one. */
export interface Quantity {
  unit: string
  /** The shown value for a value stored in the Scene. */
  show(value: number): number
  /** The value to store in the Scene for a shown (typed) value. */
  enter(shown: number): number
}

/**
 * Display units: what the panel labels values with and how it converts them. Chosen from a Preset's Scale by
 * `unitsFor`, but not the Scale itself: the Scale says how the simulation maps to reality, Units only how to show it.
 */
export interface Units {
  /** True when values are real-world ones from a Scale. */
  real: boolean
  mass: Quantity
  speed: Quantity
  acceleration: Quantity
  force: Quantity
}

const linear = (unit: string, factor: number): Quantity => ({
  unit,
  show: value => value * factor,
  enter: shown => shown / factor,
})

/** Units for a Scene loaded from a Preset with this Scale, or simulation units when there is none. */
export function unitsFor(scale?: Scale): Units {
  if (!scale) {
    return {
      real: false,
      mass: linear("u", 1),
      speed: linear("px/s", STEPS_PER_SECOND),
      acceleration: linear("px/s²", STEPS_PER_SECOND ** 2),
      force: linear("u", 1),
    }
  }
  const metresPerSecondSquared = scale.metresPerPx / scale.secondsPerStep ** 2
  return {
    real: true,
    mass: linear("kg", scale.kgPerMassUnit),
    speed: linear("km/s", scale.metresPerPx / scale.secondsPerStep / 1000),
    acceleration: linear("m/s²", metresPerSecondSquared),
    force: linear("N", metresPerSecondSquared * scale.kgPerMassUnit),
  }
}

/** A positive value as mantissa × 10^exponent, with 1 ≤ mantissa < 10 (0 gives 0 × 10^0). */
export function scientific(value: number): { mantissa: number; exponent: number } {
  if (value === 0 || !Number.isFinite(value)) return { mantissa: value, exponent: 0 }
  let exponent = Math.floor(Math.log10(Math.abs(value)))
  let mantissa = value / 10 ** exponent
  // Guard against log10 rounding (e.g. 1000 → 9.999… × 10^2).
  if (Math.abs(mantissa) >= 10) { mantissa /= 10; exponent += 1 }
  if (Math.abs(mantissa) < 1) { mantissa *= 10; exponent -= 1 }
  return { mantissa, exponent }
}

/** The value written as mantissa × 10^exponent. */
export function fromScientific(mantissa: number, exponent: number): number {
  return mantissa * 10 ** exponent
}
