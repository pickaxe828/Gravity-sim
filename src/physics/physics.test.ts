import { describe, expect, it } from "vitest"
import { step, totalMomentum, type BodyState } from "./physics"

describe("step", () => {
  it("updates velocity first, then moves position by the new velocity (semi-implicit Euler)", () => {
    // Two unit masses 1 apart with G = 1 pull on each other with force 1.
    const bodies = [
      { mass: 1, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
      { mass: 1, position: { x: 1, y: 0 }, velocity: { x: 0, y: 0 } },
    ]

    const [a, b] = step(bodies, { dt: 1, G: 1 })

    expect(a.velocity).toEqual({ x: 1, y: 0 })
    expect(a.position).toEqual({ x: 1, y: 0 })
    expect(b.velocity).toEqual({ x: -1, y: 0 })
    expect(b.position).toEqual({ x: 0, y: 0 })
  })

  it("conserves the total momentum of an isolated Scene over many steps", () => {
    // The app's starting Scene: a star, a planet and a moon, plus a fourth wandering Body.
    let bodies: BodyState[] = [
      { mass: 250, position: { x: 400, y: 400 }, velocity: { x: 0, y: 0 } },
      { mass: 10, position: { x: 400, y: 100 }, velocity: { x: 2, y: 0 } },
      { mass: 0.25, position: { x: 400, y: 82 }, velocity: { x: 3, y: 0 } },
      { mass: 1, position: { x: 700, y: 650 }, velocity: { x: -1, y: 0.5 } },
    ]
    // Hand-computed: 10 * 2 + 0.25 * 3 + 1 * -1 = 19.75 in x; 1 * 0.5 = 0.5 in y.
    const expected = { x: 19.75, y: 0.5 }
    expect(totalMomentum(bodies)).toEqual(expected)

    for (let i = 0; i < 5000; i++) bodies = step(bodies)

    const momentum = totalMomentum(bodies)
    expect(momentum.x).toBeCloseTo(expected.x, 6)
    expect(momentum.y).toBeCloseTo(expected.y, 6)
    // The Scene really did evolve.
    expect(bodies[1].position).not.toEqual({ x: 400, y: 100 })
  })

  it("moves a lone Body in a straight line at constant velocity", () => {
    const [body] = step([{ mass: 3, position: { x: 1, y: 2 }, velocity: { x: 0.5, y: -1 } }], { dt: 2 })

    expect(body.velocity).toEqual({ x: 0.5, y: -1 })
    expect(body.position).toEqual({ x: 2, y: 0 })
  })
})
