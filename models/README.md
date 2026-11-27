# Rigged characters

The Meshy models from Magnific (zombie soldier, trooper, railgun), rigged and animated in Blender. No Magnific rigging or animation tools were used.

| File | Contents | Clips (30 fps) |
|---|---|---|
| `trooper_rigged.glb` | Trooper, unarmed | Idle (60 f, loop) · Walk (32 f, loop) · Run (20 f, loop) · Death (50 f, one-shot) |
| `trooper_railgun.glb` | Trooper holding the railgun | Shoot (30 f, loop-able) · Idle_Aim (60 f, loop) · Walk_Aim (32 f, loop) |
| `zombie_rigged.glb` | Zombie soldier | Idle (72 f, loop) · Walk (48 f, limping shamble) · Attack (40 f) · Death (56 f) |

## Rig
- 31-joint humanoid skeleton with Mixamo-style names: `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, `Left/Right` + `Shoulder`, `Arm`, `ForeArm`, `Hand`, `Fingers1`, `Fingers2`, `Thumb1`, `Thumb2`, `UpLeg`, `Leg`, `Foot`, `ToeBase`, under a `Root` bone at the origin.
- Skin weights come from Blender's automatic (bone-heat) weighting on meshes decimated to about 61k triangles (from 600–770k).
- The animations stay in place (no root motion), so the game moves the character.
- glTF axes: Y up, characters face +Z, units in metres (trooper 1.75 m, zombie 1.80 m).

## Railgun setup
- The gun mesh is attached to a `Weapon` bone that is a child of `Spine2`. To swap weapons, re-parent or replace the `Railgun` node.
- The hands were posed with IK onto the grip and forend, then baked to ordinary keyframes, so no IK solver is needed at runtime.
- The `MuzzleFlash` bone sits at the muzzle. Its scale animates from about 0 to 1 on frames 3–7 of `Shoot`, which shows the `MuzzleFlashFX` and `RailBeamFX` meshes. Use it as the spawn point for projectiles, sound or particles.

## Sources
- `blend/` holds the editable Blender 5.3 files, with the rig, weights and every action.
- `pipeline/` holds the scripts that built everything: joint positions (`rigcfg.py`), procedural animation curves (`poses.py`), rigging (`b_rig.py`), the clips (`b_anim_basic.py`, `b_armed.py`) and GLB export (`b_export.py`). They run under the `bpy` Python module (`pip install bpy`).
