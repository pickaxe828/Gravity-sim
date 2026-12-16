import type { BodyState, Vec2 } from "../physics/physics"
import { isPointOnBody } from "../physics/size"

/** The Body drawn on top at `point` (the last one drawn), or null. */
export function bodyAt<B extends BodyState>(point: Vec2, bodies: readonly B[]): B | null {
  for (let i = bodies.length - 1; i >= 0; i--) {
    if (isPointOnBody(bodies[i], point)) return bodies[i]
  }
  return null
}

/** Pointer interaction with the Scene: which Body is selected, whether it is paused, and dragging. */
export class Interaction {
  public selected: BodyState | null = null
  public paused = false
  /** Offset from the pointer to the grabbed Body's centre, while a drag is in progress. */
  private grab: Vec2 | null = null

  public get dragging() {
    return this.grab !== null
  }

  /** Pointer pressed on the canvas. */
  public press(point: Vec2, bodies: readonly BodyState[]) {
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

  /** Pointer released: end any drag, keeping the selection. */
  public release() {
    this.grab = null
  }
}
