import { describe, expect, it } from "vitest"
import { PresetLoader, REAL_DATA_PRESETS, type Preset } from "./presets"
import { step, type BodyState } from "../physics/physics"
import { DAY, realSeconds } from "./scale"

function preset(name: string): Preset {
  const found = REAL_DATA_PRESETS.find(p => p.name === name)
  if (!found) throw new Error(`No Preset named ${name}`)
  return found
}

/**
 * Runs the Preset until the Body at `index` has swept one full turn around the central one (index 0),
 * and returns how many physics steps that took, interpolating the final fraction of a step.
 */
function stepsForOneOrbit(p: Preset, index: number): number {
  let bodies: BodyState[] = new PresetLoader().load(p, { x: 400, y: 300 })
  const angle = (b: readonly BodyState[]) =>
    Math.atan2(b[index].position.y - b[0].position.y, b[index].position.x - b[0].position.x)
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

describe("Inner planets", () => {
  // Real sidereal periods. Only G and the Scale are set from real data; the periods come out of the physics.
  it.each([
    ["Mercury", 1, 87.969],
    ["Venus", 2, 224.701],
    ["the Earth", 3, 365.256],
    ["Mars", 4, 686.98],
  ] as const)("takes %s its real period of simulated time to go round the Sun", (_, index, realDays) => {
    const p = preset("Inner planets")
    const days = realSeconds(stepsForOneOrbit(p, index), p.scale!) / DAY
    expect(Math.abs(days - realDays) / realDays).toBeLessThan(0.01)
  })
})
