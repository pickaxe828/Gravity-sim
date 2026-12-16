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

/** Show the selected Body's live values in the panel. */
function renderReadouts(scene: Scene) {
  const selected = interaction.selected
  noSelectionEl.hidden = selected !== null
  readoutsEl.hidden = selected === null
  if (!selected) return
  const rows = bodyReadouts(scene.bodies, selected, scene.G, scene.softening)
  if (readoutsEl.childElementCount !== rows.length * 2) {
    readoutsEl.replaceChildren(...rows.flatMap(() => [document.createElement("dt"), document.createElement("dd")]))
  }
  rows.forEach((row, i) => {
    readoutsEl.children[i * 2].textContent = row.label
    readoutsEl.children[i * 2 + 1].textContent = `${row.value.toPrecision(4)} ${row.unit}`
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

/** The caption on the canvas. The only place caption text reaches the page; #11 extends sceneCaption. */
function renderCaption() {
  const caption = sceneCaption(presets.current)
  captionEl.hidden = caption === null
  captionEl.textContent = caption ?? ""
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
  }

  p.windowResized = function windowResized() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    console.log(`Resized to ${width}x${height}`)
    p.resizeCanvas(width, height);
  }
}, document.getElementsByClassName("canva")[0] as HTMLElement)
