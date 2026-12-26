---
name: game-visual-polish
description: Make an AI-built game look better by asking for named graphics techniques instead of vague words like "make it realistic" or "make it pretty". Picks the right terms for the game's style, engine and device (three.js or Godot 4, 2D or 3D, iPhone or PC), gives each term one clear job on one target, applies them in layers with before/after screenshots, and keeps the frame rate safe. Use when asked to improve a game's graphics, visuals, look, lighting, materials, water, atmosphere or "make it look less AI / less flat / more polished".
---

# Game visual polish with named techniques

The person you work for is a graphic designer with a strong eye, not a programmer. They judge the result by how it looks on screen, so every step ends in a screenshot they can compare.

## The core idea

Vague asks ("make it realistic", "make it look good") give a random, often worse, result: the wrong style, muddy colors, a slower game. Named graphics techniques work because each one is a specific, well-known recipe the AI already knows how to build. Two rules make them work even better:

1. **One term, one job, one target.** A keyword alone still looks generic. Pair it with what it should do and where. Not "add soft shadows" but "Soft shadows under the cars and the cabin so they sit on the ground instead of floating".
2. **Build in layers, check each one.** Shape first, then surfaces, then light, then air and motion, then the camera finish. Look after each layer and keep or undo it.

## Step 1: Read before you change anything

- Engine and renderer: three.js (which renderer, any EffectComposer already?) or Godot 4 (Forward+, Mobile or Compatibility; 2D or 3D). Many Godot effects exist only in Forward+.
- Target device: iPhone home-screen web app, phone browser, or PC. iPhone means a tight budget (see Step 5).
- The art style the person wants: cute, cozy, stylized, low-poly, pixel, horror, realistic. Read it from the code, the existing art and memory. **Never push a stylized game toward photoreal grit unless they ask.** For a cute game, the same terms should make it cleaner and softer, not dirtier.
- Take a "before" screenshot (or several fixed camera spots) and keep them for comparison.

Related skills, use instead when they fit: `game-design-review` for how the game plays (not how it looks), `godot-topdown-room-dressing` for laying out and dressing rooms in top-down Godot scenes, `glam-dash-layered-outfits` for Glam Dash clothing. This skill is about rendering: materials, light, effects, camera finish.

## Step 2: Pick terms by layer

Pick only the terms that fix something visible in the "before" shot. Usually 5 to 10 is plenty. Each line: what it does in plain words, then how to build it.

### Layer A: Shape
- **Bevel + subdivision**: sharp blocks become smooth and rounded, edges catch light. three.js: `RoundedBoxGeometry`, `ExtrudeGeometry` with `bevelEnabled`, more segments, smooth normals. Godot: rounded meshes (CapsuleMesh, Cylinder with more rings) or a beveled mesh from Blender.
- **Procedural modeling**: a box becomes the real thing, built from parts in code (a cabin from logs, a bridge from planks and posts, a roof with overhang and chimney).
- **Fractal tree / L-system**: trees grow real branches instead of a cone on a stick.
- **Displacement mapping**: flat cliffs get real bumps and ledges (needs enough vertices).
- **Poisson disk sampling**: scatter plants, rocks and props naturally, no grid, no clumps, no overlap.
- **Alpha mask (alpha cutout)**: leaves and grass get real cut-out shapes from a texture instead of solid cards. three.js `alphaTest`; Godot transparency Alpha Scissor.

### Layer B: Surfaces
- **PBR materials**: wood looks like wood, metal shines like metal. Set roughness and metalness per material. three.js `MeshStandardMaterial` / `MeshPhysicalMaterial` plus an environment map (`PMREMGenerator` + `RoomEnvironment`) so shiny things reflect something. Godot `StandardMaterial3D`.
- **Roughness map**: shiny here, dusty there, on one surface.
- **Normal mapping**: fakes cracks, grain and dents without extra geometry.
- **Procedural noise / procedural texture**: breaks up flat ground and flat colors (wood grain, sand ripples, moss patches) generated in code, no image files needed.
- **Texture splatting**: blends several ground textures by a mask (moss into limestone, sand into grass).
- **Edge wear**: chipped plank edges, frayed rope, lighter worn corners.
- **Glass transmission**: glass you see through, with light bending. three.js `MeshPhysicalMaterial` `transmission`, `thickness`, `ior` 1.5, low roughness. Godot: transparency + Refraction, or a screen-texture shader.

