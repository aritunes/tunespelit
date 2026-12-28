# HOPE 2060: First Light

**AriTunes browser prototype 0.1.** A first-person exploration game set in the same research facility 220 years apart. Leave a small trace as the Founder, then return as the Inheritor and restore a local light. Your decision about the creek changes how much repair the waterwheel needs.

## Play

Download or clone this repository and open `hope/prototype/index.html` in a desktop browser. The game runs offline without an install, build step, or network dependencies. For hosting the files locally, run `python -m http.server 8000` from the repository root and visit `http://localhost:8000/hope/prototype/`.

**Controls:** WASD move, mouse or drag to look, E use, Q wrist computer, R scanner, F flashlight, Esc pause. Use the wrist computer if you lose your bearings. Touch controls are included; desktop is recommended for the first playtest.

The menu shows which renderer is active. If WebGL fails, the game switches to its software renderer; you can also select it from the menu. Saves are stored on your device.

## What this build proves

The reception and atrium tutorial, persistent mug placement, the hydro diversion choice, two repair paths and first light. Both paths are winnable. This is a 3D blockout, not an Unreal build or final art. The full story and other areas are not included.

## Developer checks

From `hope/`, run:

```sh
node test-state.cjs
node test-navigation.cjs
```

Source is under `dist/`. The public runtime contains only the slice's level data. It does not include the private design bible or any recovered SHAREZ files.
