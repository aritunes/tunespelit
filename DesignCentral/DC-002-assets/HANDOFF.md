# DC-002 · Micro Hydro machinery and environment

Browser integration package for Citadel First Light. The playable page stays unchanged until Browser applies the scene patch and rebuilds. This replaces the earlier manual wheel instructions.

## Apply from the repository root

```sh
git apply --check DesignCentral/DC-002-assets/gallery.patch
git apply DesignCentral/DC-002-assets/gallery.patch
cd Citadel
node test/wheel.mjs
node test/alternator.mjs
npm test
npm run build
```

The patch targets PR #2 at f2a2a46. If the scene has changed, reconcile the four file sections with current Browser work before applying. Keep the existing rules, camera, interaction sites, save keys and local power logic.

- **assets.js** loads the generated creek backdrop with the existing offline WebP assets.
- **citadel.js** clears granite from the diversion sightline and grounds the stones at the glazing.
- **gallery.js** mounts the alternator and the gallery environment. Keep blade 2 out of batch(rotor), including on the fallback path. Keep glass and moving parts separate.
- **hydro-scene.js** attaches the service assembly after batching and calls it during the existing tick. The original rotor and valve remain available if unpacking fails. A build without the asset files should use the previous scene without the patch.

## Geometry and rendering

The existing L1 plan centre is (55, 7, 1.4) in metres. The rotor spins about local X and inherits the existing (1, .84, .84) scale once. Outer diameter is 1.799 m. The protected spare shares the paddle mesh. Static clips and bearing stay fixed. The gate is offset (13, -.06, -4) from the axle in Three coordinates. No new collision.

| Component | Browser cost |
| --- | ---: |
| Wheel, service, drive and gate pack | 14,884 unique triangles, 131,133 bytes |
| Alternator and two gears | 7,992 triangles |
| Creek backdrop | 567,716 bytes |
| Optional GLB for inspection | 1,110,864 bytes |

The GLB contains the mechanical meshes and all alternative parts together. The game uses wheel.bin and builds the generator in Three. Glass, pipes, screen, shaders, planting and architectural surroundings are supplied by the scene modules. The generator has a 48-tooth gear and 16-tooth follower. Oak grain and metal patina use existing scans. The window view uses an original generated panorama. Wet reflections are approximate. These counts exclude architecture, vegetation, water, shadows and the rest of the scene.

## Browser review

Check the whole assembly with the existing test hook `__sky.look(5.04,-21.54,0,-1.091,-.08)`. For the generator use `__sky.look(4.62,-22.77,0,-1.08,-.28)`. For the service slot use `__sky.look(7,-22,0,-Math.PI/2,-.08)`. Hide HUD and wayfinding for comparisons.

The meter reads existing state only. It displays 5 W during operating flow, 0 W with the Founder gate closed and a dark cracked screen on the stalled return. It does not award power. Browser owns the final output check and any timing or feedback changes in DC-003. Verify the four route and Continue combinations, both repairs, grate clearance, return to flow, lamp and recording before merge. Check nearby viewpoints and profile on hardware. No native promotion until the browser revision merges.
