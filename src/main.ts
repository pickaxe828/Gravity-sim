// Import all of Bootstrap's JS
import 'bootstrap'

import p5 from "p5"
import { Body } from "./utils/body"
import { Scene } from "./utils/scene"
import { Interaction } from "./interaction/interaction"
import { bodyReadouts } from "./interaction/readouts"
import { DebugOverlay, type ArrowGroup } from "./debug/overlay"
import { BACKGROUND } from "./render/colours"
import { ILLUSTRATIVE_PRESETS, PresetLoader, REAL_DATA_PRESETS, type Preset } from "./presets/presets"
import { sceneCaption } from "./presets/caption"
import type { BodyState } from "./physics/physics"
import { speedAndDirection } from "./interaction/edit"
import { fromScientific, scientific, unitsFor, type Units } from "./presets/units"
import { isTypingTarget, SHORTCUTS, shortcutFor, type ShortcutAction } from "./interaction/shortcuts"

/** Selection, pause and drag state. Later tickets (editing, keyboard shortcuts) act on this too. */
export const interaction = new Interaction()

const scene = new Scene()

/** Remembers the last loaded Preset, so Reset can return to its start. */
const presets = new PresetLoader()

/** Which debug arrows are drawn. Flip it with `debugOverlay.toggle(...)`; the panel follows. */
export const debugOverlay = new DebugOverlay()

const arrowToggles = document.querySelectorAll<HTMLInputElement>("input[data-arrow-group]")
const legendList = document.getElementsByClassName("arrow-legend")[0] as HTMLUListElement

function renderLegend() {
  legendList.replaceChildren(...debugOverlay.legend().map(({ label, color }) => {
    const item = document.createElement("li")
    const swatch = document.createElement("span")
    swatch.className = "arrow-swatch"
    swatch.style.backgroundColor = color
    item.append(swatch, label)
    return item
  }))
}

arrowToggles.forEach(input => {
  const group = input.dataset.arrowGroup as ArrowGroup
  input.checked = debugOverlay.isShown(group)
  input.addEventListener("change", () => debugOverlay.set(group, input.checked))
})
debugOverlay.onChange((group, shown) => {
  arrowToggles.forEach(input => {
    if (input.dataset.arrowGroup === group) input.checked = shown
  })
  renderLegend()
})
renderLegend()

const pauseBtn = document.getElementsByClassName("pause-button")[0] as HTMLButtonElement
const readoutsEl = document.getElementsByClassName("readouts")[0] as HTMLElement
const noSelectionEl = document.getElementsByClassName("no-selection")[0] as HTMLElement

pauseBtn.addEventListener("click", () => interaction.togglePause())

let shownPaused: boolean | null = null
/** Keep the pause button in step with the pause state, whatever changed it. */
function renderPauseButton() {
  if (shownPaused === interaction.paused) return
  shownPaused = interaction.paused
  pauseBtn.textContent = interaction.paused ? "Resume" : "Pause"
  pauseBtn.classList.toggle("btn-primary", interaction.paused)
  pauseBtn.classList.toggle("btn-secondary", !interaction.paused)
}

/** Units the panel shows and takes: real ones via the loaded Real-data preset's Scale, else simulation units. */
let units: Units = unitsFor()

/** Four significant figures; very large or small values as mantissa × 10^exponent, like the mass field. */
function formatValue(value: number): string {
  const size = Math.abs(value)
  if (size === 0 || (size >= 1e-3 && size < 1e6)) return value.toPrecision(4)
  const { mantissa, exponent } = scientific(value)
  return `${mantissa.toPrecision(4)} × 10^${exponent}`
}

/** Show the selected Body's live values in the panel. */
function renderReadouts(scene: Scene) {
  const selected = interaction.selected
  noSelectionEl.hidden = selected !== null
  readoutsEl.hidden = selected === null
  if (!selected) return
  const rows = bodyReadouts(scene.bodies, selected, scene.G, scene.softening, units)
  if (readoutsEl.childElementCount !== rows.length * 2) {
    readoutsEl.replaceChildren(...rows.flatMap(() => [document.createElement("dt"), document.createElement("dd")]))
  }
  rows.forEach((row, i) => {
    readoutsEl.children[i * 2].textContent = row.label
    readoutsEl.children[i * 2 + 1].textContent = `${formatValue(row.value)} ${row.unit}`
  })
}

const presetList = document.getElementsByClassName("preset-list")[0] as HTMLElement
const resetBtn = document.getElementsByClassName("reset-button")[0] as HTMLButtonElement

