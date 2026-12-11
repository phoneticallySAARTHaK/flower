# Photo matching: light, colour, camera — and proving the match

Research ticket #18, part of map #14 ("an ultra-realistic coded carnation, matched to the
reference photos"). Question: how do we match a reference photo's light, colour and camera in
three.js — and prove the match — within a performance budget allowing multiple blooms?

Scope: the Solid mesh look is the only lit look. Reference photos examined directly:
`reference/local/carnations/odd-red.jpg` (1290×1720, warm indoor bouquet, coral-red hero bloom)
and `reference/local/carnations/orange-2.jpg` (500×352, diffused daylight, apricot pair on a
cream wall). Neither file carries EXIF (verified with Pillow: only `jfif` keys) — no lens,
aperture or white-balance data exists to copy, so those must be inferred and then proved by
the comparison protocol in §6, not asserted.

Three.js version: `sandbox/package.json:16-18` pins `"three": "^0.187.0"`. Every three.js
claim below cites either the official r187 docs at https://threejs.org/docs/pages/… or the
installed r187 source as `three@0.187.0/src/…:line` (in `sandbox/node_modules/three/`).
Project-code claims cite `sandbox/src/…:line` in this worktree. Numbers derived by executing
code in this session (patch sampling, triangle arithmetic, live shoots/frame timing on the
target laptop) are labelled as measured/computed and the method is stated.

## TL;DR — the recipe in one table, the proof in one contract

| | Warm indoor (odd-red hero crop) | Diffused daylight (orange-2 pair) |
|---|---|---|
| Renderer | `outputColorSpace = SRGBColorSpace` (explicit; already the default), `toneMapping = NeutralToneMapping`, `toneMappingExposure = 1` (already the defaults — set them explicitly so a change is a visible diff) | same |
| Lights (URL today) | `sun=2.2&skylight=3.6&backlight=1.8&contrast=1.0&floor=0.45&bounce=0.9` | `sun=2.4&skylight=4.8&backlight=2.6&contrast=0.95&floor=0.62&bounce=0.95` |
| Background | `bg=33291f,171310` (dark warm, sampled from the black wrap) | variant default `bg=e7dbcb,d8c6b0` (sampled wall is `#E5D5C5`) |
| Albedo (code change, §4.3) | **new coral pattern needed** — current scarlet cannot be lit into coral (proof in §3.3); start lit-face `#D94F36`-family, iterate by patch ratio | keep Apricot family; raise blue/green of deep/pale endpoints slightly (§4.3) |
| Camera (today, fov 30°) | `aspect=3:4&zoom=1.75&tilt=24&turn=8&at=0,0.8`, 1 bloom | `aspect=500:352&zoom=2.0&tilt=16&turn=0&at=0,0.5`, `blooms=2` |
| Environment map | off (default). Trial only: `scene.environmentIntensity ≈ 0.12`, sky cut to compensate | off. Trial only: `≈ 0.25` |
| Post | none. No DOF, no bloom in the interactive path (§5.3) | none |

Proof contract (one command, §6.2): `WAIT=20000 pnpm shoot` with the two frozen queries in
§6.2, then the patch-report sampler: pass = every named patch's per-channel linear
render/photo ratio in 0.8–1.25 (lit faces, background) / 0.6–1.6 (crevices, highlights),
hue ratios within ±20%, plus a side-by-side contact sheet a human signs off.

