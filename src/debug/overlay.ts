import type { Vec2 } from "../physics/physics"

/** A group of debug arrows that the panel can show or hide as one. */
export type ArrowGroup = "velocity" | "forces"

/** One kind of debug arrow drawn on a Body. */
export type ArrowKind = "velocity" | "acceleration" | "netForce" | "pull"

export interface LegendEntry {
  kind: ArrowKind
  label: string
  /** A CSS colour, used both for the arrow on the canvas and for its legend swatch. */
  color: string
}

/** What a Body offers for its debug arrows to be drawn from. */
export interface ArrowSource {
  velocity: Vec2
  acceleration: Vec2
  netForce: Vec2
  /** The pull of each other Body. */
  forces: readonly Vec2[]
}

/** A shown arrow kind with the vectors it draws from a Body (one arrow per vector). */
export interface DrawnArrow extends LegendEntry {
  vectors(body: ArrowSource): readonly Vec2[]
}

/** Every arrow kind, in legend order, with the group that shows or hides it and what it draws. */
const arrows: Array<DrawnArrow & { group: ArrowGroup }> = [
  { kind: "velocity", label: "Velocity", color: "rgb(0, 255, 0)", group: "velocity", vectors: b => [b.velocity] },
  { kind: "acceleration", label: "Acceleration", color: "rgb(255, 0, 0)", group: "forces", vectors: b => [b.acceleration] },
  { kind: "netForce", label: "Net force", color: "rgb(0, 0, 255)", group: "forces", vectors: b => [b.netForce] },
  { kind: "pull", label: "Individual pulls", color: "rgb(100, 100, 100)", group: "forces", vectors: b => b.forces },
]

/** Which debug arrow groups are drawn on the Bodies. */
export class DebugOverlay {
  private shown: Record<ArrowGroup, boolean> = { velocity: true, forces: false }

  private listeners: Array<(group: ArrowGroup, shown: boolean) => void> = []

  public isShown(group: ArrowGroup): boolean {
    return this.shown[group]
  }

  public set(group: ArrowGroup, shown: boolean) {
    if (this.shown[group] === shown) return
    this.shown[group] = shown
    this.listeners.forEach(listener => listener(group, shown))
  }

  public toggle(group: ArrowGroup) {
    this.set(group, !this.shown[group])
  }

  /** Call `listener` whenever a group is shown or hidden, whoever changed it (panel or shortcut). */
  public onChange(listener: (group: ArrowGroup, shown: boolean) => void) {
    this.listeners.push(listener)
  }

  /** The arrows currently drawn, in legend order. */
  public legend(): LegendEntry[] {
    return this.drawn().map(({ kind, label, color }) => ({ kind, label, color }))
  }

  /** The arrows currently drawn, in legend order, with what each draws from a Body. */
  public drawn(): DrawnArrow[] {
    return arrows.filter(arrow => this.shown[arrow.group])
  }
}
