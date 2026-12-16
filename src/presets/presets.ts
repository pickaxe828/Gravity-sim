/**
 * Presets: named starting Scenes that can be loaded, and Reset back to the start of the last one loaded.
 * A Preset is plain data, laid out around the origin; loading places it around a point (the canvas centre).
 */

import { DEFAULT_G, type BodyState, type Vec2 } from "../physics/physics"

export interface Preset {
  name: string
  /** Illustrative presets use made-up values and carry no Scale. */
  kind: "illustrative"
  /** The starting Bodies, with positions relative to the centre of the Scene. */
  bodies: readonly BodyState[]
}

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
  bodies: [
    { mass: 250, position: { x: 250, y: -100 }, velocity: { x: -0.8, y: 0 } },
    { mass: 1, position: { x: 350, y: 300 }, velocity: { x: 0, y: -2.6 } },
  ],
}

/** The Illustrative presets offered in the panel, in display order. */
export const ILLUSTRATIVE_PRESETS: readonly Preset[] = [binaryStars, figure8, slingshot]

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