Performance ceiling (§7.4): ≤2.6M triangles (today's LODed 5 blooms = 2.50M), ≤8 draw calls,
≤120 MB geometry buffers, interactive canvas ≤0.7 MP at dpr 1 — measured 9.5–10.7 ms median
for 2–5 blooms at 632×900 on this laptop; dpr 2 (2.28 MP) measured 22–23 ms and **fails**
60 fps, so dpr 2 is stills-only.

---

## 1. What the current renderer actually does (audit)

All values below are the code as of `main` in this worktree.

| Setting | Current value | Source |
|---|---|---|
| Renderer class | `WebGPURenderer({ forceWebGL, trackTimestamp, antialias: params.has('aa') })` | `sandbox/src/main.ts:30-34` |
| Pixel ratio | `?dpr=` or `window.devicePixelRatio` | `sandbox/src/main.ts:35` |
| Output colour space | **never set anywhere in `sandbox/src`** → r187 default `SRGBColorSpace` | default: `three@0.187.0/src/renderers/common/Renderer.js:259`; WebGL docs: https://threejs.org/docs/pages/WebGLRenderer.html (`outputColorSpace`, "Default is `SRGBColorSpace`") |
| Tone mapping | lit look: `NeutralToneMapping`; other looks: `NoToneMapping` | `sandbox/src/experiments/thread-look.ts:110` |
| Exposure | **never set** → default `1.0` | `three@0.187.0/src/renderers/common/Renderer.js:275` |
| Shadow map | enabled, type set to `PCFSoftShadowMap` — **deprecated and auto-replaced in r187** (see §1.1) | `sandbox/src/experiments/thread-look.ts:93-94` |
| Key light | `DirectionalLight(Color(1, 0.94, 0.86), light.sun)` from `(-0.45, 0.6, 0.65)` normalised, castShadow, `mapSize 2048²`, fitted ortho box, `bias -0.0004`, `normalBias 0.015`, `radius 5` | `sandbox/src/experiments/thread-look/looks/mesh.ts:34, 203-211` |
| Back light | `DirectionalLight(Color(1, 0.96, 0.92), light.behind)` from `(0.4, 0.8, -0.9)` | `mesh.ts:36, 213-215` |
| Sky fill | `HemisphereLight(Color(0.96, 0.94, 0.9), Color(0.52, 0.47, 0.42), light.sky)` | `mesh.ts:217` |
| Light colours | hard-coded in `lamps()` — **not** per-variant, not URL-controllable; only intensities are (`sun/sky/backlight/contrast/floor/bounce`, `carnation/variants/light.ts:18-35`) | `mesh.ts:203, 213, 217` |
| Environment | **no `scene.environment` anywhere in `sandbox/src`** (searched) → default `null` | default: `three@0.187.0/src/scenes/Scene.js:50` |
| Material | `MeshSSSNodeMaterial` (proto=1) or `MeshPhysicalNodeMaterial`: `roughness 0.62, metalness 0, specularIntensity 0.35, clearcoat 0.12, clearcoatRoughness 0.55, sheenRoughness 0.55`, sheen tinted ×0.4 by petal colour, SSS thickness nodes set after construction | `mesh.ts:162-183` |
| Vertex colours | `col`/`colb` attributes, sRGB palette hex → linear via the project's own table (`toLinear`, `math.ts:33-46`), then baked-AO shade/bounce-tint (`mesh.ts:43-47, 53-64, 140-141`) | `mesh.ts:149-150` |
| Camera | `PerspectiveCamera(30, 1, 0.1, 100)`; distance at zoom 1 = 12.2 units; position from spherical(turn, tilt) around `?at=` | `thread-look.ts:114, 118, 128-132` |
| Background | screen-space gradient `mix(skyTop, skyBottom, screenUV.y)` uniforms set from hex strings | `thread-look.ts:103-110` |
| Post-processing | none — direct `renderer.render(scene, camera)` every frame | `sandbox/src/main.ts:86` |

Variant light presets today: Red `sun 4, sky 1.8, behind 1.3, contrast 0.8, floor 0.2,
bounce 1` (`carnation/variants/red.ts:11`); Orange `sun 3.2, sky 3.3, behind 2.2,
contrast 1.32, floor 0.5, bounce 0.95` (`carnation/variants/orange.ts:17`); White-red
`3.4 / 5 / 1.2 / 1 / 0.5 / 0.25` (`white-red.ts:11`).

### 1.1 The PCFSoftShadowMap deprecation — live-verified

In r187 `PCFSoftShadowMap` is `@deprecated since r186. Use PCFShadowMap instead`
(`three@0.187.0/src/constants.js:73-75`), and both renderers rewrite it at render time with a
console warning (`src/renderers/common/Renderer.js:1031-1035` for WebGPURenderer;
`src/renderers/webgl/WebGLShadowMap.js:99-103` for WebGL2). I reproduced the warning verbatim
in this session's live shoots: `THREE.WebGPURenderer: PCFSoftShadowMap has been removed.
Using PCFShadowMap instead.`

Consequence that matters for matching: under r187 `PCFShadowMap`, `shadow.radius` **is**
effective — the PCF branch samples 5 Vogel-disk taps scaled by `radius * texelSize`
(`src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js:150, 174, 179-185`), and
the property is documented as "Setting this to values greater than 1 will blur the edges of
the shadow… has no effect when the shadow map type is `BasicShadowMap`" with default 1
(`src/lights/LightShadow.js:76-87`). So the current `radius = 5` (`mesh.ts:211`) really is
blurring by 5 shadow-map texels. Recipe implication: replace the deprecated constant with
`PCFShadowMap` explicitly (same behaviour, no warning) and treat `radius` as a texel count:
penumbra width in world units ≈ `radius × (shadowCameraWidth / mapSize)`. With the current
fitted box (`mesh.ts:208`, half-extent = bouquet bounding radius ≈2–2.5 units for the pair)
one texel ≈ 4.5/2048 ≈ 0.0022 units and radius 5 ≈ 0.011 units ≈ 0.4 mm at the project's
1 unit ≈ 4 cm (`carnation/settings.ts:4`) — a genuinely soft contact shadow, not a large
penumbra. Softness in the photos comes mostly from light *ratio* (sky ≫ sun) and the baked
AO floor, not from shadow radius alone (§4).

## 2. Colour pipeline: making sampled photo colours render truthfully

### 2.1 The chain in r187

1. **Working space is linear-sRGB.** `ColorManagement.workingColorSpace =
   LinearSRGBColorSpace` (`three@0.187.0/src/math/ColorManagement.js:22`), and a `Color`
   instance "is represented by RGB components in the linear *working color space*…
   Inputs conventionally using `SRGBColorSpace` (such as hexadecimals and CSS strings) are
   converted to the working color space automatically"
   (https://threejs.org/docs/pages/Color.html). So `new Color('#E5D5C5')`, the `skyTop/
   skyBottom` uniforms (`thread-look.ts:107-108`), and light colours set from numbers like
   `new Color(1, 0.94, 0.86)` (`mesh.ts:203` — note: raw components are **already linear**,
   no conversion) all land in linear working space, each by its own rule. Mixing the two
   conventions is the easiest way to double-convert.
2. **Output is sRGB.** Default `outputColorSpace = SRGBColorSpace` (`Renderer.js:259`,
   cited in §1). The direct WebGPU pipeline applies tone mapping then colour-space
   conversion in one `renderOutput` node (`src/renderers/common/RenderPipeline.js:194`:
   `renderOutput( outputNode, toneMapping, outputColorSpace )`); the WebGL EffectComposer
   equivalent is `OutputPass`, whose docs state it is "responsible for including tone
   mapping and color space conversion into your pass chain… The tone mapping and color
   space settings are extracted from the renderer"
   (https://threejs.org/docs/pages/OutputPass.html;
   `examples/jsm/postprocessing/OutputPass.js:18-23`). Either way: **one** tone-map +
   one sRGB encode at the end, driven by the renderer settings. Never apply both.
3. **Textures default to no conversion.** `Texture.colorSpace` defaults to
   `NoColorSpace` (`src/textures/Texture.js:48`), and "Textures containing color data
   should be annotated with `SRGBColorSpace` or `LinearSRGBColorSpace`"
   (https://threejs.org/docs/pages/Texture.html). The carnation currently uses **no
   textures** (vertex colours), so this is dormant — but if a build ticket adds a canvas or
   procedural colour map, the contract is:
   - colour map (albedo): `tex.colorSpace = SRGBColorSpace` — sampled photo/canvas colours
     are sRGB-encoded data and must be decoded to linear on upload.
   - data maps (roughness, clearcoat, normal): leave `NoColorSpace`. The r187 source
     states this for every such slot, e.g. `clearcoatMap`: "Any texture assigned must have
     `texture.colorSpace = NoColorSpace` (default)"
     (`src/materials/MeshPhysicalMaterial.js:97-98`, same wording at :118, :138).
   - `CanvasTexture` adds nothing colour-related on top of `Texture`
     (`src/textures/CanvasTexture.js:11` extends `Texture` unchanged) — set the property
     yourself, before first use.
   - **Double-conversion trap specific to this codebase:** palette hexes are returned as
     sRGB 0–1 floats (`carnation/patterns/palette.ts:8-11`) and converted exactly once by
     `toLinear()` in `shaded()` (`mesh.ts:46`, table in `math.ts:33-46`). If a future
     canvas texture path is added, convert there instead — do not feed `THREE.Color(hex)`
     (auto-converting, §2.1.1) values into `col` attributes, or colours will be gamma-lifted
     twice and read washed out.

### 2.2 Tone mapping choice: Neutral is the "truthful sampled colour" operator

The current choice is already the right one for photo matching, and the r187 shader shows
why (`src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js`):

- `NeutralToneMapping` (:170-196, "Implementation based on the Khronos 3D Commerce Group
  standard tone mapping", `src/constants.js:476-483`): with exposure 1 it is the **identity**
  below peak 0.76 (`if (peak < StartCompression) return color;`, :185, `StartCompression =
  0.8 - 0.04`, :172), and only above that compresses the peak toward 1 while desaturating by
  a fixed 0.15 mix (:187-195). A lit petal face whose linear colour is ≤0.76 per channel
  therefore round-trips: sRGB sample → linear albedo → ÷π lighting (§2.3) → Neutral
  (identity) → sRGB encode = the sampled colour back. That is the property that makes
  patch-based calibration converge in one iteration instead of chasing a curve.
- `ACESFilmicToneMapping` (:46-74) goes through AP1/ACES matrices with `exposure / 0.6`
  (:62) — it bends *every* colour, including mid-tones, and is documented in its own comment
  as modified "to accommodate a brighter viewing environment" (:43-44). Saturated reds and
  oranges are exactly what ACES desaturates most. Wrong tool for matching sampled petals.
- `AgXToneMapping` (:113-166) is a Rec.2020 filmic transform with log encoding and sigmoid
  (:137-159) — again a look, applied everywhere. Same objection.
- `LinearToneMapping` is just `saturate(exposure × colour)` (:10-14) — truthful below 1.0
  but hard-clips highlights instead of rolling them off; Neutral dominates it for photos
  that contain >1.0 linear highlights (specular glints, backlit rims).

**Decision: keep `NeutralToneMapping`, `toneMappingExposure = 1`, `outputColorSpace =
SRGBColorSpace`, and say so explicitly in code** (today all three are implicit defaults:
§1). Any future exposure change must be treated as a lighting change and re-run through
§6 — exposure multiplies before Neutral's compression knee, so it changes which patches
compress, not just overall brightness.

### 2.3 From a sampled photo pixel to an albedo hex (the arithmetic)

A diffuse petal face renders (physical material, direct light) as
`out = albedo_linear × irradiance × BRDF`, with `BRDF_Lambert(diffuse) =
RECIPROCAL_PI × diffuse` (`src/renderers/shaders/ShaderChunk/common.glsl.js:103-107`) and
`diffuse = irradiance × BRDF_Lambert(material.diffuseContribution) × …`
(`lights_physical_pars_fragment.glsl.js:651`). So for the diffuse-dominant petal material
(`mesh.ts:162-170`) the patch equation is, per channel:

```
photo_linear ≈ albedo_linear × E × AOshade        (then Neutral, then sRGB encode)
E ≈ Σᵢ intensityᵢ × (n·lᵢ) × lightcolourᵢ / π     (+ hemisphere term, + SSS/through-glow)
```

Worked front-lit estimate for the Orange preset: sun 3.2 facing (n·l≈0.8) + sky 3.3
(hemisphere average ≈0.5) ≈ (2.56 + 1.65)/π ≈ **1.34**, before baked AO (`floor 0.5` lifts
crevices; lit faces have AOshade ≈0.8–1.0). So `albedo_linear ≈ photo_linear / 1.3` for a
lit face is the right starting point — **not** `albedo = photo hex`. Setting albedo equal to
the sampled display colour double-counts the light and guarantees a blown, saturated
render. (E varies with normal and AO per patch, which is why §6 calibrates by *ratio* and
iterates once, rather than trusting any single E.)

Computed conversions (executed this session; sRGB→linear is the standard piecewise curve
the project itself uses, `math.ts:33-35`):

| Colour | sRGB | linear |
|---|---|---|
| odd-red highlight patch | `#FD6356` | (0.982, 0.125, 0.093) |
| odd-red mid patch | `#FE5D44` | (0.991, 0.109, 0.058) |
| odd-red deep patch | `#BA3419` | (0.491, 0.034, 0.010) |
| orange-2 left-mid patch | `#DA7C5A` | (0.701, 0.202, 0.102) |
| orange-2 rim-pale patch | `#E8D0C3` | (0.807, 0.631, 0.546) |
| orange-2 wall patch | `#E5D5C5` | (0.784, 0.665, 0.558) |
| current RED albedo | `#E0141E` | (0.745, 0.007, 0.013) |
| current APRICOT albedo | `#EC9863` | (0.839, 0.314, 0.125) |

Albedo starting points from `albedo = photo / E` (then converted back to sRGB hex):

| Target patch | E=1.3 | E=1.6 |
|---|---|---|
| odd-red mid `#FE5D44` | `#E2523C` | `#CE4A35` |
| odd-red deep `#BA3419` | `#A52D15` | `#962812` |
| orange-2 mid `#DA7C5A` | `#C26E4F` | `#B16347` |

These are *pattern endpoint* starting points for the lit face of the pattern function —
the pattern mixes endpoints across the blade (`carnation/patterns/orange.ts:16-32`), so the
hexes above must not be pasted in as the whole-flower colour. §4.3 applies them per-endpoint.

## 3. The reference photos, measured

Method (executed this session, Pillow): for each named patch, median of the 9×9 pixel block
centred at the stated fraction of image width/height. Medians, not single pixels — petals
are high-frequency, single pixels are noise.

### 3.1 odd-red.jpg — warm indoor (1290×1720)

Viewed directly: a coral-red carnation fills the centre-right of a hand-held bouquet cone;
warm tungsten-ish room light, hard specular glints on the dark marble table at top, black
wrap behind the hero bloom, a second yellow/white bouquet behind-left, skin tones at left.

| Patch (fraction of W×H) | Sampled |
|---|---|
| hero bloom highlight (0.56, 0.48) | `#FD6356` |
| hero bloom mid (0.55, 0.54) | `#FE5D44` |
| hero bloom crevice (0.50, 0.60) | `#FE4C37` |
| hero bloom deep lower (0.52, 0.64) | `#BA3419` |
| black wrap behind bloom (0.28, 0.52) | `#433836` |
| white wrap cone (0.65, 0.78) | `#CCC3B4` |
| dark background left (0.10, 0.22) | `#1A1915` |
| table highlight (0.70, 0.12) | `#7D7164` |

Key ratios (sRGB): mid patch G/R = 93/254 = **0.37**, B/R = 0.27; deep patch G/R = 0.28.
This is a *coral/salmon* red — lightened and orange-shifted by warm light and phone exposure,
on a dark surround that makes it read even brighter.

Explicit-light reading: one warm key from upper-left/front (table glints and the bloom's
lit faces agree), weak cool fill (shadows stay warm-dark, wrap is near-black), some
through-light in the outer petals. The bloom is **not** in hard sun: crevices stay
`#FE4C37`→`#BA3419`, i.e. hue-preserved darkening (the project's baked-AO bounce tint,
`mesh.ts:43-47`, models exactly this), not grey shadow.

### 3.2 orange-2.jpg — diffused daylight (500×352)

Viewed directly: two apricot blooms, stems converging out of the bottom of frame, plain
cream wall, soft window-like light, no visible cast shadow direction, pale feathered rims.

| Patch | Sampled |
|---|---|
| left bloom highlight (0.22, 0.28) | `#E5A48F` |
| left bloom mid (0.20, 0.42) | `#DA7C5A` |
| left bloom / heart (0.26, 0.38) | `#E9A277` |
| right bloom pale rim (0.78, 0.40) | `#E8D0C3` |
| cream wall top-right (0.88, 0.20) | `#E5D5C5` |
| cream wall left (0.06, 0.55) | `#D2C5B2` |
| stem green (0.42, 0.70) | `#767A42` |

Key ratios: mid patch G/R = 124/218 = **0.57**, B/R = **0.41** — a much paler, less
saturated orange than odd-red's red, with substantial blue (diffuse sky/window fill lifts
B). The whole image is low-resolution and soft (500×352, JPEG) — patch medians carry
≈±8/255 uncertainty, and the softness is image quality, not necessarily optical blur (§5.3).

