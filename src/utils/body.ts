import p5 from "p5"

import { drawArrow } from "./arrow"
import { bodyColour, trailAlpha } from "../render/colours"
import { integrate, sumForces, type BodyState, type Vec2 } from "../physics/physics"
import { bodyRadius } from "../physics/size"

const debugArrowScale = 20
const trailSize = 5
const trailLength = 200
/** Space in px between a selected Body and its outline. */
const selectionGap = 6

/** A Body on screen: its physical state plus what is needed to draw it. */
export class Body implements BodyState {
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

  /** Apply the forces from the other Bodies, then advance one step. */
  public update(forces: Vec2[]) {
    this.forces = forces.map(f => this.p.createVector(f.x, f.y))
    const netForce = sumForces(forces)
    this.netForce = this.p.createVector(netForce.x, netForce.y)
    this.acceleration = this.netForce.copy().div(this.mass)
    const next = integrate(this, netForce)
    this.velocity.set(next.velocity.x, next.velocity.y)
    this.position.set(next.position.x, next.position.y)
    this.positionHistory.push(this.position.copy())
  }

  public drawTrail() {
    if (this.positionHistory.length > trailLength) {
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

  public draw(selected = false) {
    this.drawTrail()
    const diameter = bodyRadius(this.mass) * 2
    this.p.push()
    this.p.fill(this.colour)
    this.p.noStroke()
    this.p.ellipse(this.position.x, this.position.y, diameter, diameter)
    this.p.pop()
    if (selected) this.drawSelectionOutline(diameter)
  }

  private drawSelectionOutline(bodyDiameter: number) {
    const diameter = bodyDiameter + selectionGap * 2
    this.p.push()
    this.p.noFill()
    this.p.stroke(255)
    this.p.strokeWeight(2)
    this.p.ellipse(this.position.x, this.position.y, diameter, diameter)
    this.p.pop()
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
