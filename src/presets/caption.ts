/**
 * The caption drawn on the canvas for the loaded Scene. All caption text is decided here,
 * including the Modified scene state.
 */

import type { Preset } from "./presets"
import { realSecondsPerScreenSecond } from "./scale"

const DAY = 86_400

/** "18 days", "1.4 days": whole days from 10 up, one decimal below. */
function days(seconds: number): string {
  const d = seconds / DAY
  return `${d >= 10 ? Math.round(d) : d.toFixed(1)} days`
}

/**
 * Caption for the Scene loaded from `preset`: the time scale and disclaimer for a Real-data preset. Once the Scene
 * differs from the Preset's start it says Modified, and for a Real-data preset that the Scale still converts units
 * but the values are no longer real ones. Null when there is nothing to say.
 */
export function sceneCaption(preset: Preset | null, modified: boolean = false): string | null {
  const scaleText = preset?.scale
    ? `1 s ≈ ${days(realSecondsPerScreenSecond(preset.scale))} · distances and periods to scale; bodies enlarged`
    : null
  if (!(preset && modified)) return scaleText
  return scaleText ? "Modified · Scale still applies, values no longer match reality" : "Modified"
}
