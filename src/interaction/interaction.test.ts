import { describe, expect, it } from "vitest"
import { Interaction } from "./interaction"
import type { BodyState } from "../physics/physics"
import { bodyRadius } from "../physics/size"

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

describe("Editing the selected Body", () => {
  it("changes its mass, and so its size, leaving its velocity unchanged", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 400, y: 200 }, bodies)
    const sizeBefore = bodyRadius(bodies[1].mass)

    ui.editMass(80)

    expect(bodies[1].mass).toBe(80)
    expect(bodies[1].velocity).toEqual({ x: 1, y: 0 })
    expect(bodyRadius(bodies[1].mass)).toBeGreaterThan(sizeBefore)
  })

  it("pauses the simulation first when edited while running", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 400, y: 200 }, bodies)
    ui.release()
    ui.togglePause()
    expect(ui.paused).toBe(false)

    ui.editMass(20)

    expect(ui.paused).toBe(true)
    expect(bodies[1].mass).toBe(20)
  })

  it("sets its velocity from a speed and a direction, keeping its mass", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    ui.press({ x: 400, y: 200 }, bodies)
    ui.release()
    ui.togglePause()

    ui.editVelocity({ speed: 3, direction: 90 })

    expect(ui.paused).toBe(true)
    expect(bodies[1].velocity.x).toBeCloseTo(0)
    expect(bodies[1].velocity.y).toBeCloseTo(-3)
    expect(bodies[1].mass).toBe(10)
  })

  it("does nothing when no Body is selected", () => {
    const ui = new Interaction()

    ui.editMass(20)
    ui.editVelocity({ speed: 3, direction: 0 })

    expect(ui.paused).toBe(false)
  })

  it("reports every drag and edit, so the Scene can be marked Modified", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    let edits = 0
    ui.onEdit(() => edits++)

    ui.press({ x: 400, y: 200 }, bodies)
    expect(edits).toBe(0)
    ui.drag({ x: 410, y: 200 })
    expect(edits).toBe(1)
    ui.release()
    ui.editMass(20)
    ui.editVelocity({ speed: 1, direction: 0 })
    expect(edits).toBe(3)
  })

  it("does not report an edit that was ignored", () => {
    const bodies = [star(), planet()]
    const ui = new Interaction()
    let edits = 0
    ui.onEdit(() => edits++)

    ui.editMass(20)
    ui.press({ x: 400, y: 200 }, bodies)
    ui.editMass(0)
    ui.editVelocity({ speed: -1, direction: 0 })

    expect(edits).toBe(0)
  })
})
