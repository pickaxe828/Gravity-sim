import { describe, expect, it } from "vitest"
import { step, totalEnergy, totalMomentum, type BodyState } from "./physics"

describe("step", () => {
  it("advances by one velocity Verlet step: half kick, drift, half kick with the new forces", () => {
    // Two unit masses 1 apart with G = 1, no softening, dt = 0.5. Worked by hand:
    // a = 1 -> half-kick v = 0.25 -> drift x = 0.125 (and 0.875), now 0.75 apart
    // -> new a = 1 / 0.75^2 = 16/9 -> half-kick v = 0.25 + 0.25 * 16/9 = 25/36.
    const bodies = [
      { mass: 1, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
      { mass: 1, position: { x: 1, y: 0 }, velocity: { x: 0, y: 0 } },
    ]

    const [a, b] = step(bodies, { dt: 0.5, G: 1, softening: 0 })

    expect(a.position.x).toBeCloseTo(0.125, 12)
    expect(a.velocity.x).toBeCloseTo(25 / 36, 12)
    expect(b.position.x).toBeCloseTo(0.875, 12)
    expect(b.velocity.x).toBeCloseTo(-25 / 36, 12)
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

  it("keeps the total energy of a two-body orbit within 0.1% over 100 orbits", () => {
    // A planet on an eccentric orbit around a star (app units, G = 5, dt = 1).
    // Vis-viva by hand: mu = 5 * 260 = 1300, semi-major axis ~202.6, period ~502 steps, periapsis ~105.
    let bodies: BodyState[] = [
      { mass: 250, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
      { mass: 10, position: { x: 0, y: -300 }, velocity: { x: 1.5, y: 0 } },
    ]
    const initial = totalEnergy(bodies)
    expect(initial).toBeLessThan(0) // bound orbit

    let maxRelativeError = 0
    let crossings = 0
    for (let i = 0; i < 100 * 502; i++) {
      const before = bodies[1].position.x - bodies[0].position.x
      bodies = step(bodies)
      const after = bodies[1].position.x - bodies[0].position.x
      if (before < 0 && after >= 0) crossings++
      maxRelativeError = Math.max(maxRelativeError, Math.abs((totalEnergy(bodies) - initial) / initial))
    }

    expect(crossings).toBeGreaterThanOrEqual(99) // really ~100 orbits
    expect(maxRelativeError).toBeLessThan(0.001)
  })

  it("softens gravity so a near-head-on pass produces bounded speeds", () => {
    // A light Body dropped from rest almost straight at a star, missing its centre by 0.01.
    // Unsoftened, it would come within ~0.01 of the star and leave at a speed of hundreds.
    let bodies: BodyState[] = [
      { mass: 250, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
      { mass: 1, position: { x: 0.01, y: -200 }, velocity: { x: 0, y: 0 } },
    ]

    let maxSpeed = 0
    for (let i = 0; i < 300; i++) {
      bodies = step(bodies)
      maxSpeed = Math.max(maxSpeed, Math.hypot(bodies[1].velocity.x, bodies[1].velocity.y))
    }

    // It does fall through and accelerate a lot...
    expect(maxSpeed).toBeGreaterThan(5)
    // ...but stays bounded: free fall from rest at 200 can reach at most sqrt(2 * G * M / r_min) = 50
    // even for an effective closest distance of 1.
    expect(maxSpeed).toBeLessThan(50)
  })
})

