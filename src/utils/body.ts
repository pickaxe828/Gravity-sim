import p5 from "p5"

import { drawArrow } from "./arrow"
import { bodyColour, trailAlpha } from "../render/colours"
import { sumForces, type BodyState, type Vec2 } from "../physics/physics"
import type { LegendEntry } from "../debug/overlay"
import { bodyRadius, isPointOnBody } from "../physics/size"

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
  /** Fill colour for the Body and its trail; the Scene sets it from the palette. */
  public colour: string = bodyColour(0)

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
    while (this.positionHistory.length > trailLength) {
      this.positionHistory.shift();
    }
    const colour = this.p.color(this.colour)
    this.positionHistory.forEach((position: p5.Vector, index: number) => {
      this.p.push()
      colour.setAlpha(trailAlpha(index, this.positionHistory.length))
      this.p.fill(colour)
      this.p.noStroke()
      this.p.ellipse(position.x, position.y, trailSize, trailSize);
      this.p.pop()
    })
  }

  public draw() {
    this.drawTrail()
    const diameter = bodyRadius(this.mass) * 2
    this.p.push()
    this.p.fill(this.colour)
    this.p.noStroke()
    this.p.ellipse(this.position.x, this.position.y, diameter, diameter)
    this.p.pop()
  }

  public dragUpdate() {
    //check if mouse is over the ellipse
    if (this.p.mouseIsPressed && !this.dragging && isPointOnBody(this, { x: this.p.mouseX, y: this.p.mouseY })) {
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
