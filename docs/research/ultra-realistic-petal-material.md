# Petal material: how should a fleshy petal transmit light in three.js?

Ticket #16, map #14 ("an ultra-realistic coded carnation"). Question: in this repo's
renderer (three.js r187, `WebGPURenderer` with WebGL2 fallback, TSL node materials),
how should a fleshy carnation petal transmit light so it reads soft/moist rather than
chalky/plastic?

Method: primary sources only — the official r187 docs pages and the r187 source tag
(`mrdoob/three.js@r187`, fetched from `raw.githubusercontent.com/.../r187/...`).
The sandbox pins `three ^0.187.0` (`sandbox/package.json:17`), and r187 is the
matching release tag. The existing note
`docs/research/realistic-soft-carnation-and-multi-bloom.md` was read as a hypothesis
to check, not as evidence; §1.3 below records where it is confirmed, corrected, or
overturned. Repo code citations are to this branch's `sandbox/src/**`.

## TL;DR — ranked answer

| Rank | Approach | Verdict |
|---|---|---|
| **1 (primary)** | Keep the current default: `MeshSSSNodeMaterial` (core, experimental) over the physical base — roughness 0.62, specularIntensity 0.35, clearcoat 0.12/0.55, sheen tinted by petal colour — with SSS translucency tinted by the petal's own colour at the repo's tuned values, plus the hand-made through-glow emissive cut to 0.35× (`sandbox/src/experiments/thread-look/looks/mesh.ts:162-191`). | Backlit thin tissue is a *per-light wrap/translucency* term, and this is the only built-in term that computes exactly that in the lighting loop (§2). No extra pass, no transparent sorting. |
| **2 (fallback)** | `MeshPhysicalNodeMaterial` (no SSS) with the through-glow emissive at full strength — the repo's existing `proto=0` toggle (`mesh.ts:171,188,226-234`). | Zero experimental-API risk; slightly less convincing crevice warmth. Switch to this if the SSS material mis-renders on the WebGL2 fallback (§6 test) or upstream changes the experimental SSS API. |
| **Rejected** | `transmission > 0` (`thickness`/`attenuationColor`/`attenuationDistance`) on the merged bloom mesh. | Right conclusion in the prior note, wrong/incomplete mechanism for this renderer (§1.3): on the `WebGPURenderer` path it is a framebuffer-copy + double-pass refraction of the *opaque* scene behind the petal — and the other petals are not in that opaque sample, so the bloom interior would show the background through it. |
| **Rejected as built** | Solid-thickness petal geometry (front/back layers + rim skirt) as the translucency fix. | Repo prototype verdict: edge-on central petals read as dark rods at both thicknesses tried (`docs/research/realistic-soft-carnation-and-multi-bloom.md:680-683`; also `mesh.ts:160-161`). Geometry thickness also does not by itself create through-light (§4.4). |

Two cheap refinements to test *after* the primary is re-verified (not one-at-a-time
with it): (a) select front/back colour per-fragment with `frontFacing` instead of
per-vertex (§3.3, §4.2); (b) weight the SSS thickness colour/attenuation by a rim
attribute so thin rims glow more than the mid-blade (§3.4). Neither is required for
the primary recommendation.

---

## 1. `MeshPhysicalMaterial` knobs: what each does, what it costs

Official docs: https://threejs.org/docs/pages/MeshPhysicalMaterial.html — the page
states the model "has a higher performance cost, per pixel, than other three.js
materials. Most effects are disabled by default, and add cost as they are enabled.
For best results, always specify an environment map when using this material."
That cost gating is structural in the node material: each effect has a `use*`
getter, and `setupVariants` only assigns its shader variables when the effect is on
(`src/materials/nodes/MeshPhysicalNodeMaterial.js@r187:305-369,427-540`).
The repo currently has **no** environment map (lights only,
`mesh.ts:199-220`), so sheen/clearcoat only receive their *direct-light* terms;
their indirect/IBL terms have nothing to integrate (§4.3).

### 1.1 Per-knob table (r187 defaults and gates)

