# HopeTest · AriTunes Playlab

[Play v0.13.4](https://aritunes.github.io/tunespelit/HopeTest/v0134/) · [v0.13.3](https://aritunes.github.io/tunespelit/HopeTest/v0133/) · [v0.13.2](https://aritunes.github.io/tunespelit/HopeTest/v0132/) · [v0.13.1](https://aritunes.github.io/tunespelit/HopeTest/v0131/) · [v0.13](https://aritunes.github.io/tunespelit/HopeTest/v013/) · [v0.12](https://aritunes.github.io/tunespelit/HopeTest/v012/) · [v0.11 preview](https://aritunes.github.io/tunespelit/HopeTest/v011/) · [Stable v0.10](https://aritunes.github.io/tunespelit/HopeTest/HOPE.html) · [Launcher](https://aritunes.github.io/tunespelit/)

AriTunes v0.13.4 extends v0.13.3, based on HOPE v0.10 by mbace1. The source archive built the same game script as the Sharez release at f3022bfe. The game now runs entirely from this repository, including geometry, textures, lighting, controls, progress and story. The build has no runtime dependency on Sharez. See THIRD_PARTY.md and Changes.md.

## Play

Open v0134/index.html directly in a modern WebGL 2 browser. Move with WASD, look with the mouse, use E, check the wrist with M, toggle the lamp with F, get a hint with H, and pause with Esc. Use Options to change the picture preset. The launcher offers a Fast mode for slower machines.

On Max, the mist pass also gathers diffuse light from nearby surfaces in the view. Full keeps shadowed mist and planar reflections. Fast omits these passes. Press V to toggle the mist pass.

Aim the flashlight at the seated robot to see where to go. The loose roof frame sheds glass into the water during the opening storm. The scanner, hinged case, removable driver, armoured cable and work light respond to the mission. See [the uninterrupted gameplay recording](../assets/hopetest-v0134.mp4).

The scanner shows the current objective distance and switches from SCAN to LOCK when the case is identified. Campaign saves and preferences carry over from v0.13.

Choose Blackout on the title screen. Press F, Y on a controller or Light on touch to switch the flashlight. Keep the beam on the striped case on the front of the reception desk. Approach and use E to take the driver. Follow the amber cable to the west work light and hold E to repair it. This mission leaves campaign saves untouched.

## Rebuild

From HopeTest with Node 22 or 24 and npm installed, run

```sh
npm ci
npm test
npm run build
```

The build writes a self-contained v0134/index.html for the preview. Commit it with its editable source. The root HopeTest/HOPE.html, HopeTest/index.html and hope/dist/index.html remain the stable v0.10 release from bf86a82. The godot branch also has a separate native experiment.

Choose Atrium preview for a walk through the repaired room. Press T to compare years from the same spot. In the 2280 preview press J to open or close the terrace door and K to switch the fan. The shortcut leaves the campaign save alone. Full and Max enable volumetric haze. Press V to toggle mist and extra lamp light. Fast skips those effects. Each published version keeps its own saves and options.

## Editing map

- src/atmosphere.js samples scene depth and sun shadows. src/air.js moves the rain. src/feel.js triggers wet footsteps and src/materials.js moves reflections.

- src/welcome.js adds Atrium fixtures and small details using the original era and circuit tags.
- src/world.js, src/layout.js and src/dressing.js define the campus. Changes to static geometry may require regenerating the lighting atlas.
- src/assets/ contains the original textures, models and lighting data. src/materials.js, src/sky.js and src/shade.js handle surfaces, weather and ambient shading.
- src/quality.js and src/main.js control rendering, scaling and the initial graphics preset.
- src/rules.js, src/story.js and src/wrist.js cover progression, scripted interactions and live diagnostics. Keep the keys in src/names.js stable to preserve browser saves.
- test/rules.mjs and test/layout.mjs run without a browser. The optional playthrough and input tests require Playwright and its Chromium browser separately.
