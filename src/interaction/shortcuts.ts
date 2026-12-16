import type { ArrowGroup } from "../debug/overlay"

/** What a key press asks for. main.ts carries the action out. */
export type ShortcutAction =
  | { type: "togglePause" }
  | { type: "reset" }
  | { type: "toggleArrows"; group: ArrowGroup }
  | { type: "deselect" }
  /** Load the Preset with this name. */
  | { type: "loadPreset"; preset: string }

/** A key press, reduced to what decides the shortcut. */
export interface KeyPress {
  key: string
  /** True while focus is in a field the user types into: shortcuts are then ignored. */
  typing: boolean
  /** True for the automatic repeats while a key is held down. */
  repeat?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
}

/** Presets loaded by the number keys 1, 2, 3, … in this order. */
const PRESET_KEYS = ["Sun & Earth", "Earth & Moon", "Binary stars", "Figure-8", "Slingshot"] as const

/** One row of the shortcut help: the key to press (as KeyboardEvent.key), how it is shown, and what it does. */
export interface ShortcutHelp {
  key: string
  label: string
  description: string
}

/** Every shortcut, in the order the help popover lists them. */
export const SHORTCUTS: readonly ShortcutHelp[] = [
  { key: " ", label: "Space", description: "Pause / play" },
  { key: "r", label: "R", description: "Reset to the preset's start" },
  { key: "v", label: "V", description: "Show / hide velocity arrows" },
  { key: "f", label: "F", description: "Show / hide force arrows" },
  { key: "Escape", label: "Esc", description: "Deselect" },
  ...PRESET_KEYS.map((name, i) => ({ key: String(i + 1), label: String(i + 1), description: `Load ${name}` })),
]

/** The action a key press triggers, or null if it is not a shortcut. */
export function shortcutFor(press: KeyPress): ShortcutAction | null {
  if (press.typing || press.repeat || press.ctrlKey || press.metaKey || press.altKey) return null
  const key = press.key.toLowerCase()
  switch (key) {
    case " ": return { type: "togglePause" }
    case "r": return { type: "reset" }
    case "v": return { type: "toggleArrows", group: "velocity" }
    case "f": return { type: "toggleArrows", group: "forces" }
    case "escape": return { type: "deselect" }
  }
  const preset = PRESET_KEYS[Number(key) - 1]
  if (/^[1-9]$/.test(key) && preset) return { type: "loadPreset", preset }
  return null
}

/** The parts of a focused element that say whether keys go to it as text. */
export interface FocusTarget {
  tagName: string
  type?: string
  isContentEditable?: boolean
}

/** Input types that take no typed text, so shortcuts still work while they have focus. */
const NON_TEXT_INPUTS = new Set(["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"])

/** Whether the focused element takes typed text, in which case shortcuts are ignored. */
export function isTypingTarget(target: FocusTarget | null): boolean {
  if (!target) return false
  if (target.isContentEditable) return true
  switch (target.tagName.toUpperCase()) {
    case "TEXTAREA":
    case "SELECT":
      return true
    case "INPUT":
      return !NON_TEXT_INPUTS.has((target.type ?? "text").toLowerCase())
    default:
      return false
  }
}
