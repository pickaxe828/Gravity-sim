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
  /** Time step. The app currently advances one step of dt = 1 per rendered frame. */
  dt?: number
  /** Gravitational constant in simulation units. */
  G?: number
}

/** Gravitational constant used by the app (simulation units, not SI). */
export const DEFAULT_G = 5
export const DEFAULT_DT = 1

/**
 * The gravitational force each Body feels from every other Body.
 * `forces[i]` lists the pull of each other Body on Body i, in pair order (kept separate for debug arrows).
 */
export function pairwiseForces(bodies: readonly BodyState[], G: number = DEFAULT_G): Vec2[][] {
  const forces: Vec2[][] = bodies.map(() => [])
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i].position
      const b = bodies[j].position
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distSq = dx * dx + dy * dy
      const dist = Math.sqrt(distSq)
      // |F| = G * m1 * m2 / r^2, directed from each Body towards the other
      const magnitude = (G * bodies[i].mass * bodies[j].mass) / distSq
      const fx = (magnitude * dx) / dist
      const fy = (magnitude * dy) / dist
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
 * Advance one Body by one semi-implicit Euler step under a constant net force:
 * acceleration from force, then velocity, then position from the new velocity.
 */
export function integrate(body: BodyState, netForce: Vec2, dt: number = DEFAULT_DT): BodyState {
  const ax = netForce.x / body.mass
  const ay = netForce.y / body.mass
  const velocity = { x: body.velocity.x + ax * dt, y: body.velocity.y + ay * dt }
  const position = { x: body.position.x + velocity.x * dt, y: body.position.y + velocity.y * dt }
  return { mass: body.mass, position, velocity }
}

/** Advance a whole Scene by one step: forces from the current positions, then integrate every Body. */
export function step(bodies: readonly BodyState[], options: StepOptions = {}): BodyState[] {
  const { dt = DEFAULT_DT, G = DEFAULT_G } = options
  const forces = pairwiseForces(bodies, G)
  return bodies.map((body, i) => integrate(body, sumForces(forces[i]), dt))
}

/** Total momentum (sum of mass × velocity) of a Scene. */
export function totalMomentum(bodies: readonly BodyState[]): Vec2 {
  return bodies.reduce(
    (sum, b) => ({ x: sum.x + b.mass * b.velocity.x, y: sum.y + b.mass * b.velocity.y }),
    { x: 0, y: 0 },
  )
}
