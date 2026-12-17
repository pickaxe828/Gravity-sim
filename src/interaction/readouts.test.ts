import { describe, expect, it } from "vitest"
import { bodyReadouts } from "./readouts"
import { unitsFor } from "../presets/units"
import { REAL_DATA_PRESETS } from "../presets/presets"

describe("bodyReadouts", () => {
  it("reports speed, acceleration and net force of a Body from the current Scene, per second at 60 steps/s", () => {
    // Masses 1 and 2, 1 px apart, G = 1, no softening: each feels a pull of 1 * 2 / 1² = 2 u.
    // Velocities are px per step; 60 steps run each second.
    const light = { mass: 1, position: { x: 0, y: 0 }, velocity: { x: 3, y: 4 } }
    const heavy = { mass: 2, position: { x: 1, y: 0 }, velocity: { x: 0, y: 0 } }

    const readouts = bodyReadouts([light, heavy], heavy, 1, 0)

    expect(readouts).toEqual([
      { label: "Speed", value: 0, unit: "px/s" },
      { label: "Acceleration", value: 3600, unit: "px/s²" },
      { label: "Net force", value: 2, unit: "u" },
    ])
    expect(bodyReadouts([light, heavy], light, 1, 0).find(r => r.label === "Speed")?.value).toBe(300)
  })

  it("reports the Earth's speed in Inner planets as about 29.8 km/s, and its pull in real units", () => {
    const innerPlanets = REAL_DATA_PRESETS[0]
    const earth = innerPlanets.bodies[3]
    const readouts = bodyReadouts(innerPlanets.bodies, earth, innerPlanets.G, undefined, unitsFor(innerPlanets.scale))

    const speed = readouts.find(r => r.label === "Speed")!
    expect(speed.unit).toBe("km/s")
    expect(speed.value).toBeCloseTo(29.8, 1)
    // The Sun pulls the Earth at about 5.9 mm/s², a force of about 3.5 × 10^22 N; the other planets barely add to it.
    const acceleration = readouts.find(r => r.label === "Acceleration")!
    expect(acceleration.unit).toBe("m/s²")
    expect(acceleration.value).toBeCloseTo(0.00593, 4)
    const force = readouts.find(r => r.label === "Net force")!
    expect(force.unit).toBe("N")
    expect(force.value / 1e22).toBeCloseTo(3.54, 1)
  })
})
