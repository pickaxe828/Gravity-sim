/**
 * Turns real elapsed time into a whole number of fixed physics steps, so the simulation runs at the same
 * speed on every display and the same Scene always evolves the same way, whatever the frame rate.
 */

/** Physics steps per second of real time. */
export const STEPS_PER_SECOND = 60

/** Enough to keep full speed down to 7.5 fps. */
export const DEFAULT_MAX_STEPS_PER_FRAME = 8

/** Leftover time within this much of a whole step counts as a whole step (absorbs floating-point error). */
const EPSILON = 1e-9

export interface FixedTimestepOptions {
  /** Real time covered by one physics step, in seconds. */
  stepSeconds?: number
  /**
   * Most steps run in one frame. After a longer stall (e.g. a background tab) the extra time is dropped,
   * so the simulation slows down briefly instead of freezing the page trying to catch up.
   */
  maxStepsPerFrame?: number
}

export class FixedTimestep {
  readonly stepSeconds: number
  readonly maxStepsPerFrame: number
  /** Real time received but not yet turned into steps, in seconds. */
  private accumulator = 0

  constructor(options: FixedTimestepOptions = {}) {
    this.stepSeconds = options.stepSeconds ?? 1 / STEPS_PER_SECOND
    this.maxStepsPerFrame = options.maxStepsPerFrame ?? DEFAULT_MAX_STEPS_PER_FRAME
  }

  private isPaused = false

  get paused(): boolean {
    return this.isPaused
  }

  /** Stop simulated time: frames run no steps until resume(). */
  pause() {
    this.isPaused = true
  }

  /** Restart simulated time from now; time spent paused is never caught up. */
  resume() {
    this.isPaused = false
  }

  /** Report the real time since the last frame; returns how many physics steps to run this frame. */
  tick(elapsedSeconds: number): number {
    if (this.isPaused) return 0
    this.accumulator += elapsedSeconds
    const due = Math.floor((this.accumulator + EPSILON) / this.stepSeconds)
    if (due > this.maxStepsPerFrame) {
      // Drop the backlog rather than spiral: run the cap now and start the next frame fresh.
      this.accumulator = 0
      return this.maxStepsPerFrame
    }
    this.accumulator = Math.max(0, this.accumulator - due * this.stepSeconds)
    return due
  }
}
