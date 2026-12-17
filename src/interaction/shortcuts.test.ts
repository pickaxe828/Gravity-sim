import { describe, expect, it } from "vitest"
import { isTypingTarget, SHORTCUTS, shortcutFor } from "./shortcuts"
import { PRESETS } from "../presets/presets"

const press = (key: string, extra: Partial<Parameters<typeof shortcutFor>[0]> = {}) =>
  shortcutFor({ key, typing: false, ...extra })

describe("keyboard shortcuts", () => {
  it("Space pauses or plays, R resets", () => {
    expect(press(" ")).toEqual({ type: "togglePause" })
    expect(press("r")).toEqual({ type: "reset" })
    expect(press("R")).toEqual({ type: "reset" })
  })

  it("V and F toggle velocity and force arrows, Esc deselects", () => {
    expect(press("v")).toEqual({ type: "toggleArrows", group: "velocity" })
    expect(press("F")).toEqual({ type: "toggleArrows", group: "forces" })
    expect(press("Escape")).toEqual({ type: "deselect" })
  })

  it("1–5 load Inner planets, Star, planet & moon, Binary stars, Figure-8 and Slingshot", () => {
    const loaded = ["1", "2", "3", "4", "5"].map(key => {
      const action = press(key)
      return action?.type === "loadPreset" ? action.preset.name : action
    })
    expect(loaded).toEqual(["Inner planets", "Star, planet & moon", "Binary stars", "Figure-8", "Slingshot"])
    expect(press("6")).toBeNull()
  })

  it("number keys load the Presets in the panel's order", () => {
    PRESETS.forEach((preset, i) => expect(press(String(i + 1))).toEqual({ type: "loadPreset", preset }))
  })

  it("is ignored while typing in a field", () => {
    for (const key of [" ", "r", "v", "f", "Escape", "1"]) expect(press(key, { typing: true })).toBeNull()
  })

  it("acts once per press, not on key repeat while held", () => {
    expect(press(" ", { repeat: true })).toBeNull()
  })

  it("leaves browser shortcuts such as Cmd+R and Ctrl+F alone", () => {
    expect(press("r", { metaKey: true })).toBeNull()
    expect(press("f", { ctrlKey: true })).toBeNull()
    expect(press("1", { altKey: true })).toBeNull()
  })
})

describe("typing in a field", () => {
  it("counts text and number inputs, text areas, selects and editable content", () => {
    expect(isTypingTarget({ tagName: "INPUT", type: "number" })).toBe(true)
    expect(isTypingTarget({ tagName: "INPUT", type: "text" })).toBe(true)
    expect(isTypingTarget({ tagName: "TEXTAREA" })).toBe(true)
    expect(isTypingTarget({ tagName: "SELECT" })).toBe(true)
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true })).toBe(true)
  })

  it("does not count switches, buttons, the page or nothing focused", () => {
    expect(isTypingTarget({ tagName: "INPUT", type: "checkbox" })).toBe(false)
    expect(isTypingTarget({ tagName: "BUTTON" })).toBe(false)
    expect(isTypingTarget({ tagName: "BODY" })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe("shortcut help list", () => {
  it("lists every shortcut with what it does", () => {
    expect(SHORTCUTS.map(({ label, description }) => [label, description])).toEqual([
      ["Space", "Pause / play"],
      ["R", "Reset to the preset's start"],
      ["V", "Show / hide velocity arrows"],
      ["F", "Show / hide force arrows"],
      ["Esc", "Deselect"],
      ["1", "Load Inner planets"],
      ["2", "Load Star, planet & moon"],
      ["3", "Load Binary stars"],
      ["4", "Load Figure-8"],
      ["5", "Load Slingshot"],
    ])
  })

  it("each listed key triggers a shortcut", () => {
    for (const { key } of SHORTCUTS) expect(press(key)).not.toBeNull()
  })
})
