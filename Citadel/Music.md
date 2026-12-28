# HOPE • Music bible
### Ari Pulkkinen | The First Light | First Light

The Founder hears the campus as a place where people still live. The Inheritor hears fragments of that life. Let the sea, footsteps and electrical sounds take over when a phrase ends. Save the clearest statement of the score for the player's first light.

| Moment | Theme | Source in | Edit | Direction |
| --- | --- | --- | --- | --- |
| Start in 2060 | Evening Fairy Tale | 0:00 | 34 s | Keep the piano and the answering high line. Let the room return before the rhythm section enters. |
| Move the mug or inspect the legacy photograph | Romance | 0:00 | 18 s | The space between piano notes leaves room to read about the daughter. Fade as the strings gather. |
| Answer the Atrium call | Alina's Goodbye | 0:02 | 27 s | Keep the rising accompaniment and the first sustained reply. The time jump can interrupt the farewell. |
| Return to the capsule or wake in orbit | Hope | 0:00 | 43 s | Slow the opening to 69% tempo, soften the top above 2.1 kHz and let the ship take over. |
| Reach the campus or start the storm preview | Garden of Remembrance | 0:00 | 46 s | Let the high piano sit among the drips. Keep the answering line, then settle back into wind. |
| Recognize the mug or recover the legacy recording | Nostalgic Reunion | 0:43 | 31 s | Bring the piano forward with the lower answering voice. Both discoveries share one cue. |
| Local first light | Dream (Unelma) | 0:00 | 25 s | Return to the original tempo and a wider frequency range. Leave the ending quiet after the fade. |

## Mix and implementation

Each cue plays once per session started with New, Continue or a chapter. Continue selects the current milestone. A new cue fades the previous one over three seconds. The score drops under menus and stays up for the ending. Options has separate Master and Music sliders. Music defaults to 55%.

The edits use the supplied stereo mixes, pitch-preserving tempo changes, filtering, two short echoes, loudness processing and fades. No stems or new instrumental performances were used. All seven excerpts fit in about 2.7 MB before HTML encoding. The game decodes them on demand.

To regenerate from the original filenames, run `./tools/score.ps1 -Source <folder> -Encoder <ffmpeg.exe>` from Citadel in PowerShell, then run `npm run build`. Keep full recordings outside the repository. Music by Ari Pulkkinen.
