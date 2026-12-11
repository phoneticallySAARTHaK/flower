# Making the coded carnation soft, fleshy and moist — and composing 2–5 blooms

Research on branch `prototype/realistic-carnation-bouquet`. Scope: the Solid mesh look
(`sandbox/src/experiments/thread-look/looks/mesh.ts`), the petal/bloom surfaces
(`carnation/petal.ts`, `bloom.ts`, `calyx.ts`, `place.ts`), the Orange variant
(`carnation/variants/orange.ts`, modelled on `reference/local/carnations/orange-2.jpg` /
`orange.jpg`), and how to put more than one bloom in a screenshot.

Existing project research was read without switching branches:
`research/botany-lily-carnation:docs/research/botany-lily-carnation.md`,
`research/modelling-frilled-flowers:docs/research/modelling-frilled-flowers.md`,
`research/existing-flower-models:docs/research/existing-flower-models.md`.
Three.js claims are from the installed r187 source in `sandbox/node_modules/three/`
and https://threejs.org/docs/pages/MeshPhysicalMaterial.html (same content).
Reference photos were viewed directly: `reference/local/carnations/orange-2.jpg`
(two apricot blooms, cream wall), `orange.jpg` (planter, many blooms + green buds).

## TL;DR — do these first

1. **Soften geometry, not just light (P0):** round the rim teeth, cut the medium/fine
   ruffle heights to ≤ the measured 0.15 × wavelength, add per-petal jitter to
   curl/cup/twist/length/azimuth, and break the perfect-sphere silhouette. The
   dry/woody/stiff read is mostly *geometry* (see §1), so material alone won't fix it.
2. **Soften light (P0, URL-only today):** `sun=2.6&skylight=4.5&backlight=2.4&contrast=1&floor=0.6`
   and `frill≈0.2–0.25&teeth=26&cut=0.015` for Orange — diffuse indoor light like the
   photo, not hard sun through dark crevices.
3. **Material (P1, A/B against P0):** keep Lambert first, add a faint fresnel-sheen
   emissive; then trial `MeshPhysicalNodeMaterial` (roughness ≈0.62, sheen ≈0.4 tinted
   by the petal colour, clearcoat ≈0.1) or the experimental `MeshSSSNodeMaterial`
   translucency term. Do **not** use `transmission` — petals scatter light, they are
   not glass, and transmission costs an extra scene render (§3.3).
4. **Multi-bloom (P0 seam already exists):** `bloomSurfaces(settings, placement, random)`
   in `bloom.ts:25` is already per-bloom; loop it. Default hero arrangement = **3 blooms**
   (pair for the orange-2 replica), with a per-bloom LOD grid so the trio stays ≈1.5M
   triangles instead of ≈2.8M. Stems converge to a shared root point below frame (§4).

---

## 1. Diagnosis: why it reads dry, woody, stiff

Each row is tied to code. "Dry" = crinkled paper / cut flowers days past prime;
"woody" = carved/shaved sheet; "stiff" = stamped/manufactured regularity.

### 1.1 Geometry resolution and normals

- **Rim normals are sharper than the triangles.** Mesh normals come from
  `frame()` (`surface.ts:119-138`), a finite difference with step `e = 1e-3` in
  parameter space, while the mesh's own v-step is `2/nv ≈ 0.005–0.007`
  (`petal.ts:157`, `grid: [36, max(280, teeth*10)]`). At a tooth cusp or a fine
  crinkle the 1e-3 difference samples *inside* one facet's slope, so vertex normals
  swing faster than the geometry interpolates — sparkling sawtooth facets on the rim.
  Screenshots default to no AA (`main.ts:33` `antialias: params.has('aa')`), which
  makes this read as dry serration. Fix direction: smooth normals across v near the
  rim, or derive normals from the grid (§3, P1).
- **Resolution is all across, little along.** 280–390 points across v but only 36 rows
  along s (`petal.ts:157`), stretched by `s = 1-(1-i/ns)**1.5` toward the rim
  (`mesh.ts:80`). The broad lobes that run the length of the blade are coarsely
  sampled along s while the rim is massively over-sampled — effort spent where it
  creates needles, not where it creates flesh.

### 1.2 Ruffle wavelength / amplitude — folds too steep, too regular

- `WAVES = [1.7, 4, 15]`, `HEIGHT = [0.13, 0.22, 0.10]` (`petal.ts:45-46`). In the
  code's own terms `A/λ = HEIGHT` (amplitude `= HEIGHT·2·hw/WAVES`,
  wavelength `= 2·hw/WAVES`, `petal.ts:135`), so the medium wave's slope
  `d(max)/dx = 2π·HEIGHT ≈ 1.38×frill` — normals tilt >50° on a wave that is only
  ~1/4 of the petal width. The measured value for real buckling sheets (torn plastic,
  the source of the ripple-sum recipe) is `A = 0.15λ`, cascade scale factor 3.2
  (`research/modelling-frilled-flowers:docs/research/modelling-frilled-flowers.md` §3,
  Sharon et al. 2002). The code's 0.22 medium level exceeds that, and all three levels
  reach fade 1.0 at the rim (`fades`, `petal.ts:133`), so they stack.
- **Phase drift `2.5·(k+1)·bf`** (`petal.ts:137`) runs every fold slantwise down the
  whole outer blade — pleats, like a paper fan or wood shaving, instead of crinkle
  that *starts* at the rim. The comment at `petal.ts:129-132` already knows folds
  running the blade length are wrong; the drift reintroduces them diagonally.
- Orange mitigates with `frill: 0.35` (`variants/orange.ts:12`), but the *shape* of
  the folds (equal-amplitude sine, everywhere) still reads machined.

### 1.3 Rim teeth — triangular cusps = pinking shears

- `notch()` is a **triangle wave** (`petal.ts:95-101`): straight flanks meeting at a
  point tooth and a V notch. Pointed tips + sharp V = cut paper, not a living margin.
  Depth varies `0.65–1.35 × cut` per tooth (`petal.ts:91`); Orange `cut: 0.025`
  (`variants/orange.ts:12`) ⇒ up to ≈0.034 × blade length deep.
