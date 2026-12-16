import { describe, expect, it } from "vitest"
import { bodyReadouts } from "./readouts"

describe("bodyReadouts", () => {
  it("reports speed, acceleration and net force of a Body from the current Scene, in simulation units", () => {
    // Masses 1 and 2, 1 px apart, G = 1, no softening: each feels a pull of 1 * 2 / 1² = 2 u.
    const light = { mass: 1, position: { x: 0, y: 0 }, velocity: { x: 3, y: 4 } }
    const heavy = { mass: 2, position: { x: 1, y: 0 }, velocity: { x: 0, y: 0 } }

    const readouts = bodyReadouts([light, heavy], heavy, 1, 0)

    expect(readouts).toEqual([
      { label: "Speed", value: 0, unit: "px/s" },
      { label: "Acceleration", value: 1, unit: "px/s²" },
      { label: "Net force", value: 2, unit: "u" },
    ])
    expect(bodyReadouts([light, heavy], light, 1, 0).find(r => r.label === "Speed")?.value).toBe(5)
  })
})
