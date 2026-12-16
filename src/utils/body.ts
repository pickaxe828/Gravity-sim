import p5 from "p5"

import { drawArrow } from "./arrow"
import { sumForces, type BodyState, type Vec2 } from "../physics/physics"

const debugArrowScale = 20
const trailSize = 5
const trailLength = 200

/** A Body on screen: its physical state plus what is needed to draw and drag it. */
export class Body implements BodyState {
  public dragging = false
  public dragOffset = { x: 0, y: 0 }
  /** The pull of each other Body, from the latest step (drawn as debug arrows). */
  public forces: p5.Vector[] = []
  public netForce = new p5.Vector()
  public acceleration = new p5.Vector()
  public positionHistory: p5.Vector[] = []

  constructor(
    public p: p5,
    public mass: number,
    public position: p5.Vector,
    public velocity: p5.Vector = new p5.Vector(),
  ) {}

  /** Take on the state reached by one physics step, and remember the position for the trail. */
  public moveTo(next: BodyState) {
    this.velocity.set(next.velocity.x, next.velocity.y)
    this.position.set(next.position.x, next.position.y)
    this.positionHistory.push(this.position.copy())
  }

  /** Record the pull of each other Body at the current positions (drawn as debug arrows). */
  public setForces(forces: Vec2[]) {
    this.forces = forces.map(f => this.p.createVector(f.x, f.y))
    const netForce = sumForces(forces)
    this.netForce = this.p.createVector(netForce.x, netForce.y)
    this.acceleration = this.netForce.copy().div(this.mass)
  }

  public updateEditing() {
    this.dragUpdate()
  }

  public drawTrail() {
    if (this.positionHistory.length > trailLength) {
      this.positionHistory.shift();
    }
    this.positionHistory.forEach((position: p5.Vector, index: number) => {
      this.p.push()
      this.p.fill(0, 0, 0, index / trailLength * 255)
      this.p.noStroke()
      this.p.ellipse(position.x, position.y, trailSize, trailSize);
      this.p.pop()
    })
  }

  public draw() {
    this.drawTrail()
    this.p.ellipse(this.position.x, this.position.y, this.mass, this.mass)
  }

  public dragUpdate() {
    //check if mouse is over the ellipse
    if (this.p.mouseIsPressed && !this.dragging && this.p.dist(this.position.x, this.position.y, this.p.mouseX, this.p.mouseY) < this.mass) {
      this.dragging = true
      this.dragOffset = {
        x: this.position.x - this.p.mouseX,
        y: this.position.y - this.p.mouseY
      }
    }
    if (!this.p.mouseIsPressed) {
      this.dragging = false
    }
    if (this.dragging) {
      this.position.x = this.p.mouseX + this.dragOffset.x
      this.position.y = this.p.mouseY + this.dragOffset.y
    }
  }

  public drawDebug(p: p5, debug: boolean = false, debugText: boolean = false) {
    if (debug) {
      this.forces.forEach((force: p5.Vector) => {
        drawArrow(p, this.position, force, p.color(100, 100, 100), debugArrowScale)
      })
      drawArrow(p, this.position, this.netForce, p.color(0, 0, 255), debugArrowScale)
      drawArrow(p, this.position, this.acceleration, p.color(255, 0, 0), debugArrowScale)
      drawArrow(p, this.position, this.velocity, p.color(0, 255, 0), debugArrowScale)
    }
    if (debugText) {
      this.p.text(`M: ${this.mass} \nnetF: ${this.netForce.mag().toPrecision(4)} \na: ${this.acceleration.mag().toPrecision(4)} \nv: ${this.velocity.mag().toPrecision(4)} \np: (${this.position.x.toPrecision(4)}, ${this.position.y.toPrecision(4) })`,
      this.position.x + 10, this.position.y + 10)
    }
  }
}
