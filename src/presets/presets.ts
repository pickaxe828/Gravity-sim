/**
 * Presets: named starting Scenes that can be loaded, and Reset back to the start of the last one loaded.
 * A Preset is plain data, laid out around the origin; loading places it around a point (the canvas centre).
 */

import { DEFAULT_G, DEFAULT_SOFTENING, type BodyState, type Vec2 } from "../physics/physics"
import { STEPS_PER_SECOND } from "../physics/timestep"
import { DAY, type Scale } from "./scale"

interface PresetBase {
  name: string
  /** The gravitational constant the Scene runs with, in px³ per mass unit per step². */
  G: number
  /** The starting Bodies, with positions relative to the centre of the Scene; velocities in px per step. */
  bodies: readonly BodyState[]
}

/** Illustrative presets use made-up values and carry no Scale. */
export interface IllustrativePreset extends PresetBase {
  kind: "illustrative"
  scale?: undefined
}

/** Real-data presets are built from measured values and carry the Scale that maps them back to real units. */
export interface RealDataPreset extends PresetBase {
  kind: "real-data"
  scale: Scale
}

export type Preset = IllustrativePreset | RealDataPreset

/**
 * Two equal masses on a circular orbit around their common centre, which stays put.
 * Each needs speed sqrt(G m / 2d) at separation d to stay circular: about 0.91 px per step, a period of about 17 s.
 */
const binaryMass = 100
const binarySeparation = 300
const binarySpeed = Math.sqrt((DEFAULT_G * binaryMass) / (2 * binarySeparation))
const binaryStars: Preset = {
  name: "Binary stars",
  kind: "illustrative",
  G: DEFAULT_G,
  bodies: [
    { mass: binaryMass, position: { x: -binarySeparation / 2, y: 0 }, velocity: { x: 0, y: -binarySpeed } },
    { mass: binaryMass, position: { x: binarySeparation / 2, y: 0 }, velocity: { x: 0, y: binarySpeed } },
  ],
}

/**
 * Three equal bodies chasing each other round a figure of eight (Chenciner & Montgomery, 2000).
 * The published solution has G = 1, unit masses and a period of 6.32591398; here lengths are scaled by
 * `figure8Length` px and masses by `figure8Mass`, which with the app's G = 5 gives a period of about 17 s.
 */
const figure8Length = 200
const figure8Mass = 60
const figure8Speed = Math.sqrt((DEFAULT_G * figure8Mass) / figure8Length)
const figure8: Preset = {
  name: "Figure-8",
  kind: "illustrative",
  G: DEFAULT_G,
  bodies: [
    { position: { x: 0.97000436, y: -0.24308753 }, velocity: { x: 0.466203685, y: 0.43236573 } },
    { position: { x: -0.97000436, y: 0.24308753 }, velocity: { x: 0.466203685, y: 0.43236573 } },
    { position: { x: 0, y: 0 }, velocity: { x: -0.93240737, y: -0.86473146 } },
  ].map(({ position, velocity }) => ({
    mass: figure8Mass,
    position: { x: position.x * figure8Length, y: position.y * figure8Length },
    velocity: { x: velocity.x * figure8Speed, y: velocity.y * figure8Speed },
  })),
}

/**
 * A light Body swings round behind a heavy one that is moving left, and is flung away faster than it came in:
 * a gravity assist. The heavy Body barely notices.
 */
const slingshot: Preset = {
  name: "Slingshot",
  kind: "illustrative",
  G: DEFAULT_G,
  bodies: [
    { mass: 250, position: { x: 250, y: -100 }, velocity: { x: -0.8, y: 0 } },
    { mass: 1, position: { x: 350, y: 300 }, velocity: { x: 0, y: -2.6 } },
  ],
}

/** A real orbiting Body: its mass, mean distance from the central Body and starting angle round it. */
interface RealOrbiter {
  /** Real mass, in kg. */
  kg: number
  /** Real mean distance from the central Body, in metres. */
  distanceM: number
  /** Starting angle round the central Body, in degrees anticlockwise from +x on screen. */
  angleDeg: number
}

interface RealSystem {
  name: string
  /** Real mass of the central Body, in kg. */
  centralKg: number
  /** Mass the central Body is given in the Scene, which sets its drawn size; every other Body keeps the real ratio. */
  centralMass: number
  orbiters: readonly RealOrbiter[]
  /** The farthest orbiter's distance on screen, in px; this sets how many metres one px stands for. */
  outerDistancePx: number
  /** Real seconds that pass during one second on screen. */
  realSecondsPerScreenSecond: number
}

/** The gravitational constant, in m³ kg⁻¹ s⁻². */
const G_REAL = 6.674e-11

/**
 * A Real-data preset of Bodies on circular orbits round a central one, with real masses and distances.
 * G is the real gravitational constant converted by the Scale, so each orbit's period comes out of the physics
 * rather than being set: a Body twice as far out takes about 2.8 times as long, as Kepler's third law says.
 * Each orbiter starts at the circular speed for its distance (softened as the physics does), and the central Body
 * starts with the opposite momentum, so the Scene's centre of mass stays put.
 */
