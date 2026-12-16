import { describe, expect, it } from "vitest"
import { Interaction } from "./interaction"
import type { BodyState } from "../physics/physics"

const star = (): BodyState => ({ mass: 100, position: { x: 200, y: 200 }, velocity: { x: 0, y: 0 } })
const planet = (): BodyState => ({ mass: 10, position: { x: 400, y: 200 }, velocity: { x: 1, y: 0 } })

describe("Interaction", () => {
  it("selects the Body under the pointer when it is pressed", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()

    ui.press({ x: 402, y: 198 }, bodies)

    expect(ui.selected).toBe(bodies[1])
  })

  it("deselects when empty canvas is pressed", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 200, y: 200 }, bodies)

    ui.press({ x: 600, y: 600 }, bodies)

    expect(ui.selected).toBeNull()
  })

  it("pauses the simulation when a Body is grabbed while running", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    expect(ui.paused).toBe(false)

    ui.press({ x: 400, y: 200 }, bodies)

    expect(ui.paused).toBe(true)
  })

  it("drags the grabbed Body with the pointer, keeping where it was grabbed", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()

    ui.press({ x: 403, y: 201 }, bodies)
    ui.drag({ x: 453, y: 251 })

    expect(bodies[1].position).toEqual({ x: 450, y: 250 })
  })

  it("stops dragging when the pointer is released", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 400, y: 200 }, bodies)
    ui.release()

    ui.drag({ x: 500, y: 500 })

    expect(bodies[1].position).toEqual({ x: 400, y: 200 })
    expect(ui.selected).toBe(bodies[1])
  })

  it("does not drag a Body once the simulation is running again", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 400, y: 200 }, bodies)

    ui.togglePause()
    ui.drag({ x: 500, y: 500 })

    expect(ui.paused).toBe(false)
    expect(ui.dragging).toBe(false)
    expect(bodies[1].position).toEqual({ x: 400, y: 200 })
  })

  it("shows a grab hand over a Body, a closed hand while dragging, and the default cursor elsewhere", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()

    expect(ui.cursorAt({ x: 600, y: 600 }, bodies)).toBe("default")
    expect(ui.cursorAt({ x: 400, y: 200 }, bodies)).toBe("grab")

    ui.press({ x: 400, y: 200 }, bodies)
    expect(ui.cursorAt({ x: 600, y: 600 }, bodies)).toBe("grabbing")
  })
})
