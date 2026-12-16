import { Body } from "./body"
import { DEFAULT_G, pairwiseForces } from "../physics/physics"

/** The Bodies currently in the simulation. */
export class Scene {
  constructor(
    public bodies: Body[] = [],
    public G: number = DEFAULT_G,
  ) {}

  /** Advance every Body one step. Forces all come from positions before any Body moves. */
  public update() {
    const forces = pairwiseForces(this.bodies, this.G)
    this.bodies.forEach((body, i) => body.update(forces[i]))
  }

  public updateEditing() {
    this.bodies.forEach(body => body.updateEditing())
  }

  public draw() {
    this.bodies.forEach(body => body.draw())
  }
}
