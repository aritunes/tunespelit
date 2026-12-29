# HopeTest v0.13.4 · Blackout

Open project.godot in Godot 4.8 with Forward+ and keep ../HopeTest/src/assets next to native. On Ari's PC, Play.cmd uses the portable engine two levels above native.

This experiment covers the Welcome Atrium. The browser build on this branch retains the whole campaign. Controls and physics differ between engines.

- B starts or restarts Blackout in 2280. F switches the flashlight. Keep it on the striped case at reception, approach and press E to take the driver. Follow the amber cable and hold E at the west console to restore the lamp. T exits the mission and restores the previous inventory.
- Use WASD, Shift and the mouse. T changes eras. M opens the wrist display.
- In 2280, face the lit console at the west wall and hold E to restore power. Face the service cart to take or release it with E.
- J toggles the draft, K toggles extraction after power returns, V toggles volumetric fog and Q adjusts quality. In the browser storm shortcut, J operates the terrace door.
- Run `godot --audio-driver Dummy --headless --script res://test.gd` from native for cart, ripple, year and repair checks.

## Storm lighting

Blackout uses a moving fog volume, the browser cloud field and a lower camera for wet planar reflections. Q disables the lower camera, SSR and screen-space indirect lighting and reduces 3D resolution. V toggles volumetric fog. The bay haze remains visible. The camera excludes the scanner and reflective floor on layer 2. Local diffuse lights approximate offscreen bounce from the opening and both powered fixtures.

Run node tools/export-weather.mjs from the checkout root to regenerate native/weather.bin from HopeTest/src/noise.js. Pass --check to verify it. Use --source=../HopeTest while authoring against the adjacent main worktree.

## Storm scene

In Blackout, aim at the seated robot with the flashlight for a brief gesture toward the case. A damaged window support swings down and drops shards into a puddle. Both events reset with B. The export includes the articulated exhibit, broken architecture, foliage atlas and debris. The native renderer uses leaves.gdshader and patina.gdshader with the existing browser material maps. The free exploration scene keeps its original exhibit.

## Service equipment

The scanner, coil, hinged cover, cable, work light and hanging connector use the same mesh pack as the browser. The glove shader, sky and wet reflections are native. To rebuild the pack run `electron tools/export-hardware.cjs` from this checkout after installing HopeTest dependencies. When the main worktree is adjacent, use `--source=../HopeTest` to export directly from the main build. The exporter validates the GLB and compresses it to native/hardware.bin.

## Keeping the builds together

When both worktrees are present, the native game checks the adjacent browser scripts and HTML every 20 seconds and logs differences in Godot Output. It stops with the game.

Run `node tools/check-browser.cjs --watch` from this checkout to compare the active browser files with the reviewed Git tree. Add `--remote` to check origin/main every five minutes. Stop with Ctrl+C. A separate clone can use `--root=path/to/browser/checkout`. This read-only comparison lists systems to inspect. Review the flagged changes in both games before updating tools/reviewed-tree.txt with the reviewed main tree ID.

To update the static room, install the browser dependencies with npm ci in HopeTest. From the repository root run `electron tools/export-atrium.cjs` with Electron installed. This writes the two-era compressed glTF to native/atrium.bin. Native lights, water, sky, plants and cart are separate.

Run `godot --audio-driver Dummy --rendering-driver vulkan --script res://trace_floor.gd` from native on a Vulkan ray-tracing GPU to rebuild both 800 × 448 shadow maps. Static contact shading, sun visibility and lamp visibility occupy the red, green and blue channels. The browser packs them into unused lightmap alpha. The native shader samples them directly. Copy any changed maps back to the main source and rebuild the browser game before release. Both games use the saved results during play.