| Knob | Default | What it does (primary source) | Enabled when | Cost driver |
|---|---|---|---|---|
| `sheen` / `sheenColor` / `sheenRoughness` | `0` / black `(0,0,0)` / `1` (`MeshPhysicalMaterial.js@r187:244-270,552-568`) | Retroreflective "Charlie sheen" layer for cloth-like fibres: direct `BRDF_Sheen` plus IBL sheen, with an energy-compensation that *reduces* diffuse by the sheen albedo (`PhysicalLightingModel.js@r187:653-663,800-808`). Docs list sheen under "Can be used for representing cloth and fabric materials." | `sheen > 0 \|\| sheenNode !== null` (`MeshPhysicalNodeMaterial.js:341-345`); `sheenNode` (a vec3) replaces scalar+colour combined (`:455-462`) | Only when on: shade `sheenSpecularDirect/Indirect` are allocated and evaluated per pixel (`PhysicalLightingModel.js:523-527,653-663`) |
| `clearcoat` / `clearcoatRoughness` | `0` / `0` (`MeshPhysicalMaterial.js:97-111,424-440`) | Thin translucent layer *over* the base, F0 fixed at `vec3(0.04)`: direct GGX specular (`PhysicalLightingModel.js:310,666-672`), env GGX indirect (`:839-850`), composited as `outgoing*(1-clearcoat*Fcc) + cc*clearcoat` (`:941-953`). This is the "moisture film", not translucency. | `clearcoat > 0 \|\| clearcoatNode !== null` (`MeshPhysicalNodeMaterial.js:305-309`; assignment `:443-451`) | Only when on; two extra specular evaluations (direct + indirect) |
| `transmission` | `0` (`MeshPhysicalMaterial.js:570-598`) | Degree of *optical transparency* (refraction of what's behind the surface). Docs: "Thin, transparent or semitransparent, plastic or glass materials…"; "When transmission is non-zero, `opacity` should be set to 1." | `transmission > 0 \|\| transmissionNode !== null` (`MeshPhysicalNodeMaterial.js:365-369`) | **Pass-level, not just per-pixel** — see §1.3. Also forces the object into the transparent list (`RenderList.js@r187:324-330`) |
| `thickness` | `0` = thin-walled; `>0` = volume boundary, in mesh coordinate space (`MeshPhysicalMaterial.js:296-304`) | Length of the refraction ray through the volume: `normalize(refract(-v, n, 1/ior)) * thickness * modelScale` (`PhysicalLightingModel.js:29-42`). **Only read when transmission is on** — `setupVariants` assigns `thickness` inside `if (this.useTransmission)` only (`MeshPhysicalNodeMaterial.js:518-528`). Setting it alone does nothing. | (with transmission) | — |
| `attenuationColor` / `attenuationDistance` | `(1,1,1)` / `Infinity`, world units, must be `> 0` (`MeshPhysicalMaterial.js:318-335`) | Beer-Lambert tint applied to the *refracted backdrop sample*: `transmittance = attenuationColor ^ (rayLength / attenuationDistance)` (`PhysicalLightingModel.js:77-92,126,146`). It tints light refracted from behind the surface; it does not turn lamp light into through-tissue glow. | (with transmission) | — |
| `ior` / `specularIntensity` | `1.5` / `1` (`MeshPhysicalMaterial.js:337-344`; docs range 1.0–2.333) | F0 for dielectrics is `((ior-1)/(ior+1))² · specularColor · specularIntensity`, clamped (`MeshPhysicalNodeMaterial.js:400-407`). `specularIntensity = 0` makes the model effectively Lambertian (docs). | always (base specular) | base GGX, always |

Note the naming trap: physical `thickness` (volume refraction length, above) is
**unrelated** to the SSS material's `thicknessColorNode` etc. (§2) — same word,
different systems, different classes.

### 1.2 What the repo uses today (physical base)

`mesh.ts:162-174`: `roughness 0.62, metalness 0, specularIntensity 0.35,
clearcoat 0.12, clearcoatRoughness 0.55, sheenRoughness 0.55`, `colorNode = base`
(the AO-baked front/back colour, §2.3), `sheenNode = base.mul(0.4)`. The sheen is
enabled by the node, not the scalar (`useSheen`, above); its tint is the petal's
own colour, so grazing edges lift in petal colour rather than white — the
"velvet edge" the repo comment describes (`mesh.ts:153-156`). The faint clearcoat
is the moisture film. Both are cheap at screenshot resolutions because their
shader variables are only allocated when enabled (table above).

### 1.3 Transmission on thin petals: prior rejection **confirmed, mechanism corrected**

The prior note (§3.3 of `realistic-soft-carnation-and-multi-bloom.md:354-366`)
rejected transmission because "petals scatter light, they are not glass" and
because "transmission renders the scene into a transmission render target first
(`WebGLRenderer.js:2025-2091` in r187; WebGPU equivalent…)" — an extra full-scene
pass. That last mechanism is the *classic* `WebGLRenderer` path. It is **not** the
path this repo runs: the sandbox always constructs `WebGPURenderer`
(`sandbox/src/main.ts:29-36`, `forceWebGL` only selects its second backend,
§2.4), whose common-renderer transmission works differently. Three corrections
and one strengthening:

1. **WebGPU/WebGL2-fallback path (`WebGPURenderer`, both backends).** Transmissive
   objects are classified transparent (`RenderList.js:324-330`). The transmission
   sample comes from a *viewport texture*: the framebuffer is copied to a mipmapped
   texture (`ViewportTextureNode.js@r187:159-202`, `copyFramebufferToTexture`),
   explicitly so "no extra render pass is required" (`:12-17`). Front faces sample
   `viewportOpaqueMipTexture` — documented as "should only contain the opaque
   rendering objects" (`:241-256`; selected in `PhysicalLightingModel.js:61-68`).
   There is no full scene re-render on this path; instead there is a framebuffer
   copy + mip generation, and — for `DoubleSide` — a **double pass**: back faces
   render first, then front faces (`RenderList.js:75-81` `needsDoublePass`;
   `Renderer.js@r187:3610-3648`). On this repo's single merged bloom mesh
   (`mesh.ts:67-195`, ~0.9M triangles/bloom) that double pass is a second
   ~1M-triangle draw per frame, plus transparent-list sorting of the whole bloom
   as one unsortable object.
2. **Classic `WebGLRenderer` path (not used by the repo).** Here the prior note's
   mechanism is literal: `renderTransmissionPass` renders opaque objects into a
   transmission render target (`WebGLRenderer.js@r187:2015-2092`), with an extra
   `BackSide` pass for `DoubleSide` materials (`:2098-2128`). Citing this file for
   the repo's cost is a category error; neither backend of `WebGPURenderer` runs it.
3. **Physics of the sample.** With `thickness = 0` (thin-walled, the only sane
   value for a zero-thickness sheet) the refraction ray has length 0, so the
   sample is the backdrop at the *same pixel*, blurred by
   `roughness * clamp(ior*2-2)` (`PhysicalLightingModel.js:29-42,53-59,134-146`).
   The result is "see the thing behind the petal, refracted and Beer-tinted by
   petal colour" — glass/lens behaviour. Petal backlight is the opposite thing:
   lamp light *scattered through tissue* arriving at the camera side, independent
   of what geometry happens to be behind the petal.
4. **The decisive failure for this scene (strengthens the rejection).** In the
   WebGPU path the front-face sample is the *opaque-only* viewport texture, and
   transmissive objects are removed from the opaque list (`RenderList.js:324-330`).
   The bloom is **one merged transmissive mesh**, so no petal is ever in the
   opaque sample. Overlapping petals would therefore refract the *background and
   any opaque set*, not the petals behind them — the bloom centre would go
   see-through to the backdrop. No `transmission` value fixes this; lowering it
   only dilutes the artefact while keeping the double pass and transparent sorting.

Conclusion: rejection stands. Do not use `transmission` (at any value) on the
merged bloom. A single isolated petal could be given a small transmission value
as a *diagnostic* (§6, variant D) precisely because it will visibly bleed the
checkerboard behind it — proof of the wrong model, not a candidate look.

---

## 2. The repo's current subsurface look: `MeshSSSNodeMaterial`

### 2.1 What it is

**Core, not addon, not custom.** It is exported from the `three/webgpu` entry
point (`src/Three.WebGPU.js@r187:3` re-exports `NodeMaterials.js`, whose line 16
exports `MeshSSSNodeMaterial`), and its docs lineage is
`Material → NodeMaterial → MeshStandardNodeMaterial → MeshPhysicalNodeMaterial →
MeshSSSNodeMaterial`
(https://threejs.org/docs/pages/MeshSSSNodeMaterial.html). The class docstring
calls it "an experimental extension of `MeshPhysicalNodeMaterial` that implements
a Subsurface scattering (SSS) term" (`MeshSSSNodeMaterial.js:69-75`, `extends
MeshPhysicalNodeMaterial`). "Experimental" is the main risk (§5): no stability
promise, and its `setupLightingModel` already diverges from the physical one (§2.5).

Do not confuse it with `examples/jsm/tsl/display/SSSNode.js`, whose "SSS" is
**Screen-Space Shadows** — a post-processing contact-shadow raymarch against a
depth texture, unrelated to subsurface scattering
(`examples/jsm/tsl/display/SSSNode.js@r187:12-17`).

### 2.2 The term it adds (the actual math)

`SSSLightingModel.direct()` overrides the physical direct-light hook, adds a
translucency term to `reflectedLight.directDiffuse`, *then* calls the physical
direct lighting (`MeshSSSNodeMaterial.js:47-65`). The formula
(`:53-59`, reference given at `:42` — Barrebrisebois, "Approximating Translucency
for a Fast, Cheap and Convincing Subsurface Scattering Look", GDC 2011):

```
scatteringHalf = normalize( lightDirection + normalView * thicknessDistortion )
scatteringDot  = saturate( dot( positionViewDirection, -scatteringHalf ) )
                 ^ thicknessPower * thicknessScale
scatteringIllu = (scatteringDot + thicknessAmbient) * thicknessColor
directDiffuse += scatteringIllu * thicknessAttenuation * lightColor
```

where `normalView` is the (backside-flipped, §4.1) view-space normal and
`positionViewDirection` is the fragment→camera direction
(`src/nodes/accessors/Position.js@r187:110-124`). Read in words: each direct light
adds petal-coloured light when the camera looks *into* the light through the
surface (view opposite the distorted light half-vector) — backlight through thin
tissue — plus a small constant `thicknessAmbient` lift. `thicknessAttenuation` is
a plain scalar multiplier on the whole term (`:59`); it is not a distance-based
Beer attenuation (contrast §1.1).

Important scope limits, all from the source:

- It runs **only in `direct()`**. Hemisphere/ambient/indirect light goes through
  `indirect()`, which the SSS model does not override — so SSS adds nothing for
  indirect light. In the repo the hemisphere fill (`mesh.ts:217`) therefore gets
  no translucency term; only the two directional lamps do (§2.3).
- It inherits whatever `lightColor` the lighting pipeline passes. For a
  shadow-casting light the shadow factor is folded into the light colour node
  before `direct()` is called (`AnalyticLightNode.js@r187:203-239`;
  `LightsNode.js@r187:299-309`). Consequence: the sun's SSS glow is
  **shadow-attenuated** — a backlit petal that is itself in the sun's shadow map
  (cast/receive both on, `mesh.ts:193-194`) can lose its through-glow exactly
  where it should appear. The repo's no-shadow `behind` lamp (§2.3) and the
  shadow-free emissive term (§3.2) are what save those pixels today.

### 2.3 Repo parameters vs defaults vs the official example

Defaults (`MeshSSSNodeMaterial.js:88-135`): `thicknessColorNode = null`,
distortion `0.1`, ambient `0.0`, attenuation `0.1`, power `2.0`, scale `10.0`.
The term is enabled **iff** `thicknessColorNode !== null`
(`useSSS` getter, `:143-147`).

| Parameter | r187 default | Official example (`webgpu_materials_sss.html:121-129`) | Repo (`mesh.ts:175-182`) |
|---|---|---|---|
| `thicknessColorNode` | `null` (term off) | thickness texture × `vec3(0.5,0.3,0.0)` | `base` (front/back-aware petal colour) |
| `thicknessDistortionNode` | 0.1 | 0.1 | 0.15 |
| `thicknessAmbientNode` | 0.0 | 0.4 | 0.04 |
| `thicknessAttenuationNode` | 0.1 | 0.8 | 0.35 |
| `thicknessPowerNode` | 2.0 | 2.0 | 2.5 |
| `thicknessScaleNode` | 10.0 | 16.0 | 3 |

(Example: https://threejs.org/examples/webgpu_materials_sss.html, "Fast subsurface
scattering", on a bunny with a baked thickness texture — a skin-like, much stronger
setting. The repo's values are roughly ⅓ the scale and ¹⁄₁₀ the ambient; §6 tests
whether even that is right.)

Two constructor facts that bite anyone who copy-pastes parameters:

- `MeshSSSNodeMaterial`'s constructor runs `super(parameters)` first, **then**
  overwrites all six thickness nodes with defaults (`:88-135`, colour nulled at
  `:98`). Passing `thicknessColorNode` in the constructor object is therefore
  silently clobbered. Both the official example (`:121-129`, assigns after
  construction) and the repo (`mesh.ts:176-182`, with the same warning comment)
  assign after construction. Keep doing that.
- Setting only the scalar nodes without a colour node leaves `useSSS === false`
  and the term compiles out entirely (`:143-147`).

### 2.4 WebGPU vs WebGL2 behaviour

Same material class, same TSL graph, two shader backends. `WebGPURenderer` tries
WebGPU and falls back to a WebGL2 backend; `forceWebGL` selects the WebGL2 backend
directly (`src/renderers/webgpu/WebGPURenderer.js@r187:57-73`; docs:
https://threejs.org/docs/pages/WebGPURenderer.html). The repo uses exactly this
(`main.ts:24,29-36`, `&webgl` = `forceWebGL`). Node materials are compiled per
backend (`WGSLNodeBuilder` for WebGPU, `GLSLNodeBuilder` exported for the fallback
at `Three.WebGPU.js:36`), and the SSS term is pure node arithmetic over
`normalView`/`positionViewDirection` — no backend-specific nodes — so it
*transpiles* to both. The one backend difference inside the term's inputs is the
front-facing builtin: WGSL `@builtin(front_facing)` vs GLSL `gl_FrontFacing`
(§4.1). There is no upstream statement that the experimental SSS material is
supported on the fallback; parity is an architectural inference, and the repo's
own habit (screenshot every material change under `&webgl` too) is the correct
verification. The prior note reports the repo prototype was screenshot-checked on
both backends (`realistic-soft-carnation-and-multi-bloom.md:678-680`) — treat that
as repo-reported, re-verify with §6.

### 2.5 A silent divergence to know about

`MeshSSSNodeMaterial.setupLightingModel` passes only
(clearcoat, sheen, iridescence, anisotropy, transmission, dispersion, useSSS) to
its lighting model (`MeshSSSNodeMaterial.js:154-158`), while the physical model
also takes retroreflection and diffuseRoughness
(`MeshPhysicalNodeMaterial.js:416-420`; `PhysicalLightingModel` constructor
`@r187:333`). Under SSS, `diffuseRoughness` (the EON rough-diffuse model, docs §1.1
table / `MeshPhysicalNodeMaterial.js:317-321,433-439`) and `retroreflectivity`
are silently ignored. Irrelevant today (both default 0), but do not expect to
tune them while SSS is on.

Ship-shape check on the repo's other settings: the repo sets
`renderer.shadowMap.type = PCFSoftShadowMap` (`thread-look.ts:93-94`), but the
common renderer warns "PCFSoftShadowMap has been removed. Using PCFShadowMap
instead" and downgrades it (`Renderer.js:1993-1999`). Shadows are therefore PCF,
not PCFSoft, on **both** backends — relevant when judging SSS-vs-shadow
interaction in §6 screenshots (shadow edges will be harder than the code intends).

---

## 3. Custom TSL translucency / backlight (fallback and refinements)

No official three.js example ships a leaf/petal translucency material (no
`leaf`/`petal`/`transluc` examples exist in the r187 tree); the sanctioned
patterns are the SSS material above, the transmission/backdrop machinery
(§1.3, rejected), and hand-built TSL emission terms as the repo already does.

### 3.1 What "wrap" translucency needs

A convincing petal term needs, per light: (i) light direction, (ii) surface
normal on the *visible* side, (iii) view direction, (iv) a thickness/colour
weight. The built-in SSS term (§2.2) is exactly this, computed inside the
lighting loop with correct shadow attenuation and per-light colours. A custom
TSL term in `emissiveNode` gets (ii)–(iv) but must hardcode (i) — which is the
repo's current second system.

### 3.2 The repo's through-glow emissive (keep in both primary and fallback)

`mesh.ts:184-191`:

```ts
const through = (dir, strength) =>
  smoothstep(0, 0.9, dot(normalWorld, uniform(dir)).negate()).mul(strength);
material.emissiveNode = base.mul(
  through(SUN, 0.07 * light.sun * throughScale)
    .add(through(BEHIND, 0.09 * light.behind * throughScale)));
// throughScale = scattering ? 0.35 : 1   (mesh.ts:188)
```

`SUN`/`BEHIND` are the same vectors the lamps are placed along (`mesh.ts:33-36,203-218`);
`normalWorld` is the flipped world normal (§4.1), so the term fires when the
*visible* side faces away from a lamp — light behind the sheet, shining through.
Properties (from the code): view-independent (a glow that followed the eye would
read as shine — repo comment `:184-185`); **not shadowed** (emissive is added
after lighting), which complements SSS's shadow-attenuated sun term (§2.2);
hardcoded to two directions, so it ignores any other light and the hemisphere.
At `scattering` (SSS on) it is cut to 0.35× to avoid rim blow-out (`mesh.ts:188`);
in the fallback (Physical only) it runs at 1×. This dual system is not redundant:
SSS = per-light, shadowed, view-dependent wrap; emissive = shadow-free,
view-independent floor. The §6 test measures each alone.

### 3.3 Backside colour: per-vertex today, per-fragment available

Today, front/back colour is selected **per-vertex**:
`facingColor(positionGeometry, attribute('normal','vec3'), col, colb)` computes
the world normal from the *unflipped* geometry normal, tests
`dot(n, cameraPosition - p) >= 0` per corner, and wraps the result in a
`varying()` (`sandbox/src/experiments/thread-look/gpu.ts:70-74`; consumed at
`mesh.ts:172,140-141` from baked `fronts`/`backs` attributes). Two consequences:
triangles straddling the silhouette interpolate front→back colour (a soft band
exactly at the outline), and the colour-side decision can disagree with the
lighting normal, which is flipped **per-fragment** (§4.1).

The official per-fragment primitives are `frontFacing` / `faceDirection`
(`1`/`-1`) and `negateOnBackSide`
(`src/nodes/display/FrontFacingNode.js@r187:72-113`). A refinement — select
between the already-interpolated `col`/`colb` attributes with `frontFacing` in
the fragment stage instead of selecting in the vertex stage — makes the colour
side agree with the normal flip by construction and sharpens the silhouette
transition to rasterizer precision. This is test variant C in §6, not part of the
primary change (changing it alone won't fix dark edge-on petals, §4.3).

### 3.4 Rim-weighted thickness (optional refinement)

The SSS term's spatial variation today comes only from `thicknessColorNode =
base` (colour) — `thicknessAttenuationNode` is a constant `float(0.35)`
(`mesh.ts:178`). A real petal is thinner at the rim, so a per-vertex `edge`
attribute (1 at rim/sides, 0 mid-blade, computable in the existing grid loop at
`mesh.ts:82-95`) feeding `thicknessAttenuationNode` (or multiplying into
`thicknessColorNode`) would concentrate glow at rims. This is a *proposal* (the
prior note suggested the same shape at
`realistic-soft-carnation-and-multi-bloom.md:302-306`), not an upstream pattern;
the official example's thickness *texture* (`webgpu_materials_sss.html:124`) is
the upstream form of spatially-varying thickness. Test as variant C2 in §6.

### 3.5 Environment map (optional, test separately)

Physical materials want an environment map (docs, §1). The node standard material
honours `Scene.environment` (`MeshStandardNodeMaterial.js@r187:106-118`);
`scene.environmentIntensity` defaults to 1 (`src/scenes/Scene.js@r187:95`).
A low-intensity PMREM `RoomEnvironment` (addon:
`examples/jsm/environments/RoomEnvironment.js@r187`) would give sheen/clearcoat
their missing indirect terms (§4.3). It changes the whole look (and fights the
baked-AO design), so: test at intensity 0.2–0.35 as its own variant (§6, D-env);
do not bundle it with the SSS decision.

### 3.6 Forking a custom lighting model (only if forced)

The SSS term's structure — subclass the physical lighting model, override
`direct()`, add to `reflectedLight.directDiffuse` before calling super
(`MeshSSSNodeMaterial.js:12-67`) — is the template if a future need (rim-distance
attenuation per light, `diffuseRoughness` under SSS) forces a custom model.
Cost: you own an experimental-API surface (`setupLightingModel` signature,
`builder.material` node reads at `:51-59`) across r187→future upgrades. Not
recommended now; the fallback (§5) covers the realistic failure (SSS breaks
upstream) without a fork.

---

## 4. DoubleSide thin-blade pitfalls

The petal is a single-sided surface drawn `DoubleSide` (`mesh.ts:163`), normals
from a finite-difference frame `∂s × ∂v` (`surface.ts:119-138`), one smoothing
pass along outer rows (`mesh.ts:98-124`). Four pitfalls follow.

### 4.1 Normal flipping is per-fragment; colour choice is per-vertex

`normalView` applies `negateOnBackSide` for `DoubleSide` materials
(`src/nodes/accessors/Normal.js@r187:99-119`): the normal is multiplied by
`faceDirection = frontFacing*2-1` (`FrontFacingNode.js:81,105-109`), where
front-facing comes from `@builtin(front_facing)` in WGSL
(`WGSLNodeBuilder.js@r187:1681-1685`) or `gl_FrontFacing` in the GLSL fallback
(`GLSLNodeBuilder.js@r187:1465-1469`). `normalWorld` (used by the through-glow)
is this same flipped normal transformed to world (`Normal.js:127`).
So lighting and SSS see a hard per-fragment flip, while the repo's front/back
colour is a per-vertex `varying` interpolation of a view test on the *unflipped*
normal (`gpu.ts:70-74`). Near silhouettes and on near-degenerate edge-on
triangles the two decisions can disagree for a pixel or two (colour from one
side, lit as the other). §3.3 is the fix; §6 variant C checks it.

### 4.2 Diffuse clamping makes edge-on = dark, by construction

Physical direct diffuse is `irradiance = clamp(dotNL) * lightColor` times BRDF
(`PhysicalLightingModel.js:650-651,697-703`). A blade seen edge-on has
`normal ⊥ view`; if it is also edge-on to the lamp (`normal ⊥ light`), direct
diffuse and specular are ~0 regardless of material. What remains: indirect
(hemisphere/env) diffuse, sheen's grazing lobe *if* a light is positioned to feed
it, and any SSS/emissive terms. Edge-on-and-front-lit petals are therefore
supposed to be dark (a zero-area sheet at grazing incidence) — the artefact is
that in a dense bloom they form dark outline/rods against lit neighbours,
compounded by baked AO in `base` (§4.4) and by the sheet having no rim geometry
to catch light (prior note §1.4; repo prototype verdict §TL;DR).

### 4.3 SSS and sheen at grazing: backlit helps, front-lit does not

SSS fires when `dot(V, -half)` is high — camera looking toward the light through
the surface (§2.2). Edge-on + backlit: half-vector is dominated by `-lightDir`
plus a small distortion term, so an edge-on petal between lamp and camera *does*
glow. Edge-on + front-lit: `dot(V,-half) ≤ 0` → `saturate` kills the term;
only `thicknessAmbient` (repo: 0.04 × attenuation 0.35 ≈ 0.014 × colour ×
lightColour) remains. Sheen is likewise a grazing *retroreflection*: it needs a
light roughly behind the camera side to return light to the eye
(`PhysicalLightingModel.js:653-663`). Clearcoat's fresnel composite rises at
grazing (`:941-953`) but multiplies a specular term that itself needs a light/env
source — and there is no env map today (§3.5). Net: **no knob fixes a front-lit
edge-on petal**; the fixes are indirect light (hemisphere intensity, optional
env), the shadow-free emissive floor (§3.2, which also reads ~0 at exactly
`dot(N,L)=0` — `smoothstep(0,0.9,0)=0`), normal smoothing (`mesh.ts:98-124`,
already present), or geometry (puff/rim — prior note §3 P0/P2, outside this
ticket's material scope). §6 measures the edge-on case explicitly so this is
known, not assumed away.

### 4.4 AO is multiplied into every term

`base` (the single colour node) already has baked voxel occlusion and tint
deepening folded in (`mesh.ts:127,140-141,43-47`). Colour, sheen tint, SSS
thickness colour, and through-glow emissive all derive from `base`
(`mesh.ts:172-191`), so occlusion darkens translucency too. That is mostly
desirable (crevice petals glow less), but it means raising SSS scale cannot lift
a buried dark petal: its thickness colour is already AO-crushed. Judge §6 on a
single petal *without* baked AO first, then confirm on the bloom.

---

## 5. Recommendation (exact settings)

**Primary — keep the current SSS configuration; change nothing until §6 re-verifies it.**
From `mesh.ts:162-191`, with the post-construction assignment requirement (§2.3):

```ts
const material = new MeshSSSNodeMaterial({
  side: DoubleSide, roughness: 0.62, metalness: 0,
  specularIntensity: 0.35, clearcoat: 0.12, clearcoatRoughness: 0.55,
  sheenRoughness: 0.55,
});
material.colorNode = base;                 // facingColor(col, colb)
material.sheenNode = base.mul(0.4);        // enables sheen (§1.1)
material.thicknessColorNode = base;        // MUST be after construction (§2.3)
material.thicknessAttenuationNode = float(0.35);
material.thicknessScaleNode = float(3);
material.thicknessPowerNode = float(2.5);
material.thicknessDistortionNode = float(0.15);
material.thicknessAmbientNode = float(0.04);
material.emissiveNode = base.mul(/* through-glow, SUN + BEHIND, ×0.35 */);
```

**Fallback — same base, no SSS, full through-glow.** This is the repo's existing
toggle, not new code: `proto=0` selects `MeshPhysicalNodeMaterial` and
`throughScale = 1` (`mesh.ts:171,188,226-234`; URL `proto=0`, panel "Prototype
look"). Adopt it if §6 shows SSS parity failure on `&webgl`, or after an r188+
upgrade breaks the experimental SSS surface. Do not fork a lighting model (§3.6)
unless a measured need appears.

**Explicitly not:** `transmission > 0` (§1.3); solid-thickness geometry as a
translucency substitute (TL;DR); SSS scalar nodes without a colour node (§2.3);
passing SSS nodes via the constructor object (§2.3); expecting `diffuseRoughness`
to work under SSS (§2.5).

Refinements in order, each its own A/B (§6): (1) per-fragment `frontFacing`
colour select (§3.3); (2) rim-weighted SSS attenuation (§3.4); (3) low-intensity
environment (§3.5).

---

## 6. One-petal A/B test (cheap, falsifiable)

**Why one petal:** the bloom confounds material with baked AO (§4.4), shadow-map
interactions (§2.2), and the merged-mesh sorting that transmission would break
(§1.3). A single bent sheet isolates the lighting terms. The existing `proto`
toggle already A/Bs SSS-vs-Physical at bloom scale (`mesh.ts:226-234`) — use it
for the final confirmation, the petal for the decision.

**Rig.** One petal-sized curved grid (reuse a low-res `petalSurface` grid or a
bent plane, DoubleSide, repo material code path with `base` = constant petal
colour, no baked AO), checkerboard plane behind it, grey backdrop otherwise.
Lights: repo SUN + BEHIND directionals (one shadow-casting) + hemisphere, at repo
intensities (`mesh.ts:199-220`). Three fixed camera setups per variant:
**(F)** front-lit (camera and sun same side, petal facing camera);
**(B)** backlit (sun opposite camera, petal between); **(E)** edge-on
(≈85° between petal plane and view axis, front-lit). Screenshot each at
`dpr=2` with `&aa`, on WebGPU and with `&webgl` (`main.ts:24,33-35` patterns).

| Variant | Change | Question it answers |
|---|---|---|
| A | Primary (§5) as-is | Baseline glow |
| B | Fallback: Physical only, through-glow ×1 | Does SSS beat the emissive-only look backlit? |
| C | A + per-fragment `frontFacing` colour select (§3.3); C2 = A + rim-weighted attenuation (§3.4) | Silhouette band / rim concentration |
| D | A + `transmission: 0.5, thickness: 0` | Diagnostic only: checkerboard must bleed through (predicted §1.3) |
| (opt) E-env | A + `RoomEnvironment` PMREM, `environmentIntensity` 0.25 | Sheen/clearcoat indirect (§3.5) |

**Measurements** (fixed ROIs per setup, same crop every shot):
1. *Backlit glow:* mean luminance in rim ROI (outer 10%) minus core ROI, B-setup,
   variant A vs B. Pass for primary: A > B by a visible margin (≥ ~5% luminance)
   with no checker bleed in the petal ROI in either.
2. *Checker bleed:* correlation of checker pattern inside petal ROI vs behind it.
   Pass: ~0 for A/B/C; D is *expected* to fail — if D does not bleed, §1.3's
   opaque-sample analysis is wrong and must be revisited.
3. *Edge-on floor:* mean luminance E-setup petal ROI vs pure-black reference.
   Pass: recognisably petal-coloured (hemisphere+sheen), not black; failure here
   is the known §4.3 limit — remedy is light/geometry, not material knobs.
4. *Backend parity:* per-ROI means WebGPU vs `&webgl` within ~10% per variant.
   Failure ⇒ adopt fallback (§5) or file the divergence before shipping SSS.
5. *Front-lit sanity:* F-setup A vs B near-identical (SSS should add ~nothing
   front-lit beyond ambient term); a large F difference means scale/ambient too hot.

Then re-shoot the full bloom (§5.1-style recipe in the prior note) with the winner
on both backends before changing the default.

---

## 7. Known failure modes (checklist for the implementer)

1. SSS nodes passed in constructor → clobbered by defaults (`MeshSSSNodeMaterial.js:88-135`).
2. Scalar SSS nodes set, colour node forgotten → term silently off (`:143-147`).
3. SSS + full-strength through-glow → rim blow-out; repo's guard is 0.35× (`mesh.ts:188-191`).
4. Sun SSS term shadow-killed in self-shadowed backlit petals (§2.2); mitigated by
   the no-shadow `behind` lamp + emissive floor — include a self-shadowed case in §6.
5. Front-lit edge-on petals stay dark under every variant (§4.2–4.3) — expected, not a regression.
6. Per-vertex colour vs per-fragment normal flip disagreement at silhouettes (§4.1) — variant C.
7. `PCFSoftShadowMap` silently downgraded to PCF (`Renderer.js:1993-1999` vs `thread-look.ts:94`) — shadow softness expectations are wrong on both backends.
8. No env map → sheen/clearcoat indirect terms are zero; adding env later will lift
   grazing angles and must be A/B'd alone (§3.5).
9. Transmission on the merged mesh ⇒ see-through bloom centre + double pass (§1.3).
10. `diffuseRoughness`/`retroreflectivity` ignored under SSS (§2.5).

## 8. Uncertainties / gaps

- **SSS on the WebGL2 fallback is inferred, not documented.** Architecture says it
  transpiles (§2.4); only §6's `&webgl` screenshots prove parity. The prior note's
  "screenshot-checked WebGPU + forced WebGL2" claim is repo-reported and was not
  re-run here (research-only branch, no node_modules installed).
- **Experimental API drift:** SSS-relevant internals (`setupLightingModel` arg
  list, material node names) can change without the docs page changing its
  "experimental" wording. The fallback toggle exists precisely for this.
- **No measured carnation petal thickness/optics** is claimed; the SSS numbers
  (scale 3 vs example 16) are artistic tunings from the repo prototype, to be
  re-justified by §6 rather than by botany.
- **Line numbers** are for tag `r187` raw files as fetched; three.js docs pages
  track `master`, so a doc line and the r187 source line can drift apart in
  future. URLs below pin the tag where it matters.

## Sources

Three.js r187 — docs (https://threejs.org):
`MeshPhysicalMaterial.html` (sheen/clearcoat/transmission/thickness/attenuation
semantics, defaults, per-pixel cost, env-map advice);
`MeshPhysicalNodeMaterial.html` (`sheenNode`, `useTransmission`, …);
`MeshSSSNodeMaterial.html` (experimental extension; `thickness*Node` properties);
`WebGPURenderer.html` (WebGPU→WebGL2 fallback, `forceWebGL`);
example `webgpu_materials_sss.html` (official SSS usage/values);
example `webgpu_materials_transmission.html` (glass-polish usage, for contrast).

Three.js r187 — source (`https://github.com/mrdoob/three.js/blob/r187/<path>`):
`src/materials/nodes/MeshSSSNodeMaterial.js:42-65,69-162`;
`src/materials/nodes/MeshPhysicalNodeMaterial.js:293-448,455-540`;
`src/materials/nodes/MeshStandardNodeMaterial.js:98-172`;
`src/materials/nodes/MeshLambertNodeMaterial.js:87-91`;
`src/materials/MeshPhysicalMaterial.js:97-111,244-335,337-344,424-598`;
`src/nodes/functions/PhysicalLightingModel.js:29-92,94-146,557-587,650-703,800-808,941-953`;
`src/nodes/display/FrontFacingNode.js:72-113`;
`src/nodes/accessors/Normal.js:95-127`; `src/nodes/accessors/Position.js:110-124`;
`src/nodes/display/ViewportTextureNode.js:12-17,159-202,241-256`;
`src/nodes/lighting/LightsNode.js:299-309`; `src/nodes/lighting/AnalyticLightNode.js:203-239`;
`src/renderers/common/Renderer.js:1993-1999,2233-2234,3483-3538,3610-3648`;
`src/renderers/common/RenderList.js:75-81,324-330`;
`src/renderers/webgpu/WebGPURenderer.js:53-73`;
`src/renderers/webgpu/nodes/WGSLNodeBuilder.js:1681-1685`;
`src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js:1465-1469`;
`src/renderers/WebGLRenderer.js:2015-2128` (classic path only, §1.3);
`src/Three.WebGPU.js:1-43`; `src/materials/nodes/NodeMaterials.js:15-16`;
`src/scenes/Scene.js:95`; `examples/jsm/tsl/display/SSSNode.js:12-45` (name clash, §2.1);
`examples/jsm/environments/RoomEnvironment.js` (exists at r187).

Repo (this branch): `sandbox/package.json:17`;
`sandbox/src/main.ts:24,29-36`;
`sandbox/src/experiments/thread-look.ts:93-110`;
`sandbox/src/experiments/thread-look/looks/mesh.ts:33-36,43-47,98-124,127-195,199-234,244-253`;
`sandbox/src/experiments/thread-look/gpu.ts:70-74`;
`sandbox/src/experiments/thread-look/surface.ts:119-138`;
hypothesis checked: `docs/research/realistic-soft-carnation-and-multi-bloom.md:302-366,678-686`.