### Layer C: Light and shadow
- **Soft shadows**: objects sit on the ground instead of floating. three.js `PCFSoftShadowMap` or `VSMShadowMap`, tight shadow camera, `shadow.radius`. Godot: shadow blur, light size, soft shadow quality.
- **Ambient occlusion**: dark contact shade in corners and cracks where light can't reach. three.js `aoMap` or `GTAOPass`/`SSAOPass`. Godot Environment SSAO (Forward+).
- **Emissive lighting**: windows, lamps, engines, neon actually glow. Set emissive color and intensity; pair with bloom.
- **Fresnel rim light**: a bright outline where surfaces turn away from the camera, so characters and cars pop from the background. Godot material Rim; three.js a small fresnel shader tweak.
- **Subsurface scattering**: light shines through thin things (leaves, flags, ears, wax). Godot material Subsurface Scattering + Backlight. three.js has no built-in: fake it with a backlight/wrap-lighting tweak.
- **Global illumination**: light bounces, so colors spill onto nearby surfaces and shadows aren't pitch black. three.js: baked lightmaps, light probes, or a hemisphere light as a cheap stand-in. Godot: LightmapGI (cheap at runtime), VoxelGI or SDFGI (Forward+, costly).
- **Volumetric lighting (god rays)**: visible sun shafts through trees or windows.

### Layer D: Air, water and motion
- **Volumetric fog**: real distance and depth, far things fade. three.js `FogExp2` (cheap) or a fog shader. Godot Environment volumetric fog or FogVolume (Forward+).
- **Particle system**: snow, dust, sparks, waterfall spray, kicked-up sand. three.js `Points` or `InstancedMesh`. Godot GPUParticles2D/3D (CPUParticles on Compatibility).
- **Planar reflection**: water or floor turns into a mirror. three.js `Reflector`. Godot: SSR or ReflectionProbe (no built-in planar mirror).
- **Water caustics**: dancing light patterns on a riverbed or pool floor (animated texture projected down).
- **Flow map distortion**: water that moves in a direction (rivers, waterfalls) instead of a still sheet.
- **Turbulence texture**: churning foam and broken streams in waterfalls and rapids.

### Layer E: Camera finish
- **Filmic tone mapping**: bright skies stop blowing out to white, colors feel richer. three.js `renderer.toneMapping = ACESFilmicToneMapping` or `AgXToneMapping`. Godot Environment tonemap ACES or AgX.
- **Bloom**: glow spills around bright things. three.js `UnrealBloomPass` (or selective bloom); Godot Environment Glow.
- **Color grading**: one mood across the whole frame (warm sunset, cold night, cozy evening). three.js `LUTPass` or a simple grade shader; Godot Environment adjustments / color correction LUT.
- **Depth of field**: background melts into blur so the eye lands on the subject. Best for menus, close-ups and showcase shots, rarely for active gameplay. three.js `BokehPass`; Godot CameraAttributes DOF.

### 2D games (Godot top-down)
Most terms have a 2D version: normal-mapped sprites with PointLight2D (CanvasTexture normal map), LightOccluder2D for soft shadows, CanvasModulate for mood, WorldEnvironment glow for bloom, GPUParticles2D, shader noise for ground variation, a vignette and color grade shader for the finish. Skip 3D-only terms (planar reflection, transmission, GI).

## Step 3: Write each change as a full instruction

Format: **Term** on **target** so that **visible result**, with **limits**.

Examples:
- "Bevel + subdivision on the cabin, snowman and base so the sharp blocks turn smooth and round. Keep the low-poly charm, don't go above 32 segments."
- "Glass transmission on the globe shell so the cabin is seen through real glass with light bending, IOR 1.5, thin, roughness near 0."
- "Emissive lighting in the cabin windows, warm orange, as if somebody is home. Pair with bloom so it glows."
- "Procedural noise on the desert ground to break up the flat color. Subtle, large scale, in the existing palette."

## Step 4: Apply layer by layer and compare

1. Apply one layer (or one term if it's big).
2. Screenshot from the same camera spots as the "before".
3. Keep it only if it's clearly better and in style. Undo anything that muddies the colors, fights the art style, or adds noise for its own sake.
4. Move to the next layer.

Optional, for a bigger push: try several terms in parallel, each on its own copy or branch with its own subagent ("one agent, one keyword"), compare the screenshots, then merge the winners one at a time. Never let parallel agents edit the same files at once.

Show the person the before/after pairs and name each term in plain words, so they learn the vocabulary for next time.

## Step 5: Keep it fast

Cost guide (roughly): cheap = tone mapping, PBR settings, emissive, fog (simple), rim light, normal/roughness maps, procedural noise baked once, alpha cutout, Poisson scatter. Medium = soft shadows, bloom, particles (keep counts low), color grading, flow-map water. Expensive = SSAO/GTAO, planar reflection, transmission, depth of field, volumetric fog/god rays, real-time GI, SSR.

On iPhone or phone browsers:
- Cap pixel ratio (`Math.min(devicePixelRatio, 2)`), use one shadow-casting light, small shadow maps.
- Prefer baked or faked versions: baked AO/lightmaps, a gradient sprite for god rays, cheap fog.
- Use at most one or two expensive effects, ideally only where they matter (menu, showcase shot).
- Check the frame rate before and after each layer. If it drops below 60 on a phone (or 30 for slower games), remove or bake the last addition.

## Step 6: Report

Start with the before/after screenshots. Then a short list: each term used, what it changed in one line, and its cost. Name anything you tried and removed, and why. Don't publish or deploy anywhere unless the person asked.
