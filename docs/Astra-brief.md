# Astra brief | Borderline ’79

Build a five-minute, single-screen strategy duel set in 1979. The player commands the green US side against a red Soviet computer opponent. Give both sides identical rules.

**Repair your walls. Choose a target. Watch both sides fire.**

## Draw one screen

Use a 32 × 18 grid. Keep the whole map visible. Put a river down the middle and draw two bridges. Terrain is decorative.

Each side has **one HQ and two outposts**. Draw one cannon on each roof. A single tank icon on each outpost represents its whole armored group. Troops and supplies stay offscreen. Nothing needs movement orders.

Use these fort centers, counting from zero at the top left. Mirror each US position with x = 31 − x for the USSR.

| Fort | US center | Health |
| --- | --- | --- |
| North outpost | (10, 4) | 2 |
| HQ | (4, 9) | 4 |
| South outpost | (10, 13) | 2 |

Surround each center with a 5 × 5 square perimeter of 16 wall tiles. Leave the middle tile facing the river open on each fort at the start.

## Play six rounds

1. **Repair for 20 seconds.** Click up to three missing wall tiles to replace them for free. Highlight gaps in amber. A closed ring lights up its cannon. Each breached fort stays silent.
2. **Aim for 10 seconds.** Click one enemy fort. All active cannons aim there. If time runs out, keep the previous target or default to the enemy HQ.
3. **Fire together for 10 seconds.** Each active cannon fires once. Each hit removes one intact wall tile if the ring is closed. Once a gap exists, each further hit costs one health point. Show impacts one by one. Both sides keep the shots they earned before firing.

At zero health a fort becomes permanent rubble. Repairs only restore walls.

## Give each side one mini-nuke

From round three, click **Nuke** while aiming to replace the entire volley with one special shot. It works even when all cannons are silent. Remove four wall tiles from the selected fort, or all remaining tiles if fewer. Leave the building and its health intact. Show a short flash and a crater. The defender can patch three gaps next round, leaving at least one open.

## Run the enemy

Close the HQ first. Spend remaining repairs on the outpost with fewer gaps, breaking ties north first. Aim at an exposed HQ, then an exposed outpost, then the HQ. Use the mini-nuke on a closed HQ from round three onward. Choose using the board visible after repairs, before seeing the player's aim.

## Keep the interface small

Show the round, timer and both HQ health bars at the top. Show one instruction at the bottom, such as **Patch 3 gaps** or **Pick a target**. Show the Nuke button only when available. Put health pips and a lit or crossed-out cannon directly on each fort. Skip menus, currencies, production queues and camera controls.

## End the match

Check after both volleys. Destroying the opposing HQ wins. Simultaneous HQ losses draw. After round six, compare HQ health, then surviving outposts. An exact tie is a draw. Offer **Play again**.
