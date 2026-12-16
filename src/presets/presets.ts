/**
 * Presets: named starting Scenes that can be loaded, and Reset back to the start of the last one loaded.
 * A Preset is plain data, laid out around the origin; loading places it around a point (the canvas centre).
 */

import { DEFAULT_G, DEFAULT_SOFTENING, type BodyState, type Vec2 } from "../physics/physics"
import { STEPS_PER_SECOND } from "../physics/timestep"
import type { Scale } from "./scale"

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

/** Seconds in a day. */
const DAY = 86_400

interface RealPair {
  name: string
  /** Real masses of the central and orbiting Body, in kg. */
  centralKg: number
  orbitingKg: number
  /** Real mean distance between them, in metres. */
  distanceM: number
  /** Real sidereal orbital period, in seconds. */
  periodS: number
  /** Mass the central Body is given in the Scene; the orbiting Body keeps the real ratio to it. */
  centralMass: number
  /** On-screen distance between them, in px. */
  distancePx: number
  /** How long one orbit takes on screen, in seconds. */
  screenPeriodS: number
}

/**
 * A Real-data preset of one Body on a circular orbit round another, with the real mass ratio, distance and period.
 * G is chosen from Kepler's third law, w² = G (M + m) / r³ (with r softened as the physics does), so the orbit takes
 * `screenPeriodS` seconds on screen; the Scale then maps that to the real period. The centre of mass stays put.
 */
function realPair(pair: RealPair): RealDataPreset {
  const kgPerMassUnit = pair.centralKg / pair.centralMass
  const orbitingMass = pair.orbitingKg / kgPerMassUnit
  const totalMass = pair.centralMass + orbitingMass
  const periodSteps = pair.screenPeriodS * STEPS_PER_SECOND
  const omega = (2 * Math.PI) / periodSteps
  const softenedR = Math.hypot(pair.distancePx, DEFAULT_SOFTENING)
  const G = (omega * omega * softenedR ** 3) / totalMass
  const relativeSpeed = omega * pair.distancePx
  // Each Body circles the centre of mass; the lighter one does nearly all the moving.
  const centralShare = orbitingMass / totalMass
  return {
    name: pair.name,
    kind: "real-data",
    G,
    scale: {
      metresPerPx: pair.distanceM / pair.distancePx,
      secondsPerStep: pair.periodS / periodSteps,
      kgPerMassUnit,
    },
    bodies: [
      {
        mass: pair.centralMass,
        position: { x: -pair.distancePx * centralShare, y: 0 },
        velocity: { x: 0, y: relativeSpeed * centralShare },
      },
      {
        mass: orbitingMass,
        position: { x: pair.distancePx * (1 - centralShare), y: 0 },
        velocity: { x: 0, y: -relativeSpeed * (1 - centralShare) },
      },
    ],
  }
}

/** The Sun and the Earth: one sidereal year in about 20 s. */
const sunAndEarth = realPair({
  name: "Sun & Earth",
  centralKg: 1.989e30,
  orbitingKg: 5.972e24,
  distanceM: 1.496e11,
  periodS: 365.256 * DAY,
  centralMass: 250,
  distancePx: 320,
  screenPeriodS: 20,
})

/** The Earth and the Moon (real mass ratio about 81:1): one sidereal month in about 20 s. */
const earthAndMoon = realPair({
  name: "Earth & Moon",
  centralKg: 5.972e24,
  orbitingKg: 7.342e22,
  distanceM: 3.844e8,
  periodS: 27.322 * DAY,
  centralMass: 250,
  distancePx: 300,
  screenPeriodS: 20,
})

/** The Real-data presets offered in the panel, in display order; the first loads at start. */
export const REAL_DATA_PRESETS: readonly RealDataPreset[] = [sunAndEarth, earthAndMoon]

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