### 3.3 What the current render produces — and why light alone cannot fix odd-red

Measured this session from live stills of the current page (632×900, dpr 1, `?aa`,
variant defaults; 9×9-median patches, same method):

| Render patch | Sampled | vs photo |
|---|---|---|
| Red variant, lit face | `#EB0E0E` → G/R **0.06**, B/R 0.06 | photo mid G/R 0.37 — **6× too little green** |
| Orange variant, hero mid | `#EB7631` → B/R **0.21** | photo mid B/R 0.41 — half the blue |
| Orange variant, background top | `#E0D3C1` | wall `#E5D5C5` — within 5/255 per channel ✓ |

The Orange background already matches because it is a direct pass-through of a hex
(`thread-look.ts:107-110`) through Neutral-below-knee + sRGB. The petal hues do not,
because hue is set by **albedo ratios**, and multiplicative light (with slightly warm light
colours, `mesh.ts:203`) can only scale channels, not create green/blue that the albedo
doesn't have: current RED albedo `#E0141E` has linear G = 0.007 vs R = 0.745 (§2.3 table) —
no intensity, contrast, or exposure setting turns that into coral G/R 0.37 in linear
(0.109/0.991 = 0.11). I verified this experimentally: a warm-light URL A/B
(`sun=2.2&skylight=3.6&…`, §8) still renders G≈0–14/255 on lit faces. **Conclusion: matching
odd-red requires a new coral albedo pattern (code change); matching orange-2 requires
endpoint tweaks to the existing Apricot pattern (§4.3). Lighting recipes below assume
those albedo fixes; they are not sufficient alone.**

