/**
 * Pure physics for a Scene of Bodies: plain data in, plain data out, no p5 and no drawing.
 */

export interface Vec2 {
  x: number
  y: number
}

/** The physical state of a Body. */
export interface BodyState {
  mass: number
  position: Vec2
  velocity: Vec2
}

export interface StepOptions {
  /** Time step of one physics step, in simulation time units. */
  dt?: number
  /** Gravitational constant in simulation units. */
  G?: number
  /**
   * Softening length: the force behaves as if every pair were at least about this far apart,
   * so near-misses cannot produce near-infinite forces.
   */
  softening?: number
}

/** Gravitational constant used by the app (simulation units, not SI). */
export const DEFAULT_G = 5
export const DEFAULT_DT = 1
/** Softening length used by the app, in pixels: small next to Body sizes, so it only matters in near-collisions. */
export const DEFAULT_SOFTENING = 5

/**
 * The gravitational force each Body feels from every other Body.
 * `forces[i]` lists the pull of each other Body on Body i, in pair order (kept separate for debug arrows).
 */
export function pairwiseForces(
  bodies: readonly BodyState[],
  G: number = DEFAULT_G,
  softening: number = DEFAULT_SOFTENING,
): Vec2[][] {
  const forces: Vec2[][] = bodies.map(() => [])
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i].position
      const b = bodies[j].position
      const dx = b.x - a.x
      const dy = b.y - a.y
      // Softened gravity: F = G * m1 * m2 * r / (r^2 + eps^2)^(3/2), directed from each Body towards the other.
      // With eps = 0 this is the plain inverse-square law.
      const softSq = dx * dx + dy * dy + softening * softening
      const scale = (G * bodies[i].mass * bodies[j].mass) / (softSq * Math.sqrt(softSq))
      const fx = scale * dx
      const fy = scale * dy
      forces[i].push({ x: fx, y: fy })
      forces[j].push({ x: -fx, y: -fy })
    }
  }
  return forces
}

/** Sum of a list of forces (zero when there are none). */
export function sumForces(forces: readonly Vec2[]): Vec2 {
  return forces.reduce((sum, f) => ({ x: sum.x + f.x, y: sum.y + f.y }), { x: 0, y: 0 })
}

/**
 * Advance a whole Scene by one velocity Verlet (kick-drift-kick leapfrog) step:
 * half a velocity kick from the current forces, a full drift, then half a kick from the forces at the new positions.
 * Unlike Euler, this keeps orbits closed and total energy from drifting.
 */
export function step(bodies: readonly BodyState[], options: StepOptions = {}): BodyState[] {
  const { dt = DEFAULT_DT, G = DEFAULT_G, softening = DEFAULT_SOFTENING } = options
  const halfKick = (states: readonly BodyState[]) => {
    const forces = pairwiseForces(states, G, softening)
    return states.map((b, i) => {
      const f = sumForces(forces[i])
      return {
        mass: b.mass,
        position: b.position,
        velocity: { x: b.velocity.x + (f.x / b.mass) * dt / 2, y: b.velocity.y + (f.y / b.mass) * dt / 2 },
      }
    })
  }
  const drifted = halfKick(bodies).map(b => ({
    mass: b.mass,
    velocity: b.velocity,
    position: { x: b.position.x + b.velocity.x * dt, y: b.position.y + b.velocity.y * dt },
  }))
  return halfKick(drifted)
}

/** Total momentum (sum of mass × velocity) of a Scene. */
export function totalMomentum(bodies: readonly BodyState[]): Vec2 {
  return bodies.reduce(
    (sum, b) => ({ x: sum.x + b.mass * b.velocity.x, y: sum.y + b.mass * b.velocity.y }),
    { x: 0, y: 0 },
  )
}

/**
 * Total energy of a Scene: kinetic energy plus the (softened) gravitational potential energy of every pair,
 * U = -G * m1 * m2 / sqrt(r^2 + eps^2). Velocity Verlet keeps this nearly constant.
 */
export function totalEnergy(bodies: readonly BodyState[], options: Omit<StepOptions, "dt"> = {}): number {
  const { G = DEFAULT_G, softening = DEFAULT_SOFTENING } = options
  let energy = 0
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    energy += 0.5 * b.mass * (b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y)
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].position.x - b.position.x
      const dy = bodies[j].position.y - b.position.y
      energy -= (G * b.mass * bodies[j].mass) / Math.sqrt(dx * dx + dy * dy + softening * softening)
    }
  }
  return energy
}