function realSystem(system: RealSystem): RealDataPreset {
  const outer = Math.max(...system.orbiters.map(o => o.distanceM))
  const scale: Scale = {
    metresPerPx: outer / system.outerDistancePx,
    secondsPerStep: system.realSecondsPerScreenSecond / STEPS_PER_SECOND,
    kgPerMassUnit: system.centralKg / system.centralMass,
  }
  const G = (G_REAL * scale.kgPerMassUnit * scale.secondsPerStep ** 2) / scale.metresPerPx ** 3

  const orbiters = system.orbiters.map(o => {
    const mass = o.kg / scale.kgPerMassUnit
    const r = o.distanceM / scale.metresPerPx
    const speed = Math.sqrt((G * (system.centralMass + mass) * r * r) / Math.hypot(r, DEFAULT_SOFTENING) ** 3)
    const angle = (o.angleDeg * Math.PI) / 180
    // Screen y points down, so anticlockwise on screen is negative y.
    const along = { x: Math.cos(angle), y: -Math.sin(angle) }
    return {
      mass,
      position: { x: r * along.x, y: r * along.y },
      velocity: { x: speed * along.y, y: -speed * along.x },
    }
  })
  const momentum = orbiters.reduce(
    (sum, b) => ({ x: sum.x + b.mass * b.velocity.x, y: sum.y + b.mass * b.velocity.y }),
    { x: 0, y: 0 },
  )
  const moment = orbiters.reduce(
    (sum, b) => ({ x: sum.x + b.mass * b.position.x, y: sum.y + b.mass * b.position.y }),
    { x: 0, y: 0 },
  )
  const central: BodyState = {
    mass: system.centralMass,
    position: { x: -moment.x / system.centralMass, y: -moment.y / system.centralMass },
    velocity: { x: -momentum.x / system.centralMass, y: -momentum.y / system.centralMass },
  }
  return { name: system.name, kind: "real-data", G, scale, bodies: [central, ...orbiters] }
}

/**
 * The Sun with Mercury, Venus, the Earth and Mars at their real masses and mean distances, on circular orbits.
 * One Earth year takes about 20 s on screen; the other periods follow from the physics (Mercury about 5 s,
 * Mars about 38 s). The starting angles are spread out for clarity, not the planets' positions on any date.
 * The Sun is given 100 mass units so it is drawn small enough to leave room for Mercury.
 */
const innerPlanets = realSystem({
  name: "Inner planets",
  centralKg: 1.989e30,
  centralMass: 100,
  orbiters: [
    { kg: 3.301e23, distanceM: 5.791e10, angleDeg: 0 },
    { kg: 4.867e24, distanceM: 1.0821e11, angleDeg: 200 },
    { kg: 5.972e24, distanceM: 1.496e11, angleDeg: 100 },
    { kg: 6.417e23, distanceM: 2.2794e11, angleDeg: 300 },
  ],
  outerDistancePx: 320,
  realSecondsPerScreenSecond: (365.256 * DAY) / 20,
})

/** The Real-data presets offered in the panel, in display order; the first loads at start. */
export const REAL_DATA_PRESETS: readonly RealDataPreset[] = [innerPlanets]

/** The Illustrative presets offered in the panel, in display order. */
export const ILLUSTRATIVE_PRESETS: readonly IllustrativePreset[] = [binaryStars, figure8, slingshot]

/**
 * Every Preset, in the one order the app uses: the panel lists them this way and the number keys 1, 2, 3, …
 * load them this way. Real-data first, then Illustrative.
 */
export const PRESETS: readonly Preset[] = [...REAL_DATA_PRESETS, ...ILLUSTRATIVE_PRESETS]

/** Fresh, independent Body states for a Preset's start, placed around `centre`. */
function startOf(preset: Preset, centre: Vec2): BodyState[] {
  return preset.bodies.map(b => ({
    mass: b.mass,
    position: { x: centre.x + b.position.x, y: centre.y + b.position.y },
    velocity: { x: b.velocity.x, y: b.velocity.y },
  }))
}

/** Loads Presets and remembers the last one, so Reset can return to its start. */
export class PresetLoader {
  private last: Preset | null = null
  private changed = false

  /** The last loaded Preset, or null if none has been loaded yet. */
  public get current(): Preset | null {
    return this.last
  }

  /**
   * Whether the Scene is a Modified scene: a Body has been moved or edited since the last Preset was
   * loaded or Reset. Always false before any Preset is loaded, as there is no start to differ from.
   */
  public get modified(): boolean {
    return this.last !== null && this.changed
  }

  /** Record that a Body was moved or edited, so the Scene no longer matches its Preset's start. */
  public markModified() {
    this.changed = true
  }

  /** The start of `preset`, placed around `centre`; it becomes the Preset that Reset returns to. */
  public load(preset: Preset, centre: Vec2): BodyState[] {
    this.last = preset
    this.changed = false
    return startOf(preset, centre)
  }

  /** The start of the last loaded Preset, placed around `centre`, or null if none has been loaded. */
  public reset(centre: Vec2): BodyState[] | null {
    this.changed = false
    return this.last ? startOf(this.last, centre) : null
  }
}
