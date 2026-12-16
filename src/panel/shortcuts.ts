/**
 * Keyboard shortcuts and the "?" popover that lists them. Which key does what is decided in
 * interaction/shortcuts.ts; this module listens for keys and hands each action to `run`.
 */

import { isTypingTarget, SHORTCUTS, shortcutFor, type ShortcutAction } from "../interaction/shortcuts"

/** The shortcut list, built from SHORTCUTS so it always lists every one. */
function shortcutHelp(): HTMLElement {
  const list = document.createElement("dl")
  list.className = "shortcut-list small mb-0"
  for (const { label, description } of SHORTCUTS) {
    const key = document.createElement("dt")
    const kbd = document.createElement("kbd")
    kbd.textContent = label
    key.append(kbd)
    const what = document.createElement("dd")
    what.textContent = description
    list.append(key, what)
  }
  return list
}

/** Listen for shortcut keys and set up the "?" popover. Esc also closes the popover. */
export function wireShortcuts(run: (action: ShortcutAction) => void) {
  const button = document.getElementsByClassName("shortcuts-button")[0] as HTMLButtonElement
  const popover = document.getElementsByClassName("shortcuts-popover")[0] as HTMLElement
  popover.querySelector(".card-body")!.append(shortcutHelp())

  function show(shown: boolean) {
    popover.hidden = !shown
    button.setAttribute("aria-expanded", String(shown))
  }
  button.addEventListener("click", () => show(popover.hidden !== false))
  // Close on any click outside the popover and its button.
  document.addEventListener("click", event => {
    const target = event.target as Node
    if (!popover.contains(target) && !button.contains(target)) show(false)
  })

  document.addEventListener("keydown", event => {
    const action = shortcutFor({
      key: event.key,
      typing: isTypingTarget(document.activeElement as HTMLElement | null),
      repeat: event.repeat,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
    })
    if (!action) return
    // Stops Space from also clicking a focused button or scrolling the page.
    event.preventDefault()
    run(action)
    if (action.type === "deselect") show(false)
  })
}