## 4. Lights and environment: explicit lamps vs `scene.environment`

### 4.1 What each primitive does in r187 (primary sources)

- `DirectionalLight`: "emitted in a specific direction… as though it is infinitely far away
  and the rays produced from it are all parallel… direction is calculated as pointing from
  the light's position to the target's position"; it "can cast shadows"
  (https://threejs.org/docs/pages/DirectionalLight.html). No distance falloff — moving the
  lamp (currently placed at `radius+5`, `mesh.ts:204`) changes nothing but shadow-camera
  framing.
- `HemisphereLight`: "color fading from the sky color to the ground color… cannot be used
  to cast shadows" (https://threejs.org/docs/pages/HemisphereLight.html). It is the cheap
  ambient: orientation-based mix of two colours, no occlusion, no specular.
- `Scene.environment`: "Sets the environment map for all physical materials in the scene"
  with `environmentIntensity` default 1 (https://threejs.org/docs/pages/Scene.html;
  `src/scenes/Scene.js:50, 95`). A PMREM environment contributes diffuse irradiance **and**
  specular reflections, prefiltered by roughness: `PMREMGenerator` "Generates a Prefiltered,
  Mipmapped Radiance Environment Map… from a mirror at level 0 to roughness 1"
  (`src/extras/PMREMGenerator.js:42-46`; `fromScene(scene, sigma, near, far, options)`,
  :92-97). `RoomEnvironment` is "a scene with a basic room setup that can be used as input
  for `PMREMGenerator#fromScene`… assigned to `Scene#environment`"
  (https://threejs.org/docs/pages/RoomEnvironment.html), containing a `PointLight(0xffffff,
  900, 28, 2)` and emissive area-light cards of intensity 17–100
  (`examples/jsm/environments/RoomEnvironment.js:48, 106-139`) — i.e. a **neutral-white**
  studio room, not a warm interior and not a window wall.

WebGPU note: the `three/webgpu` build exports the common-renderer `PMREMGenerator`
(`src/renderers/common/extras/PMREMGenerator.js:64`, constructor takes the common
`Renderer`, :69), so a PMREM can be generated from the WebGPU renderer; the classic
`PMREMGenerator` docs type its constructor as `WebGLRenderer`
(https://threejs.org/docs/pages/PMREMGenerator.html). This codebase has never set an
environment, so any env trial must be screenshot-checked on both backends (§6) — treat the
exact generator wiring as a build-ticket verification item, not settled fact here.

### 4.2 Recommendation: explicit lamps first, environment as a measured trial

Keep the current explicit rig (2 directionals + hemisphere + baked AO) as the matching
baseline, for three reasons grounded in the sources above:

1. **Calibration continuity.** The existing variants' intensities were tuned against this
   rig (variant files, §1). Adding an environment at default intensity 1
   (`Scene.js:95`) adds a full second ambient term to a `MeshPhysical/SSS` material
   (`mesh.ts:171`) — it will lift every crevice the baked AO just darkened (`mesh.ts:127`)
   and double-count the hemisphere sky. Matching then has two ambient knobs fighting.
2. **Colour control.** Warm indoor light needs a *warm* ambient. `RoomEnvironment` is
   spectrally neutral-white (above); tinting it requires either re-lighting that scene or
   accepting neutral fill that desaturates the coral. The hemisphere's sky/ground colours
   (`mesh.ts:217`) are already warm-biased and are one line to parameterise per variant.
3. **Shadow semantics.** Only the directional casts the petal-on-petal shadow
   (`mesh.ts:206-211`); hemisphere and PMREM cast none (Hemisphere docs above; PMREM is
   baked radiance, `PMREMGenerator.js:42-46`). For diffused daylight you *want* the shadow
   to nearly vanish — achievable by ratio (sun 2.4 vs sky 4.8, §4.3) without new machinery.

Trial protocol if a future ticket wants IBL: generate once
(`pmrem.fromScene(new RoomEnvironment(), 0.04)` — small sigma blur per `PMREMGenerator.js:84`),
set `scene.environmentIntensity = 0.25` (daylight) or `0.12` (warm), **and cut `skylight`
by the equivalent amount in the same A/B**; accept only if §6 patch ratios improve on both
lit-face and crevice patches. Budget the one-time generation at build (it renders a cube
scene; cost is startup-only, not per-frame — `PMREMGenerator.fromScene` renders via
`CubeCamera.update`, `src/extras/PMREMGenerator.js:127-129`).

### 4.3 Concrete light recipes

URL-expressible today (intensities + baked-AO controls are URL parameters,
`variants/light.ts:18-35`; ranges `sun/sky 0–10, behind 0–5, contrast 0–3, floor/bounce
0–1`, :28-35). Light *colours* are hard-coded (`mesh.ts:203, 213, 217`) — the colour
changes below are a small code change (move the three colours into the `Light`/variant
record next to the intensities).

**A. Warm indoor — odd-red hero crop** (tested live this session as a still, §8 Recipe A):

| Parameter | Value | Why (photo evidence) |
|---|---|---|
| `sun` | 2.2 | warm key, present but not hard-sun; crevices stay hue-dark, not black (§3.1) |
| `skylight` | 3.6 | warm room fill dominates; shadows warm-dark |
| `backlight` | 1.8 | through-glow on outer petals only |
| `contrast` | 1.0 | baked AO falloff (§3.1 crevice `#FE4C37`→`#BA3419` is hue-preserved) |
| `floor` | 0.45 | most-buried spots stay ≈45% — photo's deepest petal patch is still clearly red |
| `bounce` | 0.9 | crevices take petal colour (deepening tint, `mesh.ts:45-46, 53-64`) |
| special (code) | sun colour → `(1.0, 0.83, 0.63)`, sky → `(0.99, 0.88, 0.72)` / ground `(0.45, 0.34, 0.26)` | tungsten-ish key over a near-black warm surround; current `(1, 0.94, 0.86)` is near-neutral daylight-white |
| bg (code is URL today) | `33291f,171310` | sampled wrap/dark surround (§3.1) |
| albedo (code) | new coral pattern; lit endpoint start `#D94F36`, deep endpoint start `#B03A24` (between the E=1.3/E=1.6 columns of §2.3, keeping pattern-internal gradients), reverse ≈ `#E06447` | §3.3 proof: scarlet `#E0141E` cannot reach G/R 0.37 under any light |

**B. Diffused daylight — orange-2 pair** (tested live, §8 Recipe B):

| Parameter | Value | Why |
|---|---|---|
| `sun` | 2.4 | soft window key; shadow penumbra large relative to contrast |
| `skylight` | 4.8 | diffuse daylight dominates 2:1 — shadows nearly vanish, as in photo |
| `backlight` | 2.6 | pale rim glow (§3.2 rim patch `#E8D0C3`) |
| `contrast` | 0.95 | gentle AO falloff |
| `floor` | 0.62 | high floor = milky, shallow crevices (photo has no dark crevices) |
| `bounce` | 0.95 | warm peach bounce inside the bloom |
| special (code) | sun `(1.0, 0.95, 0.88)` sky `(0.97, 0.95, 0.91)` / ground `(0.60, 0.54, 0.46)` | current rig colours are already close; keep, just parameterise |
| bg | variant default `e7dbcb,d8c6b0` | rendered top measured `#E0D3C1` vs wall `#E5D5C5` (§3.3) — leave |
| albedo (code, optional A/B) | `APRICOT_DEEP #D97A45 → #D98252`, `APRICOT_PALE #F6CBA8 → #F2CDB4`, body `APRICOT #EC9863` unchanged | raises B/R of deep/pale endpoints toward photo ratios (§3.3) without darkening the body; verify by §6 patches, revert if lit-face ratio overshoots |

Shadow settings for both recipes: keep `mapSize 2048`, `radius 5`, `bias -0.0004`,
`normalBias 0.015` (`mesh.ts:207-211`) for stills. For interactive, trial `mapSize 1024`
with `radius 8` (same world penumbra ≈ texels scale inversely) and A/B via §6 — halving
map size doubles texel world size, so radius must roughly double to hold softness
(`shadowmap_pars_fragment.glsl.js:174`). Softness target: diffused daylight radius 8–10 at
2048 (≈0.8–1.1 mm penumbra sample spread at pair scale), warm indoor radius 4–5 (tighter
contact shadows under a nearer lamp). These are starting points; the §6 contact sheet is
the arbiter, since at this scale the baked AO dominates perceived softness.

## 5. Camera and post-processing

### 5.1 Framing arithmetic (current camera)

`fov` is the **vertical** field of view in degrees
(https://threejs.org/docs/pages/PerspectiveCamera.html; `src/cameras/PerspectiveCamera.js:48-55`).
Focal-length equivalence goes through the film gauge: `setFocalLength` sets
`fov = 2·atan(0.5·filmHeight/focalLength)` (:164-172) with
`filmHeight = filmGauge / max(aspect, 1)` (:219-223, gauge default 35, :121). The current
`fov = 30` (`thread-look.ts:114`) therefore reads as ≈65 mm by three's gauge at portrait
aspect 0.703 (filmHeight 35) and ≈46 mm at landscape aspect 1.42 (filmHeight 24.6) — same
vertical FOV, different "mm" label. **Quote vertical FOV, not mm**, in build tickets; the
mm number is aspect-dependent labelling, not the photo's lens (which is unknown, §0).

Visible height at the look-at plane: `2 × (12.2/zoom) × tan(15°) = 6.54/zoom` units
(distance `12.2/zoom` from `thread-look.ts:118, 130`). Standard bloom diameter = 2 units
(`carnation/settings.ts:50`); single-bloom centre ≈ (0, 0.8) and bunch centre ≈ (0, 0.6)
(`sandbox/public/guide.md:149, 110`). At zoom 1.75 (distance 12.2/1.75) the camera sits 6.97 units from the
target (≈28 cm at 1 unit ≈ 4 cm, `settings.ts:4`) — a long-lens-style, low-distortion crop,
which is what a bloom-filling product crop wants. (Matching odd-red's full phone-scene
perspective would need a wider FOV at closer distance — fov is hard-coded at
`thread-look.ts:114`, so that is a code change and a different preset; §8's crop recipe
deliberately does not attempt the hands/table scene.)

### 5.2 Verified framing recipes (shot and viewed this session)

- **Coral crop (odd-red):** `aspect=3:4&height=1000&blooms=1&zoom=1.75&tilt=24&turn=8&
  at=0,0.8` → bloom ≈72% of frame width, stem exiting bottom, sharp rim-to-rim. ✓ viewed.
- **Orange pair (orange-2):** `aspect=500:352&height=704&blooms=2&zoom=2.0&tilt=16&turn=0&
  at=0,0.5` → both blooms fully in frame (≈80% of width), stems exit bottom like the photo.
  `zoom=2.3` was tried and **rejected**: it crops the left bloom's top-left rim. ✓ viewed.

### 5.3 Depth of field and bloom: mostly hide problems here — keep out of the interactive path

Sources: `BokehPass` is a "Pass for creating depth of field (DOF) effect" with
`focus/aperture/maxblur` options (https://threejs.org/docs/pages/BokehPass.html); its
render re-renders the whole scene with a depth override material into a render target, then
composites (`examples/jsm/postprocessing/BokehPass.js:139-150, 154-169`).
`UnrealBloomPass` "creates a mip map chain of bloom textures and blurs them with different
radii… When using this pass, tone mapping must be enabled"
(https://threejs.org/docs/pages/UnrealBloomPass.html; 5 mip levels allocated at
`examples/jsm/postprocessing/UnrealBloomPass.js:101-129`).
`EffectComposer` states "This module can only be used with `WebGLRenderer`"
(https://threejs.org/docs/pages/EffectComposer.html;
`examples/jsm/postprocessing/EffectComposer.js:18`) — and this app renders through
`WebGPURenderer` (`main.ts:30`), with `?webgl` selecting that renderer's WebGL2 *backend*,
not the classic `WebGLRenderer` class. I found no Bokeh/Bloom node in the r187
`three.webgpu`/`three.tsl` exports (searched the installed builds `three.webgpu.js`,
`three.tsl.js` for Bokeh/Bloom/DOF exports: none; TSL offers generic `pass`/`depthPass`
nodes to build a custom stack, `src/nodes/display/PassNode.js`).

Judgement for this app:

- **DOF adds realism only where the photo has it:** odd-red's background bouquet/table are
  soft while the hero bloom is sharp — but the project's crop recipe (§5.2) contains no
  modelled background to blur (screen-gradient only, `thread-look.ts:105`), and orange-2's
  "softness" is 500×352 JPEG quality, not optics (§3.2). A DOF pass over a gradient
  background is invisible at best; over the hero bloom it blurs exactly the rim detail being
  judged, and depth-edge halos at petal silhouettes read as errors, not photography.
- **Bloom has nothing to bloom:** petal highlights in both photos stay below clipping;
  the only glints are on the marble table (not modelled). `UnrealBloomPass` threshold is a
  luminance cutoff (docs above) — at any threshold that touches petals it turns them
  waxy/glowy, which is wrong for matte-shiny petal tissue (§1 material).
- **Cost:** Bokeh's extra full-scene depth render draws the same 1.5–2.5M triangles again
  (source above) plus a fullscreen gather — on top of a §7 budget that already fails at
  dpr 2 without any post. Both passes force either a WebGL-class renderer switch or a
  custom TSL post stack: a build-ticket research project, not a toggle.

**Decision: no DOF, no bloom in interactive or in the §6 matching stills.** If a final
hero still ever needs background softness, do it with a modelled/varied background bloom at
LOD (§7.3) — geometry-true softness — and re-open this question with measurements.

## 6. Comparison methodology: proving the match

### 6.1 Principles

1. **Freeze everything except the variable under test.** Seed, variant, blooms, opening,
   camera, lights all live in the URL (`state.ts:89-128` reads them; `writeUrl` writes only
   differences from variant defaults, :156-198). Sway off (`?still`, `state.ts:120` —
   essential: sway rotates the whole root, `thread-look.ts:268-275`). Same code version +
   same URL ⇒ same flower (seeded streams: `seededRandom(seed*101)`, `bloom.ts:41, 56`;
   `seededRandom(7)`, `bouquet.ts:40`).
2. **Compare patches, not pixels.** Geometry differs from the photo at petal level even
   when settings are "right" (different ruffle phases), so pixel-aligned diffs measure
   misregistration, not match. Named **region patches** (median of a block, semantic
   regions: lit face / crevice / rim / background) cancel that (§6.3).
3. **Side-by-side human view is a required gate, not garnish.** The page already has a
   reference pane: `?ref=<file>` loads `sandbox/public/local/<file>` beside the canvas
   (`src/reference.ts:24-34`; that folder is gitignored — symlink the reference photo in
   locally, never commit it) or drag-and-drop (`reference.ts:36-55`).

### 6.2 The one command contract (build tickets run this verbatim)

Prereqs (exist today): dev server running (`pnpm dev`, port 5173 default) and the shoot
script (`scripts/shoot.mjs:19-28` — multiple `name=query` jobs, one browser session;
waits `WAIT` ms per job, :24). **Build-time warning measured this session:** builds take
3.1 s (1 bloom) to 9.6 s (5 blooms) on the target laptop plus shader compile first frame —
the script's 6000 ms default `WAIT` is too short for `blooms≥3`. The contract sets
`WAIT=20000`.

```bash
# from sandbox/ , dev server already running on :5173
WAIT=20000 pnpm shoot \
  match-oddred="exp=thread-look&variant=red&look=mesh&clean&still&aa&dpr=1&aspect=3:4&height=1000&blooms=1&zoom=1.75&tilt=24&turn=8&at=0,0.8&sun=2.2&skylight=3.6&backlight=1.8&contrast=1.0&floor=0.45&bounce=0.9&bg=33291f,171310" \
  match-orange2="exp=thread-look&variant=orange&look=mesh&clean&still&aa&dpr=1&aspect=500:352&height=704&blooms=2&zoom=2.0&tilt=16&turn=0&at=0,0.5&sun=2.4&skylight=4.8&backlight=2.6&contrast=0.95&floor=0.62&bounce=0.95"
```

(These exact queries were executed in this research — HUDs confirmed
`1,473,152 triangles` / `1,949,194 triangles`, 750×1000 and 1000×704 px at dpr 1.)
Outputs: `sandbox/shots/match-oddred.png`, `match-orange2.png` (gitignored,
`.gitignore` `sandbox/shots/`). Note shots are full-viewport captures
(1300×930, `scripts/browser.mjs:22`) with the canvas centred — the patch sampler below
crops the non-black canvas bounding box first (verified method this session).

**To be built by the build ticket** (spec here, ~40 lines, no new deps beyond Pillow which
is present on the target machine — verified Pillow 12.3.0 this session): `scripts/
match-report.py` contract —
inputs: the two shot PNGs + the two reference JPGs; steps: crop canvas bbox per shot,
resize neither (report native), sample the §6.3 patch table on both photo and render
(9×9-block medians at matched semantic fractions), emit `shots/match-report.json`
(per-patch photo/render hex, linear ratio per channel, G/R and B/R ratios, pass/fail per
§6.4) and `shots/contact-sheet.png` (reference | render rows at equal height, labelled).
Exit non-zero if any patch fails §6.4, so CI/manual runs can't silently pass.

### 6.3 Patch table (semantic regions, fractions of the cropped canvas/photo)

Photo fractions are those measured in §3 (odd-red hero bloom region; orange-2 left/right
blooms). Render fractions are the corresponding semantic regions in the §5.2 crops —
lit face = largest uniformly-lit petal area upper-centre of hero bloom; crevice = darkest
interior fold lower-centre; rim = pale outer petal edge; bg = corner away from bloom.
The build ticket should freeze render fractions after the first verified shot and treat
changing them as changing the test.

| Patch | odd-red photo | orange-2 photo | Tolerance class |
|---|---|---|---|
| lit face (highlight+mid) | (0.56,0.48), (0.55,0.54) | (0.22,0.28), (0.20,0.42) | tight |
| crevice / deep | (0.50,0.60), (0.52,0.64) | (0.26,0.38) heart | loose |
| rim pale | — (rim is lit-face) | (0.78,0.40) | tight |
| background | (0.28,0.52) wrap, (0.10,0.22) dark | (0.88,0.20), (0.06,0.55) wall | tight |

### 6.4 Pass criteria (project-defined tolerances — ours to own, not three.js claims)

Per patch, convert both medians to linear (piecewise sRGB curve, `math.ts:33-35`):

- lit-face & background patches: per-channel render/photo linear ratio ∈ **[0.80, 1.25]**.
- crevice/deep patches: ratio ∈ **[0.60, 1.60]** (AO/tone-map knee makes these inherently
  wider; also the least reliable photo patches, §3.2).
- hue: rendered G/R and B/R (linear) each within **±20% relative** of the photo's.
- background additionally: ±8/255 per channel in sRGB (the §3.3 Orange bg already passes).
- human gate: contact sheet signed off side-by-side with `?ref=` pane (§6.1.3) — silhouette
  reads as a carnation (not a ball/stamp), no clipped-white or crushed-black petal areas
  beyond the photo's own, warm/cool balance matches at a glance.

Iteration rule when a patch fails: adjust **one** lever (albedo endpoint for hue-ratio
failures per §2.3; light intensity/floor for ratio failures with hue intact; exposure only
as a last resort, §2.2), re-shoot single-variant, re-run. Two iterations should converge
because Neutral is identity below the knee (§2.2).

### 6.5 Limits of automated image-diff metrics (why they are alarms, not scores)

- **Pixel-wise diff / PSNR** between render and photo is dominated by sub-petal
  misregistration: two correct renders of the same flower at neighbouring seeds differ in
  almost every ruffle pixel. It can only compare *the same code, same URL* before/after a
  change (regression alarm), never render-vs-photo.
- **SSIM/structure metrics** have the same problem one level up: they reward structural
  alignment the procedural flower does not have with the photo (different petal phases,
  §6.1.2), and they are insensitive to exactly the hue-ratio errors §3.3 found.
- **Global colour histograms** pass while patches fail (a saturated red and a coral red
  can share a histogram after exposure shifts) — hence per-patch linear ratios (§6.4).
- Use all three, if at all, only as same-URL regression alarms between builds. The proof
  of photo match is §6.4 patches + the human contact-sheet gate.

### 6.6 Backend check

Every material/light change also gets one `&webgl` still (the page falls back to WebGL2 in
the same `WebGPURenderer`, `main.ts:29-36`; forced with `?webgl`, :24) — TSL node materials
take different codegen paths per backend, and the current SSS material (`mesh.ts:171-183`)
must be verified on both before a match claim. (This session's WebGL timing run, §7.1,
rendered correctly with no console errors beyond the §1.1 shadow warning.)

## 7. Performance budget for 2–5 blooms (target: Ryzen 5 4500U, Vega iGPU, 7 GB RAM, 60 fps)

### 7.1 Measured on this laptop this session

Method: Brave headless, WebGPU (HUD backend `amd gcn-5`, the Vega iGPU), viewport
1300×930, `?still&aa`, uncapped rAF (`--disable-gpu-vsync --disable-frame-rate-limit`,
as in `scripts/browser.mjs:18`), median of 240 frame intervals after a 16 s settle
(build + shader compile). Canvas 632×900 CSS px ⇒ 0.57 MP at dpr 1, 2.28 MP at dpr 2.
Triangle counts from the HUD of the corresponding stills (same URLs).

| Setup | Triangles | dpr 1 median | dpr 2 median |
|---|---|---|---|
| Orange, `blooms=2` | 1,949,194 | **9.7 ms** (~103 fps uncapped) | 22.7 ms (~44 fps) ✗ |
| Orange, `blooms=3` | 2,062,922 | **9.5 ms** | — |
| Orange, `blooms=5` | 2,501,902 | **10.7 ms** (~94 fps) | 21.6 ms (~46 fps) ✗ |
| Orange, `blooms=5`, forced WebGL2 | 2,501,902 | 12.2 ms (p95 30.9 ms, noisy) | — |

Build times in the same runs: 4.7–9.6 s (5 blooms worst). Read-out:

- **Pixels dominate, triangles barely matter here.** 2→5 blooms (+28% triangles, mostly
  behind/occluded) costs +10% frame time at dpr 1; dpr 1→2 (4× pixels) costs +130%.
  The cost centre is per-pixel physical/SSS shading (`mesh.ts:162-183`) over heavily
  overlapping DoubleSide petals (every covered pixel shades several petal layers) —
  not vertex throughput. (Consistent with the material being per-pixel: "effects add cost
  as they are enabled" for physical-material features, MeshPhysicalMaterial docs,
  https://threejs.org/docs/pages/MeshPhysicalMaterial.html.)
- **60 fps (16.7 ms) holds at dpr 1 for 2–5 blooms with ~6 ms headroom; it fails at
  dpr 2 for every bloom count.** Uncapped headless numbers flatter the real display path
  somewhat; §7.4 therefore budgets median ≤13 ms, not ≤16.7.

Triangle arithmetic cross-check (computed from grids, executed): petal grid is
`[max(10, round(36·g)), max(90, round(max(280, teeth·10)·g))]` (`carnation/petal.ts:190-193`),
so a hero Standard petal (teeth 34) is 2·36·340 = 24,480 tris; 60 petals = 1,468,800, vs
HUD total 1,473,152 for the single Red bloom — the ≈4.4k difference is calyx/epicalyx/stem/
heart surfaces (`carnation/calyx.ts:65, 98, 161, 190` grids). The arithmetic and the HUD
agree, so §7.4 ceilings can be enforced by arithmetic before building.

### 7.2 Memory arithmetic

Per-vertex attributes are `position + normal + col + colb` = 12 floats = 48 B
(`mesh.ts:146-151`); index is `Uint32Array`, 6 indices per quad = 3 per triangle = 12 B/tri.
Grid vertices ≈0.53×triangles (shared grid, boundary terms) ⇒ ≈37 MB per 1M triangles
(25 MB attributes + 12 MB index). Today's 5-bloom 2.50M tris ≈ **93 MB** of geometry
buffers, plus a 2048² shadow map (16 MB at 4 B/texel depth) and framebuffers (2.28 MP at
dpr 2 ≈ 18 MB colour at 8 B/px half-float — output buffer type default HalfFloatType for
WebGPURenderer, https://threejs.org/docs/pages/WebGPURenderer.html options). On a Vega iGPU
with shared system RAM that is real pressure inside 7 GB alongside the browser — hence the
≤120 MB geometry ceiling in §7.4. The page already refuses to *build* absurd mark counts
(`MAX_PRIMITIVES = 4,000,000`, `look.ts:22`, enforced at `thread-look.ts:170-177`), but the
mesh look's `primitives()` returns 0 (`mesh.ts:232`) — mesh cost is guarded only by the
bloom-table LOD below, so the §7.4 triangle ceiling needs its own check in build tickets
(HUD already reports triangles, `mesh.ts:240-242`).

### 7.3 Draw calls, merging, LOD, instancing — what three.js offers vs what this code already does

- **Already merged.** All surfaces of all blooms become **one** `Mesh` in one geometry
  (`mesh.ts:67-151, 192`), drawn once per frame plus once into the shadow map. That is the
  batching win `InstancedMesh`'s docs describe ("reduce the number of draw calls",
  https://threejs.org/docs/pages/InstancedMesh.html) achieved by construction — the
  generic `mergeGeometries` alternative (`examples/jsm/utils/BufferGeometryUtils.js:156`)
  would be a downgrade here because baked occlusion needs the merged whole-bloom mesh
  (`mesh.ts:127`). Draw calls to budget: mesh (1) + shadow pass (1) + background (scene
  background node) ≈ **3/frame**; verify with `renderer.info.render.drawCalls` /
  `.triangles` (frame counters, `src/renderers/common/Info.js:59-71`; memory counters
  `info.memory.total`, :105-128) — the §6.2 report should log them.
- **Already LODed per bloom.** The bouquet table assigns grid scales 1 / 0.65 / 0.4 / 0.5 /
  0.4 by slot (`carnation/bloom.ts:46-52`, applied via `gridScale`, `petal.ts:40-41,
  190-193`), which is why 5 blooms cost 2.50M tris instead of ~7M. `THREE.LOD`
  (distance-switched levels, https://threejs.org/docs/pages/LOD.html) would be the wrong
  tool: switching whole-bouquet levels by camera distance fights the fixed-camera matching
  workflow and would pop during zoom; slot LOD is static, invisible, and already paid for.
- **Instancing does not fit hero petals.** `InstancedMesh` requires "the same geometry and
  material… with different world transformations" (docs above). Every petal here is unique
  geometry (seeded lobe fields, `petal.ts:64-76`) with arrangement-dependent baked vertex
  colours (`mesh.ts:127-144`). Instancing one template petal would repeat ruffle phase
  visibly at hero scale. Reserve instancing for any future duplicate *background buds*
  only, if ever needed.

### 7.4 Numeric budget (hard ceilings for build tickets)

| Resource | Ceiling | Basis |
|---|---|---|
| Triangles (all blooms, rendered) | **≤ 2.6M** | today 2.50M at 5 blooms (§7.1); arithmetic §7.1 |
| Draw calls (scene pass) | **≤ 8** (today ≈3) | §7.3; log via `renderer.info` |
| Geometry buffers (attrs+index) | **≤ 120 MB** | §7.2 arithmetic (2.6M tris ≈ 96 MB + headroom) |
| Shadow map | 1 light, ≤2048² (1024² interactive trial §4.3) | `mesh.ts:207` |
| Interactive canvas | **≤ 0.7 MP at dpr ≤1** (e.g. 632×900, or height-capped); dpr 2 = stills only | measured §7.1: 0.57 MP ≈10 ms, 2.28 MP ≈22 ms ✗ |
| Frame time (target laptop) | **median ≤13 ms, p95 ≤16.7 ms** at dpr 1, 5 blooms, uncapped rAF method §7.1 | leaves headroom vs 16.7 ms vsync budget |
| Build time | ≤15 s worst (5 blooms) | measured ≤9.6 s (§7.1); shoots must `WAIT=20000` (§6.2) |
| Post (DOF/bloom) | **excluded** from interactive budget; stills-only if ever | §5.3 |

If a change busts the frame ceiling, cut in this order (cheapest quality first): (1)
interactive dpr/canvas height, (2) shadow map 2048→1024 with radius doubled (§4.3),
(3) back-bloom grid scales in `bloom.ts:46-52`, (4) clearcoat/sheen strength
(`mesh.ts:167-169`) — per-pixel features first, since pixels dominate (§7.1).

## 8. Copy-paste recipes

Renderer lines (explicit form of today's implicit defaults; `PCFShadowMap` replaces the
deprecated `PCFSoftShadowMap`, §1.1 — behaviour identical in r187):

```ts
renderer.outputColorSpace = SRGBColorSpace;      // already the r187 default (Renderer.js:259)
renderer.toneMapping = NeutralToneMapping;       // lit look only (thread-look.ts:110)
renderer.toneMappingExposure = 1.0;              // already the default (Renderer.js:275)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;          // was PCFSoftShadowMap (deprecated, §1.1)
// scene.environment: leave null (see §4.2 trial protocol before setting)
```

**Recipe A — warm indoor / odd-red hero crop** (URL today; albedo + light-colour code
changes per §4.3A):

```
?exp=thread-look&variant=red&look=mesh&clean&still&aa&dpr=1&aspect=3:4&height=1000
 &blooms=1&zoom=1.75&tilt=24&turn=8&at=0,0.8
 &sun=2.2&skylight=3.6&backlight=1.8&contrast=1.0&floor=0.45&bounce=0.9&bg=33291f,171310
```

**Recipe B — diffused daylight / orange-2 pair** (URL today; albedo endpoint A/B per §4.3B):

```
?exp=thread-look&variant=orange&look=mesh&clean&still&aa&dpr=1&aspect=500:352&height=704
 &blooms=2&zoom=2.0&tilt=16&turn=0&at=0,0.5
 &sun=2.4&skylight=4.8&backlight=2.6&contrast=0.95&floor=0.62&bounce=0.95
```

Both were shot live this session (HUDs §6.2/§7.1, framing §5.2): Recipe B's render reads
correctly diffuse; Recipe A's *lighting/background* are right but its hue stays scarlet
until the coral albedo lands (§3.3) — that is the expected, measured starting point for the
pattern build ticket, not a failure of the recipe.

## 9. Uncertainties and gaps

- **No photo metadata.** Neither reference has EXIF (§0): lens focal length, aperture,
  illuminant colour temperature and phone tone-mapping are all inferred from image content.
  Light-colour values in §4.3 are therefore starting points for the §6 loop, not measured
  truths. odd-red in particular is a phone photo with its own computational tone curve —
  exact neutral-tone-map equivalence should not be expected beyond patch tolerances.
- **orange-2.jpg is 500×352 and soft.** Patch medians ±≈8/255 (§3.2); its softness must not
  be copied as DOF (§5.3).
- **Effective illumination E (§2.3)** varies per patch (normal, AO, SSS through-glow,
  `mesh.ts:186-191`). Albedo hexes in §2.3/§4.3 are one-iteration starting points; the
  §6.4 ratio loop is the mechanism that converges them. Do not paste §2.3's E=1.3 column
  in as final palette values without running §6.2.
- **Environment/PMREM under WebGPURenderer is untested in this codebase** (no env today,
  §4.2). The common PMREM generator exists in the webgpu build (§4.1) but RoomEnvironment
  wiring + both-backend verification is build-ticket work.
- **Performance numbers are one session on the target laptop** (headless Brave/WebGPU,
  §7.1 method), with possible contention from parallel agents — treat ±20% as noise and
  re-run §7.1's method on a quiet machine before tightening §7.4. Headless uncapped rAF
  also flatters vs a real 60 Hz display path; hence the ≤13 ms median ceiling.
- **DOF/bloom costs are estimated, not measured** (§5.3), precisely because neither exists
  as a WebGPU node in r187 — the estimate (extra full-scene pass at dpr-2 sizes) is enough
  to exclude them interactively, but not to budget a stills pipeline if one is ever built.
- **odd-red full scene is out of scope** for these recipes: hands, wrap cone, table and the
  second bouquet are unmodelled; matching covers the hero bloom crop against a sampled
  dark-warm gradient. A context preset (wider FOV, modelled wrap/table) is separate work.

## Sources

**Three.js r187 — official docs** (https://threejs.org/docs/pages/ unless noted):
WebGLRenderer (outputColorSpace/toneMapping defaults, shadowMap) · WebGPURenderer
(backends, outputBufferType, forceWebGL) · Color (working-space auto-conversion) · Texture
(colorSpace default/annotation) · PerspectiveCamera (fov, focal length/film gauge) ·
Scene (environment, environmentIntensity) · RoomEnvironment · PMREMGenerator ·
DirectionalLight · HemisphereLight · MeshPhysicalMaterial (per-pixel feature cost) ·
InstancedMesh · LOD · EffectComposer (WebGLRenderer-only) · OutputPass · BokehPass ·
UnrealBloomPass.

**Three.js r187 — installed source** (`sandbox/node_modules/three@0.187.0/`):
`src/constants.js:73-75, 476-483` (PCFSoft deprecation, Neutral) ·
`src/renderers/common/Renderer.js:259, 267-275, 1031-1035` (defaults, deprecation rewrite) ·
`src/renderers/webgl/WebGLShadowMap.js:99-103` ·
`src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js:10-14, 46-74, 113-166,
170-196` (operator curves) ·
`src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js:150, 174, 179-185` (PCF radius) ·
`src/lights/LightShadow.js:76-104` (radius/bias/mapSize semantics) ·
`src/math/ColorManagement.js:22` (working space) · `src/textures/Texture.js:48`,
`src/textures/CanvasTexture.js:11` · `src/cameras/PerspectiveCamera.js:48-55, 121, 164-186,
219-223` · `src/scenes/Scene.js:50, 95` · `src/extras/PMREMGenerator.js:42-46, 92-97,
127-129` · `src/renderers/common/extras/PMREMGenerator.js:64-88` ·
`examples/jsm/environments/RoomEnvironment.js:48, 106-139` ·
`examples/jsm/postprocessing/OutputPass.js:18-28`, `EffectComposer.js:18`,
`BokehPass.js:139-169`, `UnrealBloomPass.js:22, 101-129` ·
`src/renderers/common/RenderPipeline.js:194` (renderOutput) ·
`src/renderers/common/Info.js:59-71, 105-128` (info counters) ·
`src/renderers/shaders/ShaderChunk/common.glsl.js:103-107` (BRDF_Lambert) ·
`lights_physical_pars_fragment.glsl.js:651` · `src/materials/MeshPhysicalMaterial.js:97-98`
(data-map colorSpace) · `examples/jsm/utils/BufferGeometryUtils.js:156` (mergeGeometries).

**Project code (this worktree):** `sandbox/package.json:16-18` ·
`sandbox/src/main.ts:24-36, 86` · `sandbox/src/reference.ts:24-55` ·
`sandbox/src/experiments/thread-look.ts:93-94, 103-118, 128-132, 170-177, 268-275` ·
`sandbox/src/experiments/thread-look/looks/mesh.ts:34-47, 53-64, 127-191, 198-232` ·
`sandbox/src/experiments/thread-look/math.ts:33-46` ·
`sandbox/src/experiments/thread-look/carnation/settings.ts:4, 50` ·
`…/carnation/petal.ts:40-41, 64-76, 190-193` · `…/carnation/bloom.ts:41, 46-56` ·
`…/carnation/calyx.ts:65, 98, 161, 190` · `…/carnation/colour.ts:6` ·
`…/carnation/patterns/palette.ts:8-26` · `…/patterns/orange.ts:16-32`, `red.ts:8-10` ·
`…/carnation/variants/light.ts:18-35`, `red.ts:11`, `orange.ts:17`, `white-red.ts:11` ·
`sandbox/src/experiments/thread-look/state.ts:89-128, 156-198` ·
`sandbox/scripts/shoot.mjs:19-28`, `scripts/browser.mjs:18, 22` ·
`sandbox/public/guide.md:110, 149`.

**Measured this session (methods in-line):** photo patch medians §3 (Pillow, 9×9 medians;
files `reference/local/carnations/odd-red.jpg`, `orange-2.jpg`, no EXIF in either) ·
live stills + HUD values §3.3/§5.2/§6.2/§7.1 (Brave headless, `amd gcn-5`, ff. `pnpm shoot`/
uncapped rAF; triangle counts 1,473,152 / 1,949,194 / 2,062,922 / 2,501,902; frame medians
§7.1 table; PCFSoft warning observed verbatim §1.1) · executed arithmetic §2.3/§7.1/§7.2 ·
absence-of-export searches §4.1/§5.3 (installed `three.webgpu.js`/`three.tsl.js` greps).
