# Gravity Simulator 🕳️

An interactive teaching tool that shows how bodies move under their mutual gravitational attraction.
Load a Preset, watch the orbits, then pause, drag and edit Bodies to see how the motion changes.

**Live site: https://pickaxe828.github.io/Gravity-sim/**

![The simulator running the Inner planets preset, with the Earth selected and its readouts in the side panel](docs/screenshot.png)

Written with [p5.js](https://p5js.org/), TypeScript and [Vite](https://vite.dev/).
The words used here (Body, Scene, Preset, Scale, …) have exact meanings, defined in [GLOSSARY.md](GLOSSARY.md).

## Using the simulator

### Presets

A Preset is a named starting Scene. Pick one from the **Presets** list in the side panel (or press its number key);
**Reset** returns to the start of the last Preset you loaded. The simulator opens on Inner planets.

| Key | Preset | Kind |
| --- | --- | --- |
| 1 | Inner planets | Real-data preset |
| 2 | Star, planet & moon | Illustrative preset |
| 3 | Binary stars | Illustrative preset |
| 4 | Figure-8 | Illustrative preset |
| 5 | Slingshot | Illustrative preset |

**Real-data presets** are built from measured masses and distances, and carry a **Scale** that maps simulation
quantities back to real ones. Inner planets puts Mercury, Venus, the Earth and Mars round the Sun on circular orbits,
with one Earth year taking about 20 seconds on screen. Only the real gravitational constant is put in: each planet's
period (Mercury 88 days, Mars 687 days) comes out of the physics. The caption on the canvas shows the time Scale, for example
`1 s ≈ 18 days · distances and periods to scale; bodies enlarged`.
Distances, masses and periods are to Scale, but **bodies are drawn enlarged**: at true size the Sun and the planets would
be far smaller than a pixel. Readouts and edit fields use real units (kg, km/s, m/s², N).

**Illustrative presets** use made-up values chosen to demonstrate an idea (a moon riding along with its planet, a stable
binary orbit, the three-body figure-of-eight, a gravity assist) and have no Scale. Star, planet & moon is illustrative
because the real Earth and Moon don't fit one Scale with the Sun: the Moon would sit inside the Earth's drawn disc. They show simulation units instead: mass in `u`, speed in
`px/s`, acceleration in `px/s²`, force in `u`.

Once you move or edit a Body, the Scene is a **Modified scene** and the caption says so. For a Real-data preset it reads
`Modified · Scale still applies, values no longer match reality`: units still convert, but the values are no longer
real ones. Loading a Preset or pressing Reset clears it.

### Selecting, dragging and editing a Body

- **Select**: click a Body. The **Selected body** panel shows its live speed, acceleration and net force.
  Click empty space or press <kbd>Esc</kbd> to deselect.
- **Drag**: grab a Body and drag it to a new position. Grabbing a Body pauses the simulation, so Bodies are only ever
  moved while paused; press <kbd>Space</kbd> or **Resume** to carry on from the new position.
- **Edit**: change the selected Body's **mass**, **speed** or **direction** in the panel. Direction is in degrees
  anticlockwise from screen-right (0° right, 90° up). For a Real-data preset, mass is entered as a number times a power
  of ten kg. Editing while running pauses first.

### Debug overlay

The **Velocity arrows** and **Force arrows** switches draw arrows on every Body; the legend under them gives the colours.
Velocity arrows are on by default. Force arrows show each Body's acceleration, net force and the individual pull of
every other Body. Arrows stay visible while paused and follow a dragged Body.

### Keyboard shortcuts

Press the **?** button next to Pause to see these in the app.

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Pause / play |
| <kbd>R</kbd> | Reset to the preset's start |
| <kbd>V</kbd> | Show / hide velocity arrows |
| <kbd>F</kbd> | Show / hide force arrows |
| <kbd>Esc</kbd> | Deselect |
| <kbd>1</kbd>–<kbd>5</kbd> | Load Inner planets, Star, planet & moon, Binary stars, Figure-8, Slingshot |

Shortcuts are ignored while you type in an edit field, while a key is held down, and with
<kbd>Ctrl</kbd>, <kbd>Cmd</kbd> or <kbd>Alt</kbd>.

## Development

### Prerequisites

- [Node.js](https://nodejs.org/en) 20.19+ or 22.12+ (24 LTS recommended; CI uses 24)
- [pnpm](https://pnpm.io/installation) 9. The exact version is pinned in `package.json`; with
  [Corepack](https://nodejs.org/api/corepack.html), `corepack enable` picks it up.

### Commands

```sh
git clone https://github.com/pickaxe828/Gravity-sim.git
cd Gravity-sim
pnpm install    # install dependencies
pnpm dev        # dev server, usually on http://localhost:8080/ (Vite prints the URL)
pnpm test       # unit tests (Vitest)
pnpm build      # type-check, then production build into dist/
pnpm serve      # preview the production build (Vite prints the URL)
```

The source lives in `src/` (Vite's root, including `index.html`). Physics, Presets, Scale and units, interaction and
shortcuts are plain TypeScript modules with tests beside them (`*.test.ts`); `src/panel/` wires them to the side panel
and keyboard, and `src/main.ts` to the p5 sketch.

## Deployment

The [Deploy to GitHub Pages](.github/workflows/deploy.yml) workflow runs `pnpm install --frozen-lockfile`,
`pnpm build` and `pnpm test`:

- **Pushes to `main`** build and deploy `dist/` to GitHub Pages at https://pickaxe828.github.io/Gravity-sim/.
- **Pull requests into `main`** run the same build and tests as a check, without deploying.

The build uses relative asset URLs (`base: './'` in `vite.config.ts`), so it works under the `/Gravity-sim/` sub-path.