- Real carnation margins are classified by UPOV TG/25/9 as *sinuate / crenate /
  dentate / serrate / crenate-dentate* with depth from "very shallow" to "very deep"
  (https://www.upov.int/documents/d/upov/tg-documents-en-tg025.pdf, characteristics
  48–51) — i.e. most cultivars are **rounded scallops (crenate/sinuate)**, and a
  primary cultivar description gives petal edge "Crenate-dentate … Width 1/16 in,
  Depth 1/16 in" (≈1.6 mm, on a 44 mm outer petal) with surface "Undulating"
  (US PP21,362, https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP21362).
  In `orange-2.jpg` the rim reads as soft lobes; individual teeth are barely visible.
  Triangular teeth at 10 points/tooth (`petal.ts:156-157`) are the single most
  "dry pinked paper" cue in close-ups.

### 1.4 No thickness — foil edge-on, colour jump at the silhouette

- A petal is **one surface**, `closed: false`, `fuzz: 1` (`petal.ts:153-155`), drawn
  `DoubleSide` (`mesh.ts:123`). There is no rim edge, so at the silhouette the petal
  is infinitely thin — paper/foil. Front/back colours differ (`col`/`colb`,
  `mesh.ts:118-119`) and are selected per-vertex by
  `facingColor` (`gpu.ts:70-74`); triangles crossing the silhouette interpolate
  front→back colour, giving a hard band exactly where the eye looks for flesh.
- Nothing bulges: the mid-blade is a smooth sheet with cup + ripples only
  (`petal.ts:128,137`). Living petals are turgid tissue; even very thin petal
  analogues (poppy, 3 cell layers, mean 108 µm, strong internal scattering from cell
  walls/air cavities: https://pmc.ncbi.nlm.nih.gov/articles/PMC6579775/) are not
  zero-thickness sheets optically. *No primary source found in this pass gives a
  carnation petal thickness — do not quote poppy numbers as carnation numbers.*

### 1.5 Matte Lambert material — chalk, by design

- `mesh.ts:5,122-123`: "matte: … no highlight or sheen (those read as plastic or
  satin)"; `new MeshLambertNodeMaterial({ side: DoubleSide })`. In three r187 the
  Lambert node material forces `PhongLightingModel(false)` — "specular → force
  lambert" (`sandbox/node_modules/three/src/materials/nodes/MeshLambertNodeMaterial.js:89`).
  Lambert has **no specular term at all**: no moist sheen, no grazing-angle life.
