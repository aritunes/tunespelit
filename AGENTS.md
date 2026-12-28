# HOPE 2060 production workflow

Start with [Design Central](DesignCentral/README.md) and [the current brief](DesignCentral/latest.json). Check [open design PRs](https://github.com/aritunes/tunespelit/pulls?q=is%3Apr+is%3Aopen+in%3Atitle+%22Design+Central%22+sort%3Aupdated-desc) before working on browser content. Report any access failure.

For every new design update, push a dedicated branch and open a PR to main titled "[Design Central] DC-NNN short description". Update its PR during review. Return the URL and checks to Ari. Keep the public handoff spoiler-safe. Never publish private references or unrelated local changes.

New shared content goes through browser review and testing first. Port the merged browser revision to Godot on a separate branch targeting godot. Both engines may develop presentation independently. Preserve saves and existing controls. Never claim native parity from matching source files.
