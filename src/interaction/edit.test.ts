import { describe, expect, it } from "vitest"
import { speedAndDirection, velocityFrom } from "./edit"

describe("velocity as speed and direction", () => {
  it("measures direction in degrees anticlockwise from screen-right, with screen y pointing down", () => {
    expect(speedAndDirection({ x: 3, y: 0 })).toEqual({ speed: 3, direction: 0 })
    const up = speedAndDirection({ x: 0, y: -2 })
    expect(up.speed).toBeCloseTo(2)
    expect(up.direction).toBeCloseTo(90)
    const downLeft = speedAndDirection({ x: -1, y: 1 })
    expect(downLeft.speed).toBeCloseTo(Math.SQRT2)
    expect(downLeft.direction).toBeCloseTo(225)
  })

  it("builds a velocity from speed and direction", () => {
    const v = velocityFrom(2, 90)
    expect(v.x).toBeCloseTo(0)
    expect(v.y).toBeCloseTo(-2)
    const w = velocityFrom(Math.SQRT2, 225)
    expect(w.x).toBeCloseTo(-1)
    expect(w.y).toBeCloseTo(1)
  })
})
