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
- **Story and structure ("The Journey"):** someone stole the hobo's shopping cart (and his last beer). A run follows the trail through four worlds: Neon Subway, Jungle Temple, Secret Lab, Haunted Castle. Each world has 4 stops, then its boss: King Roach, General Gator, Professor Noggin, and finally the thief himself, Baron von Trash.
  - **Forks:** after each stop you pick 1 of 3 doors: FIGHT, ELITE (tougher, double caps, two perks), RAT SHOP, BEER STASH (heal plus rage) or WEIRD STUFF (6 comic events with choices).
  - **Trail map:** shows where you are in the world.
  - **Story:** told in 9 comic panels narrated in first person by the hobo. The voice is ElevenLabs v3 through Magnific. Each panel has its own music cue (street blues, sneaky heist, the title theme, the final boss theme, the ending theme) and a sound cue (snoring, the cart squeaking, a steam whistle, a train whistle, a door creak, a beer bottle opening). The music dips under the voice, captions type along, and panels move on by themselves.
  - **HOBO+:** beating the Baron unlocks HOBO+ loops (tougher goons, more caps), which you pick on the title screen.
- **View:** pure 2D side view. Everyone stands on one ground line. The ground strip is the control deck: one row of small rectangular metal buttons on the right (RAGE, BLOCK, WEAPON, JUMP, KICK, PUNCH), with the stick resting in the strip on the left. Push the stick up or tap JUMP to hop over swings, charges and sniper shots. Kicking in the air does a flying kick.
- **Layered worlds:** each world has 3 parallax strips (sky, far, mid) scrolling at their own speeds. A near layer of single props (trees, idols, pillars, vending machines, booths, signs) is scattered randomly per corridor and never repeats the same prop twice in a row. Dark foreground silhouettes pass in front of the fight.
- **Ambient life:**
  - Lab: patrolling drones, crackling tesla coils, flickering lights and green vent steam.
  - Castle: lightning flashes with thunder, drifting ghost wisps, bats and candelabra flames.
  - Jungle: torches with flicker and glow, fireflies, bat swarms.
  - Subway: rats running along the platform, a train roaring past (with rumble), neon flicker, steam vents and dripping water.
- **Hero moves:** a jab, cross and uppercut combo (the third hit launches), a kick, a lid frisbee that comes back like a boomerang, a block with a timed parry, and a rage spin fed by a beer-bottle meter.
- **Weapons:** pipe and machete (two alternating swings each) and a sawed-off shotgun (fire, recoil and reload). Each weapon has its own idle and walk cycle.
- **Enemies:** each world has its own mix.
  - Lab: armored security bots (punches do less), swarms of evil clones, and ray-gun interns who snipe with a green beam.
  - Castle: skeleton knights that pull themselves back together once unless gibbed, floating ghost butlers, and cackling witches who fire purple bolts.
  - Jungle: gorilla mercs, silverbacks, dynamite monkeys, and toucan snipers that keep their distance, aim a laser for about a second, then fire down their lane.
  - Subway: chain-swinging punks, and mimes that stop frontal punches with an invisible wall (kicks, uppercuts and weapons get through).
- **Combat feel:** when you attack, the hero turns toward the stick, or toward the nearest enemy behind him. Moving or pressing another attack cancels the follow-through once the blow has landed.
- **Skins:** 7 outfits for sale in the shop's SKINS tab: Fired Mall Santa, Tin Foil Prophet, Washed-Up Luchador, Ex-Mascot, Business Hobo, Cardboard Astronaut and Golden Hobo. Each has all 96 hero frames, including every weapon. A skin's frames are packed into one atlas (`game/skins/<id>.png` plus `.json`), which loads only when the skin is worn.
- **Saved runs:** the run is saved at the start of every corridor. The pause menu has SHOP and HOME, and the title screen shows CONTINUE.
- **Gore and physics:** ragdoll launches, wall splats, flying bodies that knock others over like bowling pins, gibs, persistent blood on the floor, blood on the screen, hit-stop and screen shake.
- **Meta progression:** bottle caps go straight into one wallet the moment you earn them, and are saved right away. They buy weapons, outfits and permanent upgrades in the Rat Shop. 13 perks appear on cardboard signs.
- **Audio:** generated sound effects plus title, shop, jungle, subway and boss music, looped through WebAudio. Every screen has music, and the pause menu turns it down. The first tap also switches iPhones to media playback so the game is heard with the silent switch on. There are music and SFX toggles.
- **UI:** fully skinned with generated art: trash-lid action buttons, a hobo portrait, a rusty health bar, a beer-bottle rage meter, metal panels, plates and bottle caps.

## Asset pipeline
- `art/raw/`, `art/raw2/` hold the original Seedream 5.5 (1k) sheets.
- `tools/slice.py` slices the first-pass sheets (items, background, floor, logo) into `game/assets/`.
- `tools/slice_anims.py` cuts the 2×3 animation sheets and the UI sheets into `game/assets2/` and writes `anims.json` and `ui.json`. It keeps the character scale consistent across sheets and anchors frames at the feet.
- `tools/slice_layers.py` cuts the round-1 art (art/raw6): parallax strips, props (each at its own target height, with stray labels dropped), critters, the train, the rectangular buttons, the door icons and the story panels. It writes `game/assets2/world.json`.
- `tools/pack_atlas.py` packs each round-2 character's 12 frames into one sheet in `game/atlas/` (the same format as the skins), so the game makes fewer downloads. Run it again after `slice_anims.py`.
- `tools/slice_2d.py` cuts the side-view ground strips and back layers (art/raw5) so that the walking line sits exactly on the game's ground line. It also aligns the rat shopkeeper's 6 idle frames on his feet.
- `tools/slice_skins.py` cuts each skin's 8 sheets (art/raw4/<skin>_<group>.png) into one atlas per skin. It sizes each pose to match the default hero and patches frames where the outfit drifted back to the original hobo. `tools/skin_drift.py` reports any drifted frames that remain.
- `game/audio/` holds the music (Google Lyria 3 / 3 Pro) and sound effects (ElevenLabs via Magnific). Effects are trimmed and loudness-normalized with ffmpeg.

## Play on iPhone
Live at https://ar96tgp.github.io/the-boldifier/tough-guy/ (a copy of `game/` on the branch GitHub Pages serves). Open it in Safari, tap Share, then Add to Home Screen. It runs full screen with its own icon. A service worker keeps every file after the first load, so it starts fast and plays offline. Big tracks and voice lines load in the background the first time they are needed.

## Run locally
Serve `game/` over HTTP (for example `python3 -m http.server` inside `game/`) and open it on a phone in landscape. On desktop, arrows/WASD move, J punches, K kicks, L throws the lid, Space blocks and R triggers rage.
