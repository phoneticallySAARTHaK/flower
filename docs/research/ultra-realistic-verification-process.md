# Verification: how agents compare renders to photos and report issues before handoff

Ticket #21, part of map #14 “Map: an ultra-realistic coded carnation, matched to the
reference photos”. Date: 2026-12-11.

**Scope.** This document settles how an agent *judges* a coded render against the
reference photos and *reports* defects before handing work off — both for a prototype
(→ plan/spec) and later for an implementation (→ review). It is the dedicated, detailed
verification methodology.

**Out of scope / cross-reference only.** How to *achieve* the match — light, colour,
camera recipe — is ticket #18, “Photo matching: light, colour, camera — and proving the
match”. This document does not duplicate that renderer recipe. It takes the pinned
state produced there (variant, lighting, camera) as *input* and standardises everything
needed to judge it fairly. Where this document needs a number that #18 owns (e.g. the
exact lighting values), it says “pinned value from the manifest” instead of inventing one.

**Terms** are from `GLOSSARY.md`: **Bloom** (one flower head placed in a Bouquet),
**Bouquet** (the whole composed piece), **Look** (Dots / Stitches / Solid mesh),
**Species** (everything that makes a Bouquet a carnation rather than a lily),
**Petal toolkit** (shared petal-building blocks), **Renderer**, **Control panel**.

**Reference photos used throughout** (viewed directly, by filename):

- `reference/local/carnations/orange-2.jpg` — 500×352 px. Two apricot-peach Blooms
  against a blurred cream wall, diffused indoor/window light. The right/front Bloom is
  lower and slightly larger in frame; the left Bloom sits higher and behind. Stems
  converge and exit at the bottom. A small green calyx/bud is visible between the two
  Blooms. Colour runs from a deep orange-peach heart through a peach body to a pale
  cream-pink rim, with faint darker pink vein traces radiating from the claw and
  fading before the rim. Broad soft lobes dominate; fine crinkle is only at the very
  edge. (Consistent with `docs/research/realistic-soft-carnation-and-multi-bloom.md`
  §1–2.)
- `reference/local/carnations/odd-red.jpg` — 1290×1720 px. A foreground coral-scarlet
  Bloom centre-right, held in a black-and-white paper cone, with a yellow Bloom and a
  white Bloom behind-left and purple aster filler at the right. Warm indoor light with
  hard reflections on the dark table behind (background), but the hero Bloom itself is
  softly modelled. The hero Bloom shows a saturated coral-red heart and body, deeper
  red shadowed lower petals, broad ruffled lobes, a tight closed heart, reflexed outer
  petals, and pale pink/cream rim highlights. Hands, cone, table, asters and the
  neighbouring Blooms are *context*, not the match target, unless a composition task
  explicitly says otherwise (see §2.1, exclusion zones).

Spot-check colour medians taken for this document (15–31 px boxes, median sRGB hex,
boxes placed by eye on the anatomy named; method in §3.4) — indicative only, **not**
colourimetric specification, because neither file carries an ICC profile (checked
on the files as supplied) and both are JPEGs:

| Photo | Landmark | Median (spot check) |
|---|---|---|
| `orange-2.jpg` | right-Bloom heart | `#F2B194` |
| `orange-2.jpg` | left-Bloom heart | `#EFA776` |
| `orange-2.jpg` | right-Bloom pale body | `#F8C4B6` |
| `orange-2.jpg` | left-Bloom shaded body petal | `#C65C34` (darkest sampled petal; shadow/underside) |
| `odd-red.jpg` | hero heart | `#FD7A69` |
| `odd-red.jpg` | hero upper body | `#FE6860` |
| `odd-red.jpg` | hero right petal | `#E75131` |
| `odd-red.jpg` | hero lower shadowed petal | `#C5361F` |

These numbers must be re-sampled on the actual crops used for a given comparison
(§3.4); they exist here to show the gradient *shape* to expect: saturated heart →
body → pale/feathered rim in `orange-2.jpg`; saturated coral → deep red shadow in
`odd-red.jpg`.

**How to read this document.** Every load-bearing claim is tagged:

