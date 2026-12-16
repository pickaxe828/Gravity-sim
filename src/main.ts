// Import all of Bootstrap's JS
import 'bootstrap'

import p5 from "p5"
import { Body } from "./utils/body"
import { Scene } from "./utils/scene"

let debug = true
let debugText = false
let paused = false

const scene = new Scene()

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
    p.background("#212529")
    if (paused) {
      scene.updateEditing()
      scene.draw()
    } else {
      // Update
      scene.update(p.deltaTime / 1000)
      // Draw
      scene.draw()
      // Debug
      if (debug) {
        scene.bodies.forEach(body => {
          body.drawDebug(p, debug, debugText)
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
