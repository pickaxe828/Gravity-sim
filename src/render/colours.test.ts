import { describe, expect, it } from "vitest"
import { BACKGROUND, PALETTE, bodyColour, trailAlpha } from "./colours"

describe("bodyColour", () => {
  it("gives the n-th Body of a Scene the n-th palette colour, wrapping after the last", () => {
    expect(PALETTE).toHaveLength(8)
    expect(bodyColour(0)).toBe(PALETTE[0])
    expect(bodyColour(3)).toBe(PALETTE[3])
    expect(bodyColour(8)).toBe(PALETTE[0])
    expect(bodyColour(11)).toBe(PALETTE[3])
  })
})

describe("PALETTE", () => {
  // WCAG 2.1 relative luminance and contrast ratio, used here as an independent check.
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  it("has a background matching the canvas's dark theme", () => {
    expect(BACKGROUND).toBe("#212529")
  })

  it("has distinct colours that are each clearly visible on the dark background", () => {
    expect(new Set(PALETTE).size).toBe(PALETTE.length)
    for (const colour of PALETTE) {
      expect(contrast(colour, BACKGROUND)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe("trailAlpha", () => {
  it("fades a trail from nearly transparent at its oldest point to fully opaque at its newest", () => {
    // A 5-point trail, oldest first.
    expect([0, 1, 2, 3, 4].map(i => trailAlpha(i, 5))).toEqual([51, 102, 153, 204, 255])
  })

  it("draws a lone trail point fully opaque", () => {
    expect(trailAlpha(0, 1)).toBe(255)
  })
})
