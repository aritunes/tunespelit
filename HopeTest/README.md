# HopeTest · AriTunes Playlab

[Play online](https://aritunes.github.io/tunespelit/HopeTest/HOPE.html) · [Launcher](https://aritunes.github.io/tunespelit/)

This is the AriTunes edition of HOPE v0.10 by mbace1. The source archive built the same game script as the Sharez release at f3022bfe. The game now runs entirely from this repository, including geometry, textures, lighting, controls, progress and story. The build has no runtime dependency on Sharez. See THIRD_PARTY.md and Changes.md.

## Play

Open HOPE.html directly in a modern WebGL 2 browser. Move with WASD, look with the mouse, use E, check the wrist with M, toggle the lamp with F, get a hint with H, and pause with Esc. Use Options to change the picture preset. The launcher offers a Fast mode for slower machines.

## Rebuild

From HopeTest with Node 22 or 24 and npm installed, run

```sh
npm ci
npm test
npm run build
```

The build writes HOPE.html and index.html here. In the complete repository it also updates ../hope/dist/index.html for existing bookmarks. All three are standalone copies, so keep them in the same commit. Publish the main branch from the repository root. Preserve the separate early prototype at ../hope/prototype/. The godot branch carries the web project alongside the experimental native scene.

## Editing map

- src/welcome.js adds Atrium fixtures and small details using the original era and circuit tags.
- src/world.js, src/layout.js and src/dressing.js define the campus. Changes to static geometry may require regenerating the lighting atlas.
- src/assets/ contains the original textures, models and lighting data. src/materials.js, src/sky.js and src/shade.js handle surfaces, weather and ambient shading.
- src/quality.js and src/main.js control rendering, scaling and the initial graphics preset.
- src/rules.js, src/story.js and src/wrist.js cover progression, scripted interactions and live diagnostics. Keep the keys in src/names.js stable to preserve browser saves.
- test/rules.mjs and test/layout.mjs run without a browser. The optional playthrough and input tests require Playwright and its Chromium browser separately.
