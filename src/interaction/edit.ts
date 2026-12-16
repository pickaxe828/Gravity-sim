import type { Vec2 } from "../physics/physics"

/**
 * Velocity as the panel edits it: a speed, and a direction in degrees anticlockwise from screen-right
 * (0° right, 90° up), in [0, 360). Speed is in the Scene's units (px per step); the panel converts it with Units.
 */
export interface SpeedAndDirection {
  speed: number
  direction: number
}

const degrees = Math.PI / 180

/** A velocity as speed and direction. Screen y points down, so "up" is negative y. */
export function speedAndDirection(velocity: Vec2): SpeedAndDirection {
  const speed = Math.hypot(velocity.x, velocity.y)
  const angle = Math.atan2(-velocity.y, velocity.x) / degrees
  return { speed, direction: speed === 0 ? 0 : (angle + 360) % 360 }
}

/** The velocity with this speed and direction (degrees anticlockwise from screen-right). */
export function velocityFrom(speed: number, direction: number): Vec2 {
  return { x: speed * Math.cos(direction * degrees), y: -speed * Math.sin(direction * degrees) }
}