- **[Evidence]** — a claim traced to a primary source (paper, standard, official
  documentation, or this repo's code/photos). The source is cited inline.
- **[Recommendation — project rule]** — a procedural rule or threshold this project
  should adopt. No source was found that proves it; it is our starting tolerance,
  to be calibrated by use. Thresholds in §3 are recommendations in this sense unless
  explicitly marked [Evidence].

No source found in this pass gives carnation-specific pass/fail thresholds for any
trait. All numeric bands in §3 are therefore **[Recommendation — project rule]**,
chosen to be loose enough not to create false precision and tight enough to catch
the failure modes already diagnosed in
`docs/research/realistic-soft-carnation-and-multi-bloom.md` §1 (pinking-shears rim
teeth, foil-thin edge-on petals, muddy-black crevices, perfect-sphere silhouette,
printed parallel veins, wire stem).

---

## 1. Capture-rig standardisation

**Problem this solves.** A render can be made to look better or worse by changing
the camera, seed, device pixel ratio, backend, or crop. If any of those move between
two compared renders, the comparison proves nothing. Playwright's documentation
makes the general point for screenshots: “Browser rendering can vary based on the
host OS, version, settings, hardware, power source…, headless mode, and other
factors. For consistent screenshots, run tests in the same environment where the
baseline screenshots were generated”
([Evidence](https://playwright.dev/docs/test-snapshots)). The same discipline is
applied here, specialised to this page.

### 1.1 The pinned state (manifest) — recorded with every render

**[Recommendation — project rule]** Every evidence render is captured from a URL and
accompanied by a one-block manifest. A render without a manifest is not evidence.

```
manifest:
  ticket:            21 (example)
  git_sha:           <full SHA of the code that built the flower>
  branch:            <branch name>
  reference_photo:   orange-2.jpg | odd-red.jpg | other (filename)
  reference_crop:    <box in photo pixels: x0,y0,x1,y1>  (§2.1)
  variant:           orange | red | white-red | <custom>
  url_query:         <full query string, parameters sorted A–Z, exactly as shot>
  seed:              <integer, §1.3>
  look:              mesh | stitches | dots   (+ proto= for Solid mesh)
  backend:           <HUD backend string, §1.5>
  viewport:          <WxH CSS px>   dpr: <n>   aa: on/off   clean/still: yes/yes
  browser:           <executable + version>   os: <…>   gpu: <adapter string if shown>
  wait_ms:           <actual wait used>      stable_pair: <two consecutive captures identical: yes/no>
  hud:               <HUD text: triangles, build ms, backend, canvas px>
  captured_at:       <ISO timestamp>         captured_by: <agent/session id>
  params_hash:       <short hash of sorted url_query, for filenames, §7>
```

Why the URL alone is not enough, from this repo's own code/docs **[Evidence]**:

- Unknown parameters are **silently ignored**: “A parameter the page doesn't know is
  ignored silently, so an invented one looks as if it works but changes nothing”
  (`sandbox/public/guide.md:14`). An invented or mistyped parameter therefore
  produces a confidently wrong comparison unless the effective state is recorded
  and checked against the guide's parameter list.
- Out-of-range numbers are **clamped** to the nearest end, whole-number parameters
  rounded, non-numbers ignored in favour of the default (`guide.md:17`). The
  manifest must therefore record the *requested* values; where a value sits outside
  its documented range, the render is invalid evidence until fixed.
- Defaults differ per variant (`guide.md` Variants table: e.g. Orange brings
  `seed 2, blooms 2, frill 0.72, teeth 30, cut 0.016` and its own lighting; Red is
  the default elsewhere). Reproducing a render therefore requires **variant + SHA +
  overrides**, not overrides alone — a default changed in code silently changes
  every old URL. Pinning the SHA is what makes the old URL mean the same thing.
- `sandbox/scripts/shoot.mjs:24` waits a fixed `WAIT` (default 6000 ms) and then
  screenshots, and prints the HUD text (`shoot.mjs:25-27`). The fixed wait is a
  *minimum*, not a stability proof — hence the two-identical-frames rule in §1.4.

### 1.2 Canonical capture settings (the rig)

**[Recommendation — project rule]** All evidence renders use this rig unless the
view definition in §2 says otherwise. This builds on rig pieces that already exist
in the repo **[Evidence]**: `clean` hides HUD/panel/bar for screenshots
(`main.ts:26-27`, `guide.md` Page table); `still` stops sway for steady screenshots
(`guide.md` Motion table; `state.ts:120`); `aa` enables MSAA
(`main.ts:33`); `dpr` sets pixel ratio (`main.ts:35`); `webgl` forces the WebGL2
fallback (`main.ts:24,29-31`; `guide.md` Diagnostics); camera is
`zoom/turn/tilt/at` (`guide.md` Camera table).

| Rig element | Pinned value | Why |
|---|---|---|
| Page flags | `clean&still&aa` always on for evidence frames | No UI over the picture; no sway between frames; MSAA on, recorded |
| `dpr` | `2` | Matches the existing screenshot recipes (`realistic-soft-carnation…md` §5) and avoids soft 1× captures masking rim defects |
| `aspect` / `height` | Aspect of the *reference crop* (§2.1); `height=1100` at dpr=2 unless the crop is narrower than the photo allows (§1.6) | Fixed pixel grid for 100%-scale comparison across sessions |
| Viewport (browser) | Fixed per campaign; record it. Repo default is `1300x930` headless (`sandbox/scripts/browser.mjs:22`) | Playwright env-variation warning (above); viewport changes must never enter a comparison silently |
| Browser/GPU | Same machine class for a campaign; record backend string from HUD (§1.5) | WebGPU vs WebGL2 and GPU differences are rendering differences, not flower differences |
| Hold-out | Mouse away from canvas; no hover state in frame | Playwright docs: screenshots capture hover effects; move mouse to a neutral position first ([Evidence](https://playwright.dev/docs/test-snapshots)) |
| Animation | `still` on (page-level sway off); if a future harness uses Playwright Test, `animations:"disabled"` (its default) and `caret:"hide"` | Playwright API: `toHaveScreenshot` waits until two consecutive screenshots match, disables animations by default, hides caret by default ([Evidence](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-screenshot-1)) |

A **diagnostic** non-`clean` capture (HUD visible) is taken once per session, not
per view, purely to log backend/triangles/build time into the manifest. Evidence
frames themselves are always `clean`.

### 1.3 Fixed seed policy

**[Recommendation — project rule]**

1. Each Species/variant has **one primary seed** (for Orange, the variant's own
   `seed=2` per `guide.md` Variants table is the natural primary). All hero
   comparisons, rubric scoring, and handoff gates use the primary seed.
2. Before any handoff, the **same views are re-shot at two further pre-declared
   seeds** (declared in the report header *before* looking at results — §5, rule
   A3). A trait that only passes at the primary seed is `WATCH`, not `PASS`.
3. The seed may change **only** when the seed itself is the variable under test.
   Then everything else in §1.7 is frozen and the report covers the seed *set*,
   not the best seed.
4. Seed is part of the filename and manifest (§7). “Same kind of flower, different
   small irregularities” is the guide's own description of `seed`
   (`guide.md:111`) — which is exactly why a flattering seed proves nothing about
   the Species.

### 1.4 Stability rule (borrowed from Playwright practice)

**[Evidence]** Playwright's `toHaveScreenshot` “will wait until two consecutive
page screenshots yield the same result, and then compare the last screenshot”
([Playwright API docs](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-screenshot-1)).

**[Recommendation — project rule]** Adopt the same rule here, because the repo's
own `shoot.mjs` only waits a fixed 6000 ms (`shoot.mjs:24`) — enough for build and
shader compile in most cases, but not a proof of stability, and known to need
raising for 4–5 Bloom Bouquets (`realistic-soft-carnation…md` §4.3, §5).

1. Wait at least `WAIT` ms (6000 default; raise for multi-Bloom).
2. Capture two frames back-to-back; they must be pixel-identical (exact PNG byte
   equality or zero pixel diff at `threshold: 0`). If not, wait and retry; record
   `stable_pair: yes` in the manifest. A frame without a stable pair is a draft,
   not evidence.
3. If stability cannot be achieved (e.g. sway still on, shader still compiling),
   say so in the report as a rig failure — do not score traits from an unstable frame.

### 1.5 Backend recording

**[Evidence]** The page creates a `WebGPURenderer`, falling back to WebGL2 when the
browser has no WebGPU or `?webgl` forces it (`main.ts:29-36`), and describes the
actual backend in the HUD/console (`main.ts:109-123`: e.g. `WebGPU (<adapter>)`,
`WebGPU (SOFTWARE: …)`, `WebGL2 (forced by ?webgl)`, or the fallback reason).
Antialiasing and pixel ratio likewise come from the URL (`main.ts:33,35`).

**[Recommendation — project rule]**

- Record the HUD backend string verbatim in the manifest, every session.
- A `SOFTWARE` (SwiftShader/fallback adapter) backend invalidates timing claims
  and must be flagged; the flower may still be scored, but perf verdicts may not.
- **Never compare a WebGPU frame against a WebGL2 frame as if they were the same
  render.** Cross-backend agreement is its own check (§2, view V10).

### 1.6 Colour space and resolution of the *photo* side

**[Evidence]** three.js renders in a Linear-sRGB working colour space and outputs
sRGB by default; fully-rendered PNG/JPEG output generally uses sRGB
([three.js colour-management manual](https://threejs.org/manual/pages/color-management.html);
`WebGLRenderer.outputColorSpace` default is `SRGBColorSpace`
([docs](https://threejs.org/docs/pages/WebGLRenderer))). sRGB itself is standardised
as IEC 61966-2-1 with a D65 white point and defined primaries
([ICC registry entry for sRGB](https://registry.color.org/rgb-registry/srgb)).

**[Evidence — repo files]** Neither `orange-2.jpg` nor `odd-red.jpg` carries an
embedded ICC profile (checked on the files as viewed), and `orange-2.jpg` is only
500×352 px while `odd-red.jpg` is 1290×1720 px.

Consequences, as **[Recommendation — project rule]**:

1. Treat both photos' pixel values as **sRGB-encoded working values** and say so in
   every colour claim. Do not invent a profile for them. If a profile is later
   found, re-sample (§3.4) and note the change — old ΔE numbers are not comparable.
2. **Never upscale the photo** to meet the render. `orange-2.jpg` comparisons are
   made at the photo's native 500 px width (render downscaled or crop matched to
   it); upscaled photo pixels are interpolation, not evidence. `odd-red.jpg` may
   be compared at higher resolution, but the crop (§2.1) still defines the scale.
3. Render PNGs are saved losslessly (Playwright screenshots are PNG/WebP, both
   lossless by default ([Evidence](https://playwright.dev/docs/test-snapshots)));
   never re-save evidence as JPEG (see §7).
4. Judge colour on a display/session whose output is sRGB-consistent, and record
   it in the manifest. (Viewing-surround discipline is good practice; the ICC
   FAQ recommends neutral, matte, sub-60%-reflectance surrounds for critical
   viewing ([Evidence](https://color.org/faqs)) — labelled here as practice to
   follow, not as a proven requirement for this project.)

### 1.7 Invariants: what must never change between compared renders

**[Recommendation — project rule]** For any *pair* of renders that will be compared
(before/after an experiment, or render-vs-photo), the manifest header lists two
columns. Anything not declared under CHANGED must be identical.

| FIXED (never move inside a comparison) | CHANGED (declared, usually 1 item) |
|---|---|
| Code SHA (except the single experiment under test, declared) | The one parameter/code path under test |
| `seed`, `variant`, Species params (`form, petals, open, frill, teeth, cut, rings, colour, calyx, blooms`) | — |
| Look (`look=`, `proto=`) | — |
| Lighting (`sun, skylight, backlight, contrast, floor, bounce, bg`) | — |
| Camera (`zoom, turn, tilt, at`) **and** reference crop box and scale | — |
| `aspect, height, dpr, aa, clean, still`, viewport, browser/backend | — |
| Photo crop, sampling boxes, rubric thresholds | — |

Camera moves are allowed **between views** (§2) — each view is compared only
against its own photo counterpart or its own previous capture at the *same* camera.
A camera move inside a before/after pair voids the pair (§5, rule A2).

---

## 2. Required views — no single hero shot suffices

**[Recommendation — project rule]** A verification run produces the full view set
below for the primary seed, plus a reduced set (V0, V2, V3, V6) for the two
robustness seeds (§1.3). A handoff claim based on V0 alone is invalid. Rationale:
each diagnosed failure mode in `realistic-soft-carnation…md` §1 is visible in at
most a few views — rim teeth only in a rim zoom, foil edges only edge-on, printed
veins only at 100%, sphere silhouette only in silhouette overlay, backend
divergence only in the WebGL2 frame.

View URL deltas are relative to the campaign base URL `B` (full pinned query for
the reference match, e.g. the Orange pair framing or the Red single-Bloom framing,
with lighting pinned per ticket #18 “Photo matching: light, colour, camera — and
proving the match”). Camera parameter meanings (`zoom/turn/tilt/at`, ranges, and
the guide's own recipes such as top view `tilt=70&zoom=2.4&at=0,0.8`, side view
`turn=90`, close-up `zoom=2.5&at=0,0.8`) are from `guide.md` Camera table and
Recipes **[Evidence]**.

### 2.1 Reference crop discipline (applies to every view)

**[Recommendation — project rule]**

1. Before shooting, define the photo crop box per target Bloom: bounding box of
   the Bloom plus a small margin, in photo pixels, recorded in the manifest.
   For `orange-2.jpg` there are two target Blooms (front-right primary, left
   secondary); for `odd-red.jpg` the target is the foreground hero Bloom only,
   with an explicit **exclusion list** (hands, cone, table reflections, asters,
   yellow/white Blooms) that the render is *not* scored against.
2. The render camera is framed so the render Bloom's bounding box matches the
   photo crop's Bloom box within the §3.1 silhouette band. “Matched scale” means
   same Bloom size in pixels at 100% display (§2.2 V0), not same camera numbers —
   the photo's camera is unknown, so the Bloom box is the standard, not the lens.
3. Crops are saved once (`crops/…`, §7) and reused. Re-cropping between before/
   after voids the comparison (§5, rule A6).
4. For zoom views (V2–V5) the photo counterpart is the corresponding sub-crop of
   the same saved photo crop — never a separately framed enlargement.

### 2.2 The view table

| ID | View | URL delta from `B` | What it proves / traits scored |
|---|---|---|---|
| **V0** | Hero matched frame | none (base) | Overall match at matched scale: silhouette, composition, colour gradient, light. Side-by-side with photo crop at 100% (§2.3). |
| **V1** | Silhouette overlay | none (same capture as V0; overlay made in post from V0 + photo crop, §3.1) | Proportions only: bbox aspect, outline overlap. Interior traits are *not* scored here. |
| **V2** | Heart zoom | `zoom≈3–4`, `at=` at Bloom centre (guide: centre ≈ `0,0.8` single Bloom) | Heart closure, inner petal layering, innermost petal shape. |
| **V3** | Rim petal zoom | `zoom≈3–4`, `at=` at a named outer-petal rim landmark | Rim teeth shape/depth, rim fold scales, vein fade at rim, pale rim feathering. |
| **V4** | Calyx / epicalyx zoom | `zoom≈2.5–3`, `at=` at Bloom base, lower tilt to include calyx mouth | Calyx teeth/ribs, epicalyx scales, whether green parts read as soft context or spikes (§3, calyx trait). |
| **V5** | Stem / leaf node view | `zoom≈1.2–1.6`, `at=` lowered along stem to a named node | Stem grounding/exit direction, leaf attachment if the Species has leaves, stem calibre. (In `orange-2.jpg` the node region is the visible stem below the left Bloom; in `odd-red.jpg` stems are mostly hidden by the cone — score only what the photo shows.) |
| **V6** | Edge-on petals | `turn=90` (guide side recipe), `zoom≈1.5–2.5` | Petal thickness read, front/back colour jump at silhouette, dark-rod artefacts. Photo counterpart: side lobes of `odd-red.jpg` hero / `orange-2.jpg` right Bloom edge. |
| **V7** | Backlit / translucency diagnostic | `turn=180` plus the campaign's pinned `backlight` (diagnostic lighting declared in manifest; **not** a photo-match view) | Translucency quality only: rim glow vs blow-out, warm crevices. No photo has a pure backlit counterpart here, so V7 is scored against the *trait band* (§3), never as photo match. |
| **V8** | Petal underside | `tilt<0` (looking up, guide Camera table), `zoom≈2`, `at=` at outer-petal underside | Underside colour vs upper face, reflexed outer petals, underside translucency. Counterpart: lower reflexed petals in both photos. |
| **V9** | Full multi-Bloom Bouquet | `blooms=` per target (Orange pair/trio framing; `at=` near Bouquet centre per guide — bunch centre ≈ `0,0.6`, not the single Bloom's `0,0.8`) | Bouquet composition: Bloom spacing/overlap, stem convergence below frame, no interpenetration. Counterpart: the whole `orange-2.jpg` frame; for `odd-red.jpg`, only the hero-Bloom placement is scored (context excluded, §2.1). |
| **V10** | Forced-WebGL2 fallback frame | `B` + `webgl` (everything else identical) | Backend parity: pixel-diff V10 vs V0 and a visual pass. Any material/geometry claim must survive V10 (`realistic-soft-carnation…md` §3: “always screenshot once with `&webgl`… GLSL/WGSL codegen paths differ”). |
| **V11** | Top view (when heart/form is in dispute) | `tilt=70&zoom=2.4&at=0,0.8` (guide recipe) | Heart closure and layering from above; packing regularity. Optional unless V2 is contested. |

Rules for the set **[Recommendation — project rule]**:

- All views are captured and archived even when they look bad. A missing view at
  handoff = gate failure (§6), not a neutral omission.
- Between views only the declared camera delta changes; seed, light, Look, rig
  stay pinned (§1.7).
- V7's diagnostic lighting is declared and never silently substituted into V0
  comparisons.
- For multi-Bloom targets, V2–V5 are shot on the **primary (front) Bloom**;
  a second-Bloom heart zoom is added only if a defect is reported there.

### 2.3 How views are compared (display discipline)

**[Recommendation — project rule]**

1. **100% matched scale first.** Photo crop and render are displayed side-by-side
   at native pixels (no browser zoom, no fit-to-screen rescaling) with Bloom
   boxes aligned. Judging from a shrunken contact sheet or a phone thumbnail is
   prohibited for scoring (§5, rule A1); thumbnails are for navigation only.
2. **Silhouette overlay (V1)** is a separate artefact: photo outline and render
   outline at ≥50% opacity over each other after bbox alignment, plus the
   numeric overlap from §3.1. It is never the only comparison.
3. **Zoom crops are extracted at native resolution** from the saved PNGs (no
   upscaling beyond 1:1 for scoring; a 2× enlargement may be *shown* for
   legibility in a report but must be labelled “enlarged, not scored at this
   scale”, and the 1:1 crop must also be attached).
4. Every score in §3 cites the view ID(s) it was judged from. A trait scored
   from an unspecified view is unscored.

---

## 3. Scoring rubric — per trait, with pass/watch/fail bands

Scoring scale **[Recommendation — project rule]**: each trait is `PASS`, `WATCH`,
or `FAIL`, with the measurement or named-view observation attached. Traits are
**never averaged** into a single number. `WATCH` means borderline or
seed-dependent and must be filed as a non-blocking issue (§4) if it recurs at any
robustness seed. All numeric bands below are project starting tolerances, to be
calibrated after the first few campaigns; none is claimed as a universal constant.

Photo anchors are from the two named photos as viewed (§header) plus
`realistic-soft-carnation…md` §1–2 diagnosis of the current build.

### 3.1 Silhouette and proportions

- **Judge from:** V0 + V1. **Method:** Bloom bounding-box aspect ratio (width/
  height) for photo crop vs render; outline overlap (intersection-over-union of
  Bloom masks after bbox alignment — mask by hand/magic-wand on the saved crops,
  method recorded in manifest).
- **PASS:** bbox aspect within ±10% of photo; mask IoU ≥ 0.85; no perfect-circle/
  sphere read (outline must show lobe-scale irregularity at matched scale, as in
  both photos — the diagnosed failure is every petal tip landing on one sphere,
  `realistic-soft-carnation…md` §1.8).
- **WATCH:** aspect within ±15% or IoU 0.75–0.85, reproduced at ≥2 seeds.
- **FAIL:** outside WATCH, or a visibly engineered silhouette (perfect ball,
  symmetric tiers, straight petal sides) at matched scale.

### 3.2 Petal count and layering

- **Judge from:** V0 (rim perimeter), V2/V11 (heart layering).
- **Method:** count *visible outer lobes/tips* on the rim perimeter (full petal
  count is not countable in a double carnation and must not be faked); count
  visible inner layers around the heart. Record counts as ranges.
- **PASS:** visible rim lobes within ±20% of the photo crop's count; layering
  reads as irregular imbrication (overlapping shingles, no machined regularity —
  the enemy is regularity, not any particular packing law,
  `realistic-soft-carnation…md` §2.7); no petal visibly clipping through a
  neighbour.
- **FAIL:** lobe count off by >20%, cloned/resetting petal pattern readable as
  repetition, or any interpenetration/floating petal at 100%.

### 3.3 Fold / ruffle scales

- **Judge from:** V3 (rim), V0 (whole Bloom). Anchor: both photos show a few
  large folds per outer petal with fine crinkle only in the last ~1–2 mm of the
  rim (`realistic-soft-carnation…md` §2.1).
- **PASS:** 2–4 broad lobes per outer petal; fine crinkle confined to roughly
  the outer 15% of the blade; fold amplitude respects the measured buckling
  bound (`A ≈ 0.15λ`, Sharon et al. via `realistic-soft-carnation…md` §1.2/§3 —
  cited there; the current build's medium wave at 0.22 exceeds it).
- **FAIL:** pleats running the full blade length (paper-fan/wood-shaving read),
  equal-amplitude sine folds repeating identically petal-to-petal, or fine
  crinkle over the whole blade.

### 3.4 Rim teeth

- **Judge from:** V3 at 100% (1:1 crop attached). Anchor: in `orange-2.jpg` the
  rim reads as soft rounded lobes/scallops; in `odd-red.jpg` outer rims are
  broad wavy lobes with pale edges. Botany background (via
  `realistic-soft-carnation…md` §1.3): most cultivars are crenate/sinuate —
  rounded scallops — and a named cultivar's edge depth is ≈1.6 mm on a 44 mm
  outer petal; the current triangle-wave notch is the diagnosed
  “pinking shears” cue.
- **PASS:** tooth tips rounded at 100% (no point cusp resolvable); notches are
  broad U/scallop valleys, not V cuts; depth visually consistent with the
  campaign's pinned `cut` (Orange starting point in prior research: `cut≈0.015`,
  teeth≈26 — a *starting point from that document*, not a pass value here).
- **FAIL:** pointed triangular teeth or sharp V notches readable at 100% in V3;
  sawtooth sparkle along the rim (the diagnosed normals-vs-triangles artefact,
  §1.1 of prior research) counts here.
- **Measurement (optional, reported if taken):** tooth pitch and depth as
  fractions of the host petal's length, from the V3 crop. Report as ranges
  across ≥5 teeth; single-tooth numbers are false precision.

### 3.5 Heart closure

- **Judge from:** V2 (and V11 if contested). Anchor: both photos show a tight,
  closed heart — `odd-red.jpg` a dense coral knot, `orange-2.jpg` a gathered
  peach centre with no see-through gaps. Prior prototype verdict (kept):
  innermost petals narrower (×0.55) and more deeply cupped so the centre is a
  tight roll instead of flat fans crossing it
  (`realistic-soft-carnation…md`, Prototype verdict).
- **PASS:** no background/paper visible through the centre at 100%; inner petals
  form a roll/knot, not flat blades crossing the middle.
- **FAIL:** any see-through hole at the heart, or flat fan petals radiating
  across the centre.

### 3.6 Colour gradient (sampled values + ΔE tolerance)

- **Judge from:** V0 (landmarks), V3 (rim feather), V6/V8 (underside), V7
  (backlit behaviour, trait-scored only).
- **Method [Recommendation — project rule]:**
  1. On the saved photo crop and the saved render, place named landmark boxes
     (heart, mid-body of a named outer petal, rim-feather zone just inside the
     rim, deepest crevice shadow, underside of a named reflexed petal). Box size
     scales with image width (e.g. ~3% of crop width, square), recorded in the
     manifest. Use the **median** of each box, never a single pixel.
  2. Convert medians to CIELAB (D65, from sRGB working values per §1.6) and
     compute **CIEDE2000 ΔE00** between photo-landmark and render-landmark
     medians of the *same named landmark*. Report ΔE00 **and** the signed
     lightness/chroma/hue direction (render darker/lighter, duller/more vivid,
     hue shifted which way) — a bare ΔE00 hides the fix.
  3. A landmark only counts if the anatomy is present in both images (e.g. a
     rim-feather box on a petal that exists in both). Misaligned pixel-wise ΔE
     maps between photo and render are prohibited as trait evidence (§3.8):
     the Blooms are different petal arrangements, so per-pixel difference mostly
     measures misregistration, not colour error.
- **Formula scope [Evidence]:** CIEDE2000 (CIE 142-2001; now ISO/CIE 11664-6:2022)
  is a colour-difference formula for CIELAB coordinates, with corrections for
  lightness/chroma/hue perception, defined under reference conditions for small
  differences ([CIE publication page](https://www.cie.co.at/publications/colorimetry-part-6-ciede2000-colour-difference-formula-1);
  Sharma, Wu & Dalal 2005, *Color Research & Application* 30:21–30,
  [PDF](https://hajim.rochester.edu/ece/sites/gsharma/papers/CIEDE2000CRNAFeb05.pdf),
  DOI [10.1002/col.20070](https://doi.org/10.1002/col.20070) — which also warns
  that implementations of the formula are easy to get subtly wrong and must be
  tested against the paper's supplementary data; use a tested implementation and
  name it in the manifest). Sharma et al. note the formula “is applicable
  primarily for small color differences” — landmark-median differences in a match
  campaign are intended to be in that regime, which is why this document uses
  ΔE00 only on landmark medians, never as a whole-image score.
- **Threshold meaning [Evidence]:** there is no universal ΔE00 pass value. The
  often-quoted “2.3 = just noticeable” figure belongs to the older CIE1976
  ΔE*ab formula (JND_CIE1976 = 2.3, table after Mokrzycki & Tatol 2011, in the
  [colour-science library docs](https://colour.readthedocs.io/en/develop/_modules/colour/difference/delta_e.html
  citing Mokrzycki & Tatol, *Machine Graphics and Vision* 20:383–411) — **do not
  apply 2.3 to ΔE00**. Measured ΔE00 thresholds vary with material, observers and
  site: e.g. in dental-ceramic psychophysics, 50:50% perceptibility was
  ΔE00 ≈ 0.8 and acceptability ≈ 1.8 under simulated clinical conditions, and
  observer groups and sites differed significantly (Paravina et al. 2015,
  *J Esthet Restor Dent*, [DOI 10.1111/jerd.12149](https://doi.org/10.1111/jerd.12149);
  review: Paravina et al. 2019,
  [DOI 10.1111/jerd.12465](https://onlinelibrary.wiley.com/doi/full/10.1111/jerd.12465)).
  Those are dentistry numbers, **not** carnation tolerances; they are cited only
  to prove that a single magic ΔE threshold does not exist.
- **Project bands [Recommendation — project rule]:** for landmark-median ΔE00
  (kL=kC=kH=1, implementation named):
  - `PASS`: every landmark's ΔE00 (computed on box medians) ≤ 2.0, with hue error
    not systematically one-signed across all landmarks;
  - `WATCH`: any landmark 2.0–3.5, or all landmarks biased the same direction
    (global cast) even if each is ≤2.0;
  - `FAIL`: any primary landmark > 3.5, **or** a hue-category flip at any
    landmark (e.g. render reads pink where `odd-red.jpg` heart is
    coral-scarlet, or orange where `orange-2.jpg` rim is cream-pink) regardless
    of the numeric ΔE00.
  - Gradient *shape* is scored separately from absolute values: `orange-2.jpg`
    must get paler toward the rim with the feather starting inside the rim;
    `odd-red.jpg` must deepen (not grey out) in shadow. A uniformly-shifted but
    correctly shaped gradient is WATCH (lighting/colour pipeline may fix it);
    a flat or reversed gradient is FAIL.
- **Spot-check anchors (re-sample per §3.6 method; §header table):**
  `orange-2.jpg` heart ≈ `#EFA776`–`#F2B194`, pale body up to `#F8C4B6`, rim
  feathering into cream-pink; `odd-red.jpg` heart/body ≈ `#FD7A69`/`#FE6860`,
  right petal `#E75131`, deep shadow `#C5361F`. These are medians of small boxes
  on JPEGs without ICC profiles — treat the last hex digit as noise.

### 3.7 Veins

- **Judge from:** V3 and V0 at 100%. Anchor: in `orange-2.jpg`, pink vein traces
  radiate/fan from the claw and fade before the rim; in `odd-red.jpg`, vein
  shading is tonal inside saturated petals, not drawn lines.
- **PASS:** veins fan from the claw, vary in spacing/strength petal-to-petal,
  fade out before the rim; vein colour is a tonal shift of the host petal.
- **FAIL:** uniform parallel printed lines of constant count/strength foot-to-rim
  (the diagnosed shared vein pass: 18 identical lines on every petal,
  `realistic-soft-carnation…md` §1.7), or veins visible as striping at arm's
  length in V0.

### 3.8 Translucency and highlights

- **Judge from:** V7 (diagnostic), V6 (edge-on), V0 (crevice colour).
- **PASS:** in V7, rims and thin outer petals glow pale/tinted, not blown white;
  in V0, crevices stay warm (peach/red bounce, as both photos show) instead of
  grey-black; matte-shiny read — broad soft highlight, no chalk, no gloss
  (cultivar descriptions “Matte to shiny” petals, `realistic-soft-carnation…md`
  §2.5). No dark rod/outline where a petal turns edge-on: the prior prototype's
  solid-thickness variant was rejected precisely because edge-on central petals
  read as “dark rods/outlines” at both thicknesses tried
  (`realistic-soft-carnation…md`, Prototype verdict) — that rejection is standing
  evidence for this fail trigger.
- **FAIL:** chalk-flat Lambert read with dead crevices; blown-white backlit
  petals; grey or black edge-on petals; hard specular streaks (plastic).

### 3.9 Calyx, stem, and leaf grounding

- **Judge from:** V4 (calyx), V5 (stem/node), V9 (convergence).
- **PASS:** calyx mostly hidden by reflexed outer petals as in `orange-2.jpg`
  (green present but subordinate; a green bud between Blooms is acceptable
  context); calyx teeth/epicalyx tips rounded, ribs irregular; stem calibre and
  direction plausible, stems genuinely converge to one root below frame in V9
  (Bouquet definition, `GLOSSARY.md`); leaves, where the Species has them, are
  attached at nodes with a plausible size/posture for the visible stem length.
  In `odd-red.jpg` little stem/green is visible behind the cone/filler — absence
  there is not a defect; inventing prominent green there would be.
- **FAIL:** green spikes dominating the Bloom base; collinear wire stem that
  cannot converge in V9; floating/disconnected parts; stems exiting the frame
  edge instead of the bottom in a matched Bouquet framing.

### 3.10 Light direction and softness

- **Judge from:** V0 vs photo crop (shadow direction, crevice colour, highlight
  placement). Anchors: `orange-2.jpg` — diffused, soft-edged, shadows stay
  peach; `odd-red.jpg` — warm indoor modelling on the hero Bloom, harder
  reflections confined to the background table (excluded context).
- **PASS:** key-light direction matches the photo's modelling (state it: e.g.
  “upper-left, diffuse”); shadow edges soft at 100%; deepest crevice still
  tinted by petal colour (bounce), not neutral black.
- **FAIL:** hard black crevices (the diagnosed stacked-AO failure,
  `realistic-soft-carnation…md` §1.6), shadow direction contradicting the photo,
  or a lighting change used to hide a geometry defect (§5, rule A4).

### 3.11 Composition

- **Judge from:** V0/V9 vs photo crop.
- **PASS:** Bloom box centre within ±5% of crop width/height of the photo's;
  Bloom fills the crop comparably (bbox band §3.1); stems exit at the bottom in
  Bouquet views; exclusion-zone content from `odd-red.jpg` is simply absent (not
  scored, §2.1); no UI, cursor, or hover artefact in frame.
- **FAIL:** Bloom cropped by the frame, marooned in empty background, or
  composition achieved by moving the camera between compared pairs (§1.7).

### 3.12 What automated metrics can and cannot prove

**[Evidence-based limits; the “valid use here” column is Recommendation.]**

| Metric | What it actually measures | Valid use in this project | Cannot prove / limits |
|---|---|---|---|
| Pixel diff with per-pixel threshold + differing-pixel budget (Playwright `threshold` + `maxDiffPixels`/`maxDiffPixelRatio`) | Same-pixel YIQ colour difference count between two same-size images ([Playwright docs](https://playwright.dev/docs/test-snapshots); API: `threshold` 0–1, default 0.2, quality of “different”, budgets control “how many” ([API](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-screenshot-1))) | **Regression between two renders at the identical pinned state** (V0-vs-V0 before/after a code change; V10-vs-V0 backend parity). Same environment required — rendering varies by OS/browser/hardware/headless ([Evidence](https://playwright.dev/docs/test-snapshots)). | Anything about render-vs-**photo** likeness. With default `threshold: 0.2`, whole classes of small colour shifts count as “not different”; a PASS is “no regression detected”, never “looks like the photo”. |
| PSNR (MSE-based) | Mean squared pixel error, same pixels | Same-content render-vs-render regression only, same pinned state. | Cross-content quality. Huynh-Thu & Ghanbari (2008) show PSNR tracks subjective quality only while content (and codec) is unchanged; when content changes, correlation with subjective scores collapses and it “cannot be a reliable method for assessing… quality across different video contents” ([DOI 10.1049/el:20080522](https://doi.org/10.1049/el:20080522)). A photo and a render are different contents with different petal placements by construction — PSNR between them is out of scope. |
| SSIM / MS-SSIM | Local structural similarity (luminance/contrast/structure) vs a reference treated as perfect (Wang et al. 2004, *IEEE TIP* 13:600–612, [DOI 10.1109/TIP.2003.819861](https://doi.org/10.1109/TIP.2003.819861)) | Secondary signal for aligned, same-view render-vs-render pairs, at a declared scale. | Photo-likeness. The authors' own usage note warns the single-scale index is “most effective if used at the appropriate scale”, which depends on image resolution and viewing distance ([author page](https://ece.uwaterloo.ca/~z70wang/research/ssim)) — an undeclared scale makes the number meaningless. Zhang et al. note SSIM “was not designed for situations where geometric distortion is a large factor” ([LPIPS paper](https://openaccess.thecvf.com/content_cvpr_2018/papers/Zhang_The_Unreasonable_Effectiveness_CVPR_2018_paper.pdf)) — render-vs-photo is exactly that situation. |
| LPIPS (learned perceptual patch similarity) | Distance between deep-feature embeddings of two patches, calibrated on human 2AFC judgements (Zhang et al., CVPR 2018 ([paper PDF](https://openaccess.thecvf.com/content_cvpr_2018/papers/Zhang_The_Unreasonable_Effectiveness_CVPR_2018_paper.pdf))) | Optional secondary ranking of *render-vs-render* variants on the same view, reported with backbone/version. | A pass/fail verdict, and any render-vs-photo judgement: LPIPS was validated on distortions *of the same patch* (reference vs distorted versions), not on different instances at different poses. The paper itself reports human judgements are context-dependent, “many different senses of similarity” coexist, similarity judgements “may not actually constitute a distance metric”, and directly fitting a metric to human judgements “fails to generalize” ([paper](https://arxiv.org/abs/1801.03924) text). On its own benchmark, humans were only 73.9% self-consistent (deep metrics ≈68–69%, ℓ2/SSIM ≈63%) — a hard ceiling on what the number can mean. Later work finds spatial deep-perceptual metrics degrade under rotation/translation/skew ([flaws study](https://arxiv.org/pdf/2207.02512)) — again, exactly the render-vs-photo differences. |
| ΔE00 on landmark medians (§3.6) | Colour difference between two named patches under stated conditions | Colour-gradient trait (§3.6), with implementation and conversion named. | Anything spatial (shape, position, count) or anything about misaligned per-pixel maps. Formula scope: small differences under reference conditions ([Evidence](https://www.cie.co.at/publications/colorimetry-part-6-ciede2000-colour-difference-formula-1)). |
| Colour histogram (photo vs render) | Marginal distribution of colours, position discarded | Detecting a systematic cast (e.g. whole-image hue shift) as a screening signal. | Trait passes. As a matter of definition, a histogram is unchanged by permuting pixels — two images with identical histograms can be a Bloom and colour noise. It can *suggest* investigation; it can never close an issue. [Mathematical inference from the definition; no external claim.] |
| Silhouette IoU (§3.1) | Outline overlap after bbox alignment | Proportions trait only. | Interior traits (heart, veins, colour). An IoU PASS with a FAIL heart is still a failed handoff (§6). |

Metric discipline **[Recommendation — project rule]**:

1. Every reported metric names: formula + implementation/version, alignment,
   scale/downsampling, colour-space conversion, and the pair it was computed on.
2. A metric PASS never overrides a visual FAIL on the same trait. A metric FAIL
   obliges the agent to *look* and file or explain — it does not auto-close or
   auto-open a trait verdict without that look.
3. Metrics are computed on the saved PNGs (lossless), never on re-saved JPEGs or
   screen photographs.

---

## 4. Issue reporting — the per-defect template

**[Recommendation — project rule]** Every `FAIL`, and every recurring `WATCH`,
gets one issue report in exactly this shape. The test: a human must be able to act
(spawn the fix experiment, or accept/reject the trait) without re-deriving
anything — no re-shooting, no re-measuring, no guessing which seed or crop.

### 4.1 Template (copy verbatim)

```markdown
## Issue <id>: <one-line defect title>

- **Severity:** S1 | S2 | S3 | S4        (§4.2)
- **Blocking:** yes | no                (§4.2)
- **Trait:** <rubric trait, §3 name>    **View(s):** <V-ids>
- **Species / Look / variant:** <e.g. carnation / Solid mesh (proto=1) / orange>
- **Pinned state:** <manifest: SHA, full sorted url_query, seed, backend,
  rig values; or archive manifest path, §7>
- **Reference:** <photo filename + crop box (px) + anatomical landmark>
- **Render evidence:** <archive file paths for the view(s) at 100%, plus the
  1:1 zoom crop file; enlarged copies labelled if included>
- **Location:** <crop fractions (x0,y0,x1,y1) in the 100% comparison image AND
  pixel box in the saved PNG AND anatomical name, e.g. "upper-right outer petal,
  rim, 3rd tooth from top">
- **Observed (render):** <what is seen at 100%, with any measurement as a range>
- **Expected (photo):** <what the photo shows at the same landmark/type, quoted
  from §3 anchor or the crop itself>
- **Before/after evidence:** <previous-good render file (if regression) or
  "first occurrence — no before"; after-fix evidence is added on closure>
- **Metrics (if any):** <value + formula/implementation + alignment + scale,
  §3.12; or "none — visual verdict">
- **Ranked hypotheses:**
  1. <most likely cause> — <the observation that supports it>
  2. <next> — <supporting observation>
  3. <…>
- **Next experiment:** <single declared change; FIXED list per §1.7; predicted
  visual difference; success/failure criterion stated BEFORE running it>
- **Seed robustness:** <fails at primary seed only / all declared seeds (§1.3)>
```

### 4.2 Severity and blocking

**[Recommendation — project rule]**

| Severity | Meaning | Blocking? |
|---|---|---|
| **S1** | Broken render: black/empty frame, crash-level artefact, backend divergence in V10, interpenetration visible in V0 | Blocking — handoff forbidden until closed or explicitly waived by the human (§6) |
| **S2** | Trait FAIL visible at 100% in its judged view (e.g. pinking-shears rim in V3, see-through heart in V2, dark edge-on rods in V6) | Blocking for “done” claims on a tied trait; may be non-blocking only if moved into the plan/spec as an explicit requirement with the evidence attached |
| **S3** | Trait WATCH, or FAIL confined to a diagnostic view (V7) or a non-primary Bloom | Non-blocking; must still be filed if recurring |
| **S4** | Cosmetic/nit within a passing band | Non-blocking; file only if it might mask a regression baseline |

Blocking is a property of the *claim*, not just the defect: an S2 rim-teeth issue
blocks “rim trait passes” and any handoff that asserts it, even if other traits pass.

### 4.3 Worked example — **[EXAMPLE — hypothetical numbers, real failure mode]**

> The failure mode below is real and diagnosed in
> `realistic-soft-carnation…md` §1.3 (triangle-wave `notch()` = pinking shears;
> Orange starting `cut 0.025` ⇒ notches up to ≈0.034 × blade length). The specific
> measurements, files and coordinates are invented for this example and must not be
> quoted as observations of the current build.

```markdown
## Issue EX-01: Rim teeth read as pinking-shears points on outer petals

- **Severity:** S2
- **Blocking:** yes — blocks any "rim teeth PASS" claim; handoff only as a
  spec requirement (§4.2)
- **Trait:** Rim teeth (§3.4)   **View(s):** V3 primary, V0 supporting
- **Species / Look / variant:** carnation / Solid mesh (proto=1) / orange single Bloom
- **Pinned state:** archive manifest `2026-…/manifest.md`;
  `variant=orange&look=mesh&seed=2&blooms=1&clean&still&aa&dpr=2&aspect=1:1&height=1100`
  + campaign lighting pinned values; SHA `<example-sha>`; backend WebGPU (per HUD)
- **Reference:** orange-2.jpg, right-Bloom crop box (205,95)-(465,315) of 500×352;
  landmark: upper-right outer petal rim (≈10–11 o'clock of the right Bloom)
- **Render evidence:** `…/V3-rim_seed2_webgpu.png` (100%),
  `…/crops/V3-rim_1to1.png`; V0 hero for context
- **Location:** crop fractions (0.62,0.18)-(0.86,0.38) of the 100% V3 comparison;
  same-anatomy location on the right Bloom's upper-right outer petal, teeth
  2–7 from the petal's leading corner
- **Observed (render):** at 100% every tooth tip is a sharp point and every notch
  a narrow V; tooth depth measures ≈0.028–0.034 × host-petal length across
  6 teeth (range, V3 crop); rim sparkles sawtooth-fashion where teeth catch light.
  Pattern repeats identically on the neighbouring outer petal.
- **Expected (photo):** orange-2.jpg at the same landmark shows soft rounded
  lobes — scallop tips with no resolvable point, broad shallow valleys; fine
  fray only at the extreme edge (§3.4 anchor).
- **Before/after evidence:** first occurrence at primary seed (no prior good
  render); before = current build, after = TBD on closure (same pinned state
  except the declared change below)
- **Metrics (if any):** none — visual verdict. (A silhouette IoU was computed
  for §3.1 but is irrelevant to tooth shape and is not cited here.)
- **Ranked hypotheses:**
  1. Rim profile is a triangle wave (straight flanks meeting at a point) —
     supports: tips are cusps at every tooth, valley is a V, depth scales with
     the pinned `cut`; matches the diagnosed code path in prior research §1.3.
  2. Normals sharpen the read beyond the geometry (finite-difference normals
     sampling inside one facet at cusps) — supports: sparkle is stronger on
     light-facing teeth; would persist even with a slightly rounded profile.
  3. `cut` simply too deep for this variant — supports: depth fraction is high
     vs the ≈1.6 mm / 44 mm cultivar anchor (≈0.036 is the *cultivar's total
     edge width*, and our scallop valleys should be shallower and rounder).
- **Next experiment:** change ONLY the rim profile from triangle wave to a
  rounded crenate profile (zero slope at tooth tip), keeping teeth count and
  `cut` pinned; FIXED: SHA otherwise, seed=2, camera (V3 delta), lighting, rig.
  Predicted: tips become resolvable scallops in V3 at 100%; sawtooth sparkle
  reduces. Success criterion (pre-declared): no point cusp resolvable at 100%
  in V3 at seeds 2, 3, 7 (§3.4 PASS) AND V10 WebGL2 frame agrees visually.
  If sparkle persists with rounded tips, hypothesis 2 is promoted and the
  next experiment targets rim normals instead.
- **Seed robustness:** fails at primary seed 2; robustness seeds not yet shot
  for this trait — required before closure (§1.3)
```

An issue in this shape answers, without further questions: what is wrong, where
exactly, how bad, what the photo shows instead, what probably causes it (ranked,
with the distinguishing test), and the single next experiment with its success
criterion written *before* it is run.

---

## 5. Anti-self-deception rules

**[Recommendation — project rule]** Each rule names the self-deception it blocks
and the check that catches violations. “The agent looked carefully” is not a check.

| # | Rule | Blocked failure | Check |
|---|---|---|---|
| **A1** | **No thumbnail judging.** Traits are scored at 100% native pixels in side-by-side (§2.3). Thumbnails/contact sheets are navigation only. | “Looks fine” from a fit-to-screen view that hides rim teeth, heart gaps, printed veins. | Every score cites a view + a 1:1 crop file (§4.1). A score with only a contact-sheet reference is void. |
| **A2** | **No camera moves between comparisons.** Before/after pairs share the exact camera, crop and scale (§1.7). Moving the camera = new view, compared only at its own camera. | Cropping tighter to hide a sparse rim; moving back to hide a flat heart. | Manifests of the pair diffed: camera/crop/rig must be identical; only declared CHANGED items may differ. |
| **A3** | **No cherry-picked seeds or angles.** Seeds are pre-declared in the report header (§1.3); the prescribed view set (§2.2) is shot in full, bad views included. | The one flattering seed; the one angle where teeth vanish edge-on. | Report lists all declared seeds and all V-ids with PASS/WATCH/FAIL each; missing seed/view = gate failure (§6). |
| **A4** | **No hiding geometry with postprocessing or lighting.** Evidence frames are the raw pinned render (`&aa` only as pinned; no blur/DOF/bloom/denoise/composite). Lighting must not be changed to flatter a geometry defect inside a trait comparison; V7 diagnostic lighting is declared and never substituted for V0. | Soft-focus hiding sawtooth rims; raising `floor` to bleach muddy crevices and calling the geometry fixed. | Rig/light values in manifest identical across the pair (§1.7); any image-processing step between capture and scoring must be declared — undeclared processing voids the evidence. (A non-`aa` diagnostic frame may be filed *additionally*, labelled as diagnostic, never as the scored frame.) |
| **A5** | **No metric-gaming.** Metrics and thresholds are pre-declared (§§3.6, 3.12); alignment/scale may not be tuned until a metric passes; a metric PASS never overrides a visual FAIL. | Downscaling until SSIM looks good; nudging alignment so PSNR rises; reporting LPIPS because ΔE failed. | Metric block in every issue names alignment + scale + implementation (§4.1); threshold changes after seeing results require a dated amendment in the report, with the original verdict kept visible. |
| **A6** | **No comparing different crops, scales, or lighting.** Photo crop (§2.1), render scale, and pinned lighting are fixed across a campaign unless re-baselined campaign-wide with a written note. | Re-cropping the photo to a kinder patch; comparing a soft-light render to a hard-light photo region. | Crop boxes and pinned lighting in the manifest are identical across the compared set; campaign re-baselining creates a new archive folder (§7), never edited-in-place replacements. |
| **A7** | **No baseline laundering.** Regression baselines (V0/V10 previous-good renders) are replaced only by filing the pixel diff for review. Playwright's own `--update-snapshots` exists for this ([Evidence](https://playwright.dev/docs/test-snapshots)) — using it without reviewing the diff is prohibited here. | “Updating the baseline” to absorb a regression. | Diff artefact (§7) attached to the change; V10-vs-V0 and before/after diffs show only declared-change regions. |
| **A8** | **No cross-Look or cross-backend substitution.** Mesh traits are judged in Solid mesh; Stitches/Dots frames are never evidence for mesh traits (and vice versa). WebGPU frames never stand in for the V10 WebGL2 check. | Judging translucency from a Stitches frame; assuming WebGL2 matches because WebGPU does. | Manifest `look=`/`proto=` and backend string must match the trait's required rig; V10 file present (§6). |
| **A9** | **No moving goalposts.** Rubric bands (§3) are quoted in the report header before scoring. If a band proves wrong, amend it prospectively for the next campaign; never re-score the current campaign under edited bands without keeping the original under both. | Re-defining “rounded” after seeing pointy teeth. | Header bands + any dated amendments visible in the archived report (§7). |

---

## 6. Handoff gate — sign-off checklist and the agent/human split

### 6.1 The gate (all boxes required for either handoff type)

**[Recommendation — project rule]** The agent runs this checklist against the
archived evidence (§7) and pastes the completed checklist, with file paths, into
the handoff message. Unchecked boxes are stated as open items, not omitted.

**Capture integrity**

- [ ] Manifest complete for every evidence frame (§1.1); no unknown/clamped params
- [ ] `clean&still&aa`, pinned `dpr`/aspect/height/viewport; HUD logged once per session
- [ ] Two-identical-frames stability achieved and recorded (§1.4)
- [ ] Backend recorded; no `SOFTWARE` adapter surprise (§1.5)

**Views**

- [ ] V0–V10 present for the primary seed (V11 if heart/form contested); no view
      dropped because it looked bad
- [ ] V10 (forced WebGL2) diffed against V0; differences listed or “none beyond AA”

**Scoring**

- [ ] Every §3 trait scored PASS/WATCH/FAIL with view citation and measurement
      or named observation; no averaged score
- [ ] Colour: landmark ΔE00 reported with signed direction + implementation;
      no per-pixel photo-vs-render ΔE maps cited as trait evidence
- [ ] Robustness seeds re-shot (V0/V2/V3/V6 minimum) and scored (§1.3)

**Issues**

- [ ] Every FAIL (and recurring WATCH) filed in §4.1 shape, with pre-declared
      next experiment and success criterion
- [ ] No S1/S2 blocking issue open against a trait claimed as passing

**Regression**

- [ ] Before/after pixel diffs for any code change show only declared-change
      regions (Playwright-style threshold/budget declared, §3.12)
- [ ] Baselines updated only via reviewed diffs (rule A7)

### 6.2 Prototype → plan/spec vs implementation → review

**[Recommendation — project rule]**

- **Prototype (→ plan/spec):** the gate's purpose is to convert defects into
  requirements. Open S2/S3 issues are *expected* output and must be filed with
  ranked hypotheses and next experiments (§4) so the spec inherits evidence, not
  impressions. The prototype may hand off with FAILs — it may not hand off with
  *unfiled* FAILs, missing views, or unpinned renders.
- **Implementation (→ review):** the gate is a completeness bar. A trait claimed
  PASS must have its §3 evidence; S1/S2 issues against claimed traits block the
  handoff outright. Remaining non-blocking issues are listed in the handoff
  message by ID.

### 6.3 What the agent must self-verify vs what only the human judges

**Agent must self-verify** (the agent's handoff may assert these):

- Capture integrity, pinned-state reproducibility, stability (whole §6.1 checklist)
- Per-trait measurements: silhouette overlap/aspect, landmark colour medians and
  ΔE00 with direction, visible lobe counts, tooth-shape observation at 100%
- Regression and backend-parity diffs, with declared thresholds
- Honest defect filing: every observed FAIL/WATCH present in the archive, including
  at robustness seeds
- The factual sentence: “At SHA …, seed set …, views V… archived at …, traits X pass,
  traits Y fail/watch with issues …”

**Only the human judges** (the agent must *not* assert these; it must explicitly
hand them over as open human decisions):

- **Winner picks:** which variant/Look/parameter direction wins when several pass
  (e.g. which Orange framing, which material trial to keep)
- **Taste calls:** how much realism vs the embroidered-thread Look to trade; whether
  a correctly-shaped-but-cast colour gradient is “close enough” aesthetically
- **Conflict calls:** when traits conflict (colour right, form wrong), which matters
  more *for this deliverable* — the rubric deliberately does not average (§3)
- **Acceptability of the match overall:** “ultra-realistic”, “matches the photo” as
  a global claim. Agents report trait verdicts; the overall claim is the human's.
  (Grounding: the SSIM authors themselves note subjective evaluation is the only
  fully correct quantification of perceived quality ([Evidence](https://eceweb.uwaterloo.ca/~z70wang/publications/ssim.pdf),
  Introduction) — metrics and rubrics support human judgement, they do not replace it.)
- **Scope calls:** whether excluded context (`odd-red.jpg` hands/cone/table) should
  ever enter a composition target, and any waiver of an S1/S2 issue (§4.2)

Standard handoff sentence **[Recommendation — project rule]**:

> “Verification gate run at SHA …, archive …: capture rig pinned, views V0–V10
> present, robust seeds 2/3/7 scored. PASS: … FAIL (issues …): … WATCH: …
> Ready for human pick / spec. No overall photo-match claim made.”

An agent that writes “done — matches the reference” without the human-decision
list above has not completed the gate, however good the render looks.

---

## 7. Evidence archive — enough to reproduce any verdict later

**[Recommendation — project rule]** One folder per verification campaign (never
overwrite a previous campaign; a rig or crop change starts a new folder — rule A6).

```
verification/<ticket>-<slug>/<YYYY-MM-DD>__<short-sha>__<params-hash>/
  manifest.md            §1.1 manifest + rubric bands header (rule A9) + amendments
  report.md              completed §6.1 checklist + per-trait verdicts + issue index
  contact-sheet.png      labelled grid: photo crop first, then V0, V6, V9, V10 pairs,
                         then zoom crops (navigation only — never scored from, rule A1)
  views/
    <name>__V0-hero__seed2__webgpu__<hash>.png
    <name>__V2-heart__seed2__webgpu__<hash>.png
    … (V1, V3–V11 as applicable; V10 named __webgl2__)
  crops/
    photo-crop.png       saved reference crop (§2.1) + boxes overlay version
    <view>_1to1.png      native-resolution zoom crops cited in issues
  overlays/
    V1-silhouette-overlay.png
  diffs/
    <before>__vs__<after>__settings.txt   (threshold, budgets, counts)
    <before>__vs__<after>.png             (pixel-diff artefact, Playwright-style)
    V0__vs__V10-webgl2.png
  metrics.csv            metric, formula/impl, pair, alignment, scale, value (§3.12)
  issues/
    ISSUE-01-<slug>.md   (§4.1 shape; closure adds after-evidence + new manifest ref)
```

Naming fields, in order: `<reference-or-variant>__<view-id + landmark>__seed<n>__
<backend>__<params-hash>.png`. The params-hash is a short hash of the sorted query
string (§1.1) so two files that look alike can be told apart by name alone.

Rules **[Recommendation — project rule]**:

1. **Lossless only.** PNG (or WebP, both lossless in Playwright's implementation
   ([Evidence](https://playwright.dev/docs/test-snapshots))). No JPEG re-saves, no
   screenshots-of-screens, no messaging-app recompression of evidence files.
2. **Failed renders are kept.** A campaign archive with only passing views is
   presumptively cherry-picked (rule A3).
3. **Do not rely on `sandbox/shots/`** — it is gitignored precisely because shots
   may contain reference frames (`sandbox/scripts/shoot.mjs:3` comment)
   **[Evidence]**. Copy evidence into the campaign archive (or another durable,
   ticket-linked location) at capture time; record the archive path in the
   handoff message. If the project later commits archives, that is a deliberate,
   separate decision — reference-containing shots must be handled under whatever
   policy that implies, not by accident.
4. **Reproduction test (run before handoff):** from a fresh checkout at the
   manifest SHA, open the recorded URL, re-shoot V0; the pixel diff against the
   archived V0 must be zero (or within the declared Playwright-style threshold
   with every differing region explained by a declared environment difference).
   Failure to reproduce = the manifest is wrong; fix the manifest, not the verdict.
   (Expectation calibrated by Playwright's environment warning, §1: same repo SHA
   on a different GPU/browser may legitimately differ slightly — the diff then
   becomes evidence to explain, not a silent pass.)
5. ΔE00 numbers are reproducible only with their implementation: `metrics.csv`
   names it (Sharma et al.'s warning, §3.6, is why). Landmark box coordinates are
   stored with the numbers, so a future agent can re-sample the same anatomy on
   new renders instead of re-guessing positions.

---

## Uncertainties and open questions

1. **Photo colourimetry is approximate.** Neither photo carries an ICC profile;
   treating values as sRGB is an assumption (§1.6). `orange-2.jpg` is 500 px wide
   and JPEG-compressed — fine rim/vein traits are at the edge of what the file can
   prove, and V3 judgments against it carry that uncertainty. The spot-check hex
   values in §3.6 are medians of small boxes, not measurements of a cultivar.
2. **Cultivars are unknown** for both photos. Trait anchors (§§3.3–3.5) blend the
   photos themselves with generic published carnation descriptions (via
   `realistic-soft-carnation…md`); numbers transferred from a named cultivar
   (e.g. the 44 mm outer petal) are context, not photo facts.
3. **ΔE00 bands are project tolerances, not science.** §3.6's 2.0/3.5 bands are
   **[Recommendation]** informed by the *variability* of published ΔE00 thresholds
   (Paravina et al.), not derived for carnations or screens. First campaigns will
   show whether they bite too often or too rarely; amend prospectively (rule A9).
4. **No metric here is validated for render-vs-photo.** PSNR/SSIM/LPIPS limits in
   §3.12 are evidenced for their original domains; the conclusion that they cannot
   gate photo-likeness follows by mismatch of domain (different instance, large
   geometric difference), but no cited study tests this exact pairing. That gap is
   itself a reason the rubric is visual-first.
5. **The vector of “good” silhouettes** (IoU threshold 0.85, aspect ±10%) is a
   guess calibrated to be achievable-but-meaningful; a campaign whose photos are
   partly occluded (`odd-red.jpg` cone) must state how occlusion is masked,
   or drop IoU for that Bloom and say so.
6. **Leaves/stem anatomy in the current build** may have moved on since
   `realistic-soft-carnation…md` §1.9 (“no leaves anywhere” at that branch);
   V5 scoring follows §3.9 conditionally (“where the Species has them”) and the
   manifest records what the build actually contains.
7. This document standardises *verification*; it does not prove the pinned recipe
   from ticket #18 “Photo matching: light, colour, camera — and proving the match”
   is achievable. If §3 traits repeatedly FAIL at the pinned state, that is evidence
   about the recipe or the Species/Look — file it as such, with §4 reports, rather
   than loosening bands to pass.

---

## Sources

**Colourimetry (primary):**

- ISO/CIE 11664-6:2022 / CIE 142-2001, CIEDE2000 colour-difference formula —
  publication page and scope: https://www.cie.co.at/publications/colorimetry-part-6-ciede2000-colour-difference-formula-1
- Sharma, Wu & Dalal (2005), “The CIEDE2000 color-difference formula:
  Implementation notes, supplementary test data, and mathematical observations”,
  *Color Research & Application* 30:21–30 — https://hajim.rochester.edu/ece/sites/gsharma/papers/CIEDE2000CRNAFeb05.pdf,
  DOI https://doi.org/10.1002/col.20070
- Mokrzycki & Tatol (2011), “Colour difference ΔE — A survey”, *Machine Graphics
  and Vision* 20:383–411 (survey PDF: https://mk.bcgsc.ca/colorblind/DeltaE-Survey-2.pdf);
  CIE1976 JND 2.3 labelling as implemented/documented in colour-science:
  https://colour.readthedocs.io/en/develop/_modules/colour/difference/delta_e.html
- Paravina et al. (2015), “Color Difference Thresholds in Dentistry”,
  *J Esthet Restor Dent* — https://doi.org/10.1111/jerd.12149 (ΔE00 50:50%
  perceptibility ≈0.8, acceptability ≈1.8, in that domain);
  Paravina et al. (2019) review — https://onlinelibrary.wiley.com/doi/full/10.1111/jerd.12465
- sRGB definition (IEC 61966-2-1:1999), ICC registry: https://registry.color.org/rgb-registry/srgb
- ICC FAQs (viewing surround practice): https://color.org/faqs

**Image-quality metrics (primary):**

- Huynh-Thu & Ghanbari (2008), “Scope of validity of PSNR in image/video quality
  assessment”, *Electronics Letters* 44:800–801 — https://doi.org/10.1049/el:20080522
- Wang, Bovik, Sheikh & Simoncelli (2004), “Image quality assessment: From error
  visibility to structural similarity”, *IEEE TIP* 13:600–612 —
  https://doi.org/10.1109/TIP.2003.819861; full text https://eceweb.uwaterloo.ca/~z70wang/publications/ssim.pdf;
  authors' suggested-usage/scale note https://ece.uwaterloo.ca/~z70wang/research/ssim
- Zhang, Isola, Efros, Shechtman & Wang (2018), “The Unreasonable Effectiveness
  of Deep Features as a Perceptual Metric”, CVPR 2018 —
  https://openaccess.thecvf.com/content_cvpr_2018/papers/Zhang_The_Unreasonable_Effectiveness_CVPR_2018_paper.pdf,
  https://arxiv.org/abs/1801.03924
- “Identifying and Mitigating Flaws of Deep Perceptual Similarity Metrics” (2022)
  — https://arxiv.org/pdf/2207.02512

**Visual-regression / screenshot practice (official docs):**

- Playwright, Visual comparisons: https://playwright.dev/docs/test-snapshots
  (environment variation warning; `threshold`/`maxDiffPixels` semantics; PNG/WebP lossless)
- Playwright API, `toHaveScreenshot`: https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-screenshot-1
  (two-consecutive-screenshots rule; animations/caret defaults; YIQ threshold 0.2 default)
- pixelmatch (the comparator Playwright uses): https://github.com/mapbox/pixelmatch

**Renderer colour (official docs):**

- three.js colour-management manual: https://threejs.org/manual/pages/color-management.html
  (Linear-sRGB working space; sRGB output default; PNG/JPEG generally sRGB)
- three.js `WebGLRenderer.outputColorSpace`: https://threejs.org/docs/pages/WebGLRenderer

**This repo (code, docs, photos — at the `main` SHA this branch was cut from):**

- `GLOSSARY.md` (Bloom, Bouquet, Look, Species, Petal toolkit, Renderer)
- `sandbox/public/guide.md` (params, ranges, clamping/ignoring rules, variants, recipes)
- `sandbox/src/main.ts` (clean/aa/dpr/webgl handling, backend description)
- `sandbox/scripts/shoot.mjs` (fixed WAIT, HUD print, `shots/` gitignored note)
- `sandbox/scripts/browser.mjs` (headless Chromium, default viewport 1300×930)
- `docs/research/realistic-soft-carnation-and-multi-bloom.md` (diagnosis §1,
  target traits §2, screenshot recipes §5, prototype verdict on SSS/thickness/heart)
- Photos viewed: `reference/local/carnations/orange-2.jpg` (500×352),
  `reference/local/carnations/odd-red.jpg` (1290×1720)

**Cross-referenced ticket (by name only, not duplicated):** #18 “Photo matching:
light, colour, camera — and proving the match” (the pinned renderer recipe this
verification process consumes).
