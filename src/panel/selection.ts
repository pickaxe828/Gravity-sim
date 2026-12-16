/**
 * The panel's selection section: live readouts and the edit form for the selected Body, both in the current Units.
 */

import type { Interaction } from "../interaction/interaction"
import { bodyReadouts } from "../interaction/readouts"
import { speedAndDirection } from "../interaction/edit"
import { fromScientific, scientific, unitsFor, type Units } from "../presets/units"
import type { Body } from "../utils/body"
import type { Scene } from "../utils/scene"

/** Four significant figures; very large or small values as mantissa × 10^exponent, like the mass field. */
function formatValue(value: number): string {
  const size = Math.abs(value)
  if (size === 0 || (size >= 1e-3 && size < 1e6)) return value.toPrecision(4)
  const { mantissa, exponent } = scientific(value)
  return `${mantissa.toPrecision(4)} × 10^${exponent}`
}

export class SelectionPanel {
  /** Units shown and taken: real ones via the loaded Real-data preset's Scale, else simulation units. */
  private units: Units = unitsFor()

  private readonly readoutsEl = document.getElementsByClassName("readouts")[0] as HTMLElement
  private readonly noSelectionEl = document.getElementsByClassName("no-selection")[0] as HTMLElement
  private readonly form = document.getElementsByClassName("edit-body")[0] as HTMLFormElement
  private readonly inputs = {
    mass: this.form.querySelector<HTMLInputElement>("[data-edit=mass]")!,
    exponent: this.form.querySelector<HTMLInputElement>("[data-edit=exponent]")!,
    speed: this.form.querySelector<HTMLInputElement>("[data-edit=speed]")!,
    direction: this.form.querySelector<HTMLInputElement>("[data-edit=direction]")!,
  }
  private readonly massPowerEl = this.form.getElementsByClassName("mass-power")[0] as HTMLElement
  private readonly massUnitEl = this.form.querySelector<HTMLElement>("[data-unit=mass]")!
  private readonly speedUnitEl = this.form.querySelector<HTMLElement>("[data-unit=speed]")!

  constructor(private readonly interaction: Interaction<Body>) {
    this.form.addEventListener("submit", event => event.preventDefault())
    const editMass = () => {
      const { mass, exponent } = this.inputs
      const shown = this.units.real ? fromScientific(mass.valueAsNumber, exponent.valueAsNumber) : mass.valueAsNumber
      interaction.editMass(this.units.mass.enter(shown))
    }
    this.inputs.mass.addEventListener("input", editMass)
    this.inputs.exponent.addEventListener("input", editMass)
    const editVelocity = () => interaction.editVelocity({
      speed: this.units.speed.enter(this.inputs.speed.valueAsNumber),
      direction: this.inputs.direction.valueAsNumber,
    })
    this.inputs.speed.addEventListener("input", editVelocity)
    this.inputs.direction.addEventListener("input", editVelocity)
    this.renderUnits()
  }

  /** Switch the readouts and edit fields to these units. */
  public setUnits(units: Units) {
    this.units = units
    this.renderUnits()
  }

  /** Refresh the readouts and edit fields from the Scene as it is now. */
  public render(scene: Scene) {
    this.renderReadouts(scene)
    this.renderEditFields()
  }

  /** Label the edit fields with the current units; a Real-data preset takes mass as mantissa × 10^exponent kg. */
  private renderUnits() {
    this.massPowerEl.hidden = !this.units.real
    this.inputs.mass.setAttribute("aria-label", this.units.real ? "Mass mantissa" : "Mass")
    this.massUnitEl.textContent = this.units.mass.unit
    this.speedUnitEl.textContent = this.units.speed.unit
  }

  /** Show the selected Body's live values. */
  private renderReadouts(scene: Scene) {
    const selected = this.interaction.selected
    this.noSelectionEl.hidden = selected !== null
    this.readoutsEl.hidden = selected === null
    if (!selected) return
    const rows = bodyReadouts(scene.bodies, selected, scene.G, scene.softening, this.units)
    if (this.readoutsEl.childElementCount !== rows.length * 2) {
      this.readoutsEl.replaceChildren(...rows.flatMap(() => [document.createElement("dt"), document.createElement("dd")]))
    }
    rows.forEach((row, i) => {
      this.readoutsEl.children[i * 2].textContent = row.label
      this.readoutsEl.children[i * 2 + 1].textContent = `${formatValue(row.value)} ${row.unit}`
    })
  }

  /** Show the selected Body's mass, speed and direction in the edit fields, except while the mass or one field is typed in. */
  private renderEditFields() {
    const selected = this.interaction.selected
    this.form.hidden = selected === null
    if (!selected) return
    const { speed, direction } = speedAndDirection(selected.velocity)
    const mass = this.units.mass.show(selected.mass)
    const { mantissa, exponent } = this.units.real ? scientific(mass) : { mantissa: mass, exponent: 0 }
    const shown = { mass: mantissa, exponent, speed: this.units.speed.show(speed), direction }
    // Mantissa and exponent are one value: while either is being typed in, leave both alone.
    const typingMass = document.activeElement === this.inputs.mass || document.activeElement === this.inputs.exponent
    for (const key of ["mass", "exponent", "speed", "direction"] as const) {
      const input = this.inputs[key]
      const busy = key === "mass" || key === "exponent" ? typingMass : document.activeElement === input
      if (!busy) input.value = String(Number(shown[key].toPrecision(4)))
    }
  }
}
