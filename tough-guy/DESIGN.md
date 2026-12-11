# TOUGH GUY — Design Notes

## Pitch
A mobile-only side-scrolling beat 'em up roguelite built with three.js.
You play a filthy, half-asleep hobo who looks pathetic but is absurdly overpowered.
The tone is comical with lots of over-the-top gore and politically incorrect humor (The Boys style).

## Core decisions
| Topic | Decision |
|---|---|
| Camera | Side-scrolling brawler (belt-scroll lane with some depth) |
| Combat | Fists and kicks, pickup melee weapons, guns and ranged weapons |
| Signature item | A dented trash can lid: block, parry and throw like a frisbee |
| Hero | A scruffy hobo (beard, beanie, torn trench coat, duct-taped shoes) who is secretly overpowered |
| Tone | Absurd physics, slapstick, lots of cartoon gore, crude humor |
| Structure | Endless roguelite with randomized corridors that get harder |
| Progression | Pick 1 of 3 perks after each corridor, permanent upgrades between runs, unlockable weapons |
| Worlds | City streets and subway, jungle temple, sci-fi lab and space station, haunted castle |
| Art | Rich 16-bit+ pixel art (late SNES / Neo Geo detail). Art is generated with Seedream 5.5 at 1k |
| Platform | Mobile only (landscape), with on-screen touch controls |

## What is built (`game/`)
- **World:** Jungle Temple, with endless corridors. Wave fights lock the screen until they're cleared. A boss (The Silverback General) appears every 4th corridor.
- **Hero moves:** a jab, cross and uppercut combo (the third hit launches), a kick, a lid frisbee that comes back like a boomerang, a block with a timed parry, and a rage spin fed by a beer-bottle meter.
- **Weapons:** pipe and machete (two alternating swings each) and a sawed-off shotgun (fire, recoil and reload). Each weapon has its own idle and walk cycle.
- **Enemies:** gorilla mercenaries (idle, walk, windup, slash, hurt, fly, KO, get-up), a silverback variant, and dynamite monkeys that run in, leap and explode.
- **Gore and physics:** ragdoll launches, wall splats, flying bodies that knock others over like bowling pins, gibs, persistent blood on the floor, blood on the screen, hit-stop and screen shake.
- **Meta progression:** bottle caps buy permanent upgrades and weapon unlocks in the Dumpster Shop. 13 perks appear on cardboard signs.
- **Audio:** generated sound effects plus title, level and boss music (looped through WebAudio), with music and SFX toggles.
- **UI:** fully skinned with generated art: trash-lid action buttons, a hobo portrait, a rusty health bar, a beer-bottle rage meter, metal panels, plates and bottle caps.

## Asset pipeline
- `art/raw/`, `art/raw2/` hold the original Seedream 5.5 (1k) sheets.
- `tools/slice.py` slices the first-pass sheets (items, background, floor, logo) into `game/assets/`.
- `tools/slice_anims.py` cuts the 2×3 animation sheets and the UI sheets into `game/assets2/` and writes `anims.json` and `ui.json`. It keeps the character scale consistent across sheets and anchors frames at the feet.
- `game/audio/` holds the music (Google Lyria 3 / 3 Pro) and sound effects (ElevenLabs via Magnific). Effects are trimmed and loudness-normalized with ffmpeg.

## Run locally
Serve `game/` over HTTP (for example `python3 -m http.server` inside `game/`) and open it on a phone in landscape. On desktop, arrows/WASD move, J punches, K kicks, L throws the lid, Space blocks and R triggers rage.
