# Ultra-realistic carnation petals in three.js WebGPU — round 2

Branch `prototype/odd-red-bouquet`, repo `/home/sarthak/git/flower`. Round 2: what is
**new or more precise** since the round-1 research (`docs/research/realistic-soft-carnation-and-multi-bloom.md`),
which established: SSS primary + physical/emissive fallback, transmission rejected,
Neutral tone mapping kept, ~2.6M-tri ceiling. Those conclusions are **kept** (§9 reaffirms
with one sharpening). Everything below is for the Solid mesh look only.

Primary sources: installed three.js **r187** source in `sandbox/node_modules/three/` (package
pins `three ^0.187.0`, `sandbox/package.json:17`), official three.js docs/examples, the
Khronos ToneMapping repo, JCGT/arXiv papers, and botany papers. URLs inline for every
load-bearing claim; local r187 source is cited as `three@r187:<path>:<lines>`.

## 0. Codebase state verified (the starting point for every lever)

| Fact | Evidence |
|---|---|
| One material for the **whole** bouquet mesh (petals + calyx + stem, not split) | `looks/mesh.ts:171-191` |
| `MeshSSSNodeMaterial` (proto=1) else `MeshPhysicalNodeMaterial`; params `roughness .62, specularIntensity .35, clearcoat .12/.55, sheenRoughness .55` constants | `mesh.ts:162-171` |
| `sheenNode = base*0.4`, `thicknessColorNode = base` (front/back-aware colour), SSS consts `attenuation .35, scale 3, power 2.5, distortion .15, ambient .04` | `mesh.ts:174-183` |
| Hand-made through-glow emissive, cut to 0.35× when SSS on | `mesh.ts:186-191` |
| Geometry attributes: `position, normal, col, colb` only — **no `uv`, no `tangent`** | `mesh.ts:146-151` |
| `frame()` already computes unit tangents `ts,tv` per vertex; mesh builder discards them | `surface.ts:119-138`, `mesh.ts:85` |
| Lights: sun directional (2048² PCFSoft, radius 5, bias −0.0004, normalBias .015) + behind directional + warm hemisphere. **No environment map** | `mesh.ts:199-220` |
| Vertex colours are exact sRGB→linear converted on CPU before upload (`toLinear`, table error <1e-6) | `mesh.ts:43-47`, `math.ts:33-46` |
| `NeutralToneMapping` for lit look, `NoToneMapping` otherwise; output sRGB is renderer default; `toneMappingExposure` never set (default 1) | `thread-look.ts:110`, `main.ts` (absent), `three@r187:src/renderers/common/Renderer.js:259,275` |
| Batched AO baked into vertex colour: voxel grid 112³ over whole bbox, 22 ray dirs × 11 steps, every other vertex averaged; shade/floor/contrast + bounce tint applied on CPU | `occlusion.ts:14,16-32,118-132`, `mesh.ts:43-64,140-141` |
| Render loop is plain `renderer.render(scene,camera)` in the shared harness; no post-processing anywhere | `main.ts:86` |
| Perf headroom at dpr=1 is large for mesh (bench Dec 2026: mesh ≈769 fps @×1 in `sandbox/bench-results/thread-look_dpr1.txt`); dpr=2 mesh ≈263 fps. Per-pixel additions are affordable; per-triangle additions are the budget | bench files above |
| Variants today: orange `sun3.2 sky3.3 behind2.2 contrast1.32 floor0.5 bounce0.95`; odd-red `sun2.2 sky3.6 behind1.8 contrast1 floor0.45` | `variants/orange.ts`, `variants/odd-red.ts` |

## TL;DR — top findings

1. **New in r187 and directly relevant: EON rough diffuse (`diffuseRoughness`) and
   `retroreflectivity`** on `MeshPhysicalMaterial` — but **both are silently inert on
   stock `MeshSSSNodeMaterial` in r187** (upstream bug, fixed in dev by PR #35434,
   2026-11-10, not in any release yet). Getting them needs a ~20-line local lighting-model
   subclass, the plain-Physical path, or a three bump. (§1)
2. **Biggest cheap realism lever available: per-vertex material variation.** The builder
   already loops every vertex with `(s,v)`; one extra `vec4` attribute can drive
   roughness, sheen amount, SSS translucency strength, and clearcoat per-vertex —
   rim thin/moist vs claw thick/veined vs green waxy. Constants today are the
   "airbrushed" tell. (§2, experiment E1)
