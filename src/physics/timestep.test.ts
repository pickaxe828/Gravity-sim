import { describe, expect, it } from "vitest"
import { FixedTimestep } from "./timestep"
import { step, type BodyState } from "./physics"

/** Run a clock through a sequence of frame intervals (seconds) and return the steps it asked for. */
function drive(clock: FixedTimestep, frameIntervals: number[]): number {
  return frameIntervals.reduce((total, interval) => total + clock.tick(interval), 0)
}

const frames = (fps: number, seconds: number) => Array(Math.round(fps * seconds)).fill(1 / fps)

describe("FixedTimestep", () => {
  it.each([30, 60, 144])("advances 60 steps per second of real time at %i fps", fps => {
    const clock = new FixedTimestep()

    expect(drive(clock, frames(fps, 1))).toBe(60)
    expect(drive(clock, frames(fps, 9))).toBe(600 - 60)
  })

  it("ends the same Scene in the same state whatever the sequence of frame intervals", () => {
    const start: BodyState[] = [
      { mass: 250, position: { x: 400, y: 400 }, velocity: { x: 0, y: 0 } },
      { mass: 10, position: { x: 400, y: 100 }, velocity: { x: 2, y: 0 } },
      { mass: 0.25, position: { x: 400, y: 82 }, velocity: { x: 3, y: 0 } },
    ]
    const run = (frameIntervals: number[]) => {
      const clock = new FixedTimestep()
      let bodies = start
      for (const interval of frameIntervals) {
        const steps = clock.tick(interval)
        for (let i = 0; i < steps; i++) bodies = step(bodies)
      }
      return bodies
    }
    // Two seconds each: steady 60 fps, steady 144 fps, and an uneven mix of 30 / 60 / 144 fps frames.
    const uneven = [...frames(30, 0.5), ...frames(144, 0.5), ...frames(60, 0.5), ...frames(144, 0.25), ...frames(60, 0.25)]

    const at60 = run(frames(60, 2))
    expect(run(frames(144, 2))).toEqual(at60)
    expect(run(uneven)).toEqual(at60)
    expect(at60[1].position).not.toEqual(start[1].position)
  })

  it("caps the steps run in one frame after a long stall, and drops the backlog instead of catching up", () => {
    const clock = new FixedTimestep({ maxStepsPerFrame: 8 })

    // A background tab wakes up after 30 seconds.
    expect(clock.tick(30)).toBe(8)
    // The next normal frame runs a normal number of steps: no spiral of catch-up frames.
    expect(clock.tick(1 / 60)).toBe(1)
  })

  it("stops simulated time while paused and does not jump on resume", () => {
    const clock = new FixedTimestep()
    expect(drive(clock, frames(60, 1))).toBe(60)

    clock.pause()
    expect(clock.paused).toBe(true)
    // Five seconds of frames while paused run no steps.
    expect(drive(clock, frames(60, 5))).toBe(0)

    clock.resume()
    expect(clock.paused).toBe(false)
    // The first frame after resuming runs one frame's worth of steps, not the time spent paused.
    expect(clock.tick(1 / 60)).toBe(1)
    expect(drive(clock, frames(60, 1))).toBe(60)
  })
})

