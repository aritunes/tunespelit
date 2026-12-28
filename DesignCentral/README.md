# HOPE 2060 · Design Central

[Latest open design PRs](https://github.com/aritunes/tunespelit/pulls?q=is%3Apr+is%3Aopen+in%3Atitle+%22Design+Central%22+sort%3Aupdated-desc) · [Latest accepted brief](https://github.com/aritunes/tunespelit/blob/main/DesignCentral/latest.json)

Ari describes what the player should experience. The production lead turns it into a brief, coordinates both builds and reports what can be played. A proposal, a merged design, a playable browser build and a verified native port are four distinct milestones.

## Release sequence

1. **Design.** Assign the next DC number. Include player intent, affected scenes and IDs, art direction, save impact and pass conditions. Always push a design PR to main. Amend the same PR while under review. Keep earlier decisions in Git history. Resolve competing briefs before merge.
2. **Browser.** Check open proposals and read the merged brief before each build. Use Citadel for First Light. Keep HopeTest Blackout working independently. Reference the DC number in the implementation PR. Test fresh and resumed games, both eras and affected branches. Include the build, controls, matched captures, frame times and known gaps. Rebuild the playable page when runtime changes. A design-only merge does not qualify as a playable build.
3. **Godot.** Use the exact merged browser implementation commit on main. Check the changes since the last reviewed browser commit, then integrate them on a branch off godot. Preserve native rendering work. Port interactions and state explicitly, rebuild relevant geometry and collision, and repeat the same route. Open a PR to godot recording the source SHA, native build, test evidence and omissions. Advance the reviewed baseline only after verification.
4. **Report.** Give Ari the PR links, playable version, visible changes, open issues and next decision in plain language. Keep previous working builds available. If a check fails, hold that promotion and fix it on the feature branch.

## Visual ownership

Browser owns scalable rendering and fast playtests. Godot owns high-end local lighting, materials, reflections, water, atmosphere and performance tuning. Compare the same camera and era. Any change to paths, sightlines, puzzle cues, interaction reach, narrative, progression or saves returns to design and browser review first.

## Review tools

After fetching main, run `node DesignCentral/check.cjs origin/main` from the browser checkout. To list changes for a native port, add the last verified browser commit as the second argument. The command reads committed data only. It never fetches, merges or marks a port complete. Without a verified baseline, do the initial audit in latest.json. The older HopeTest-only monitor cannot establish Citadel parity.
