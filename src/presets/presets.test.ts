import { describe, expect, it } from "vitest"
import { ILLUSTRATIVE_PRESETS, PRESETS, PresetLoader, type Preset } from "./presets"
import { step, type BodyState, type Vec2 } from "../physics/physics"
import { bodyRadius } from "../physics/size"

function preset(name: string): Preset {
  const found = ILLUSTRATIVE_PRESETS.find(p => p.name === name)
  if (!found) throw new Error(`No Preset named ${name}`)
  return found
}

function centreOfMass(bodies: readonly BodyState[]): Vec2 {
  const mass = bodies.reduce((sum, b) => sum + b.mass, 0)
  return {
    x: bodies.reduce((sum, b) => sum + b.mass * b.position.x, 0) / mass,
    y: bodies.reduce((sum, b) => sum + b.mass * b.position.y, 0) / mass,
  }
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function run(bodies: readonly BodyState[], steps: number): BodyState[] {
  let state = [...bodies]
  for (let i = 0; i < steps; i++) state = step(state)
  return state
}

const twoBodies: Preset = {
  name: "Test pair",
  kind: "illustrative",
  G: 5,
  bodies: [
    { mass: 10, position: { x: -100, y: 0 }, velocity: { x: 0, y: 1 } },
    { mass: 20, position: { x: 50, y: 20 }, velocity: { x: 0, y: -0.5 } },
  ],
}

describe("PresetLoader", () => {
  it("loads a Preset's Bodies placed around the given centre", () => {
    const loader = new PresetLoader()

    const bodies = loader.load(twoBodies, { x: 400, y: 300 })

    expect(bodies).toEqual([
      { mass: 10, position: { x: 300, y: 300 }, velocity: { x: 0, y: 1 } },
      { mass: 20, position: { x: 450, y: 320 }, velocity: { x: 0, y: -0.5 } },
    ])
    expect(loader.current).toBe(twoBodies)
  })

  it("has nothing to reset to before a Preset is loaded", () => {
    expect(new PresetLoader().reset({ x: 0, y: 0 })).toBeNull()
  })

  it("resets to the start of the last loaded Preset, discarding edits and motion", () => {
    const loader = new PresetLoader()
    const loaded = loader.load(twoBodies, { x: 400, y: 300 })
    // The Scene runs and a Body gets dragged: the loaded states are changed in place.
    loaded[0].position.x = 999
    loaded[1].velocity.y = 42

    const reset = loader.reset({ x: 400, y: 300 })

    expect(reset).toEqual([
      { mass: 10, position: { x: 300, y: 300 }, velocity: { x: 0, y: 1 } },
      { mass: 20, position: { x: 450, y: 320 }, velocity: { x: 0, y: -0.5 } },
    ])
    // The Preset itself was never touched.
    expect(twoBodies.bodies[0].position).toEqual({ x: -100, y: 0 })
  })

  it("resets to whichever Preset was loaded last", () => {
    const loader = new PresetLoader()
    loader.load(twoBodies, { x: 0, y: 0 })
    const other = ILLUSTRATIVE_PRESETS[0]
    loader.load(other, { x: 0, y: 0 })

    expect(loader.reset({ x: 0, y: 0 })).toEqual(other.bodies)
  })
})

describe("Binary stars", () => {
  it("keeps its centre of mass stationary while the stars orbit", () => {
    const start = new PresetLoader().load(preset("Binary stars"), { x: 400, y: 300 })
    const startCentre = centreOfMass(start)

    // About two orbits at 60 steps/s; check along the way, not just at the end.
    let bodies = start
    let farthest = 0
    for (let t = 0; t < 20; t++) {
      bodies = run(bodies, 100)
      const centre = centreOfMass(bodies)
      expect(Math.hypot(centre.x - startCentre.x, centre.y - startCentre.y)).toBeLessThan(1e-6)
      farthest = Math.max(farthest, distance(bodies[0].position, start[0].position))
    }
    // The stars really did swing a long way round.
    expect(farthest).toBeGreaterThan(200)
  })
})

describe("Figure-8", () => {
  it("returns close to its starting configuration after one period", () => {
    const start = new PresetLoader().load(preset("Figure-8"), { x: 400, y: 300 })
    // Chenciner & Montgomery (2000): with G = 1, unit masses and the outer bodies at x = ±0.97000436,
    // the period is 6.32591398. The Preset scales lengths by 200 px and masses by 60 with the app's G = 5,
    // so time scales by sqrt(200^3 / (5 * 60)) = 163.3 steps: one period is about 1033 steps (17 s).
    const period = Math.round(6.32591398 * Math.sqrt(200 ** 3 / (5 * 60)))

    const half = run(start, Math.round(period / 2))
    const end = run(half, period - Math.round(period / 2))

    // Halfway round the bodies are far from where they started...
    expect(Math.max(...half.map((b, i) => distance(b.position, start[i].position)))).toBeGreaterThan(100)
    // ...and after a full period each is back within a few px of its start, moving the same way.
    end.forEach((b, i) => {
      expect(distance(b.position, start[i].position)).toBeLessThan(5)
      expect(distance(b.velocity, start[i].velocity)).toBeLessThan(0.05)
    })
  })
})

describe("Star, planet & moon", () => {
  it("keeps the moon on a near-circular orbit clear of the planet while the planet circles the star", () => {
    const start = new PresetLoader().load(preset("Star, planet & moon"), { x: 400, y: 300 })
    const [star, planet, moon] = start
    const moonDistance = distance(moon.position, planet.position)
    const planetDistance = distance(planet.position, star.position)
    const startCentre = centreOfMass(start)

    // About five of the planet's orbits (20 s each at 60 steps/s), checked every 10 steps.
    let bodies = start
    for (let t = 0; t < 600; t++) {
      bodies = run(bodies, 10)
      const [s, p, m] = bodies
      const r = distance(m.position, p.position)
      expect(r / moonDistance).toBeGreaterThan(0.85)
      expect(r / moonDistance).toBeLessThan(1.15)
      expect(r).toBeGreaterThan(bodyRadius(p.mass) + bodyRadius(m.mass))
      expect(distance(p.position, s.position) / planetDistance).toBeCloseTo(1, 1)
      expect(distance(centreOfMass(bodies), startCentre)).toBeLessThan(1e-6)
    }
  })
})

describe("Illustrative presets", () => {
  it("are Star, planet & moon, Binary stars, Figure-8 and Slingshot", () => {
    expect(ILLUSTRATIVE_PRESETS.map(p => p.name)).toEqual(["Star, planet & moon", "Binary stars", "Figure-8", "Slingshot"])
    ILLUSTRATIVE_PRESETS.forEach(p => expect(p.kind).toBe("illustrative"))
  })
})

describe("Every Preset", () => {
  it("is offered Real-data first, then Illustrative", () => {
    expect(PRESETS.map(p => p.name)).toEqual(["Inner planets", "Star, planet & moon", "Binary stars", "Figure-8", "Slingshot"])
  })

  it.each(PRESETS.map(p => [p.name, p] as const))("%s starts with no Bodies overlapping", (_, p) => {
    p.bodies.forEach((a, i) =>
      p.bodies.slice(i + 1).forEach(b => {
        expect(distance(a.position, b.position)).toBeGreaterThan(bodyRadius(a.mass) + bodyRadius(b.mass))
      }),
    )
  })
})

describe("Slingshot", () => {
  it("flings the light Body past the heavy one without touching it, leaving faster than it arrived", () => {
    const start = new PresetLoader().load(preset("Slingshot"), { x: 400, y: 300 })
    const [heavy, light] = [0, 1]
    expect(start[light].mass).toBeLessThan(start[heavy].mass / 100)
    const gap = (bodies: readonly BodyState[]) => distance(bodies[heavy].position, bodies[light].position)
    const speed = (b: BodyState) => Math.hypot(b.velocity.x, b.velocity.y)

    // Follow the pass until the light Body is as far from the heavy one as it started.
    let bodies = start
    let closest = gap(start)
    let receding = false
    for (let i = 0; i < 2000 && !(receding && gap(bodies) >= gap(start)); i++) {
      bodies = step(bodies)
      if (gap(bodies) < closest) closest = gap(bodies)
      else receding = true
    }

    expect(gap(bodies)).toBeGreaterThanOrEqual(gap(start))
    expect(closest).toBeGreaterThan(bodyRadius(start[heavy].mass) + bodyRadius(start[light].mass))
    // At the same distance from the heavy Body, it now moves at least 20% faster: the gravity assist.
    expect(speed(bodies[light])).toBeGreaterThan(1.2 * speed(start[light]))
  })
})

describe("Modified scene", () => {
  const centre = { x: 0, y: 0 }

  it("is not Modified straight after a Preset is loaded", () => {
    const loader = new PresetLoader()
    loader.load(preset("Binary stars"), centre)

    expect(loader.modified).toBe(false)
  })

  it("is Modified once a Body is moved or edited, until Reset", () => {
    const loader = new PresetLoader()
    loader.load(preset("Binary stars"), centre)

    loader.markModified()
    expect(loader.modified).toBe(true)

    loader.reset(centre)
    expect(loader.modified).toBe(false)
  })

  it("is no longer Modified when another Preset is loaded", () => {
    const loader = new PresetLoader()
    loader.load(preset("Binary stars"), centre)
    loader.markModified()

    loader.load(preset("Slingshot"), centre)

    expect(loader.modified).toBe(false)
  })

  it("is never Modified when no Preset has been loaded, as there is no start to differ from", () => {
    const loader = new PresetLoader()

    loader.markModified()

    expect(loader.modified).toBe(false)
  })
})
