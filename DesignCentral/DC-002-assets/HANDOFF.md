# Micro Hydro · DC-002 asset handoff

For Browser on PR #2. The adapter is opt-in. No HTML, gameplay, saves or interactions change in the asset commit. Use the existing Three.js and esbuild dependencies. The standalone GLB is optional for inspection. The game uses the smaller offline pack.

## Integrate from Citadel

1. In src/gallery.js batch(group), skip child === blades[2] before merging. Do so even in fallback mode. The service blade must remain attached. Keep other moving accessories out of this batch.
2. In src/hydro-scene.js import { wheelService } from './wheel-service.js'. Immediately after the gallery(...) call, initialize once with the following code. The adapter hides the original rotor children, so attach any new accessories afterwards. Keep the existing root, axle, bearings, gallery pipes, drum, glass, grate, debris and spill.

```js
let service;
try {
  service = wheelService(rotor, blades[2], S);
  valve.visible = handle.visible = false;
} catch (error) {
  console.warn('Using procedural hydro wheel', error);
}
```

3. Replace only the blades[2].visible assignment in tick. Keep the exposed debris logic independent. For a build without the asset files, omit the import and initialization and use the fallback alone.

```js
if (service) service(h, future);
else blades[2].visible = !future || repaired;
```

4. A granite block obscures the gate on the reference build. In the 105-rock granite abutment loop of src/citadel.js immediately after m.scale.y=1.65, the following local preview change cleared the crank without changing the creek, controls or random sequence.

```js
if (Math.abs(y-11)<9) {
  const b = new T.Box3().setFromObject(m,true);
  if (b.min.z < -9 && b.max.z > -13 && b.min.x < 68.7)
    m.position.x += 68.7-b.min.x;
}
```

## Dimensions and budget

Metres, Y up, local X axle, negative X service face. Wheel centre (55,7,1.4) in L1 plan coordinates. Reuse the existing rotor scale (1,.84,.84) once. Outside diameter 1.799 m. The gate is fixed relative to the axle at (13,-.06,-4) in Three local coordinates. No new collision. The stopped service slot is at the upper left viewed from the aisle.

| Geometry | Unique triangles |
| --- | ---: |
| Rotor | 7340 |
| Bearing cover and clips | 1976 |
| Paddle shared by spare and installed mesh | 668 |
| Socket | 348 |
| Silt | 700 |
| Drive, cover, grate and spill lip | 1796 |
| Intake | 1264 |
| Slide | 120 |
| Crank | 604 |

14,816 unique triangles. At most nine visible asset meshes per main pass, before culling and shadows. 130,706 bytes of raw-deflate pack. Browser adapter uses signed quantized positions, normalized normals and vertex colour, indexed geometry and existing oak, metal and rust scans. Zero extra image bytes. Dry dust and wet oxide follow preservation independently of current gate position. GLB interchange geometry includes all variants, including silt and both paddle placements. Use the adapter for runtime visibility and materials.

## Verify

Run `node test/wheel.mjs`, `npm test`, then `npm run build` after integration. Check from L1 (52.5,7) looking down the axle without prompts. Compare the clipped spare and vacant slot with the same view after fitting. Also check the exposed socket, persistent staining and empty clips. Local preview used the existing test hook `__sky.look(7,-22,0,-Math.PI/2,-.08)`. For the oblique gallery view use `__sky.look(5.3,-21.7,0,-1.03,-.12)`.

Browser owns final integration, procedural fallback, generator response, world wear trail, four DC-003 route/Continue runs and hardware performance. Keep the draft open until these pass. Native follows the merged browser revision.