- Real carnations are described in primary cultivar patents as flower appearance
  "Matte to shiny", petals "Matte-shiny", calyx "Matte with waxy bloom"
  (US PP21,362 above). Microscopically, carnation epidermal cells are dome-shaped on
  both faces (no striations), i.e. a broad soft scatterer, not chalk and not gloss
  (Narumi-Kawasaki et al. 2016, https://kagawa-u.repo.nii.ac.jp/records/3601;
  Morimoto et al. 2021, Horticulture Journal 90(4),
  https://www.jstage.jst.go.jp/article/hortj/90/4/90_UTD-271/_html/-char/en).
  Lambert-only is the *dry* end of "matte-shiny".

### 1.6 Contrast / occlusion — crevices go muddy-black

- Three darkening systems stack: baked voxel AO (`occlusion.ts`, 112³ cells,
  `CELLS = 112` line 14; rays start 1.8 cells off the surface, lines 92-94),
  its colour deepening `shade = floor + (1-floor)·open**contrast`,
  `deepen = 1.6(1-open)(1-floor)` (`mesh.ts:40-44`), and PCF-soft sun shadows
  (`mesh.ts:142-150`). Orange runs `contrast: 1.5, floor: 0.45, bounce: 0.85`
  (`variants/orange.ts:14`) — the hardest contrast of the soft variants.
- Result: ruffle valleys and the bloom interior go desaturated dark peach/brown
  instead of the photo's glowing peach shadow (light bouncing *inside* the bloom).
  Note `petalSurface.light()` (`petal.ts:149-152`) only affects mark sampling in
  dots/stitches; in the mesh look the equivalent darkening is entirely the voxel AO.

### 1.7 Colour flatness and printed veins

- Orange pattern (`patterns/orange.ts`): every mix is a smooth function of `s`
  (foot→body→rim→heart→band, lines 16-24) times one per-petal constant tone
  `0.94–1.06` (line 14). No large-scale variation *along* v, no blotch, no
  fold-correlated warmth. The result is airbrushed flat colour.
- The shared vein pass (`patterns/index.ts:29`) is `1 − 0.08·pow(0.5+0.5·sin(v·57+seed·5.1), 6)`:
  18 identical, parallel, evenly spaced lines per petal, same count on a 10 mm inner
  petal as a 44 mm outer one, constant strength foot-to-rim. Real veins radiate/fan
  from the claw, vary in spacing, and fade at the rim. Uniform printed lines at −8%
  read as *printing* (the comment at line 28 even says "read as rows of stitching").

### 1.8 Silhouette stiffness — every petal is solved to the same sphere

- `bloom.ts:36-40`: "The bloom is a ball" — each petal's length is `reach(θ)`, the
  exact distance to a sphere of radius `diameter/2`. Every outer petal tip lands on
  the same sphere: a perfect ball silhouette, like a turned wooden pompom.
  The only break is `lopsided` ±13% `sin(3·azimuth+1.7)` (`bloom.ts:65`).
- Jitter elsewhere is tiny: azimuth ±0.1 rad (±5.7°, `bloom.ts:56`), blade angle
  ±0.025 rad (`bloom.ts:63`), while **curl is a deterministic function of (t, opening)
  only** (`bloom.ts:81`: `0.55·o·t² − 1.1(1−t)²·…`) and **cup likewise**
  (`bloom.ts:83`). Same-layer petals are clones with different length/phase.
- Petals are also *very* wide: `halfWidth = blade·0.92·(0.88–1.12)` (`bloom.ts:76`)
  ⇒ full rim width ≈1.8× blade length, vs a measured outer petal 44×29 mm
  (width/length ≈0.64, US PP21,362 above). Heavy overlap is intentional (hide
  straight sides, `bloom.ts:75`), but combined with the sphere it tiers like scales.
- `cup` is a symmetric parabola plus a fixed roll (`petal.ts:128`):
  `cup·hw·v² + 0.12·hw·v·bf` — every petal bends the same way, a curled shaving.

### 1.9 Stem / calyx

- Stem is collinear with the bloom axis, bowed only `0.07·length·s²` in bloom-local
  +x (`calyx.ts:114-115`), length fixed `1.3·diameter` (`bloom.ts:99`). In
  multi-bloom shots collinear stems will never converge convincingly (§4).
- Calyx teeth use the same triangular notch (`calyx.ts:27-30`) and epicalyx scales a
  pointed cusp (`calyx.ts:78`) — sharp green spikes where the photo shows soft,
  mostly-hidden green. Calyx ribs are regular `|cos(12.5φ)|³` (`calyx.ts:41`).
- **No leaves anywhere** (no leaf surface in `thread-look/`). Real stems carry
  opposite, linear, keeled, glaucous leaves 13–17 cm × 0.85–1.3 cm, length ≈1.5–2.2×
  bloom diameter (`research/botany-lily-carnation:docs/research/botany-lily-carnation.md`
  §2.7). The bare stem reads as wire/palm frond.

---

## 2. Target traits (from photos and botany, not taste)

From `reference/local/carnations/orange-2.jpg` (viewed) + `orange.jpg`, UPOV TG/25/9,
US carnation patents, and the project botany/modelling research:

1. **Broad soft lobes first, fine crinkle only at the very edge.** UPOV scores petal
   "undulation: absent/weak, medium, strong" and margin incisions separately
   (characteristics 48–51, https://www.upov.int/documents/d/upov/tg-documents-en-tg025.pdf);
   a named cultivar is simply "Undulating" blade + "Crenate-dentate" 1.6 mm edge
   (US PP21,362). In orange-2 the visible rim undulation is a few large folds per
   petal with fine fray only in the last ~1–2 mm.
2. **Rounded scallops, not points.** Crenate/sinuate = rounded teeth (UPOV above).
   Senescent/dry carnations inroll then wilt (In et al. 2013, via botany research §2.6)
   — sharp inrolling is a *wilting* cue; a fresh bloom is turgid, edges relaxed.
3. **Fleshy, turgid blade.** Fan-shaped petal with narrow claw + broad limb
   (botany research §2.2; patents "Fan-shaped with serrated outer end margins",
   "very rounded edges"). Outer petals reflex, inner petals form a tight raised knot
   (Cutting form, `settings.ts:51-53`, matching orange-2). The blade puffs between
   veins; the rim is the thinnest, palest part.
4. **Translucency / backlight glow.** Rims and thin outer petals glow pale when
   backlit; crevices stay peach-lit (orange-2, diffused window light). Petals are
   layered tissue — pigmented epidermis over unpigmented mesophyll in carnation
   transverse sections (Deguchi et al. 2022, Horticulture Journal 91(1),
   https://www.jstage.jst.go.jp/article/hortj/91/1/91_UTD-313/_html/-char/en) —
   i.e. light enters, scatters, and comes out tinted: subsurface, not surface-only.
5. **Matte-but-not-chalky.** "Matte-shiny" petals, "matte with waxy bloom" calyx
   (US PP21,362). Dome-shaped epidermal cells both faces, no striations
   (Narumi-Kawasaki et al. 2016) ⇒ broad, soft specular + grazing sheen, no sharp gloss.
6. **Colour: warm depth, pale feathered rim, irregular veins.** Orange-2: deep
   orange-peach heart, peach body, cream-pink rim feathering inward, darker pink
   vein traces radiating from the claw and fading at the rim; each petal a slightly
   different shade. Anthocyanin in carnation sits in epidermal cells, face vs back
   can differ (Deguchi et al. 2022 above) — keep front/back colour split.
7. **Irregular imbrication.** Petals overlap like shingles in no perfect order;
   lengths, angles, curl and twist vary petal-to-petal well beyond ±3°. No source
   proves rings-of-five vs golden spiral for doubles (modelling research §1) —
   either is fine; *regularity* is the enemy, not the packing law.
8. **Green parts are soft context, not spikes:** short calyx mostly hidden by reflexed
   outer petals, a green ovoid bud or two among open blooms (orange.jpg), stems
   converging below frame, glaucous linear leaves low on the stems (botany §2.7).

---

## 3. Concrete changes, prioritised (fits the Surface architecture)

Everything below keeps `Surface.point/color` (`surface.ts:11-29`) as the contract.
New optional fields are the only interface additions proposed.

### P0 — constants, jitter, light (no new architecture; screenshot A/B in an afternoon)

**`petal.ts` ruffles (lines 42-46, 133-138):**

| Parameter | Now | Try | Why |
|---|---|---|---|
| `WAVES` | `[1.7, 4, 15]` | `[1.5, 3.5, 12]` | fewer, broader lobes; fine level only at edge |
| `HEIGHT` | `[0.13, 0.22, 0.10]` | `[0.09, 0.13, 0.06]` | all ≤ measured `A=0.15λ` (modelling research §3) |
| phase drift | `2.5·(k+1)·bf` | `0.8·(k+1)·bf` | folds mostly across, slight slant |
| fades | `[0.3,0.62,0.88]→1` | `[0.35,0.6,0.92]→1` | fine crinkle in last 8% only |
| amplitude modulation | none | `×(0.7+0.3·sin(v·3.1+seed))` per level | uneven folds, no stamped sine |

**`petal.ts` rim teeth (lines 91-111):** replace the triangle wave with a rounded
crenate profile, e.g. per tooth `x∈[0,1)`: `notch = depth · ((1−cos(2πx))/2)^0.65`
(zero slope at the tooth tip ⇒ rounded tip, broad shallow valley). Reduce depth
variance `0.65+0.7·hash` → `0.8+0.4·hash`. Orange starting point: `cut 0.025 → 0.015`,
`teeth 34 → 26` (still "many incisions" per UPOV, but scallops).

**`petal.ts` flesh + twist (line 128):** add to the normal offset `n`:
turgid belly `+ puff·hw·sin(π·bf)^1.5·(1−v²)` with `puff ≈ 0.05` (new `PetalSpec.puff`,
×`(1−0.3t)` in bloom) — zero at claw and rim, maximum mid-blade; and replace the fixed
roll `0.12·hw·v·bf` with per-petal `twist·hw·v·bf²`, `twist ∈ ±0.25` from seed.
Asymmetric cup: multiply the `v²` term by `(1 + asym·sign(v))`, `asym ∈ ±0.4`.

**`bloom.ts` irregularity (lines 56, 63, 65-66, 81-85):**

| Jitter | Now | Try |
|---|---|---|
| azimuth | `0.2·(r−0.5)` (±5.7°) | `0.5·(r−0.5)` (±14°) |
| bladeAngle | `0.05·(r−0.5)` | `0.12·(r−0.5)` |
| blade length | `0.86+0.28r` | `0.80+0.40r` |
| lopsided | `1+0.13·sin(3φ+1.7)` | `1+0.20·sin(3φ+1.7) + 0.08·sin(7φ+seed)` |
| curl | deterministic in t | `curl·(0.75+0.5r)`, outer coeff `0.55→0.38`, exponent concentrated: `smooth(0.55,1,bf)` instead of `bf²` |
| cup | deterministic | `cup·(0.7+0.6r)` |

Keep `reach()` (sphere) — it's what makes the bloom a ball — but the λ jitter above
(±20% length) is what breaks the silhouette. Watch for petals cutting through
neighbours; the existing comment (`bloom.ts:62`) warns layers must stay ordered —
length jitter is safe (radial), angle jitter is the risky one, keep ≤±0.06 rad around
bladeAngle and put the rest in azimuth/length/curl.

**Colour (`patterns/index.ts:29`, `patterns/orange.ts`):**

- Veins: fan + fade — vein phase `v·57` → `v·(38+22·hash(seed))`, strength
  `0.08·smooth(1.0,0.82,s)·smooth(0,0.25,s)` (gone at foot and rim), and multiply by
  `(0.6+0.4·(0.5+0.5·sin(v·9+seed)))` for irregular spacing strength.
- Orange: add low-frequency blotch `×(1+0.05·sin(v·2.7+seed·3)·sin(s·4.1+seed))`;
  widen pale-rim feather `smooth(band+0.03, band·0.5, rim)` → `smooth(band+0.09, band·0.4, rim)`;
  per-petal tone range `0.94+0.12·…` → `0.90+0.20·…`.

**Light (Orange variant defaults, URL-expressible today):**
`sun 3.6→2.6, skylight 3→4.5, backlight 1.5→2.4, contrast 1.5→1.0, floor 0.45→0.6,
bounce 0.85→0.9`. Orange-2 is diffused indoor/window light; the photo's shadows are
peach, not black (§1.6). These are exactly the URL names in `variants/light.ts:18-25`.

**Screenshot hygiene (today):** `&clean&still&aa&dpr=2` — `aa` enables MSAA
(`main.ts:33`), `still` stops the rigid whole-bouquet sway (`thread-look.ts:270-275`,
itself a stiffness cue in motion).

### P1 — material and normals (the soft/moist leap)

**Normals first (cheap, big win):** in `mesh.ts` after `frame()` filling, do one
smoothing pass over vertex normals along v for `s>0.75` (3-tap, only where the
triangle-wave teeth were), or compute normals from grid triangles (area-weighted,
standard `computeVertexNormals` equivalent) and blur 1 pass. Geometry keeps its
teeth; shading stops needle-facetting. A/B screenshot will show it immediately.

**Material — staged:**

1. *Stay-Lambert sheen (½ day):* keep `MeshLambertNodeMaterial`, extend the existing
   view-independent through-light emissive (`mesh.ts:128-130`) with a fresnel term:
   `emissive += base · pow(1−|dot(N,V)|, 3) · 0.10` tinted pale apricot, and weight
   the through-glow by a new vertex attribute `edge` (≈1 at rim/sides, 0 mid-blade,
   computed from the grid's own s,v in the `mesh.ts:79-92` loop ×(0.6+1.4·edge)).
   Rims glow, centres stay matte. Risk: halo if >0.15 — cap it.
2. *Physical (recommended target):* `MeshPhysicalNodeMaterial` from `three/webgpu`
   (exported in r187, `sandbox/node_modules/three/build/three.webgpu.js` export list;
   node version in `src/materials/nodes/MeshPhysicalNodeMaterial.js`). Suggested
   starting values, all constants unless noted:

   ```ts
   const pm = new MeshPhysicalNodeMaterial({
     side: DoubleSide, roughness: 0.62, metalness: 0,
     specularIntensity: 0.35, clearcoat: 0.12, clearcoatRoughness: 0.55,
     sheenRoughness: 0.55,          // sheen enabled via sheenNode below
   });
   pm.colorNode = base;                       // existing facingColor(col, colb)
   pm.sheenNode = base.mul(0.4);              // vec3: sheen tinted by petal colour,
                                              // front/back aware; useSheen = sheenNode ✓
   pm.emissiveNode = base.mul(through);       // keep existing, reduce ×0.6 if SSS added
   ```

   Why these: `roughness 0.62` + `specularIntensity 0.35` is the "matte-shiny" of
   US PP21,362; sheen (a grazing retroreflection layer, documented for cloth-like
   fibres in https://threejs.org/docs/pages/MeshPhysicalMaterial.html) gives the
   soft velvet edge of dome cells without a gloss highlight; clearcoat 0.12/0.55 is
   the moisture film — deliberately far from wet/plastic. Split the mesh into two
   materials by surface kind (petals vs green): petals are the only surfaces with
   `fuzz: 1` today (`petal.ts:154` vs `calyx.ts:63,96,125`), but prefer adding an
   explicit optional `kind?: 'petal'|'green'` to `Surface` — one extra field, two
   draw calls, green parts get `roughness 0.5, sheen 0.15` waxy, no peach sheen.
   Compensate for double-darkening: Physical + baked AO + PCF shadows stack more
   than Lambert did, so raise `floor` (0.6→0.65) / lower `contrast` (§3 P0) together.
3. *SSS trial (experimental):* `MeshSSSNodeMaterial` is an "experimental extension"
   of Physical with an approximating-translucency term
   (https://threejs.org/docs/pages/MeshSSSNodeMaterial.html;
   `src/materials/nodes/MeshSSSNodeMaterial.js:47-65,143-147` — enabled iff
   `thicknessColorNode !== null`, a per-light wrap term, **no extra render pass**).
   Trial values: `thicknessColorNode = base`, `thicknessAttenuationNode 0.35`,
   `thicknessScaleNode 3` (default 10 is skin-strong), `thicknessPowerNode 2.5`,
   `thicknessDistortionNode 0.15`, `thicknessAmbientNode 0.04`.
   **Gotcha:** assign these *after* construction — the SSS constructor nulls its
   thickness nodes after `super(parameters)` (`MeshSSSNodeMaterial.js:88-98`).
   If SSS is on, cut the hand-made `through` emissive to ~40% or rims blow out.

**Environment (P2, optional):** Physical materials prefer an environment map
(official docs, URL above). The scene currently has lights only (`mesh.ts:138-159`).
A one-time PMREM from `RoomEnvironment`
(`three/addons/environments/RoomEnvironment.js`, r187 `Scene.environmentIntensity`
default 1 in `src/scenes/Scene.js:95`) at intensity 0.2–0.35 would make
sheen/clearcoat read in soft indoor light. Screenshot-A/B it; drop if it washes out.

### 3.3 What *not* to do: `transmission`

`transmission`/`thickness` in three are *optical transparency for glass-like
surfaces*: "`thickness`: volume beneath the surface; 0 = thin-walled"
(https://threejs.org/docs/pages/MeshPhysicalMaterial.html). Petal translucency is
scattering through pigmented tissue (§2.4), not refraction of the scene behind.
Mechanically, transmission renders the scene into a transmission render target
first (`WebGLRenderer.js:2025-2091` in r187; WebGPU equivalent added in PR #27880)
— an extra full-scene pass over ~1–3M triangles of overlapping DoubleSide petals,
with sorting/see-through artefacts between layers. Cost and wrongness both high.
Use the through-glow emissive (P1.1) or SSS (P1.3) instead. `thickness: 0` with
sheen-only Physical does **not** trigger the transmission pass
(`useTransmission = transmission>0`, `MeshPhysicalNodeMaterial.js:365-369`).

### P2 — real edge thickness, micro-variation (only if P0+P1 still read papery)

- **Solid petal in the mesh look only:** add optional `Surface.thickness(s,v)`
  (world units; try 0.01 ≈ 0.4 mm at 1 unit ≈ 4 cm, `settings.ts:4` — a *visual*
  exaggeration, not a measured carnation value, §1.4). In `mesh.ts` builder, emit
  front grid, back grid offset −n·thickness, and a rim skirt along `s=1` and `|v|=1`.
  Cost: vertices ≈2× (+skirt ~2%), triangles ≈2×, occlusion stamps ≈2×
  (`occlusion.ts:61-70` stamps 7 points/triangle). At current grid Orange would go
  0.93M → ~1.8M tris/bloom — only acceptable combined with the LOD grid (§4.3).
  Other looks ignore `thickness` (they sample the mid-surface), so no behaviour
  change there. **Gate it behind an A/B screenshot**: puff (P0) + edge-glow (P1.1)
  may already sell flesh at screenshot scale.
- **Per-vertex roughness:** add attribute `rough` in the mesh builder
  (base 0.62, −0.15 at rim/moist edge, +0.1 in veins), feed
  `roughnessNode = attribute('rough','float')` (property exists,
  `MeshStandardNodeMaterial.js:90`). Cost ≈ free (interpolated float).
- **Vein normal detail:** store `sv` attribute; perturb `normalNode`
  (`NodeMaterial.js:166`) by a low-freq sine along v, amplitude ≤0.08. Trial-only —
  verify orientation in view space with a test screenshot on both backends.
- **Calyx softening:** same rounded-notch replacement for `toothNotch`
  (`calyx.ts:27-30`), rib amplitude 0.03→0.018 with a seeded phase wobble,
  epicalyx cusp `(1−|v|)^4` → rounded tip. Cheap, do with P0 petal teeth.

### Perf note for §3 changes

Physical/SSS cost is **per-pixel** ("higher performance cost … effects add cost as
they are enabled", official docs above), not per-triangle. At screenshot size
(1100px portrait, dpr=2 ≈ 1.6M–3M px) a sheen+clearcoat Physical is fine; for
interactive use keep hero Physical, drop clearcoat first if fps sags.
All node materials above are TSL, so the WebGL2 fallback
(`WebGPURenderer` falls back automatically,
https://threejs.org/docs/pages/WebGPURenderer.html; `main.ts:29-36`) transpiles the
same graph — but **always screenshot once with `&webgl`** before keeping a material,
since GLSL/WGSL codegen paths differ.

---

## 4. Multi-bloom scene (2–5 blooms for screenshots)

### 4.1 Architecture seam (minimal change)

- `bloomSurfaces(settings, placement, random)` (`bloom.ts:25`) already builds one
  bloom at an arbitrary `Placement` (`place.ts:4-14`: x,y,z,tilt,turn,spin).
  `carnationSurfaces` (`bloom.ts:21-23`) calls it once with the fixed `PLACEMENT`
  (`bloom.ts:17`). `bouquet.ts:40` calls `carnationSurfaces(common.flower)` once.
- **Change:** loop inside `carnationSurfaces`: for `i < blooms`, placements from the
  arrangement table (§4.2), per-bloom settings clone + seed
  `seededRandom((settings.seed + i*37) * 101)`, collect all surfaces into the one
  pooled mesh (`mesh.ts:64-135` already merges every surface into one geometry,
  one draw call, `frustumCulled=false` via `unculled` `mesh.ts:131`). No changes
  needed in looks, panel-independent.
- **New settings:** add `blooms: 1–5` to `CarnationSettings` (`settings.ts:11-30`),
  `CARNATION_PARAMS.blooms = 'blooms'` (line 87-98 pattern), range `[1,5,1]`.
  Default in `CARNATION_DEFAULTS` stays 1 (page unchanged) — multi-bloom is opt-in
  via URL for screenshots, or a variant can set it later.
- **Guard:** mesh `primitives()` returns 0 (`mesh.ts:171`), so the
  `MAX_PRIMITIVES` refusal (`bouquet.ts:34-36`) will *not* catch a 5-bloom monster.
  Make mesh `primitives()` return the honest estimate
  `blooms × petals × 2 × ns × nv` (needs blooms/petals via `common.flower` — available
  in `look.primitives(counts, settings)`? No: counts only carries marks/pixelRatio
  (`look.ts:91`). Simplest: estimate inside `build()` info string (already reported,
  `mesh.ts:179`) and cap in the arrangement (≤5 blooms at LOD grids, §4.3). Note it.

### 4.2 Arrangement — positions, tilts, sizes

Work in world units (bloom ≈2 units wide, `settings.ts:34/48`). `Placement` has no
scale today — **add `scale` (default 1)** to `placer` (`place.ts:19-36`): multiply
`(x,y,z)` by `scale` before rotation; stem length in bloom frame scales with it
automatically since stem points go through `place()`.

**Stem convergence.** Don't hand-place stems: pick a root point `R` below frame and
derive each bloom's tilt/turn/stem-length from it. With bloom centre
`C = (x,y,z)` (the `Placement` origin = calyx mouth plane centre) and axis direction
`d = normalize(C − R)`: from `place.ts:29-33` the bloom axis maps to
`(cosT·sinB, sinT, cosT·cosB)`, so `tilt T = asin(d.y)`, `turn B = atan2(d.x, d.z)`,
and stem length ≈ `|C−R| − calyxLen·scale` (passed to `stemSurface` instead of the
fixed `1.3·diameter`, `bloom.ts:99` — needs a `stemLength` override in
`bloomSurfaces`, ~3 lines). Blooms then face up-and-toward-camera (T≈50–65° at the
values below, like the current single `tilt: 0.85`, `bloom.ts:17`), stems truly
converge, and stems exit the bottom of frame as in orange-2.

| Arrangement | Bloom | Centre C | Form | Scale | Opening | Petals | Role |
|---|---|---|---|---|---|---|---|
| pair (2) | hero front-right | (0.62, 0.32, 0.40) | 2 Cutting | 1.00 | 0.90 | 40 | orange-2 right bloom |
| | left-back | (−0.78, 0.92, −0.30) | 2 Cutting | 0.87 | 0.80 | 36 | orange-2 left bloom |
| trio (3) | hero | (0.62, 0.32, 0.40) | 2 | 1.00 | 0.90 | 40 | front-right |
| | left | (−0.85, 0.85, −0.35) | 2 | 0.88 | 0.80 | 36 | left |
| | back-top | (0.10, 1.62, −0.95) | 1 Spray | 0.78 | 0.66 | 30 | peeks above centre |
| 4–5 | add ring members | (±1.15, 0.5–1.3, −0.5…−1.1) | 1–2 | 0.7–0.9 | 0.6–0.85 | 28–36 | fuller bouquet |

Root `R = (0, −2.35, −1.7)` for pair/trio. Projected hero↔left distance ≈1.5 units
vs radii sum ≈1.9 — discs overlap slightly at the edges, as in orange-2. For the
back-top bloom the collinear-axis tilt gets steep (axis ≈79° from camera axis,
i.e. face-up); that reads as a planter bloom (orange.jpg) rather than a bouquet
bloom — acceptable at LOD behind the pair, and stage-B curved stems (§4.4) fix it
properly. Camera looks slightly down (`tilt=12–20`, §4.5), compensating.

**Buds (optional, for 3+):** reuse `bloomSurfaces` with `opening 0.30–0.40`,
form 1, petals 24, scale 0.5–0.6, at (−0.25, 0.35, −0.15) (peeking between pair,
like the green bud visible between the orange-2 blooms) and, for 5-bloom, one at
(1.05, 1.05, −0.70). Calyx teeth lean in at low opening already (`calyx.ts:34`).
Verify visually — at opening 0.35 outer petals splay ~48°
(`bloom.ts:42-43`), so it may read "half-open" rather than bud; if so drop petals
to 16–18 for buds (most petal area is hidden anyway) and treat as LOD.

### 4.3 Performance budget — the grid is the problem, LOD is the fix

Triangle counts are exact from the grids (petal tris = `2·36·nv` per petal):

| Setup | nv per petal | Petals | Tris/bloom | ×3 blooms |
|---|---|---|---|---|
| Orange today, computed from `petal.ts:157` + `bloom.ts:86` | 280–390 (avg 316) | 40 | **≈927k** (incl. calyx/stem ≈16k) | 2.78M |
| Standard 60 petals today | 280–390 (avg 336) | 60 | ≈1.47M (guide example: 1,481,104, `guide.md:28`) | 4.4M |
| Trio with LOD below | hero 316 / mid ~210 / back ~130 | 40/36/30 | 927k / ~380k / ~150k | **≈1.46M total** |

Memory at current grid: ≈480k verts/bloom × 12 floats (pos+normal+col+colb) × 4 B
≈ 23 MB + index ≈ 11 MB per bloom; ×5 un-LODed ≈ 170 MB — too much alongside
occlusion build time (7 stamps/triangle, `occlusion.ts:61-70`; ray pass per
vertex pair). The `nv` floor of 280 (`petal.ts:157`) means even a 14-tooth spray
petal pays 280 across — that's why spray computes to 0.62M despite 30 petals.

**LOD recipe (add `gridScale` to `PetalSpec` → `grid: [round(36·g), max(90, round(nv·g))]`):**

| Tier | gridScale | ns | nv (Orange teeth≈30) | Use |
|---|---|---|---|---|
| hero | 1.0 | 36 | 280–390 | front bloom in every arrangement |
| mid | 0.65 | 24 | ~190 | second bloom |
| back/bud | 0.4 | 15 | ~120 | back bloom, buds |

Other looks ignore `grid` (they sample analytically, `surface.ts:62-104`), so LOD
is mesh-only and free for dots/stitches. **No geometry-template reuse for v1:**
petal seeds live in `point()`, so a cloned template = visibly identical ruffle
phase on every bloom; and baked occlusion depends on the *arrangement*, so it must
be recomputed per layout anyway (`occlusion.ts` runs on the merged mesh,
`mesh.ts:96`). Reuse templates only for duplicate buds if ever needed.
Budgets: pair ≈1.3M tris, trio ≈1.5M, five ≈2.2M (still-image OK; interactive
will want dpr=1). Build time scales ~linearly — the HUD prints build ms
(`thread-look.ts:161-162`); `scripts/shoot.mjs` waits 6 s (`WAIT` env) — raise
`WAIT` for 4–5 blooms.

One more multi-bloom effect: the voxel AO grid is fixed at 112 cells over the whole
bounding box (`occlusion.ts:14,49`), so a tall trio gets coarser cells
(~1.8 mm at 5 units tall). Optional: raise `CELLS` to 144 when `blooms>1`
(144³ ≈ 3.0M cells, Uint8 — fine).

### 4.4 Per-bloom variation strategy

Deterministic table (no new random state), derived from index `i`:

```
seed_i    = settings.seed + i*37          (→ seededRandom(seed_i*101), cf. bloom.ts:22)
opening_i = [0.90, 0.80, 0.66, 0.78, 0.58][i]     (pair uses first two)
petals_i  = settings.petals scaled [1.0, 0.9, 0.75(spray form), …]
frill_i   = settings.frill × [1.0, 1.1, 0.9, 1.05, 0.95][i]
teeth_i/cut_i = settings × [1.0±0.15 seeded]
spin_i    = hash(seed_i)·2π               (full random turn about own axis)
tilt/turn = from root solver (§4.2) ±0.06 rad seeded jitter
```

Same colour pattern for all blooms (a bunch is one cultivar); per-petal tone in
`orange.ts:14` already varies ±6% by petal seed, and distinct bloom seeds decorrelate
ruffle phases. Don't vary pattern per bloom — mixed cultivars read as a florist's
mixed bunch, wrong for the orange-2 replica.

**Stage B (only if stems look wrong in screenshots):** decouple stem from bloom
axis. New world-space `stemSurfaceBetween(R, C, radius, bowDir)` (same `Surface`
interface, `grid [48, 16]`, quadratic bezier R→mid→calyx-base with sideways bow
0.05–0.12×length), `bloomSurfaces` gains `stemTo?: V3` to skip the local stem
(`bloom.ts:99`). Stage B also enables **leaves**: narrow surfaces (length
0.9–1.3 units ≈ visible part of a 13–17 cm leaf, width = length/14 per botany
§2.7, glaucous `#81958A` `palette.ts:29`) attached at stem parameter s≈0.45/0.7,
opposite pairs. Keep leaves out of the pair recipe (orange-2 shows one small leaf);
add 2 for trio/5.

### 4.5 Camera framing for portrait screenshots

Camera: fov 30°, distance at zoom 1 = 12.2 (`thread-look.ts:114-118`), so visible
height at the look-at point ≈ `2·(12.2/zoom)·tan(15°) ≈ 6.54/zoom` units,
width = height × aspect (default portrait 631:898 ≈ 0.703, `main.ts:8`).
Bloom face centre of the current single bloom is ≈(0, 0.8) (`guide.md:148`);
for arrangements centre on the arrangement centroid instead.

- **Pair (orange-2 replica):** arrangement spans x∈[−1.75,1.65], y∈[−2.3(root, cut),
  2.0]. `at=0,0.1&zoom=0.95` ⇒ visible 6.9 high × 4.8 wide: blooms fill ~70% width,
  stems run out of the bottom of frame (root below frame — set root lower or accept
  stems exiting frame, as in the photo). `tilt=14` (looking slightly down),
  `turn=0`. Bloom tilts from the root solver (≈50–64° off camera axis) minus camera
  tilt 14° ⇒ faces read frontally with visible stem length below.
- **Trio:** `at=0,0.15&zoom=0.8` ⇒ 8.2 × 5.7 visible; arrangement width ≈4.3 ⇒ 75%.
- **Single top view:** existing guide recipe (`guide.md:202`):
  `tilt=70&zoom=2.4&at=0,0.8` — camera nearly overhead; bloom axis tilt 0.85 rad
  (49°) means "top view" is relative to the tilted face, which is what reads well.

---

## 5. Screenshot recipes (URL params)

Page params verified against `main.ts` (`clean:27`, `aa:33`, `dpr:35`, `aspect:50`,
`height:51`), `state.ts` (`still:120`, `zoom/turn/tilt/at:121-126`, flower `:104-106`,
light `:107-109`, `bg:110-111`) and `guide.md` ranges. `&` separators; colours
without `#`.

### 5.1 Single bloom, soft Orange (works today)

```
?variant=orange&look=mesh&clean&still&aa&dpr=2&aspect=631:898&height=1100
 &zoom=1.35&tilt=28&turn=12&at=0,0.75
 &sun=2.6&skylight=4.5&backlight=2.4&contrast=1&floor=0.6&bounce=0.9
 &open=0.88&frill=0.22&teeth=26&cut=0.015
```

Top view variant (guide recipe + screenshot hygiene):

```
?variant=orange&look=mesh&clean&still&aa&dpr=2&aspect=1:1&height=1100
 &tilt=70&zoom=2.4&at=0,0.8&frill=0.22&teeth=26&cut=0.015&contrast=1&floor=0.6
```

### 5.2 Pair like orange-2 (needs the `blooms` param from §4.1)

The arrangement (centres, root, openings) is derived from `blooms=2`; the URL only
carries camera/light/quality:

```
?variant=orange&look=mesh&blooms=2&clean&still&aa&dpr=2&aspect=631:898&height=1100
 &zoom=0.95&tilt=14&turn=0&at=0,0.1
 &sun=2.6&skylight=4.5&backlight=2.4&contrast=1&floor=0.6&bounce=0.9
 &frill=0.22&teeth=26&cut=0.015
```

### 5.3 Trio bouquet (needs `blooms=3`)

```
?variant=orange&look=mesh&blooms=3&clean&still&aa&dpr=2&aspect=631:898&height=1100
 &zoom=0.8&tilt=16&turn=-6&at=0,0.15
 &sun=2.6&skylight=4.5&backlight=2.4&contrast=1&floor=0.6&bounce=0.9
 &frill=0.22&teeth=26&cut=0.015
```

Screenshot via the project script (waits for build; raise for 4–5 blooms):
`pnpm shoot pair="variant=orange&look=mesh&blooms=2&clean&still&aa&dpr=2&aspect=631:898&height=1100&zoom=0.95&tilt=14&at=0,0.1&sun=2.6&skylight=4.5&backlight=2.4&contrast=1&floor=0.6&frill=0.22&teeth=26&cut=0.015"`
(`scripts/shoot.mjs:1-3,24`). Always also grab `&webgl` once per material change (§3).

Until `blooms` is wired, §5.2/5.3 will silently render the single bloom — the page
ignores unknown params (`guide.md:14`). **Do not share those URLs as-is today.**

---

## 6. Recommended implementation order

1. P0 constants/jitter/teeth/colour/light (§3) — screenshot A/B vs today at §5.1.
2. Normals smoothing + Lambert fresnel edge-glow (§3 P1.1) — A/B.
3. `blooms` param + arrangement + root solver + LOD grids (§4) — screenshot §5.2/5.3.
4. Physical material trial (§3 P1.2), then SSS trial (§3 P1.3), each A/B'd on
   WebGPU *and* `&webgl`. Keep whichever wins; delete the losers' code paths.
5. Only if still papery: solid-edge thickness (P2), roughness attribute, leaves (§4.4 B).

## Sources

**Code (this branch, `prototype/realistic-carnation-bouquet`):**
`sandbox/src/experiments/thread-look/carnation/petal.ts`, `bloom.ts`, `calyx.ts`,
`place.ts`, `settings.ts`, `looks/mesh.ts`, `state.ts`, `bouquet.ts`, `surface.ts`,
`occlusion.ts`, `gpu.ts`, `carnation/variants/orange.ts`, `carnation/variants/light.ts`,
`carnation/patterns/orange.ts|palette.ts|index.ts`, `sandbox/src/experiments/thread-look.ts`,
`sandbox/src/main.ts`, `sandbox/public/guide.md`, `sandbox/scripts/shoot.mjs` — line
numbers cited inline.

**Project research branches:** `research/botany-lily-carnation:docs/research/botany-lily-carnation.md`
§2.2/2.6/2.7; `research/modelling-frilled-flowers:docs/research/modelling-frilled-flowers.md`
§1–4 (Sharon et al. buckling cascade, A=0.15λ, scale 3.2);
`research/existing-flower-models:docs/research/existing-flower-models.md` (no usable
ready-made model — build is correct).

**Photos (viewed):** `reference/local/carnations/orange-2.jpg`,
`reference/local/carnations/orange.jpg`.

**Botany / cultivars (primary):**
UPOV TG/25/9 Rev. Dianthus — https://www.upov.int/documents/d/upov/tg-documents-en-tg025.pdf
(characteristics 47–51: petal shape, undulation, incision number/type/depth).
US PP21,362 'CFPC Adele' — https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP21362
(fan shape, crenate-dentate 1/16 in edge, "Undulating", "Matte-shiny", outer petal
1¾×1⅛ in). Deguchi et al. 2022, Hort. J. 91(1) —
https://www.jstage.jst.go.jp/article/hortj/91/1/91_UTD-313/_html/-char/en
(epidermal pigment, unpigmented mesophyll). Morimoto et al. 2021, Hort. J. 90(4) —
https://www.jstage.jst.go.jp/article/hortj/90/4/90_UTD-271/_html/-char/en
(epidermal cell shape/texture). Narumi-Kawasaki et al. 2016 —
https://kagawa-u.repo.nii.ac.jp/records/3601 (carnation dome cells, no striations).
van der Kooi & Stavenga 2019, J. Comp. Physiol. A —
https://pmc.ncbi.nlm.nih.gov/articles/PMC6579775/ (thin-petal scattering; poppy
numbers **not** transferred to carnation).

**Three.js r187 (installed source + official docs):**
`MeshPhysicalMaterial` — https://threejs.org/docs/pages/MeshPhysicalMaterial.html
(sheen/thickness/transmission semantics, per-pixel cost, env-map advice);
`MeshPhysicalNodeMaterial` — https://threejs.org/docs/pages/MeshPhysicalNodeMaterial.html
(`sheenNode`, `useSheen/useTransmission`);
`MeshSSSNodeMaterial` — https://threejs.org/docs/pages/MeshSSSNodeMaterial.html
(experimental SSS, thickness*Node props);
`WebGPURenderer` — https://threejs.org/docs/pages/WebGPURenderer.html (WebGL2 fallback);
local source `sandbox/node_modules/three/src/materials/nodes/MeshLambertNodeMaterial.js:89`,
`MeshPhysicalMaterial.js:296-304,552-598`, `MeshSSSNodeMaterial.js:47-65,88-147`,
`MeshPhysicalNodeMaterial.js:341-369`, `renderers/WebGLRenderer.js:2025-2091`
(transmission render target), `scenes/Scene.js:95` (environmentIntensity).

**Gaps:** no primary carnation petal-thickness measurement found; no source proves
petal packing law for doubles (modelling research §1); exact orange-2 cultivar
unknown (measurements are from the photo + generic carnation patents, flagged where
transferred). Triangle counts in §4.3 are computed from the grid formulas
(`petal.ts:157`, `bloom.ts:86`), cross-checked against the guide's 1,481,104 example.

**Prototype verdict (`proto=` A/B, screenshot-checked WebGPU + forced WebGL2):**
subsurface scattering (`MeshSSSNodeMaterial`, thickness tinted by the petal's own colour,
through-glow cut to 0.35×) kept as the default — warmer crevices, less chalk; kept toggleable
(`proto=0` plain physical). Solid-thickness petals (front/back layers + rim skirt, ~2× triangles)
rejected as built: edge-on central petals read as dark rods/outlines, worse at both thicknesses
tried (0.022 and 0.01 units). Two geometry/colour changes from the same pass kept outright:
innermost petals narrower (×0.55 at the centre) and more deeply cupped, so the centre is a tight
roll instead of flat fans crossing it; and pink vein streaks (`#DE7E97`) in the Orange pattern,
fading before the rim, as in `orange-2.jpg`.
