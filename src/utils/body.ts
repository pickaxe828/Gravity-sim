import p5 from "p5"

import { drawArrow } from "./arrow"
import { integrate, sumForces, type BodyState, type Vec2 } from "../physics/physics"
import type { LegendEntry } from "../debug/overlay"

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

  /** Apply the forces from the other Bodies, then advance one step. */
  public update(forces: Vec2[]) {
    this.dragUpdate()
    this.forces = forces.map(f => this.p.createVector(f.x, f.y))
    const netForce = sumForces(forces)
    this.netForce = this.p.createVector(netForce.x, netForce.y)
    this.acceleration = this.netForce.copy().div(this.mass)
    const next = integrate(this, netForce)
    this.velocity.set(next.velocity.x, next.velocity.y)
    this.position.set(next.position.x, next.position.y)
    this.positionHistory.push(this.position.copy())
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

  /** Draw the given debug arrows; later legend entries are drawn first, so velocity ends up on top. */
  public drawDebug(arrows: LegendEntry[]) {
    ;[...arrows].reverse().forEach(({ kind, color }) => {
      const c = this.p.color(color)
      switch (kind) {
        case "pull":
          this.forces.forEach(force => drawArrow(this.p, this.position, force, c, debugArrowScale))
          break
        case "netForce":
          drawArrow(this.p, this.position, this.netForce, c, debugArrowScale)
          break
        case "acceleration":
          drawArrow(this.p, this.position, this.acceleration, c, debugArrowScale)
          break
        case "velocity":
          drawArrow(this.p, this.position, this.velocity, c, debugArrowScale)
          break
      }
    })
  }
}
