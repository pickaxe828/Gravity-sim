import type { BodyState, Vec2 } from "../physics/physics"
import { isPointOnBody } from "../physics/size"
import { velocityFrom, type SpeedAndDirection } from "./edit"

/** The Body drawn on top at `point` (the last one drawn), or null. */
export function bodyAt<B extends BodyState>(point: Vec2, bodies: readonly B[]): B | null {
  for (let i = bodies.length - 1; i >= 0; i--) {
    if (isPointOnBody(bodies[i], point)) return bodies[i]
  }
  return null
}

/**
 * Pointer interaction with the Scene: which Body is selected, whether it is paused, and dragging.
 * `B` is the type of Body in the Scene, so the selection comes back as that type.
 */
export class Interaction<B extends BodyState = BodyState> {
  public selected: B | null = null
  public paused = false
  /** Offset from the pointer to the grabbed Body's centre, while a drag is in progress. */
  private grab: Vec2 | null = null
  private editListeners: (() => void)[] = []

  /** Call `listener` whenever a Body is moved or edited (which makes the Scene a Modified scene). */
  public onEdit(listener: () => void) {
    this.editListeners.push(listener)
  }

  private edited() {
    this.editListeners.forEach(listener => listener())
  }

  public get dragging() {
    return this.grab !== null
  }

  /** Pointer pressed on the canvas. */
  public press(point: Vec2, bodies: readonly B[]) {
    this.selected = bodyAt(point, bodies)
    if (this.selected) {
      this.paused = true
      this.grab = { x: this.selected.position.x - point.x, y: this.selected.position.y - point.y }
    } else {
      this.grab = null
    }
  }

  /** Pointer moved with the button held: move the grabbed Body. Bodies only move this way while paused. */
  public drag(point: Vec2) {
    if (!this.selected || !this.grab || !this.paused) return
    this.selected.position.x = point.x + this.grab.x
    this.selected.position.y = point.y + this.grab.y
    this.edited()
  }

  /** CSS cursor for the pointer at `point`. */
  public cursorAt(point: Vec2, bodies: readonly BodyState[]): "default" | "grab" | "grabbing" {
    if (this.dragging) return "grabbing"
    return bodyAt(point, bodies) ? "grab" : "default"
  }

  /** Pause or resume. Resuming ends any drag, so Bodies are never dragged while running. */
  public setPaused(paused: boolean) {
    this.paused = paused
    if (!paused) this.grab = null
  }

  public togglePause() {
    this.setPaused(!this.paused)
  }

  /**
   * Set the selected Body's mass, keeping its velocity (so its size changes but its motion carries on).
   * Edits only happen while paused, so editing while running pauses first. Masses must be positive.
   */
  public editMass(mass: number) {
    if (!this.selected || !(mass > 0) || !Number.isFinite(mass)) return
    this.setPaused(true)
    this.selected.mass = mass
    this.edited()
  }

  /** Set the selected Body's velocity from a speed and direction, pausing first if running. */
  public editVelocity({ speed, direction }: SpeedAndDirection) {
    if (!this.selected || !(speed >= 0) || !Number.isFinite(speed) || !Number.isFinite(direction)) return
    this.setPaused(true)
    const velocity = velocityFrom(speed, direction)
    this.selected.velocity.x = velocity.x
    this.selected.velocity.y = velocity.y
    this.edited()
  }

  /** Pointer released: end any drag, keeping the selection. */
  public release() {
    this.grab = null
  }
}
