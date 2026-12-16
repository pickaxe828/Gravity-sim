import { Body } from "./body"
import { DEFAULT_G, pairwiseForces } from "../physics/physics"
import { bodyColour } from "../render/colours"

/** The Bodies currently in the simulation. */
export class Scene {
  private _bodies: Body[] = []

  constructor(
    bodies: Body[] = [],
    public G: number = DEFAULT_G,
  ) {
    this.bodies = bodies
  }

  public get bodies(): Body[] {
    return this._bodies
  }

  /** Replace the Bodies; each gets the palette colour for its position in the Scene. */
  public set bodies(bodies: Body[]) {
    bodies.forEach((body, i) => (body.colour = bodyColour(i)))
    this._bodies = bodies
  }

  /** Advance every Body one step. Forces all come from positions before any Body moves. */
  public update() {
    const forces = pairwiseForces(this.bodies, this.G)
    this.bodies.forEach((body, i) => body.update(forces[i]))
  }

  /** Draw every Body, outlining the selected one. */
  public draw(selected: Body | null = null) {
    this.bodies.forEach(body => body.draw(body === selected))
  }
}