3. **Environment lighting is the missing half of Physical.** Docs: "always specify an
   environment map when using this material"
   (https://threejs.org/docs/pages/MeshPhysicalMaterial.html). PMREM `RoomEnvironment`
   at per-material `envMapIntensity` 0.1–0.35 (not scene-default 1) is a one-time cost
   and makes sheen/clearcoat read in indoor light. (§5, E3)
4. **Geometry has no `uv`/`tangent` — that blocks anisotropy and sane normal perturbation.**
   Both are nearly free to add (`frame()` tangents are discarded today), but botany says
   carnation has **no striations**, so anisotropy is an A/B experiment, not a default;
   and true papillate cells (20–50 µm ≈ 0.0005–0.00125 units here) are sub-pixel —
   meso-scale dimpling is the honest version. (§3, E4)
5. **Screen-space AO (SSAO node) is viable on WebGPU without temporal denoise**, via the
   official `RenderPipeline`/`pass()` route — but it requires changing the shared
   `renderer.render` loop in `main.ts`, and it double-counts with the baked voxel AO
   unless baked contrast is backed off. Ranked below material levers. (§6, E5)

---

## 1. What changed in three.js r16x–r187 and dev since round 1

### 1.1 EON rough diffuse — `diffuseRoughness` (new in r187)

- `MeshPhysicalMaterial.diffuseRoughness`: "Roughness of the diffuse layer, from `0.0` to
  `1.0`. A value of `0.0` uses Lambertian diffuse reflection. Values above `0.0` use the
  EON energy-preserving rough diffuse model. Default `0`", plus `diffuseRoughnessMap`
  (red channel × value) and node `diffuseRoughnessNode`:
  https://threejs.org/docs/pages/MeshPhysicalMaterial.html and
  https://threejs.org/docs/pages/MeshPhysicalNodeMaterial.html
- Model: Portsmouth, Kutz & Hill, "EON: A practical energy-preserving rough diffuse BRDF",
  JCGT 14(1) 2025 https://jcgt.org/published/0014/01/06/ (arXiv https://arxiv.org/abs/2410.18026).
  Energy-preserving successor to Oren–Nayar: flatter terminator, enhanced backscattering
  when light and view share azimuth, grazing darkening compensated by a multi-scatter term
  tinted by albedo (`three@r187:src/nodes/functions/BSDF/BRDF_EON.js:24-49`, used at
  `PhysicalLightingModel.js:697-699`; indirect albedo shared in r187 TSL optimisation,
  release notes https://github.com/mrdoob/three.js/releases/tag/r187).
- Shipped in r187 PR #34379 ("Add EON rough diffuse BRDF to MeshPhysicalMaterial",
  https://github.com/mrdoob/three.js/pull/34379), both WebGL and WebGPU paths.
- Why petals: a petal is not Lambertian — dome/papillate epidermis over scattering
  mesophyll is exactly the "rough diffuse with backscatter" regime EON was built for
  (docs describe it as producing "the flatter appearance and enhanced backscattering of
  rough diffuse surfaces such as clay, concrete, and unpolished materials",
  https://threejs.org/docs/pages/MeshPhysicalMaterial.html).
  **Try `diffuseRoughness` 0.3 / 0.5 / 0.7** (0 = today's Lambert). No source quantifies
  an optimal value for petals; these are A/B start points, and the value must be swept
  against `contrast`/`floor` because EON changes crevice brightness.

### 1.2 Retroreflectivity — `retroreflectivity` (new, present in r187)

- "The strength of retroreflection, from `0.0` to `1.0`. A value of `1.0` evaluates the
  material's microfacet reflection with the view direction reflected about the surface
  normal, redirecting the specular lobe back toward the light source. Default `0`":
  https://threejs.org/docs/pages/MeshPhysicalMaterial.html
- Implementation mixes the normal specular BRDF with a retro-reflected variant by
  `retroreflectivity.clamp()` (`PhysicalLightingModel.js:682-694`), based on the JCGT
  minimal retroreflective microfacet model cited in source
  (https://jcgt.org/published/0015/01/04/).
- Petal relevance: a modest value (trial **0.1–0.3**) brightens front-lit petals when
  camera and lamp are roughly aligned (the "opposition" glow of a bloom face), and
  strengthens backlit rim response. Risk: face-on blow-out at high values; it redirects
  the *specular* lobe, so with `specularIntensity .35` + `roughness .62` the effect is a
  broad sheen-like lift, not a highlight spike.

### 1.3 ⚠ The r187 SSS forwarding bug — both levers above are inert on stock SSS

Verified in installed r187 source:

- `MeshPhysicalNodeMaterial.setupLightingModel()` passes 8 flags including
  `useRetroreflection, useDiffuseRoughness`
  (`three@r187:src/materials/nodes/MeshPhysicalNodeMaterial.js:418`).
- `MeshSSSNodeMaterial.setupLightingModel()` overrides it and passes only 7 args;
  its `SSSLightingModel` constructor accepts `(clearcoat, sheen, iridescence, anisotropy,
  transmission, dispersion, sss)` and calls `super(...)` with 6 — so the last two Physical
  flags default to `false`
  (`three@r187:src/materials/nodes/MeshSSSNodeMaterial.js:25-27,154-157`).
  Setting `material.diffuseRoughness = 0.5` on an SSS material stores the value but the
  lighting model never enables EON (`BRDF_Lambert` is chosen,
  `PhysicalLightingModel.js:697-699`). **A screenshot A/B that looks unchanged is this bug,
  not a null result.**
- Fixed upstream in dev: PR #35434 "MeshSSSNodeMaterial: Honor `retroreflectivity` and
  `diffuseRoughness`" (2026-11-10), shown in current
  `src/materials/nodes/MeshSSSNodeMaterial.js` on dev
  (https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/nodes/MeshSSSNodeMaterial.js).
  Latest release tag is still r187, so the fix is **not** in `^0.187.0`.

Three ways to use EON/retro with SSS, in order of preference for this repo:

1. **Local subclass (stopgap, ~20 lines).** `PhysicalLightingModel` is exported from
   `three/webgpu` (r187 build export list). Copy the SSS term
   (`MeshSSSNodeMaterial.js:47-63`: per-light
   `pow(max(dot(V,−H′),0),power)·scale` wrap tinted by `thicknessColorNode`, added to
   `directDiffuse`) into a model that forwards all 8 Physical flags:

   ```ts
   // sketch — any-cast for TS, code base already does this (gpu.ts N type)
   class PetalLightingModel extends PhysicalLightingModel {
     constructor(m: any) {
       super(m.useClearcoat, m.useSheen, m.useIridescence, m.useAnisotropy,
             m.useTransmission, m.useDispersion, m.useRetroreflection, m.useDiffuseRoughness);
     }
     direct(input: any, builder: any) {
       if (builder.material.thicknessColorNode) { /* SSS term, copy from r187 source */ }
       super.direct(input, builder);
     }
   }
   class PetalSSSNodeMaterial extends MeshSSSNodeMaterial {
     setupLightingModel() { return new PetalLightingModel(this) as any; }
   }
   ```
   Risk: internal API. Mitigate by pinning three (already pinned) and re-testing on any
   bump; delete the subclass when r188+ (with #35434) lands.
2. **Plain Physical path first (zero new code paths).** The look already toggles
   `proto=0` → `MeshPhysicalNodeMaterial`. Set `diffuseRoughness`/`retroreflectivity`
   there and raise the existing emissive through-glow (`throughScale` is already 1 on
   that path, `mesh.ts:188`) to compensate for the lost SSS term. Half-day A/B; if EON
   wins visually, only then invest in the subclass.
3. **Bump three past r187 when the fix releases** — a bigger change (r188 notes will
   include PMREM/GTAO churn below); do not bump solely for this.

### 1.4 Other r187 changes that touch this material

- **PMREM rebuilt**: "Replace the CubeUV atlas with cube render targets" (#34585) and
  "Restore minimal roughness, improve roughness ramp" (#34645) —
  https://github.com/mrdoob/three.js/releases/tag/r187. Environment maps from
  `PMREMGenerator.fromScene` are now cube-target based; relevant only improves E3 quality.
- **GTAO node (r186/r187)**: new quadratic ray-stepping distance model; `distanceExponent`
  and `distanceFallOff` deprecated since r186
  (https://threejs.org/docs/pages/GTAONode.html). GTAO needs a normal/depth pre-pass and
  temporal denoise for best quality; SSAO node is the self-denoised alternative (§6).
- **`bumpMap()` can now take a `normalNode` parameter** (#35101, r187 release notes) and
  `material.normalNode = bumpMap(texture)` is the documented pattern
  (`three@r187:src/nodes/display/BumpMapNode.js:44-50` header). The bump implementation
  uses screen-space derivatives (Mikkelsen perturbNormalArb), so it does not need
  precomputed tangents — but a *procedural* height node must be a pure function of `uv()`,
  which brings back the missing-`uv` issue (§3).
- **Physical lighting fixes in r187**: "Fix specular intensity in direct lighting"
  (#34764) and TSL sharing of EON directional albedo (#34660) — release notes above.
  Means old screenshots are not perfectly comparable after a bump; re-baseline.

### 1.5 SSS term itself — unchanged mechanism, sharper guidance

- Still Barré-Brisebois approximate translucency, per direct light, no extra pass:
  `scatteringIllu = (pow(saturate(dot(V,−H′)),power)·scale + ambient) · thicknessColor`,
  added as `attenuation · lightColor · scatteringIllu` to `directDiffuse`
  (`three@r187:src/materials/nodes/MeshSSSNodeMaterial.js:47-63`; docs
  https://threejs.org/docs/pages/MeshSSSNodeMaterial.html). Enabled iff
  `thicknessColorNode !== null` (line 145) — and the constructor nulls it after
  `super(parameters)`, so it **must be set after construction** (current code does,
  `mesh.ts:176-182` — keep that comment).
- Defaults: distortion 0.1, ambient 0.0, attenuation 0.1, power 2.0, scale 10.0
  (lines 105-133). Official example (`webgpu_materials_sss`,
  https://threejs.org/examples/webgpu_materials_sss.html) uses a **thickness texture**
  × `vec3(0.5,0.3,0.0)` as `thicknessColorNode`, distortion 0.1, ambient 0.4,
  attenuation 0.8, power 2.0, scale 16, on roughness 0.3 skin-like material; GUI ranges
  distortion 0.01–1, ambient 0.01–5, attenuation 0.01–5, power 0.01–16, scale 0.01–50.
- Flower translation: the example's thickness *texture* is the analogue of a per-vertex
  thickness field — which this codebase can generate exactly (builder knows `(s,v,kind)`
  per vertex) with **no texture seams and no uv needed**. Current constants
  (atten .35, scale 3, power 2.5, ambient .04) are conservative vs the example because
  `thicknessColorNode = base` is already saturated petal colour (the example tints a
  pale texture down). Per-vertex modulation (§2) is the precise upgrade, not raising
  globals toward 16.
- Note the **naming collision**: SSS `thickness*Node` props are unrelated to Physical's
  transmission-volume `thickness`/`attenuationColor`/`attenuationDistance` props
  (docs ranges in §9). Leave the transmission ones at defaults (0 / white / ∞).

---

## 2. Material levers, quantified (current → try)

All ranges are the documented `[0,1]` unless stated (MeshPhysicalMaterial docs URL above).
"Node" = assignable from `three/tsl` today (`MeshPhysicalNodeMaterial` node props verified
in `three@r187:src/materials/nodes/MeshPhysicalNodeMaterial.js` and `@types/three` r187
`.d.ts`: `diffuseRoughnessNode`, `retroreflectivityNode`, `anisotropyNode`, `sheenNode`,
`specularIntensityNode`, `clearcoatNode`, `clearcoatRoughnessNode`, `sheenRoughnessNode`).

| Lever | Now | Try (A/B sweep) | Mechanism / source |
|---|---|---|---|
| `diffuseRoughness` (EON) | 0 (Lambert) | **0.3 / 0.5 / 0.7** | Flatter terminator + backscatter; §1.1. Inert on stock SSS r187 — §1.3 |
| `retroreflectivity` | 0 | **0 / 0.15 / 0.3** | Specular lobe redirected toward light; §1.2 |
| `roughnessNode` ← attribute | const 0.62 | **0.52 rim → 0.70 claw/vein** | Moist rim slightly glossier, veined/claw rougher. `roughnessNode` exists (`MeshStandardNodeMaterial`); per-vertex via `attribute()` like `col` today (`gpu.ts:25`) |
| `sheenNode` tint | `base*0.4` | `mix(base, white, 0.3) * sheenAmt`, amt **0.25 mid-blade → 0.55 rim** | Sheen is the grazing retroreflection layer; conical cells "scatter reflected light from the mesophyll more evenly… brighter sheen or velvety texture" (Whitney et al. 2011, §3) — scattered mesophyll light is *paler* than epidermal pigment, hence desaturating the tint toward white. Sheen intensity 0–1, `sheenRoughness` 0–1 (docs) |
| `sheenRoughness` | const 0.55 | 0.45–0.65 per-vertex or const sweep | Higher = broader velvet. Keep const first |
| `clearcoat` / `clearcoatRoughness` | const 0.12 / 0.55 | node: **0.08 claw → 0.16 rim**, roughness const | Waxy cuticle moisture film, deliberately far from wet/plastic. `clearcoatNode` exists (PhysNode:57) |
| `specularIntensity` + `ior` | 0.35, ior 1.5 (F0=0.040) | ior **1.4** (F0=0.0278) + specInt **0.45**, or keep pair | ior range 1.0–2.333 (docs); F0=((ior−1)/(ior+1))². Water/cuticle-like 1.33–1.4 lowers normal-incidence reflection while `specularIntensity` (0–1, docs) rebalances grazing. Micro-lever; sweep only with E1 |
| SSS `thicknessAttenuationNode` ← attribute | const 0.35 | **mix(0.12, 0.55, thin(s))** | thin(s)=`smoothstep(0.55,1,s)` for petals, 0 for green. Rim tissue is thinnest/palest (round-1 §2.3) |
| SSS `thicknessScaleNode` ← attribute | const 3 | **mix(1.5, 5, thin)** | Scale multiplies the pow lobe (example max sane ~16 on skin; petals stay ≤5–6) |
| SSS `thicknessPowerNode` | const 2.5 | const; sweep 2.0–3.5 only if rims halo | Higher power = tighter glow around exact backlight alignment |
| SSS `thicknessAmbientNode` | const 0.04 | **0.02–0.08** | Flat per-light ambient term; example skin uses 0.4 — petals must stay far below or crevices wash flat |
| SSS `thicknessDistortionNode` | const 0.15 | const; sweep 0.05–0.3 | Bends the half-vector; shifts glow off exact anti-alignment |
| `anisotropy` (+`anisotropyNode` vec2) | 0 | **0 / 0.25 / 0.4 along s**, only after uv/tangent (§3) | Strength 0–1 (docs). Botany caution §3 — experiment, not default |
| `iridescence`, `dispersion` | 0 | **stay 0** | §9 |

**Central implementable proposal (E1): one `aux` vec4 vertex attribute** filled in the
existing colour loop (`mesh.ts:136-143`, which already knows `s`, `v`, surface, and both
face colours):

```
aux.x = roughness      // 0.52 rim .. 0.70 claw/vein; green 0.48
aux.y = thin           // petal: smoothstep(0.55,1,s); green 0
aux.z = sheenAmt       // petal: 0.25 + 0.3*thin;     green 0.10
aux.w = clearcoatAmt   // petal: 0.08 + 0.08*thin;   green 0.22 (waxy calyx)
```
Then `roughnessNode = attribute('aux','vec4').x`, `thicknessAttenuationNode =
mix(0.12,0.55,attribute('aux','vec4').y)`, etc. Cost: +16 B/vertex (≈8 MB at 480k
verts/bloom) and a few ALU ops — negligible against the 2.6M-tri budget; zero extra draw
calls. Vein-correlated roughness can be derived in the same loop from pattern colour
luminance (veins are darker in `patterns/index.ts`) without touching the `Surface`
interface; a cleaner long-term hook is an optional `Surface.material?(s,v)` but the
attribute route needs no interface change.

---

## 3. Normals, tangents, microstructure — what botany actually supports

**Blocking gap:** geometry has no `uv` and no `tangent` (`mesh.ts:146-151`). Three's
anisotropy and tangent-space normal code build a TBN frame from the `tangent` attribute
if present, else from a **derivative frame that requires `uv`**
(`three@r187:src/nodes/accessors/Tangent.js:30-46`, `TangentUtils.js:9-33` — cotangent
frame from `uv.dFdx()/dFdy()`; with no uv attribute the frame degenerates).
Fix is nearly free: in the builder loop, emit `uv = (s, (v+1)/2)` and
`tangent = vec4(ts, 1)` — `ts` is already computed by `frame()` and thrown away
(`mesh.ts:85`). Memory +24 B/vertex. This also unblocks `bumpMap(...)` with a procedural
height node and any future texture/UV work. Seam note: closed tubes (calyx/stem) have
duplicated `v=−1/+1` verts; uv 0/1 seam is fine for attribute-driven terms and only
matters if a *texture* is later sampled.

**Papillate/conical cells — the honest scale argument.** Conical (papillate) epidermal
cells are the typical petal cell: found on 75–80% of angiosperm petals, mostly adaxial,
they lens light into the pigment layer (colour intensity/saturation) and scatter
mesophyll-reflected light evenly ("brighter sheen or velvety texture", sparkling
appearance) — Whitney et al. 2011, *Annals of Botany* 108:609–616,
https://doi.org/10.1093/aob/mcr065 (review PDF:
https://chittkalab.sbcs.qmul.ac.uk/2011/Whitney%20et%20al%202011%20Ann%20Bot.pdf);
Cavallini-Speisser et al. 2021, *Frontiers in Plant Science*,
https://pmc.ncbi.nlm.nih.gov/articles/PMC8579033.
For carnation specifically, round-1 primary sources found dome-shaped epidermal cells on
both faces with **no striations** (Narumi-Kawasaki et al. 2016;
Morimoto et al. 2021, cited in round-1 doc §1.5/§6). Scale in this codebase: 1 unit ≈
4 cm (`settings.ts:4`), so a 20–50 µm epidermal cell is **0.0005–0.00125 units** — well
under one pixel on a 1100px screenshot of a 2-unit bloom. True-scale cell normals would
alias into shimmer, not structure. The *aggregate* optical effect of conical cells —
broadened specular, velvety sheen, saturated colour — is already what
`roughness .62 / specularIntensity .35 / sheen` approximate.

Therefore:
- **Do** (optional, E4): meso-scale normal dimpling — procedural value-noise gradient in
  `uv` at ~16–24 cells per petal (≈0.04–0.08 units ≈ 1.6–3.2 mm turgor unevenness),
  amplitude ≤0.1, via `material.normalNode` perturbation in the derivative/TBN frame.
  Label it dimpling, not cells. Screenshot both backends; watch rim facets.
- **Don't** chase true-scale cells, and **don't** default anisotropy along veins:
  striations (the physical cause of aligned anisotropy) are absent in carnation per
  above; anisotropy 0.25–0.4 is an A/B experiment expected to read as silk fibre —
  which fights the thread look's opposite goal in other Looks but may flatter Solid mesh.
  If kept, gate it behind the proto-style toggle.
- Rim normal smoothing already exists (1 pass, s>0.7, `mesh.ts:101-124`); extending it
  is a geometry pass, already covered by round-1 P1 — not repeated here.

---

## 4. Colour management & tone mapping — verified correct, one micro-lever

- Pipeline is correct today and should not be "fixed": pattern colours are sRGB 0–1,
  converted with the exact sRGB EOTF on CPU (`math.ts:33-46`) into linear vertex colours
  consumed raw by `colorNode`; output is sRGB by renderer default
  (`Renderer.js:259` in r187). Light colours built from numeric `Color(r,g,b)` are in
  working (linear) space by construction in three's ColorManagement system
  (https://threejs.org/docs/pages/ColorManagement.html); hex variant backgrounds go
  through `Color.set` and are converted sRGB→working — consistent.
- **Neutral kept** (round-1 decision, reaffirmed): Khronos PBR Neutral
  (https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/README.md) is
  designed to preserve base colour below the highlight shoulder (compression starts at
  `0.8 − 0.04 = 0.76` for F0 of IOR-1.5 materials; desaturation rate 0.15 in the
  highlight region — `pbrNeutral.glsl` in the same repo). ACES/AgX would hue-shift the
  saturated coral/orange albedos that are this variant's whole point
  (https://khronos.org/news/press/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-products).
- Micro-lever only: `renderer.toneMappingExposure` (default 1.0, unset today) sweep
  0.9–1.15 **with light intensities rebalanced inversely** — exposure alone just moves
  where Neutral's 0.76 shoulder bites. Not a standalone experiment.

---

## 5. Light rig & environment — translucency is a lighting property here

- The SSS term is evaluated **per direct light** (`direct()`), so the two directionals
  drive it; hemisphere/indirect do not get the wrap term. The behind-lamp
  (`BEHIND`, intensity `light.behind` 1.8–2.2) is therefore the translucency lamp:
  raising it specifically glows rims/outer petals seen against it, while the front sun
  mostly lifts the facing side. Cheap rig experiment (E2-light): `behind ×1.5`,
  `sky ×0.85` at constant exposure — A/B on odd-red (dark bg, backlight visible) and
  orange. Note the emissive fake duplicates the same two direction constants
  (`mesh.ts:186-191` vs lamps at 203-217) — change both or they diverge.
- **Environment map (E3):** Physical docs advise an env map for best results (URL §1.1).
  Recipe: `new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture`
  (docs example in `three@r187:examples/jsm/environments/RoomEnvironment.js:1-40`;
  import `three/addons/environments/RoomEnvironment.js` — addons path already used for
  OrbitControls, `thread-look.ts:76`). Two application routes:
  - **Per-material (preferred here):** `material.envMap = tex; material.envMapIntensity =
    0.15` (sweep 0.1 / 0.2 / 0.35). `envMapIntensity` default 1.0
    (`MeshStandardMaterial.js:348` r187); `scene.environmentIntensity` default 1
    (`Scene.js:95` r187). RoomEnvironment's luminaires are far brighter than this scene's
    lights (physical falloff point light intensity 900 in its source), so intensity 1
    would wash the matte petals out — compensate hemisphere down 20–30% in the A/B.
    Per-material assignment also cannot leak into the dots/stitches looks
    (`MeshBasicNodeMaterial`, `looks/dots.ts:30`), unlike `scene.environment` which is
    global. Regenerate once, cache the texture at module level, dispose on rebuild only
    if the rig changes (it won't per-variant).
  - **Custom warm env (better still, slightly more code):** PMREM from a tiny purpose
    scene — warm gradient room + one bright "window" quad upper-left matching `SUN` —
    instead of RoomEnvironment's neutral office boxes. This gives sheen/clearcoat a
    soft window highlight consistent with the photo backgrounds. Same PMREM API.
- RectAreaLight is the alternative soft-window source (node support exists in r187,
  `RectAreaLightNode`), but it only helps direct specular and costs a LTC evaluation per
  light; PMREM covers direct+indirect sheen/clearcoat. Skip unless E3 shows a missing
  window streak.

---

## 6. Post-processing on WebGPU — what works, what it costs here

The harness renders direct (`main.ts:86`). Official WebGPU route (r183+):
`new RenderPipeline(renderer)` (formerly PostProcessing), `pass(scene,camera)` scene
pass, `renderPipeline.outputNode = …`, `renderPipeline.render()` per frame
(https://threejs.org/docs/pages/GTAONode.html code example;
r187 example https://threejs.org/examples/webgpu_postprocessing_ao.html).

- **SSAO node** (`three/addons/tsl/display/SSAONode.js`, r187): Vogel-disk depth taps +
  built-in depth-aware blur denoise — **no temporal accumulation, no extra scene
  pre-pass**: normals/depth come from MRT on the single scene pass
  (`scenePass.setMRT(mrt({output, normal: normalView}))`), then
  `outputNode = scenePassColor.mul(aoPass.r)`. Official example switches
  `scenePass.options.samples = 4` (MSAA) for SSAO vs 0+TRAA for GTAO, SSAO
  `resolutionScale` default 1 (0.5 usable), GTAO example params samples 16, radius 0.4,
  scale 0.8, thickness 1 at that scene's scale — for this bloom (radius ≈1 unit,
  camera ≈12) trial SSAO **radius 0.08–0.2, resolutionScale 0.5**, intensity moderate.
- **GTAO node**: horizon ray-marching from a dedicated pre-pass (second full scene
  render of ~2.6M DoubleSide tris) + needs temporal filtering (TRAA) or manual denoise
  for stills-grade quality (docs above). With sway animation, temporal filtering ghosts.
  **Verdict: SSAO if any; GTAO only for offline stills if SSAO proves too weak at rim
  folds.** Both must be screenshot-checked on the WebGL2 fallback (`&webgl`) — MRT
  availability differs by backend.
- **Double-count warning:** baked voxel AO already darkens crevices in vertex colour
  (`floor`/`contrast`/`bounce`). Screen AO multiplies again via the material AO context
  (`builtinAOContext`, GTAONode docs). Any AO-post A/B must simultaneously soften baked
  terms (e.g. `contrast ×0.7`, `floor +0.1`) or the comparison is against a straw man.
- **Depth of field** (`examples/jsm/tsl/display/DepthOfFieldNode.js` in r187): macro-photo
  shallow DOF is tempting for stills but blurs the rim teeth that are the hero detail and
  costs full-screen passes every frame. Stills-only experiment at most (E8, low rank).
- **Bloom**: rejected (§9) — SSS + emissive already provide controlled glow; bloom halos
  read as backlight bleed at screenshot scale and cost half/full-res blur chains.

Harness cost of *any* post route: `main.ts` loop change touches every experiment and the
bench (`bench.ts` steps call the same `show()` path). Gate it: only the mesh look gets a
pipeline; other looks keep direct `renderer.render`. That branching belongs in
`thread-look.ts`/`main.ts` behind the active look's `lit` flag.

---

## 7. Baked AO & material split — small, safe wins

- **Voxel AO resolution:** `CELLS=112` spans the whole bouquet bbox (`occlusion.ts:14,49`);
  with `blooms=4` (odd-red default) cells grow to ~2 mm and rim-fold contact detail is
  lost — exactly what SSAO would then be paid to recover. Cheaper first step (E7):
  `CELLS` 144–160 when `blooms>1`, ray dirs 22→34. Cost is one-time CPU build time
  (HUD prints build ms, `thread-look.ts:161`), zero frame cost. This may make E5
  unnecessary.
- **Split petal vs green materials (E6):** today calyx/stem/cone get petal SSS glow and
  `sheenNode = base*0.4` (green sheen at petal strength, `mesh.ts:171-182`). Surfaces
  already carry the discriminator: petals `fuzz:1` (`petal.ts:191`), calyx/stem/cone
  `fuzz:0` (`calyx.ts:63,96,159,188`, `cone.ts:78`), aster fillers 0.2–0.35
  (`aster.ts:97,137`). Two meshes/materials from the same builder: green =
  roughness 0.48, clearcoat 0.25/0.5 (waxy bloom), sheen 0.1 tinted green, no SSS
  (`thicknessColorNode` null), emissive through-glow 0. Gain is subtle but real on the
  odd-red variant where dark surround makes green parts read against the cone.

---

## 8. Ranked experiment shortlist

All A/Bs: screenshot at `&clean&still&aa&dpr=2` on **WebGPU and once with `&webgl`**,
variants odd-red + orange, top and ¾ views; keep the loser code out (round-1 rule).
Perf check: `?gputime` HUD (`main.ts:25,88-92`) or `pnpm bench` mesh row.

| # | Experiment | Expected visual gain | Risk | Perf cost |
|---|---|---|---|---|
| **E1** | Per-vertex `aux` vec4 → roughness / sheenAmt+desat tint / SSS attenuation+scale / clearcoat (§2) | **High** — kills uniform "airbrushed" material; rim-vs-claw translucency gradient is the strongest remaining petal cue | Low — clamped interpolations of existing terms; formula-only change in builder | Negligible (+16 B/vtx, few ALU). No new passes |
| **E2** | EON `diffuseRoughness` 0.3/0.5/0.7 × `retroreflectivity` 0/0.15/0.3 — first on plain Physical (`proto=0`, raise emissive), then subclass SSS if it wins (§1.3) | **High** if it lands — fleshy rough-diffuse terminator + face glow Lambert cannot produce; the only new BRDF available | **Medium** — silent-no-op trap on stock SSS r187; subclass is internal API (stopgap until #35434 releases) | Per-pixel ALU ↑ per light (est. +10–25% fragment on mesh look; dpr2 headroom ≈263 fps → still ≫60). One-time screenshot verification mandatory |
| **E3** | PMREM environment, per-material `envMapIntensity` 0.1/0.2/0.35, hemisphere −25% compensation; custom warm-window env as stretch (§5) | **Medium-high** — sheen/clearcoat finally have something soft-indoor to reflect; chalkiness drops | Low-medium — washout if intensity too high; must not use `scene.environment` (leaks to dots/stitches) | One-time PMREM (cube RTs, r187); per-pixel env taps already structured in Physical indirect |
| **E4** | Add `uv`+`tangent` attributes; meso-scale normal dimpling (≤0.1, ~20 cells/petal); anisotropy 0.25 A/B only behind toggle (§3) | Medium — turgor unevenness at glancing light; anisotropy expected neutral-to-negative on carnation | Medium — tangent handedness/back-face and dual-backend checks; repetition if pattern tiles per-petal | +24 B/vtx; derivative frame avoided with tangent attr; normal perturb is few ALU |
| **E5** | SSAO node post (radius 0.08–0.2, resScale 0.5) + baked contrast backed off; pipeline gated to mesh look (§6) | Medium — pixel-scale contact darkening in rim folds finer than 112³ voxel AO | **Medium-high** — harness loop change (`main.ts`), MRT/WebGL-fallback differences, double-AO tuning | +1 full-res scene pass shared via MRT (no second geometry render) + half-res AO + blur; geometry cost unchanged |
| **E6** | Split petal/green materials by `fuzz` (§7) | Low-medium — waxy calyx, no peach glow on green | Low — builder partition only | +1 draw call (trivial vs 2.6M tris) |
| **E7** | Baked AO: CELLS 144–160 for multi-bloom, dirs 22→34 (§7) | Low-medium — crisper crevice contact without post | Low — build time only | 0 frame cost; CPU build ↑ (watch HUD ms / shoot WAIT) |
| **E8** | Light-rig micro-sweep bundled into E1/E2 A/Bs: `behind×1.5, sky×0.85`; exposure 0.9–1.15 inversely (§4–5) | Low (but free) — rim glow balance | Low | 0 |
| — | DOF for stills only (§6) | Low — photo feel, blurs hero teeth | Medium | Full-screen passes/frame; skip for interactive |

Suggested order: **E1 + E8 → E2 (Physical path) → E3 → E6/E7 → E4 → E5 (only if rim-fold
contact still reads flat after E7)**. E2's subclass only after the Physical-path A/B wins.

---

## 9. Rejected / do-not-do (with reasons)

- **`transmission` / `thickness` / `attenuation*` (Physical volume props): rejected,
  reaffirmed.** Round-1 finding stands: under WebGPURenderer the transmission backdrop
  sample is built from the opaque pass only, so stacked DoubleSide petals cannot sample
  each other — the effect is wrong *and* it forces an extra scene render
  (`useTransmission = transmission>0 || transmissionNode`, `MeshPhysicalNodeMaterial.js:365-369`
  r187; props semantics https://threejs.org/docs/pages/MeshPhysicalMaterial.html).
  Petal translucency is scattering (SSS term), not refraction (`thickness: 0` must stay).
  Also beware the naming collision with SSS `thickness*Node` (§1.5).
- **Stock-SSS `diffuseRoughness`/`retroreflectivity` without the subclass:** silently
  inert in r187 (§1.3, PR #35434 pending). Do not conclude "EON doesn't help" from a
  stock-SSS screenshot.
- **Solid-thickness petal geometry:** already tried and rejected in-prototype (edge-on
  petals read as dark rods, round-1 §6 verdict). Rim glow via E1's `thin` attribute
  replaces it at zero triangle cost.
- **True-scale papillate-cell geometry/normals:** 20–50 µm cells are 0.0005–0.00125
  units here — sub-pixel aliasing shimmer, not structure (§3). Aggregate its optics
  (broader roughness, sheen, saturation) instead.
- **Anisotropy as default:** carnation epidermis has no striations (round-1 botany);
  aligned anisotropy models silk fibres. A/B-only behind a toggle (E4).
- **Texture maps for roughness/normal/thickness:** there is no texture pipeline or `uv`
  in this codebase today; a per-petal atlas would seam and repeat identically on every
  petal. The `aux` vertex attribute (E1) is the same lever in this architecture's grain.
  Revisit only if uv lands (E4) *and* a non-repeating procedural DataTexture is designed.
- **ACES/AgX swap:** reaffirmed against — Khronos Neutral preserves albedo hue below its
  0.76 shoulder (§4); filmic mappers shift saturated coral/orange albedos.
- **`scene.environment` at default intensity 1:** RoomEnvironment at full strength floods
  a matte material lit at sun≈3 (§5). Per-material 0.1–0.35 or nothing.
- **GTAO + temporal (TRAA) for the live page:** second geometry pre-pass over ~2.6M tris
  plus temporal ghosting under sway (§6). SSAO node or nothing; GTAO stills-only at most.
- **Bloom/glow post:** uncontrolled halos duplicate what SSS+emissive already do locally;
  cost without benefit at screenshot scale.
- **`iridescence` / `dispersion`:** soap-film hue shift / transmissive dispersion —
  wrong phenomenon for petals (docs ranges in §1.1 table; both stay 0).

## Sources

**This codebase (r187 pinned):** `sandbox/package.json` (three ^0.187.0);
`sandbox/src/main.ts`, `experiments/thread-look.ts`, `looks/mesh.ts`, `gpu.ts`,
`occlusion.ts`, `surface.ts`, `math.ts`, `carnation/settings.ts|petal.ts|calyx.ts|aster.ts|cone.ts`,
`carnation/variants/orange.ts|odd-red.ts|light.ts`; `sandbox/bench-results/*`.
Local three r187: `src/materials/nodes/MeshSSSNodeMaterial.js`, `MeshPhysicalNodeMaterial.js`,
`src/materials/MeshPhysicalMaterial.js`, `src/nodes/functions/PhysicalLightingModel.js`,
`src/nodes/functions/BSDF/BRDF_EON.js`, `src/nodes/accessors/Tangent.js|TangentUtils.js`,
`src/nodes/display/BumpMapNode.js`, `src/renderers/common/Renderer.js`, `src/scenes/Scene.js`,
`examples/jsm/environments/RoomEnvironment.js`, `examples/jsm/tsl/display/GTAONode.js|SSAONode.js`.

**Three.js official (web):** MeshPhysicalMaterial https://threejs.org/docs/pages/MeshPhysicalMaterial.html ·
MeshPhysicalNodeMaterial https://threejs.org/docs/pages/MeshPhysicalNodeMaterial.html ·
MeshSSSNodeMaterial https://threejs.org/docs/pages/MeshSSSNodeMaterial.html ·
GTAONode https://threejs.org/docs/pages/GTAONode.html ·
ColorManagement https://threejs.org/docs/pages/ColorManagement.html ·
r187 release https://github.com/mrdoob/three.js/releases/tag/r187 ·
EON PR #34379 https://github.com/mrdoob/three.js/pull/34379 ·
SSS dev source (fix) https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/nodes/MeshSSSNodeMaterial.js ·
SSS example https://threejs.org/examples/webgpu_materials_sss.html ·
AO example https://threejs.org/examples/webgpu_postprocessing_ao.html

**Papers / specs:** Portsmouth et al., EON, JCGT 14(1) 2025 https://jcgt.org/published/0014/01/06/ ·
arXiv:2410.18026 https://arxiv.org/abs/2410.18026 ·
Minimal retroreflective microfacet model, JCGT https://jcgt.org/published/0015/01/04/ ·
Barré-Brisebois translucency (SSS term reference) https://colinbarrebrisebois.com/2011/03/07/gdc-2011-approximating-translucency-for-a-fast-cheap-and-convincing-subsurface-scattering-look/ ·
Khronos PBR Neutral https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/README.md ·
Whitney et al. 2011, Ann. Bot. 108:609–616 https://doi.org/10.1093/aob/mcr065 ·
Cavallini-Speisser et al. 2021, Front. Plant Sci. https://pmc.ncbi.nlm.nih.gov/articles/PMC8579033

**Round-1 (carried, not re-litigated):** `docs/research/realistic-soft-carnation-and-multi-bloom.md`
— transmission rejection mechanism, carnation dome cells/no striations
(Narumi-Kawasaki 2016, Morimoto et al. 2021), UPOV/patent morphology, perf ceilings,
solid-thickness prototype verdict.

**Gaps (explicit):** no primary source quantifies EON `diffuseRoughness` or
`retroreflectivity` optima for petals — §2 values are starting sweeps, not measurements.
No carnation-specific petal thickness in µm was found in this pass (round-1 gap stands);
`thin(s)` in E1 is a *visual* gradient anchored on rim-vs-claw anatomy, not a measured
thickness field. SSAO radius for this scene scale is extrapolated from the official
example's params, not measured.
