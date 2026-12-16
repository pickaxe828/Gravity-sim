import { Body } from "./body"
import { DEFAULT_G, DEFAULT_SOFTENING, pairwiseForces, step } from "../physics/physics"
import { FixedTimestep } from "../physics/timestep"
import { bodyColour } from "../render/colours"

/** The Bodies currently in the simulation. */
export class Scene {
  /** Decides how many fixed physics steps each rendered frame runs. */
  public readonly clock = new FixedTimestep()
  private _bodies: Body[] = []

  constructor(
    bodies: Body[] = [],
    public G: number = DEFAULT_G,
    public softening: number = DEFAULT_SOFTENING,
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

  /** Advance the Scene by the real time since the last frame, in as many fixed steps as that time requires. */
  public update(elapsedSeconds: number) {
    this.bodies.forEach(body => body.updateEditing())
    const steps = this.clock.tick(elapsedSeconds)
    const options = { G: this.G, softening: this.softening }
    for (let i = 0; i < steps; i++) {
      const next = step(this.bodies, options)
      this.bodies.forEach((body, j) => body.moveTo(next[j]))
    }
    const forces = pairwiseForces(this.bodies, this.G, this.softening)
    this.bodies.forEach((body, i) => body.setForces(forces[i]))
  }

  public updateEditing() {
    this.bodies.forEach(body => body.updateEditing())
  }

  public draw() {
    this.bodies.forEach(body => body.draw())
  }
}