/** Replace the Scene with these Body states; the selection goes, as its Body is gone. Set once p5 is ready. */
let replaceScene: (states: BodyState[]) => void = () => {}
/** Centre of the canvas, where Presets are placed. */
let sceneCentre = () => ({ x: 0, y: 0 })

/** Every Preset offered in the panel, in display order: Real-data first, then Illustrative. */
const ALL_PRESETS: readonly Preset[] = [...REAL_DATA_PRESETS, ...ILLUSTRATIVE_PRESETS]

const captionEl = document.getElementsByClassName("scene-caption")[0] as HTMLElement

/** The caption on the canvas, including the Modified state. The only place caption text reaches the page. */
function renderCaption() {
  const caption = sceneCaption(presets.current, presets.modified)
  captionEl.hidden = caption === null
  if (captionEl.textContent !== (caption ?? "")) captionEl.textContent = caption ?? ""
}

/** Show which Preset is loaded, and allow Reset once one is. */
function renderPresets() {
  presetList.querySelectorAll<HTMLButtonElement>("button").forEach((button, i) => {
    const active = ALL_PRESETS[i] === presets.current
    button.classList.toggle("active", active)
    button.setAttribute("aria-pressed", String(active))
  })
  resetBtn.disabled = presets.current === null
  renderCaption()
}

/** Load a Preset, replacing the Scene. Keyboard shortcuts (#13) call this too. */
export function loadPreset(preset: Preset) {
  scene.G = preset.G
  units = unitsFor(preset.scale)
  renderUnits()
  replaceScene(presets.load(preset, sceneCentre()))
  renderPresets()
}

/** Return to the start of the last loaded Preset, discarding edits. Does nothing if none has been loaded. */
export function resetScene() {
  const start = presets.reset(sceneCentre())
  if (start) replaceScene(start)
}

presetList.replaceChildren(...ALL_PRESETS.map(preset => {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "btn btn-outline-primary btn-sm"
  button.textContent = preset.name
  button.addEventListener("click", () => loadPreset(preset))
  return button
}))
resetBtn.addEventListener("click", resetScene)
renderPresets()

// Any drag or edit makes the Scene a Modified scene, until Reset or another Preset is loaded.
interaction.onEdit(() => presets.markModified())

const editForm = document.getElementsByClassName("edit-body")[0] as HTMLFormElement
const editInputs = {
  mass: editForm.querySelector<HTMLInputElement>("[data-edit=mass]")!,
  exponent: editForm.querySelector<HTMLInputElement>("[data-edit=exponent]")!,
  speed: editForm.querySelector<HTMLInputElement>("[data-edit=speed]")!,
  direction: editForm.querySelector<HTMLInputElement>("[data-edit=direction]")!,
}
const massPowerEl = editForm.getElementsByClassName("mass-power")[0] as HTMLElement
const massUnitEl = editForm.querySelector<HTMLElement>("[data-unit=mass]")!
const speedUnitEl = editForm.querySelector<HTMLElement>("[data-unit=speed]")!

/** Label the edit fields with the current units; a Real-data preset takes mass as mantissa × 10^exponent kg. */
function renderUnits() {
  massPowerEl.hidden = !units.real
  editInputs.mass.setAttribute("aria-label", units.real ? "Mass mantissa" : "Mass")
  massUnitEl.textContent = units.mass.unit
  speedUnitEl.textContent = units.speed.unit
}

editForm.addEventListener("submit", event => event.preventDefault())
const editMass = () => {
  const shown = units.real
    ? fromScientific(editInputs.mass.valueAsNumber, editInputs.exponent.valueAsNumber)
    : editInputs.mass.valueAsNumber
  interaction.editMass(units.mass.enter(shown))
}
editInputs.mass.addEventListener("input", editMass)
editInputs.exponent.addEventListener("input", editMass)
const editVelocity = () => interaction.editVelocity({
  speed: units.speed.enter(editInputs.speed.valueAsNumber),
  direction: editInputs.direction.valueAsNumber,
})
editInputs.speed.addEventListener("input", editVelocity)
editInputs.direction.addEventListener("input", editVelocity)

/** Show the selected Body's mass, speed and direction in the edit fields, except while the mass or one field is typed in. */
function renderEditFields() {
  const selected = interaction.selected
  editForm.hidden = selected === null
  if (!selected) return
  const { speed, direction } = speedAndDirection(selected.velocity)
  const mass = units.mass.show(selected.mass)
  const { mantissa, exponent } = units.real ? scientific(mass) : { mantissa: mass, exponent: 0 }
  const shown = { mass: mantissa, exponent, speed: units.speed.show(speed), direction }
  // Mantissa and exponent are one value: while either is being typed in, leave both alone.
  const typingMass = document.activeElement === editInputs.mass || document.activeElement === editInputs.exponent
  for (const key of ["mass", "exponent", "speed", "direction"] as const) {
    const input = editInputs[key]
    const busy = key === "mass" || key === "exponent" ? typingMass : document.activeElement === input
    if (!busy) input.value = String(Number(shown[key].toPrecision(4)))
  }
}

