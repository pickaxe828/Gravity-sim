import { describe, expect, it } from "vitest"
import { ILLUSTRATIVE_PRESETS, REAL_DATA_PRESETS } from "./presets"
import { sceneCaption } from "./caption"

const byName = (name: string) => [...REAL_DATA_PRESETS, ...ILLUSTRATIVE_PRESETS].find(p => p.name === name)!

describe("Presets and Scale", () => {
  it("offers Sun & Earth first (the default) and Earth & Moon as Real-data presets", () => {
    expect(REAL_DATA_PRESETS.map(p => p.name)).toEqual(["Sun & Earth", "Earth & Moon"])
  })

  it("gives every Real-data preset a Scale and no Illustrative preset one", () => {
    REAL_DATA_PRESETS.forEach(p => expect(p.scale).toBeDefined())
    ILLUSTRATIVE_PRESETS.forEach(p => expect(p.scale).toBeUndefined())
  })
})

describe("sceneCaption", () => {
  it("shows the time scale and the scale disclaimer for Sun & Earth (one year in 20 s)", () => {
    expect(sceneCaption(byName("Sun & Earth"))).toBe("1 s ≈ 18 days · distances and periods to scale; bodies enlarged")
  })

  it("shows the time scale and the scale disclaimer for Earth & Moon (one month in 20 s)", () => {
    expect(sceneCaption(byName("Earth & Moon"))).toBe("1 s ≈ 1.4 days · distances and periods to scale; bodies enlarged")
  })

  it("shows nothing for Illustrative presets or before any Preset is loaded", () => {
    ILLUSTRATIVE_PRESETS.forEach(p => expect(sceneCaption(p)).toBeNull())
    expect(sceneCaption(null)).toBeNull()
  })

  it("says Modified once the Scene differs from its Preset's start", () => {
    expect(sceneCaption(byName("Sun & Earth"), true)).toBe(
      "Modified · 1 s ≈ 18 days · distances and periods to scale; bodies enlarged",
    )
    expect(sceneCaption(byName("Binary stars"), true)).toBe("Modified")
  })

  it("never says Modified before a Preset is loaded", () => {
    expect(sceneCaption(null, true)).toBeNull()
  })
})
