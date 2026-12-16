// Import all of Bootstrap's JS
import 'bootstrap'

import p5 from "p5"
import { Entity } from "./utils/entity"
import { EntityManager } from "./utils/manager"

let debug = true
let debugText = false
let paused = false

let pauseBtn = document.getElementsByClassName("pause-button")[0] as HTMLButtonElement
pauseBtn.addEventListener("click", () => {
  paused = !paused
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
  
  let entities = EntityManager.createEntityManager(p)

  // Setup
  p.setup = function setup() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    p.createCanvas(width, height)
    entities.store = [
      Entity.createEntity(p, p.createVector(width / 2, height / 2), 250),
      Entity.createEntity(p, p.createVector(width / 2, height / 2 - 300), 10, p.createVector(2, 0)),
      Entity.createEntity(p, p.createVector(width / 2, height / 2 - 318), 0.25, p.createVector(3, 0)),
      // Entity.createEntity(p, p.createVector(width / 2, height / 2 + 285), 0.25, p.createVector(-2, 0))
    ]
  }
  
  // Main loop
  p.draw = function draw() {
    p.background("#212529")
    if (paused) {
      entities.updateEditing()
      entities.draw()
    } else {
      // Update
      entities.update()
      // Draw
      entities.draw()
      // Debug
      if (debug) {
        entities.store.forEach(entity => {
          entity.drawDebug(p, debug, debugText)
        })
      }
    }
  }

  p.windowResized = function windowResized() {
    width = document.getElementsByClassName("canva")[0].clientWidth
    height = p.windowHeight
    console.log(`Resized to ${width}x${height}`)
    p.resizeCanvas(width, height);
  }
}, document.getElementsByClassName("canva")[0] as HTMLElement)