/** Carry out a keyboard shortcut. */
function runShortcut(action: ShortcutAction) {
  switch (action.type) {
    case "togglePause": interaction.togglePause(); break
    case "reset": resetScene(); break
    case "toggleArrows": debugOverlay.toggle(action.group); break
    case "deselect":
      interaction.selected = null
      showShortcuts(false)
      break
    case "loadPreset": {
      const preset = ALL_PRESETS.find(p => p.name === action.preset)
      if (preset) loadPreset(preset)
      break
    }
  }
}

document.addEventListener("keydown", event => {
  const action = shortcutFor({
    key: event.key,
    typing: isTypingTarget(document.activeElement as HTMLElement | null),
    repeat: event.repeat,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
  })
  if (!action) return
  // Stops Space from also clicking a focused button or scrolling the page.
  event.preventDefault()
  runShortcut(action)
})

/** The "?" popover: the shortcut list, built from SHORTCUTS so it always lists every one. */
function shortcutHelp(): HTMLElement {
  const list = document.createElement("dl")
  list.className = "shortcut-list small mb-0"
  for (const { label, description } of SHORTCUTS) {
    const key = document.createElement("dt")
    const kbd = document.createElement("kbd")
    kbd.textContent = label
    key.append(kbd)
    const what = document.createElement("dd")
    what.textContent = description
    list.append(key, what)
  }
  return list
}

const shortcutsBtn = document.getElementsByClassName("shortcuts-button")[0] as HTMLButtonElement
const shortcutsPopover = document.getElementsByClassName("shortcuts-popover")[0] as HTMLElement
shortcutsPopover.querySelector(".card-body")!.append(shortcutHelp())

function showShortcuts(shown: boolean) {
  shortcutsPopover.hidden = !shown
  shortcutsBtn.setAttribute("aria-expanded", String(shown))
}
shortcutsBtn.addEventListener("click", () => showShortcuts(shortcutsPopover.hidden !== false))
// Close on any click outside the popover and its button.
document.addEventListener("click", event => {
  const target = event.target as Node
  if (!shortcutsPopover.contains(target) && !shortcutsBtn.contains(target)) showShortcuts(false)
})

new p5(p5Instance => {
  const p = p5Instance as unknown as p5
  
  // Sizes are read in setup(): from p5 1.11 windowWidth/windowHeight are still 0 in the sketch body.
  let width = 0
  let height = 0
  const pointer = () => ({ x: p.mouseX, y: p.mouseY })

  // Setup
  p.setup = function setup() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    const canvas = p.createCanvas(width, height)
    // Presses only count on the canvas, so the panel's buttons don't change the selection.
    canvas.mousePressed(() => interaction.press(pointer(), scene.bodies))
    sceneCentre = () => ({ x: width / 2, y: height / 2 })
    replaceScene = states => {
      interaction.release()
      interaction.selected = null
      scene.bodies = states.map(s =>
        new Body(p, s.mass, p.createVector(s.position.x, s.position.y), p.createVector(s.velocity.x, s.velocity.y)))
    }
    // The first Real-data preset (Sun & Earth) is the starting Scene.
    loadPreset(REAL_DATA_PRESETS[0])
  }

  p.mouseDragged = function mouseDragged() {
    interaction.drag(pointer())
  }

  p.mouseReleased = function mouseReleased() {
    interaction.release()
  }
  
  // Main loop
  p.draw = function draw() {
    p.background(BACKGROUND)
    // The clock follows the pause state, whatever changed it (button, grabbing a Body, shortcuts).
    if (interaction.paused !== scene.clock.paused) {
      if (interaction.paused) scene.clock.pause()
      else scene.clock.resume()
    }
    // While paused no steps run, but forces are still recomputed so arrows follow dragged Bodies.
    scene.update(p.deltaTime / 1000)
    scene.draw(interaction.selected as Body | null)
    const arrows = debugOverlay.legend()
    scene.bodies.forEach(body => body.drawDebug(arrows))
    p.cursor(interaction.cursorAt(pointer(), scene.bodies))
    renderPauseButton()
    renderReadouts(scene)
    renderEditFields()
    renderCaption()
  }

  p.windowResized = function windowResized() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    console.log(`Resized to ${width}x${height}`)
    p.resizeCanvas(width, height);
  }
}, document.getElementsByClassName("canva")[0] as HTMLElement)
