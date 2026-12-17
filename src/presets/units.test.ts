import { describe, expect, it } from "vitest"
import { fromScientific, scientific, unitsFor } from "./units"
import { REAL_DATA_PRESETS } from "./presets"

const innerPlanets = REAL_DATA_PRESETS[0]
const earth = innerPlanets.bodies[3]

describe("unitsFor a Real-data preset", () => {
  const units = unitsFor(innerPlanets.scale)

  it("shows the Earth's mass in Inner planets as about 5.97 × 10^24 kg", () => {
    expect(units.mass.unit).toBe("kg")
    const { mantissa, exponent } = scientific(units.mass.show(earth.mass))
    expect(exponent).toBe(24)
    expect(mantissa).toBeCloseTo(5.972, 3)
  })

  it("takes a mass entered as mantissa and exponent in kg", () => {
    // Doubling the Earth's mass doubles its mass in the Scene.
    expect(units.mass.enter(fromScientific(1.1944, 25)) / earth.mass).toBeCloseTo(2, 6)
  })

  it("takes speed in km/s: entering 29.8 km/s gives the Earth's starting speed", () => {
    expect(units.speed.unit).toBe("km/s")
    const earthSpeed = Math.hypot(earth.velocity.x, earth.velocity.y)
    expect(units.speed.enter(29.78) / earthSpeed).toBeCloseTo(1, 3)
  })
})

describe("unitsFor an Illustrative preset", () => {
  const units = unitsFor(undefined)

  it("shows and takes speed in px/s, with 60 steps per second", () => {
    expect(units.speed.unit).toBe("px/s")
    expect(units.speed.show(2)).toBe(120)
    expect(units.speed.enter(120)).toBe(2)
  })

  it("leaves mass in simulation units", () => {
    expect(units.mass.unit).toBe("u")
    expect(units.mass.show(250)).toBe(250)
    expect(units.mass.enter(250)).toBe(250)
  })
})

describe("scientific", () => {
  it("splits a value into a mantissa from 1 to 10 and a power of ten", () => {
    expect(scientific(1000)).toEqual({ mantissa: 1, exponent: 3 })
    expect(scientific(0.05)).toEqual({ mantissa: 5, exponent: -2 })
    expect(scientific(0)).toEqual({ mantissa: 0, exponent: 0 })
  })
})
