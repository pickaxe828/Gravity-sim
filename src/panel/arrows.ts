/** The panel's debug-arrow switches and legend, kept in step with the DebugOverlay whoever changes it. */

import type { ArrowGroup, DebugOverlay } from "../debug/overlay"

export function wireArrowPanel(overlay: DebugOverlay) {
  const toggles = document.querySelectorAll<HTMLInputElement>("input[data-arrow-group]")
  const legendList = document.getElementsByClassName("arrow-legend")[0] as HTMLUListElement

  function renderLegend() {
    legendList.replaceChildren(...overlay.legend().map(({ label, color }) => {
      const item = document.createElement("li")
      const swatch = document.createElement("span")
      swatch.className = "arrow-swatch"
      swatch.style.backgroundColor = color
      item.append(swatch, label)
      return item
    }))
  }

  toggles.forEach(input => {
    const group = input.dataset.arrowGroup as ArrowGroup
    input.checked = overlay.isShown(group)
    input.addEventListener("change", () => overlay.set(group, input.checked))
  })
  overlay.onChange((group, shown) => {
    toggles.forEach(input => {
      if (input.dataset.arrowGroup === group) input.checked = shown
    })
    renderLegend()
  })
  renderLegend()
}
