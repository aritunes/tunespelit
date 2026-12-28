# HOPE 2060 • Coastal Citadel

[Play First Light](https://aritunes.github.io/tunespelit/Citadel/first-light/) · [Music direction](Music.md) · [AriTunes Playlab](https://aritunes.github.io/tunespelit/)

A browser playtest built on the AriTunes v0.12 renderer and the original HOPE v0.10 project by mbace1. The separate Blackout and earlier builds keep their own saves.

## First Light

Choose **First Light · direct** to return on the ground, or **First Light · via orbit** to wake aboard ship after the 2060 tutorial. Hold Use to open the pod. Move the battery to Maintenance, print and fit the hatch part, listen to the console and load the sealed cubes beside it. Collect the drone, battery and solar module on the rack. Use the capsule seat for descent. Hold Use to skip the flight. Walk into Reception and look at the terminal. Use WASD to move, mouse to look, E to interact, M for the wrist map, H for directions, F for the lamp and Esc to pause. Hold E when prompted. Music has its own slider under Options.

1. Scan the module, lift it and seat it. Go through the rear door to the main spine, then enter the Atrium.
2. Answer the radio. Return to Reception for shelter whenever you are ready. The cup and the outdoor diversion are independent, optional choices.
3. Recover the scanner by the capsule and follow the visitor road. Scan the console behind the curved desk, then use it to identify the wheel.
4. Go through the main spine to Micro Hydro. Inspect the wheel. The preserved path has a service spare. The exposed path needs isolation, a clear grate and a printed paddle.
5. Open the diversion and connect the Atrium lamp. Both routes deliver the same 5 W local supply.

6. Follow the optional recording to case 03 in Demo Archive, the log reader in AI Heritage and cabinet 01 in Future of Play. The scanner can replay inputs without powering the building. Sealing the case after the radio call in 2060 preserves the picture and voice too.

## Build and verification

With Node 22, run `npm ci`, `npm test` and `npm run build` inside Citadel. The standalone output is `first-light/index.html`. Open it directly or serve the repository root over HTTP. The old campaign and Atrium study remain separate options.

The browser implementation uses the L1 room bounds, visitor road, pad and camera bearings. The height field, scenery, furniture and spill marks are approximations. It does not import the private Blender project or republish the concept sheets. See [third-party credits](THIRD_PARTY.md).

## Milestones

| Version | Target | Verification |
| --- | --- | --- |
| 0.12 | Reception tutorial, warning, independent memories, two working hydro repairs, adaptive music | Walk both routes and restore eight combinations of mug and diversion state |
| 0.13 | Heritage, Future of Play and Demo Archive exhibits, optional reader and local restoration | Optional equipment cannot consume a required resource or block the lamp |
| 0.14 | Ship wake and descent, direct ground start, material ageing and interaction animation | Check both starts, saved progress, matched cameras, audio and navigation |
