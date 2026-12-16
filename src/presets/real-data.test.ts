import { describe, expect, it } from "vitest"
import { PresetLoader, REAL_DATA_PRESETS, type Preset } from "./presets"
import { step, type BodyState } from "../physics/physics"
import { realSeconds } from "./scale"

const DAY = 86_400

function preset(name: string): Preset {
  const found = REAL_DATA_PRESETS.find(p => p.name === name)
  if (!found) throw new Error(`No Preset named ${name}`)
  return found
}

/**
 * Runs the Preset until the orbiting Body (index 1) has swept one full turn around the central one (index 0),
 * and returns how many physics steps that took, interpolating the final fraction of a step.
 */
function stepsForOneOrbit(p: Preset): number {
  let bodies: BodyState[] = new PresetLoader().load(p, { x: 400, y: 300 })
  const angle = (b: readonly BodyState[]) =>
    Math.atan2(b[1].position.y - b[0].position.y, b[1].position.x - b[0].position.x)
  let swept = 0
  let previous = angle(bodies)
  for (let i = 1; i < 100_000; i++) {
    bodies = step(bodies, { G: p.G })
    const now = angle(bodies)
    let delta = now - previous
    if (delta > Math.PI) delta -= 2 * Math.PI
    if (delta < -Math.PI) delta += 2 * Math.PI
    previous = now
    if (Math.abs(swept + delta) >= 2 * Math.PI) {
      return i - 1 + (2 * Math.PI - Math.abs(swept)) / Math.abs(delta)
    }
    swept += delta
  }
  throw new Error("No full orbit")
}

describe("Sun & Earth", () => {
  it("takes one sidereal year (365.256 days) of simulated time for Earth to go round the Sun", () => {
    const p = preset("Sun & Earth")
    const days = realSeconds(stepsForOneOrbit(p), p.scale!) / DAY
    expect(Math.abs(days - 365.256) / 365.256).toBeLessThan(0.01)
  })
})

describe("Earth & Moon", () => {
  it("takes one sidereal month (27.322 days) of simulated time for the Moon to go round the Earth", () => {
    const p = preset("Earth & Moon")
    const days = realSeconds(stepsForOneOrbit(p), p.scale!) / DAY
    expect(Math.abs(days - 27.322) / 27.322).toBeLessThan(0.01)
  })
})
