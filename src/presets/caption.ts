/**
 * The caption drawn on the canvas for the loaded Scene. All caption text is decided here,
 * so later states (a Modified scene, #11) extend this one function.
 */

import type { Preset } from "./presets"
import { realSecondsPerScreenSecond } from "./scale"

const DAY = 86_400

/** "18 days", "1.4 days": whole days from 10 up, one decimal below. */
function days(seconds: number): string {
  const d = seconds / DAY
  return `${d >= 10 ? Math.round(d) : d.toFixed(1)} days`
}

/** Caption for the Scene loaded from `preset`: the time scale and disclaimer for a Real-data preset, else null. */
export function sceneCaption(preset: Preset | null): string | null {
  if (!preset?.scale) return null
  return `1 s ≈ ${days(realSecondsPerScreenSecond(preset.scale))} · distances and periods to scale; bodies enlarged`
}
