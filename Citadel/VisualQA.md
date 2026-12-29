# First Light browser verification · DC-002

First Light v0.14 candidate, based on the [updated 3D delivery](https://github.com/aritunes/tunespelit/commit/fdaec29336011bea8fa4128a7dadabb81042162a). The playable HTML has Git blob ID `26175286d0655549125b2827d83242d86c00bc60`. The previous [v0.14 page](https://github.com/aritunes/tunespelit/blob/fdaec29336011bea8fa4128a7dadabb81042162a/Citadel/first-light/index.html) remains available for rollback.

## What passed

The build uses the delivered wheel, crank, gate, generator, glass, pipework and creek image. The service paddle and the procedural replacement remain independent of batching. A separate copy appears on the platen only between fabrication and fitting. The gear and follower turn in opposite directions at a 1:3 ratio. A restored flow ramps the meter to 5 W before the field log confirms output. The lamp needs its own action.

The rule, layout, diagnostics, 32 preservation cases, orbital saves, 14,884 triangle wheel pack and 7,992 triangle alternator checks passed. Chrome played through the rebuilt page on Low with the following outcomes.

| Arrival | Founder gate | Cup | Case | Continue after inspection | Continue after fitting | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Direct | Open | Table | Sealed | Isolate | Reopen | 5 W, lamp, full recording |
| Direct | Closed | Shelf | Sealed | Fit spare | Reopen | 5 W, lamp, full recording |
| Orbit, skip descent | Open | Shelf | Open | Isolate | Reopen | 5 W, lamp, input log |
| Orbit, full descent | Closed | Table | Open | Fit spare | Reopen | 5 W, lamp, input log |
| Direct, procedural fallback | Open | Table | Sealed | Isolate | Reopen | 5 W, lamp, full recording |

The tests walk with simulated input, check interaction reach and restore save data through the Continue button. Matched photographs use fixed camera locations. In both return outcomes the exposed slot is above the axle on the left. The protected spare disappears from the clips after fitting. The stopped wheel holds the same angle across reload. The generator stays off until flow resumes. Keyboard and simulated touch and controller prompts displayed E, TAP and A respectively. A separate Blackout v0.13.2 smoke test passed scanner use, driver pickup, interrupted repair, retry, lamp, save isolation and clean restart.

## Performance

Chrome 159 on an RTX 2070 SUPER with Direct3D 11 and an i9-10940X. Both pages used a 1280 × 720 viewport. Low rendered at 960 × 540 and Max at 1280 × 720. Each 2280 view used the same slow pan, 120 warm-up frames and 180 measured frames. Times are requestAnimationFrame intervals in milliseconds. Calls are median renderer draw calls across the frame.

| Preset and view | Original median / p95 | Candidate median / p95 | Original calls | Candidate calls |
| --- | --- | --- | --- | --- |
| Low Atrium | 16.7 / 17.0 | 16.7 / 16.8 | 133 | 106 |
| Low Hydro | 16.7 / 17.1 | 16.7 / 16.9 | 84 | 120 |
| Max Atrium | 16.7 / 21.6 | 16.7 / 23.0 | 282 | 229 |
| Max Hydro | 16.7 / 18.1 | 16.7 / 21.2 | 168 | 237 |

The standalone HTML grew from 22,304,101 to 23,284,997 bytes. Room culling and pooled lights reduced Atrium calls. The new equipment, plants and glass raised Max Hydro from 297,904 to 446,192 rendered triangles. Median cadence was near 60 fps. Max still has slower frames, especially around the machinery. These short desktop measurements do not certify other hardware.

## Reproduce from Citadel

Use Node 22, Chrome and playwright-core 1.66.1 available to Node. The browser scripts save pictures locally to a temporary directory unless PARITY_OUT points elsewhere. Pass the original v0.14 HTML as the performance baseline.

```sh
npm ci
npm test
npm run build
node test/browser-parity.cjs low open direct
node test/browser-parity.cjs low closed direct
node test/browser-parity.cjs low open orbit
node test/browser-parity.cjs low closed orbit
node test/browser-parity.cjs low open direct procedural
node test/compare-parity.cjs /path/to/previous.html
```

## Remaining review

The ten visual reviews are closed. The Atrium has a less flooded floor and simpler foliage than the reference. An independent player has yet to identify the damage and the next step unaided. Physical touch and controller hardware and sustained Max pacing remain unverified. Keep native promotion on hold for the verified browser merge.
