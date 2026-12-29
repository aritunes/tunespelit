# First Evening · v0.15 browser preview

This is the playable unpowered arrival from [DC-004](https://github.com/aritunes/tunespelit/pull/4), built on [the integrated wheel and alternator](https://github.com/aritunes/tunespelit/commit/302e708da49bb2ceabee67e5b0420c0b83e8d054). Open `first-light/index.html` in Chrome. Choose First Light direct or via orbit.

## Playing the preview

- Use F on the keyboard, Y on a controller or the Torch button on touch. The torch starts off. It stays as you left it when you enter another room or use Continue. Options includes evening brightness.
- At sunset, collect the scanner beside the capsule. Use the wrist map for time, route and power. Listen for water and use the torch to read the unpowered signs.
- The Founder can leave the diversion open or close it. On return, use the protected spare or isolate the wheel, clear the grate, fabricate and fit the missing paddle. Reopen the gate. The generator alone leaves the Atrium dark.
- Connect the desk lamp, then turn the torch off. The lamp draws from the local circuit. The building and the city remain unpowered. The optional visitor recording still reflects the state of the archive seal.
- Follow the same road back to the scanner stand to top up a used field battery. Night does not end the run.

## Scope and tuning

The clock begins on touchdown and pauses in menus and on the wrist map. Two in-world hours take 20 minutes of active play in this preview. The sky remains at night after that. Existing First Light saves without a surface clock start at sunset and retain repair progress. Original campaign EU and First Light power remain separate.

The field battery starts with 150 Wh of 200 Wh. The capsule station starts with 400 Wh of 8 kWh. Initial tuning assumes a 3 W torch and protects 50 Wh at the station. The 5 W generator has 4 W available locally before the 1 W lamp. It cannot run the printer. The preview accounts for torch use and capsule top-ups. Scanner, wrist and fabrication consumption still need tuning. The proposed cable bypass, carried LED and optional battery test await the next asset handoff and design review. This build retains the existing connect action.

## Verification

Run `npm test` and `npm run build` from Citadel. The [browser checks](test/browser-parity.cjs) use Chrome and playwright-core. Run each combination of `node test/browser-parity.cjs low open direct`, substituting closed for open and orbit for direct. The orbit/closed test advances the surface clock to night at touchdown. No time skip is available to players.

| Arrival | Gate | Light at the desk | Automated result |
| --- | --- | --- | --- |
| Direct | Open | 138 s | Exposed repair, sealed recording |
| Direct | Closed | 128 s | Spare, sealed recording |
| Orbit with skipped descent | Open | 147 s | Exposed repair, surviving input log |
| Orbit with full descent | Closed | 119 s after advancing to night | Spare, input log, return to pod and battery top-up |

These are scripted surface times measured eight simulated seconds after connection, including test camera and reload steps. They do not measure a new player's pace. All four passed Continue after inspection, fitting, generation and connection with identical saved clock, sky elevation and repair state. Torch-off desk captures were recorded locally before flow, with the generator alone and with the lamp connected. The rule, layout, diagnostics, preservation, alternator, wheel and evening tests passed.

This preview is separate from the v0.14 performance report. Independent player feedback, hardware controller and touch testing and performance measurements for this version remain open. No native promotion.
