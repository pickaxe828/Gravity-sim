import { describe, expect, it } from "vitest"
import { bodyRadius, isPointOnBody } from "./size"

describe("bodyRadius", () => {
  it("draws a star-mass Body (mass 250) about 140 px across", () => {
    expect(bodyRadius(250) * 2).toBeCloseTo(140, 0)
  })

  it("grows with the cube root of mass: 8x the mass doubles the radius", () => {
    expect(bodyRadius(2000)).toBeCloseTo(2 * bodyRadius(250), 6)
  })

  it("never draws a Body smaller than 32 px across", () => {
    expect(bodyRadius(1) * 2).toBe(32)
    expect(bodyRadius(0.25) * 2).toBe(32)
  })
})

describe("isPointOnBody", () => {
  // A star-mass Body is drawn 140 px across, so its edge is 70 px from its centre.
  const star = { mass: 250, position: { x: 400, y: 400 } }

  it("hits a point just inside the drawn edge", () => {
    expect(isPointOnBody(star, { x: 469, y: 400 })).toBe(true)
  })

  it("misses a point just outside the drawn edge", () => {
    expect(isPointOnBody(star, { x: 400, y: 471 })).toBe(false)
  })

  it("uses the minimum size for light Bodies", () => {
    const moon = { mass: 0.25, position: { x: 0, y: 0 } }
    expect(isPointOnBody(moon, { x: 15, y: 0 })).toBe(true)
    expect(isPointOnBody(moon, { x: 17, y: 0 })).toBe(false)
  })
})
