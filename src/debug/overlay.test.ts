import { describe, expect, it } from "vitest"
import { DebugOverlay } from "./overlay"

describe("DebugOverlay", () => {
  it("shows velocity arrows and hides force arrows by default", () => {
    const overlay = new DebugOverlay()
    expect(overlay.isShown("velocity")).toBe(true)
    expect(overlay.isShown("forces")).toBe(false)
  })

  it("toggles one arrow group without touching the other", () => {
    const overlay = new DebugOverlay()
    overlay.toggle("forces")
    expect(overlay.isShown("forces")).toBe(true)
    expect(overlay.isShown("velocity")).toBe(true)
    overlay.toggle("velocity")
    expect(overlay.isShown("velocity")).toBe(false)
  })

  it("tells listeners when a group changes, so the panel follows a keyboard toggle", () => {
    const overlay = new DebugOverlay()
    const seen: Array<[string, boolean]> = []
    overlay.onChange((group, shown) => seen.push([group, shown]))
    overlay.toggle("forces")
    overlay.set("velocity", false)
    overlay.set("velocity", false)
    expect(seen).toEqual([["forces", true], ["velocity", false]])
  })

  it("legend names only the velocity arrow by default", () => {
    expect(new DebugOverlay().legend()).toEqual([
      { kind: "velocity", label: "Velocity", color: "rgb(0, 255, 0)" },
    ])
  })

  it("legend names every force arrow colour once force arrows are shown", () => {
    const overlay = new DebugOverlay()
    overlay.toggle("forces")
    expect(overlay.legend().map(entry => [entry.label, entry.color])).toEqual([
      ["Velocity", "rgb(0, 255, 0)"],
      ["Acceleration", "rgb(255, 0, 0)"],
      ["Net force", "rgb(0, 0, 255)"],
      ["Individual pulls", "rgb(100, 100, 100)"],
    ])
  })

  it("legend is empty when every arrow group is hidden", () => {
    const overlay = new DebugOverlay()
    overlay.set("velocity", false)
    expect(overlay.legend()).toEqual([])
  })
})
