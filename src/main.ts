// Import all of Bootstrap's JS
import 'bootstrap'

import p5 from "p5"
import { Body } from "./utils/body"
import { Scene } from "./utils/scene"
import { Interaction } from "./interaction/interaction"
import { DebugOverlay } from "./debug/overlay"
import { BACKGROUND } from "./render/colours"
import { PRESETS, PresetLoader, REAL_DATA_PRESETS, type Preset } from "./presets/presets"
import { sceneCaption } from "./presets/caption"
import type { BodyState } from "./physics/physics"
import { unitsFor } from "./presets/units"
import type { ShortcutAction } from "./interaction/shortcuts"
import { SelectionPanel } from "./panel/selection"
import { wireShortcuts } from "./panel/shortcuts"
import { wireArrowPanel } from "./panel/arrows"

/** Selection, pause and drag state, shared by the canvas, the panel and the keyboard. */
const interaction = new Interaction<Body>()

const scene = new Scene()

/** Remembers the last loaded Preset, so Reset can return to its start. */
const presets = new PresetLoader()

/** Which debug arrows are drawn. Flip it with `debugOverlay.toggle(...)`; the panel follows. */
const debugOverlay = new DebugOverlay()
wireArrowPanel(debugOverlay)

const selectionPanel = new SelectionPanel(interaction)

const pauseBtn = document.getElementsByClassName("pause-button")[0] as HTMLButtonElement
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

const presetList = document.getElementsByClassName("preset-list")[0] as HTMLElement
const resetBtn = document.getElementsByClassName("reset-button")[0] as HTMLButtonElement

/** Replace the Scene with these Body states; the selection goes, as its Body is gone. Set once p5 is ready. */
let replaceScene: (states: BodyState[]) => void = () => {}
/** Centre of the canvas, where Presets are placed. */
let sceneCentre = () => ({ x: 0, y: 0 })

const captionEl = document.getElementsByClassName("scene-caption")[0] as HTMLElement

/** The caption on the canvas, including the Modified state, refreshed every frame. The only place caption text reaches the page. */
function renderCaption() {
  const caption = sceneCaption(presets.current, presets.modified)
  captionEl.hidden = caption === null
  if (captionEl.textContent !== (caption ?? "")) captionEl.textContent = caption ?? ""
}

/** Show which Preset is loaded, and allow Reset once one is. */
function renderPresets() {
  presetList.querySelectorAll<HTMLButtonElement>("button").forEach((button, i) => {
    const active = PRESETS[i] === presets.current
    button.classList.toggle("active", active)
    button.setAttribute("aria-pressed", String(active))
  })
  resetBtn.disabled = presets.current === null
}

/** Load a Preset, replacing the Scene. */
function loadPreset(preset: Preset) {
  scene.G = preset.G
  selectionPanel.setUnits(unitsFor(preset.scale))
  replaceScene(presets.load(preset, sceneCentre()))
  renderPresets()
}

/** Return to the start of the last loaded Preset, discarding edits. Does nothing if none has been loaded. */
function resetScene() {
  const start = presets.reset(sceneCentre())
  if (start) replaceScene(start)
}

presetList.replaceChildren(...PRESETS.map(preset => {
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

/** Carry out a keyboard shortcut. */
function runShortcut(action: ShortcutAction) {
  switch (action.type) {
    case "togglePause": interaction.togglePause(); break
    case "reset": resetScene(); break
    case "toggleArrows": debugOverlay.toggle(action.group); break
    case "deselect": interaction.selected = null; break
    case "loadPreset": loadPreset(action.preset); break
  }
}
wireShortcuts(runShortcut)

const canvasParent = document.getElementsByClassName("canva")[0] as HTMLElement

new p5(p5Instance => {
  const p = p5Instance as unknown as p5

  // Sizes are read in setup(): from p5 1.11 windowWidth/windowHeight are still 0 in the sketch body.
  let width = 0
  let height = 0
  /** Fit the canvas to its column's width and the window's height. */
  const measureCanvas = () => {
    width = canvasParent.clientWidth
    height = p.windowHeight
  }
  const pointer = () => ({ x: p.mouseX, y: p.mouseY })

  // Setup
  p.setup = function setup() {
    measureCanvas()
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
    // The first Real-data preset (Inner planets) is the starting Scene.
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
    scene.draw(interaction.selected)
    const arrows = debugOverlay.drawn()
    scene.bodies.forEach(body => body.drawDebug(arrows))
    p.cursor(interaction.cursorAt(pointer(), scene.bodies))
    renderPauseButton()
    selectionPanel.render(scene)
    renderCaption()
  }

  p.windowResized = function windowResized() {
    measureCanvas()
    p.resizeCanvas(width, height)
  }
}, canvasParent)
