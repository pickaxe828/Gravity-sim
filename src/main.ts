// Import all of Bootstrap's JS
import 'bootstrap'

import p5 from "p5"
import { Body } from "./utils/body"
import { Scene } from "./utils/scene"
import { DebugOverlay, type ArrowGroup } from "./debug/overlay"
import { BACKGROUND } from "./render/colours"

let paused = false

const scene = new Scene()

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

let pauseBtn = document.getElementsByClassName("pause-button")[0] as HTMLButtonElement
pauseBtn.addEventListener("click", () => {
  paused = !paused
  if (paused) scene.clock.pause()
  else scene.clock.resume()
  if (paused) {
    pauseBtn.innerHTML = "Resume"
    pauseBtn.classList.replace("btn-secondary", "btn-primary")
  } else {
    pauseBtn.innerHTML = "Pause"
    pauseBtn.classList.replace("btn-primary", "btn-secondary")
  }
})

new p5(p5Instance => {
  const p = p5Instance as unknown as p5
  
  // Sizes are read in setup(): from p5 1.11 windowWidth/windowHeight are still 0 in the sketch body.
  let width = 0
  let height = 0

  // Setup
  p.setup = function setup() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    p.createCanvas(width, height)
    scene.bodies = [
      new Body(p, 250, p.createVector(width / 2, height / 2)),
      new Body(p, 10, p.createVector(width / 2, height / 2 - 300), p.createVector(2, 0)),
      new Body(p, 0.25, p.createVector(width / 2, height / 2 - 318), p.createVector(3, 0)),
      // new Body(p, 0.25, p.createVector(width / 2, height / 2 + 285), p.createVector(-2, 0))
    ]
  }
  
  // Main loop
  p.draw = function draw() {
    p.background(BACKGROUND)
    if (paused) {
      scene.updateEditing()
    } else {
      scene.update(p.deltaTime / 1000)
    }
    scene.draw()
    const arrows = debugOverlay.legend()
    scene.bodies.forEach(body => body.drawDebug(arrows))
  }

  p.windowResized = function windowResized() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    console.log(`Resized to ${width}x${height}`)
    p.resizeCanvas(width, height);
  }
}, document.getElementsByClassName("canva")[0] as HTMLElement)
