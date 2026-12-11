# Reference traits: what the eight carnation photos actually show

Ticket #15, part of map #14 ("Map: an ultra-realistic coded carnation, matched to the
reference photos"). Question: what exactly do the reference photos show, trait by trait,
so "ultra-realistic" becomes a measurable checklist?

**Primary sources only.** Every trait claim below is from the eight image files
themselves, read with the image-rendering read tool (full frame first, then enlarged
crops of the main blooms). No trait claim is taken from secondary literature. The prior
project note `docs/research/realistic-soft-carnation-and-multi-bloom.md` was read only
as a set of hypotheses to check against the photos (§6); it is not used as evidence for
any trait.

## Method and honesty notes

- **Files read by absolute path in the main worktree** (`reference/local/carnations/`,
  gitignored, absent from this worktree): `odd-red.jpg` (1290×1720), `orange-2.jpg`
  (500×352), `orange.jpg` (386×518), `red-bright.jpeg` (502×611), `white-red.webp`
  (624×900), `white-pink.jpg` (736×981), `white-night.jpg` (4000×6000), `night.jpeg`
  (415×739). Dimensions are from PIL (`Image.size`); no EXIF orientation applied
  (all are orientation 1 or absent).
- **Crops.** Enlarged crops of the principal bloom(s) in each file were generated with
  PIL and re-read, so rim, fold and vein traits were judged at crop scale, not thumbnail
  scale. Upscaling (`Image.LANCZOS`) was used only to enlarge small files on screen; it
  adds no detail, and no trait below claims detail finer than the source pixels.
- **Colour sampling.** PIL 12.3.0, `convert("RGB")`. Each sample is the **channel-wise
  median of a small square patch** centred on a named point: half-window
  `r = max(2, round(0.0025 × min(W,H)))` px (5×5 px patches in the small files,
  7×7 in `odd-red.jpg`, 21×21 in `white-night.jpg`). Points are given as `(x,y)` pixels
  and as fractions of width/height in the tables in §2. Every sampled point was plotted
  on an annotated overlay and checked against the intended petal region; points that
  landed off-petal (first round: several `orange.jpg` rim points, the `orange-2.jpg`
  top-rim point on the wall, the `night.jpeg` leaf point) were corrected and re-sampled,
  and the corrected values are the ones reported. Hex values are **scene-referred under
  each photo's own lighting/cast** — they are not cultivar albedo and must not be copied
  into a palette without matching the intended render lighting (§5, §7).
- **Counts and ratios.** "Outer blade tips" = distinct major petal lobes countable
  around the bloom perimeter in the crop. Total petal number in the pompom doubles is
  **not countable** from these photos (inner petals overlap completely) and is not
  claimed. Bloom width/height ratios are from eyeballed bounding boxes on the rendered
  frames (±~3%); they include camera obliquity and must not be read as intrinsic
  geometry. Blade width/length is only estimated where a whole outer petal can be
  traced from heart to rim; elsewhere the *visible limb segment* is reported and
  labelled as such. Fold wavelength is counted as major ridges along one outer petal's
  rim arc; fold amplitude is a visual estimate from shadow relief/profile view only
  (low confidence as a number, reported as a range).
- **Filename/content mismatches found.** `white-night.jpg` is in fact a red-and-white
  bicolour in dark teal grading; `white-pink.jpg` contains two cultivars in one vase
  (purple-rimmed pale blooms + solid dusty-rose blooms); `night.jpeg` is an open
  single/semi-double type in profile, not a pompom double; `white-red.webp` is
  white with red-pink heart/mid-blade zones. File names were not trusted for content.

### Hero crop (reproducible)

`odd-red.jpg` hero bloom (foreground coral-red carnation), PIL crop box on the
1290×1720 frame (right/bottom exclusive):

```
box = (464, 688, 1019, 1195)     # fractions (0.360, 0.400)–(0.790, 0.695), 555×507 px
```

Within that crop the hero bloom itself spans approximately
`(494, 737)–(969, 1127)` px, i.e. fractions `(0.383, 0.429)–(0.751, 0.655)` of the full
frame: 475×389 px, projected width/height ≈ **1.22** (bloom axis oblique to camera;
see §3.1). A later agent running the same box will get the same crop.

---

## 1. Inventory

| File | Size | What is actually in it | Role for the target |
|---|---|---|---|
| `odd-red.jpg` | 1290×1720 | HERO coral-red double carnation in a white paper cone, warm indoor light; behind it a yellow and a white double carnation in a second cone; purple asters (not carnations) around both | Hero Bloom: geometry, colour gradient, heart, folds, light |
| `orange-2.jpg` | 500×352 | Apricot-pink pair of doubles against a cream wall, very soft/diffused | Rim paleness/translucency, soft folds; low resolution limits fine traits |
| `orange.jpg` | 386×518 | Garden planter of apricot-orange doubles + many green buds, glaucous foliage, overcast | Calyx/bud/stem/leaf traits, dense small-scallop rim, outdoor matte light |
| `red-bright.jpeg` | 502×611 | Saturated red doubles in a glass jar held against a balcony view, hard sun | Shadow saturation collapse, hard-light contrast limits |
| `white-red.webp` | 624×900 | White doubles with red-pink heart/mid zones in a round vase, candle bokeh behind | Zonal bicolour pattern (different cultivar — pattern architecture only) |
| `white-pink.jpg` | 736×981 | Two cultivars in vases: pale pink-white blooms with a continuous dark-magenta rim line and heart veining, plus solid dusty-rose doubles | Outer-blade outline, blade traceability, rim-line wrapping, calyx/epicalyx visibility |
| `white-night.jpg` | 4000×6000 | Red-with-white-rim bicolour doubles, one sharp foreground bloom, dark teal grading, shallow depth of field, many green buds | White rim-band width, fine rim teeth; colours cast-shifted (see §3.7) |
| `night.jpeg` | 415×739 | Two open pink-red blooms in side/profile view at night, flash-lit, black background, long pale calyxes and linear leaves fully visible | Calyx/claw/leaf anatomy in profile, deeper sharper rim teeth, open heart (different form — see §4) |

---

## 2. Sampled colours (scene-referred, under each photo's light)

Median of the small patch described above, at the named point. Use the *relative*
ordering (heart vs mid-blade vs rim vs underside), not the absolute hex, unless the
render lighting is matched to that photo.

### `odd-red.jpg` (hero, warm indoor)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Heart / central fold | (730,932) | (.566,.542) | `#F24729` |
| Mid-blade, upper-left outer petal | (630,849) | (.489,.494) | `#FC5B53` |
| Mid-blade, right petal (lit) | (869,916) | (.674,.533) | `#EC462E` |
| Rim, pale top edge | (714,779) | (.554,.453) | `#F05653` |
| Rim, right edge highlight | (946,890) | (.734,.518) | `#FF7F73` |
| Lower petal, underside/shadow | (770,1083) | (.597,.630) | `#E45447` |
| Background yellow carnation (mid) | (419,627) | (.325,.365) | `#F4E23D` |
| White carnation below hero | (567,1126) | (.440,.655) | `#E0CAA5` |

### `orange-2.jpg` (apricot-pink pair, diffused)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Right bloom heart | (330,183) | (.660,.520) | `#DD874D` |
| Right bloom mid upper petal | (325,133) | (.650,.380) | `#E5B8B3` |
| Right bloom rim top (pale petal) | (355,126) | (.710,.360) | `#E6C1B3` |
| Right bloom rim right (pale) | (440,193) | (.880,.550) | `#F2D6C9` |
| Right bloom underside lower petal | (310,281) | (.620,.800) | `#D78A4B` |
| Left bloom heart/mid | (135,140) | (.270,.400) | `#F3AB86` |
| Stem (green, between blooms) | (210,246) | (.420,.700) | `#697238` |

### `orange.jpg` (apricot-orange, overcast garden)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Foreground bloom heart | (94,305) | (.245,.590) | `#DE7652` |
| Foreground mid-blade right petal | (138,321) | (.360,.620) | `#EF9668` |
| Foreground rim right | (156,308) | (.405,.595) | `#E9A77B` |
| Foreground rim bottom (shadowed) | (96,360) | (.250,.695) | `#C68F60` |
| Green bud (top centre) | (138,240) | (.360,.465) | `#546156` |
| Grey-green stem/leaf area | (212,336) | (.550,.650) | `#3A5530` |

### `red-bright.jpeg` (saturated red, hard sun)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Centre bloom heart | (215,293) | (.430,.480) | `#750404` |
| Mid-blade left petal (lit) | (180,336) | (.360,.550) | `#FA534D` |
| Mid-blade right petal (shadow) | (261,336) | (.520,.550) | `#980814` |
| Rim bottom | (210,378) | (.420,.620) | `#CE1519` |
| Shadow fold | (240,268) | (.480,.440) | `#570206` |
| Top bloom centre | (251,67) | (.500,.110) | `#730605` |

### `white-red.webp` (white + red-pink zones, soft/candle)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Front-left bloom heart (mixed folds) | (243,387) | (.390,.430) | `#D7BBB9` |
| Front-left pink blush mid-blade | (224,360) | (.360,.400) | `#E5D0DB` |
| Front-left white rim (shadowed) | (168,378) | (.270,.420) | `#C5BFBF` |
| Front-left white/pink rim lower-right | (302,427) | (.485,.475) | `#F0CAD9` |
| Right bloom heart (dense core) | (393,396) | (.630,.440) | `#C5000A` |
| Right bloom white rim | (455,387) | (.730,.430) | `#EEE2E3` |

### `white-pink.jpg` (purple-rimmed pale + solid dusty-rose)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Left rimmed bloom heart | (195,446) | (.265,.455) | `#732238` |
| Left rimmed mid pale-pink blade (shaded) | (139,500) | (.190,.510) | `#B88A8B` |
| Left rimmed white petal interior (top-right) | (253,377) | (.345,.385) | `#D0A9AA` |
| Purple rim line itself (top petal edge) | (268,392) | (.365,.400) | `#742D3F` |
| Left rimmed outer rim bottom (white interior) | (187,534) | (.255,.545) | `#E2C8DC` |
| Solid dusty-rose bloom mid | (353,362) | (.480,.370) | `#8D4234` |
| Solid dusty-rose top rim | (353,284) | (.480,.290) | `#9A6258` |
| Green calyx (top-left bloom, shaded) | (242,245) | (.330,.250) | `#4B4825` |

### `white-night.jpg` (red/white bicolour, dark teal grade — cast-affected)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Foreground bloom heart | (1760,3750) | (.440,.625) | `#7A526A` |
| Mid-blade left (red zone) | (1440,3720) | (.360,.620) | `#7F4B5D` |
| Mid-blade right (red zone, shadow) | (2320,3960) | (.580,.660) | `#410502` |
| White rim band, bottom-right petal | (2320,4440) | (.580,.740) | `#869CB6` |
| Top petal white-rim/red transition | (1720,3240) | (.430,.540) | `#7B5165` |
| Underside lower-left petal | (1520,4320) | (.380,.720) | `#7A4B5C` |
| Green bud below foreground bloom | (2000,4740) | (.500,.790) | `#0E2713` |

These hexes are dominated by the teal-dark grade and shallow-focus mixing; they must
not be used as palette values. The usable trait is the *pattern*: saturated red
heart/mid-blade, abrupt transition to a pale rim band (§3.7).

### `night.jpeg` (pink-red open blooms, night flash)

| Point | (x,y) px | Frac. | Median |
|---|---|---|---|
| Upper bloom mid petal (lit face) | (157,288) | (.380,.390) | `#F5A8B1` |
| Upper petal claw (near calyx) | (157,339) | (.380,.460) | `#B43A4C` |
| Upper rim-tooth petal (right) | (238,258) | (.575,.350) | `#DC6A80` |
| Upper calyx (pale green, flash-lit) | (145,391) | (.350,.530) | `#D0D476` |
| Lower bloom petal (shadow side) | (290,487) | (.700,.660) | `#370A0B` |
| Lower calyx mid (pale green) | (224,543) | (.540,.735) | `#C8BE6A` |
| Long leaf blade mid (scan-located) | (82,526) | (.198,.712) | `#7D846C` |
| Upright bract leaf at node | (120,436) | (.290,.590) | `#8A9B58` |

---

## 3. Per-image traits

Conventions: **D** = bloom diameter in the image. "Outer blade tips" are counted
distinct major lobes; totals are uncountable (§Method). Blade W/L is whole-petal only
where the petal can be traced heart→rim.

### 3.1 `odd-red.jpg` — HERO coral-red double in a paper cone

- **Silhouette/proportions.** Pompom double, broader than tall as projected:
  ≈475×389 px, W/H ≈1.22, because the bloom axis is tilted well off the camera axis
  (held in a cone, viewed obliquely from above-left). The intrinsic face-on shape
  cannot be read from this projection alone; §4 arbitrates with the face-on files.
  Depth along the axis is substantial (side petals wrap down-left and down-right);
  the bloom reads as a flattened ball, not a flat disc (`odd-red.jpg`).
- **Petal count/layers.** ≈12–15 distinct major outer blade tips around the perimeter;
  inside them at least two further crumpled layers are visible before the heart knot.
  Total count unobservable (`odd-red.jpg`).
- **Blade width/length.** Individual outer blades cannot be traced heart→rim (heavy
  overlap); visible limb segments are ≈0.20–0.35 D long radially. No whole-petal
  W/L is claimed from this file (`odd-red.jpg`).
- **Fold/ruffle wavelength & amplitude.** Outer petals carry 2–4 major folds across
  the blade (wavelength ≈0.25–0.5× blade width); fold relief is moderate — fold
  shadows are deep coral, ridges catch pale light, but no fold is a sharp crease.
  A finer crinkle (wavelength ≈0.05–0.1× blade width) appears only in the last
  ~10–20% before the rim and around the heart (`odd-red.jpg`).
- **Rim tooth depth/shape.** Soft rounded scallops (crenate): ≈8–12 scallops per
  outer petal rim arc, depth ≈3–6% of blade width. Tips are rounded lobes, not
  points; the deepest incisions are at the lower-left drooping petal (`odd-red.jpg`).
- **Heart closure.** Closed. The centre is a tight crumpled knot ≈0.15–0.25 D across,
  slightly recessed and darker in its folds; no hole, no visible stamens/pistil
  (`odd-red.jpg`).
- **Colour by zone.** Heart/folds deepest coral-red `#F24729`; lit mid-blade
  `#EC462E`–`#FC5B53` depending on fold angle; rim feathering paler and less
  saturated toward the edge, reaching salmon-pink `#FF7F73` only where a rim ridge
  catches the light (top rim itself `#F05653`); underside of the lower drooping
  petal `#E45447` — slightly duller/deeper than lit faces, same hue family
  (`odd-red.jpg`).
- **Veins.** Fine longitudinal darker-coral veins radiate from the claw on lit outer
  petals, roughly 6–10 visible per blade, fading out before the rim; interleaved
  with irregular pale streaks. No regular printed line spacing is visible at crop
  scale (`odd-red.jpg`).
- **Translucency/highlight.** Matte-to-soft-sheen: broad pale highlights on raised
  fold ridges, pale peach-pink glow at thin rim edges, fold valleys stay saturated
  coral (never black or grey). No sharp specular dot anywhere on the hero
  (`odd-red.jpg`).
- **Calyx/epicalyx/stem/leaf.** None visible on the hero — calyx, epicalyx, carnation
  stems and leaves are all hidden inside the paper cone. The green stems and purple
  blooms around it belong to the asters, a different species, and must not be copied
  as carnation traits (`odd-red.jpg`).
- **Other carnations in frame (context, same file).** Background yellow double
  (mid-blade `#F4E23D`): same pompom form, tighter/more uniformly crumpled heart,
  rim scallops finer. White carnation below-left of hero (`#E0CAA5` under warm
  light): same form, cream-white with warm shadow folds. Both confirm the hero form
  is the standard double-carnation pompom, not a one-off (`odd-red.jpg`).
- **Light / camera / background.** Warm indoor light, soft but directional from
  upper right/front: highlights on upper petals, gentle shadow falloff into the cone.
  Camera ≈30–45° off the bloom axis, portrait crop dominated by the cone; dark
  reflective tabletop and hands in frame — a candid lifestyle shot, not a studio
  reference setup (`odd-red.jpg`).

### 3.2 `orange-2.jpg` — apricot-pink pair, cream wall

- **Silhouette/proportions.** Two overlapping pompoms. Right bloom ≈250×200 px
  (W/H ≈1.25 projected, axis oblique); left bloom ≈185×169 px (W/H ≈1.1). Both are
  flattened balls with side petals wrapping down (`orange-2.jpg`).
- **Petal count/layers.** Right bloom ≈11–14 distinct outer tips plus ≥2 inner
  crumpled layers; total uncountable, and the 500-px-wide file limits finer claims
  (`orange-2.jpg`).
- **Blade width/length.** Not traceable heart→rim in either bloom; visible limbs
  ≈0.2–0.35 D (`orange-2.jpg`).
- **Fold/ruffle.** Broad, soft major folds dominate: outer petals show 2–3 large
  undulations; fine crinkle is confined to rim edges and the heart. Fold relief is
  gentle — this is the softest-folded file of the eight (`orange-2.jpg`).
- **Rim teeth.** Very shallow soft scallops, depth ≈2–5% of blade width; at this
  resolution individual teeth are barely separable from rim undulation
  (`orange-2.jpg`).
- **Heart closure.** Closed but softer than the hero: the centre is a shallow cup of
  orange inner petals, heart sample `#DD874D` clearly deeper/more orange than the
  pale blades around it; no hole or reproductive parts visible (`orange-2.jpg`).
- **Colour by zone.** Strong vertical (radial) gradient: deep apricot-orange heart
  `#DD874D` and underside `#D78A4B`; mid-blade pale peach-pink `#E5B8B3`; rim
  feathering to near-cream pink `#F2D6C9` (right) / `#E6C1B3` (top). Left bloom
  heart/mid `#F3AB86` is lighter than the right bloom's — per-bloom tone differs
  within one pair (`orange-2.jpg`).
- **Veins.** Faint pink longitudinal streaks, strongest near the heart and along a
  few petal margins; they fade well before the rim. Much weaker contrast than the
  colour gradient itself (`orange-2.jpg`).
- **Translucency/highlight.** The most translucent-looking file: rims and thin outer
  petals glow pale against the cream wall, shadows are peach, almost no dark
  crevice. Exposure is soft/dreamy — direction (pale rim glow) is evidence,
  absolute contrast is not (`orange-2.jpg`).
- **Calyx/epicalyx/stem/leaf.** Calyx mostly hidden; one green ovoid bud/calyx is
  visible tucked under the left bloom between the pair. Stems are slender
  grey-green (`#697238` sampled mid-stem). One small narrow linear leaf is visible
  low near the stem junction; no epicalyx detail resolvable at this size
  (`orange-2.jpg`).
- **Light / camera / background.** Very diffused frontal light (window-like), no
  hard shadow direction discernible. Camera near-frontal to the right bloom,
  slightly above; plain cream wall background, stems exit the bottom of frame
  (`orange-2.jpg`).

### 3.3 `orange.jpg` — garden planter, apricot-orange doubles + buds

- **Silhouette/proportions.** Foreground bloom ≈131×119 px (W/H ≈1.1, near face-on —
  the closest to a true frontal pompom diameter in the set). Mid and right blooms
  are similar pompoms at greater distance; the plant architecture (many blooms on
  branching stalks above a foliage mound) is not a cut-flower Bouquet
  (`orange.jpg`).
- **Petal count/layers.** Foreground bloom shows ≈16–20 small outer lobes — the
  densest perimeter scalloping of any face-on file — over ≥2 inner layers; total
  uncountable (`orange.jpg`).
- **Blade width/length.** Still not traceable petal-by-petal; visible outer limbs
  are short (≈0.15–0.25 D) because the dense small lobes overlap heavily
  (`orange.jpg`).
- **Fold/ruffle.** Fine-to-medium crumple over the whole face: many small folds per
  petal (wavelength ≈0.1–0.25× blade width), relief moderate, giving a densely
  ruffled "pompon" texture rather than broad lobes (`orange.jpg`).
- **Rim teeth.** Numerous tiny rounded scallops around the whole perimeter,
  ≈15–20 per petal arc at the limit of the 386-px file; depth small (≈2–4% of
  blade width), tips rounded (`orange.jpg`).
- **Heart closure.** Closed tight swirl; heart sample `#DE7652` is the deepest tone
  on the bloom; centre crevice is small and dark, no reproductive parts
  (`orange.jpg`).
- **Colour by zone.** Heart `#DE7652` → mid-blade `#EF9668` → rim `#E9A77B`, with
  the shadowed bottom rim/underside `#C68F60`. Gradient is real but shallower than
  in `orange-2.jpg`; hue stays apricot-orange throughout, no pink rim zone
  (`orange.jpg`).
- **Veins.** Subtle darker-orange longitudinal lines confined mostly to fold
  valleys; no strong vein pattern visible at this resolution (`orange.jpg`).
- **Translucency/highlight.** Matte under overcast sky: soft shading, no specular
  highlight, no rim glow separable from the pale rim colour (`orange.jpg`).
- **Calyx/epicalyx/stem/leaf.** The informative file for green parts on the plant:
  closed buds are smooth green ovoids ≈⅓ D long with a pointed tip, held well clear
  of the open blooms; open-bloom calyxes are green, ovoid and mostly hidden behind
  the reflexed outer petals; epicalyx scales are small and not separately
  resolvable here. Stems are thin, wiry, grey-green. Leaves are numerous, linear,
  pointed, grey-blue-green (glaucous), arching from a basal mound — much longer
  than a bloom diameter and densely clustered (`orange.jpg`).
- **Light / camera / background.** Flat overcast daylight, camera slightly above
  looking down into the planter; wooden planter edge and unrelated ground-cover
  foliage frame the shot (`orange.jpg`).

### 3.4 `red-bright.jpeg` — saturated red doubles, hard sun

- **Silhouette/proportions.** Centre foreground bloom ≈180×171 px (W/H ≈1.05,
  near face-on) but heavily overlapped by neighbours on three sides; several other
  pompoms and buds crowd the top of frame (`red-bright.jpeg`).
- **Petal count/layers.** Centre bloom ≈10–13 distinct outer tips plus inner
  crumpled layers; total uncountable (`red-bright.jpeg`).
- **Blade width/length.** Not traceable heart→rim; visible limbs ≈0.2–0.3 D
  (`red-bright.jpeg`).
- **Fold/ruffle.** Strong relief: deep fold valleys and high ridges, 2–4 major folds
  per outer petal plus fine rim crinkle. In hard sun the relief reads harsher here
  than in any other double file — largely a lighting effect (§3.4 highlight)
  (`red-bright.jpeg`).
- **Rim teeth.** Soft scallops ≈8–12 per petal arc, depth ≈3–6% of blade width;
  lower-rim scallops catch light and read as a bright serrated edge on the shadowed
  side (`red-bright.jpeg`).
- **Heart closure.** Closed, dark: heart `#750404`, shadow fold `#570206` — the
  centre is the darkest part of the bloom, no hole, no reproductive parts
  (`red-bright.jpeg`).
- **Colour by zone.** One hue, extreme light range: lit mid-blade `#FA534D`, rim
  bottom `#CE1519`, shadowed mid-blade `#980814`, heart/shadow folds down to
  `#570206`. The pattern "rim lighter than heart" is present but is swamped by the
  sun/shadow range; underside is not separately visible (`red-bright.jpeg`).
- **Veins.** Not discernible at this resolution/saturation; fold shadows dominate
  every longitudinal marking (`red-bright.jpeg`).
- **Translucency/highlight.** The anti-glow file: hard direct sun, thin bright
  highlights on fold ridges, near-black-red shadows, petals read opaque. Useful as
  a bound on what *not* to target and as evidence that shadow colour in this
  cultivar collapses toward black-red under hard light (`red-bright.jpeg`).
- **Calyx/epicalyx/stem/leaf.** Calyxes hidden behind blooms; stems visible only
  inside the glass jar (green, slender); no leaves of note (`red-bright.jpeg`).
- **Light / camera / background.** Hard sun from upper right, balcony/cityscape
  behind, a hand holding the jar at lower left. Camera near-frontal to the centre
  bloom (`red-bright.jpeg`).

### 3.5 `white-red.webp` — white doubles with red-pink zones

- **Silhouette/proportions.** A tight cluster of ≈7 doubles in a round vase;
  front-left and right blooms ≈194×185 px each (W/H ≈1.05, near face-on), cropped
  by neighbours (`white-red.webp`).
- **Petal count/layers.** Front blooms ≈10–12 distinct broad outer tips over ≥1–2
  inner layers; total uncountable (`white-red.webp`).
- **Blade width/length.** Outer petals are broad and partially traceable: rim-arc
  width ≈0.28–0.33 D against a heart→rim radial length ≈0.5 D, i.e. whole-blade
  W/L ≈0.55–0.65 for the front outer petals (`white-red.webp`).
- **Fold/ruffle.** Gentle broad undulation on outer blades (1–3 major folds per
  petal), crumple concentrated in the heart; relief low under the soft light
  (`white-red.webp`).
- **Rim teeth.** Rounded scallops ≈8–12 per outer petal, depth ≈3–6% of blade
  width; the white rim reads as a wavy, soft-edged margin (`white-red.webp`).
- **Heart closure.** Closed tight spiral knot ≈0.2 D; front-left heart is pale
  mixed folds (`#D7BBB9`), while the right bloom's core is densely saturated red
  (`#C5000A`) — the red zone is centred on the heart, not the rim
  (`white-red.webp`).
- **Colour by zone.** Zonal bicolour (different cultivar from the hero): white rim
  and outer blade (`#EEE2E3` lit rim; `#C5BFBF` in shade), pink blush band through
  the mid-blade (`#E5D0DB`–`#F0CAD9` samples sit in the blush/white transition),
  saturated red at the heart core (`#C5000A`). Underside not clearly visible; blade
  edges show the pink zone bleeding to the margin on some petals
  (`white-red.webp`).
- **Veins.** The pink mid-blade band is a broad longitudinal flush following the
  blade axis, widest mid-blade and feathering both ways — not thin vein lines.
  Finer veins are not separately visible (`white-red.webp`).
- **Translucency/highlight.** Soft diffuse glow on white petals, gentle shading,
  no hard specular; candle bokeh behind suggests warm low light mixed with window
  light (`white-red.webp`).
- **Calyx/epicalyx/stem/leaf.** Calyx and epicalyx hidden by the cluster; thin
  green stems visible through the glass; no carnation leaves (`white-red.webp`).
- **Light / camera / background.** Soft frontal/window light, shallow depth of
  field, candle flames out of focus behind; camera near-frontal, slightly above
  (`white-red.webp`).

### 3.6 `white-pink.jpg` — purple-rimmed pale blooms + solid dusty-rose (two cultivars)

- **Silhouette/proportions.** Left rimmed bloom ≈258×245 px (W/H ≈1.05, face-on but
  flatter/more open than the pompoms: outer blades lie in a broad shallow cup
  rather than wrapping into a ball). The solid dusty-rose bloom at centre is a
  fuller pompom, ≈0.3 of frame width. Several further blooms are side-on at the
  top of frame (`white-pink.jpg`).
- **Petal count/layers.** Left rimmed bloom: ≈8–10 large outer blades clearly
  delineated (the continuous rim line makes individual blades traceable), plus
  inner spiral layers to the heart. Solid rose bloom: ≥2 crumpled inner layers
  under smoother outer blades (`white-pink.jpg`).
- **Blade width/length.** The best blade-tracing file: a lower outer petal of the
  left bloom measures rim-arc width ≈0.35 D vs heart→rim length ≈0.5 D, W/L ≈0.7
  (visible whole blade; the claw under the heart is hidden). Outer blades are
  broad fans, widest at the rim (`white-pink.jpg`).
- **Fold/ruffle.** Outer blades are comparatively smooth: 1–2 gentle waves per
  blade plus a wavy margin; crumple/fold relief is concentrated in the heart half.
  The solid rose bloom is the reverse — smooth outer rim band, deeply crumpled
  centre (`white-pink.jpg`).
- **Rim tooth depth/shape.** Margin is wavy-scalloped with small serrations along
  the purple edge, ≈10–14 per outer petal, depth ≈2–5% of blade width; outline is
  a continuous dark-magenta line (`#742D3F` sampled on the line) that follows every
  scallop and wraps the petal edge — the strongest rim-line trait in the set
  (`white-pink.jpg`).
- **Heart closure.** Left bloom: heart is a flat, open spiral ≈0.35 D across where
  dense magenta veining/streaking crowds the centre, but still closed — no hole,
  no stamens visible. Solid rose: heart closed and crumpled (`white-pink.jpg`).
- **Colour by zone.** Left bloom: heart deep magenta `#732238`; mid-blade shaded
  pale rose `#B88A8B` to white petal interior `#D0A9AA`; outer rim bottom white
  interior `#E2C8DC` inside the purple line. Undersides visible at the lower
  petals show the same pale face with the purple line on the edge — no separate
  underside hue. Solid bloom: mid `#8D4234`, top rim `#9A6258` (paler, greyer
  toward the rim) (`white-pink.jpg`).
- **Veins.** Left bloom: strong, irregular dark-magenta streaks and short vein
  dashes radiating from the heart, densest at the centre, sparse isolated dashes
  mid-blade, merging into the continuous rim line. Spacing is clearly irregular —
  no uniform printed spacing (`white-pink.jpg`). Solid bloom: veins are faint
  tonal lines only (`white-pink.jpg`).
- **Translucency/highlight.** Gentle sheen on blade faces (broad highlight on the
  lower-left blades), white areas glow softly, shadows stay mauve-rose; no sharp
  specular (`white-pink.jpg`).
- **Calyx/epicalyx/stem/leaf.** Calyxes are visible green tubes with pointed teeth
  at the mouth on the upper/side blooms; small pointed epicalyx scales sit at the
  calyx base (clearest on the top-left bloom, calyx sampled `#4B4825` in shade).
  Stems are sturdy green; leaves are sparse here — one narrow linear leaf hangs at
  centre-right below the solid bloom (`white-pink.jpg`).
- **Light / camera / background.** Diffused indoor light (window, from left/front),
  two ceramic vases against a pale wall; camera near-frontal, slightly above the
  left bloom (`white-pink.jpg`).

### 3.7 `white-night.jpg` — red/white bicolour, dark teal grade, shallow focus

- **Silhouette/proportions.** Foreground sharp bloom ≈1600×1500 px (W/H ≈1.07,
  near face-on pompom, axis close to camera). All other blooms are out of focus;
  one smaller bloom lower-right is moderately sharp (`white-night.jpg`).
- **Petal count/layers.** Foreground bloom ≈9–11 distinct outer tips plus inner
  crumpled layers; total uncountable despite the 4000-px width, because fold
  boundaries blur into each other (`white-night.jpg`).
- **Blade width/length.** Bottom-right outer petal is traceable: rim width
  ≈0.28 D, heart→rim ≈0.5 D, W/L ≈0.55. Its white rim band occupies the outer
  ≈¼–⅓ of blade length (`white-night.jpg`).
- **Fold/ruffle.** Major folds 2–4 per outer petal, relief moderate; fine rim
  crinkle at the white edge. The foreground bloom is slightly soft (focus/DOF), so
  fold amplitude reads lower than the sampled contrast suggests
  (`white-night.jpg`).
- **Rim teeth.** The finest regular teeth in the set: small rounded-triangular
  scallops ≈12–18 per outer petal along the white rim, depth ≈2–4% of blade
  width, pitch regular to the eye (`white-night.jpg`).
- **Heart closure.** Closed tight crumple, no hole; heart sample is a cast-mixed
  mauve (`#7A526A`, §2) — the centre reads as the darkest, most saturated red zone
  in relative terms (`white-night.jpg`).
- **Colour by zone (relative pattern only; hex is cast-dominated).** Saturated red
  heart and mid-blade (samples `#7F4B5D` lit, `#410502` shadowed right petal),
  abrupt feathered transition to a pale rim band whose sampled value is blue-grey
  `#869CB6` purely from the teal grade. Underside lower-left petal `#7A4B5C` —
  same red family, slightly paler than the lit face (`white-night.jpg`).
- **Veins.** Fine pale-pink radial lines within the white rim band, following the
  blade axis and fading at the very edge; red zone veins not separable under the
  grade/blur (`white-night.jpg`).
- **Translucency/highlight.** Rims catch the key light and read near-white against
  dark surroundings; blade faces matte; deep green-black background shadows. Rim
  brightness here is partly the dark-grade contrast, not inherent glow
  (`white-night.jpg`).
- **Calyx/epicalyx/stem/leaf.** Upper side-on blooms show bright green tubular
  calyxes, mostly hidden on the foreground bloom. Many smooth green ovoid buds
  with pointed tips on branched stalks (one sampled `#0E2713` in deep shade below
  the foreground bloom). Stems/leaves are dark green and out of focus; leaf shape
  is not reliably readable in this file (`white-night.jpg`).
- **Light / camera / background.** Single soft key from front-left in a dark
  setting, teal colour grade, very shallow depth of field; camera near-frontal to
  the foreground bloom (`white-night.jpg`).

### 3.8 `night.jpeg` — open pink-red blooms in profile, flash at night

- **Silhouette/proportions.** Not a pompom: upper bloom in side view spans
  ≈224×133 px of petals (W/H ≈1.68) — blades spread in a flat fan from a long
  exposed calyx, with clear air between petals. Lower bloom similar, diagonal,
  partly face-on. Petal fan depth (axis) is short relative to spread
  (`night.jpeg`).
- **Petal count/layers.** Only ≈5–7 petal blades visible per bloom in profile
  (far-side blades occluded); this is a single/semi-double form — an order fewer
  visible layers than the doubles. Total again uncountable, but the open centre
  (below) proves it is not a closed pompom (`night.jpeg`).
- **Blade width/length.** The facing upper petal is traceable claw→rim in profile:
  length (calyx mouth to rim tip) ≈110 px, max projected width ≈55–65 px,
  W/L ≈0.5–0.6 (width is foreshortened by the side view, so this is a lower bound).
  Blades are strap/fan-shaped, narrow at the pale claw, widening to the rim
  (`night.jpeg`).
- **Fold/ruffle.** Blades are mostly smooth with a gentle lengthwise curl and
  1–2 soft waves; no dense crumple. Fold amplitude is low-frequency (whole-blade
  bend), wavelength ≈0.5× blade width (`night.jpeg`).
- **Rim teeth.** Deepest and sharpest in the set: ≈6–9 triangular serrations per
  petal rim, depth ≈8–12% of blade width, tips pointed (dentate/serrate), clearly
  silhouetted against the black background (`night.jpeg`).
- **Heart closure.** **Open.** The lower bloom's centre shows pale stamens and
  central reproductive parts among spread petals; there is no heart knot and no
  pompom closure (`night.jpeg`).
- **Colour by zone.** Lit face pale pink `#F5A8B1` at mid-blade, deepening to
  `#B43A4C` at the claw base — note the gradient direction is opposite to the
  doubles (pale at claw/mid, saturated at base/heart side) because the pale claw
  streak is exposed in profile. Rim petal `#DC6A80`; shadow-side petal collapses
  to `#370A0B`. Underside (back of the left-facing petal) is deeper, more
  saturated red than its lit face (`night.jpeg`).
- **Veins.** Fine dark-red speckling and short vein flecks scattered over the blade
  face (visible in crop), plus a pale central streak on the claw. Speckle, not
  lines, is the visible marking at this scale (`night.jpeg`).
- **Translucency/highlight.** Harsh on-camera flash: matte blade faces, hard
  shadow gaps between petals, slight sheen only on the smooth calyx. No rim glow;
  the pale claw reads opaque pale pink-white (`night.jpeg`).
- **Calyx/epicalyx/stem/leaf.** The key anatomy file. Calyx is a long, smooth,
  pale yellow-green tube (upper `#D0D476`, lower `#C8BE6A` under flash; intrinsic
  colour is yellow-green, shaded much darker elsewhere), length ≈ petal-blade
  length, slightly swollen, with faint longitudinal ribbing and small pointed
  teeth at the mouth. Epicalyx: small pale pointed scales at the calyx mouth/base,
  visible as a fringe where petals emerge. Stem is slender grey-green with a
  slight node swelling below the calyx. Leaves: one long linear pointed
  grey-green leaf (`#7D846C`) arching from the stem, length ≫ calyx; plus an
  upright narrow bract leaf at the node (`#8A9B58`) (`night.jpeg`).
- **Light / camera / background.** Night, flash-lit from camera direction, pure
  black background with faint out-of-focus stems behind. Camera side-on to the
  upper bloom, slightly above the lower (`night.jpeg`).

---

## 4. Where the references disagree — and which reference wins

"Wins" = the trait taken into the single shared target checklist (§5). The hero
(`odd-red.jpg`) wins by default; a win for another file is given only where the hero
cannot show the trait at all.

| Trait | Disagreement | Winner (and why) |
|---|---|---|
| Overall form | Closed pompom ball (`odd-red.jpg`, `orange-2.jpg`, `orange.jpg`, `red-bright.jpeg`, `white-red.webp`, `white-night.jpg`) vs flat open cup (`white-pink.jpg` left bloom) vs flat fan with open centre (`night.jpeg`) | **Hero pompom** (`odd-red.jpg`). `white-pink.jpg`/`night.jpeg` forms are different Species states (open/single); they win only for blade outline and profile anatomy (below). |
| Projected W/H | 1.22 oblique (`odd-red.jpg`), 1.25 (`orange-2.jpg` right), ≈1.05–1.1 face-on (`orange.jpg`, `red-bright.jpeg`, `white-red.webp`, `white-pink.jpg`, `white-night.jpg`) | **Face-on ≈1.05–1.1** for intrinsic Bloom shape; 1.22 is camera obliquity in `odd-red.jpg`, to be reproduced by camera/Bloom facing, not by baking a wide silhouette into the Petal toolkit geometry. |
| Heart | Closed knot, no hole (all doubles) vs flat spiral heart (`white-pink.jpg`) vs open centre with stamens (`night.jpeg`) | **Hero closed knot** (`odd-red.jpg`). `night.jpeg` stamens belong to the open form and are excluded from the target Bloom. |
| Rim teeth | Shallow rounded scallops, depth 2–6% blade width (all doubles) vs deep pointed serrations 8–12% (`night.jpeg`) | **Doubles' rounded scallops** (`odd-red.jpg`, `white-night.jpg` for fineness). `night.jpeg` teeth win only as evidence that the Species *can* cut deeper — not the target depth for a double pompom. |
| Teeth per petal | ≈8–12 (`odd-red.jpg`, `red-bright.jpeg`, `white-red.webp`) vs 12–18 finer (`white-night.jpg`, `orange.jpg`) vs 6–9 (`night.jpeg`) | **8–14** (hero range extended by `white-night.jpg` fineness); `orange.jpg` 15–20 is a denser cultivar texture, not the hero target. |
| Fold scale | Broad lobes, crinkle at rim only (`orange-2.jpg`, `odd-red.jpg`) vs whole-face fine crumple (`orange.jpg`, `red-bright.jpeg` inner) vs smooth blades (`white-pink.jpg` outer, `night.jpeg`) | **Hero stratification**: smooth-ish outer blade centres, major folds 2–4/petal, fine crinkle last 10–20% + heart (`odd-red.jpg`). `white-pink.jpg` wins for outer-blade smoothness; `orange.jpg` fine-all-over texture rejected for the hero. |
| Colour pattern | Solid radial gradient heart→pale rim (`odd-red.jpg`, `orange-2.jpg`, `orange.jpg`, `red-bright.jpeg`) vs zonal bicolours: white rim band (`white-night.jpg`), red heart/mid zones on white (`white-red.webp`), continuous purple rim line (`white-pink.jpg`) | **Hero solid gradient** (`odd-red.jpg`) for the target Species palette. Bicolour files are other cultivars; they contribute only the *architectural* lesson that zone boundaries feather over ~10–25% of blade length and follow the blade axis. |
| Gradient strength | Strong (`orange-2.jpg`: heart `#DD874D` → rim `#F2D6C9`) vs shallow (`orange.jpg`) vs hero mid-strength | **Hero mid-strength** (`odd-red.jpg`); `orange-2.jpg` direction (pale feathered rim) agrees, its near-cream rim is exposure-softened and not target contrast. |
| Veins | Faint radiating lines fading at rim (`odd-red.jpg`) vs strong irregular magenta streaks + rim line (`white-pink.jpg`) vs zonal flush (`white-red.webp`) vs speckle (`night.jpeg`) | **Hero faint veins** (`odd-red.jpg`). `white-pink.jpg` wins on one sub-point: vein/streak spacing is irregular and heart-concentrated — uniform spacing is ruled out by every file. |
| Underside colour | Slightly deeper/duller than face (`odd-red.jpg` `#E45447`, `orange-2.jpg` `#D78A4B`, `night.jpeg` back darker) vs no separate hue (`white-pink.jpg`) | **Hero rule**: underside = same hue, marginally deeper/duller. No file shows a contrasting underside colour. |
| Translucency / contrast | Soft rim glow, peach shadows (`orange-2.jpg`, `odd-red.jpg`) vs hard-sun black-red shadows (`red-bright.jpeg`) vs dark-grade contrast (`white-night.jpg`) | **Hero warm-indoor middle** (`odd-red.jpg`). `red-bright.jpeg` and `white-night.jpg` are lighting bounds, not targets. |
| Calyx visibility/length | Hidden behind pompom (`odd-red.jpg`, `white-red.webp`, hero-angle doubles) vs green tubes with mouth teeth visible side-on (`white-pink.jpg`, `white-night.jpg`) vs long exposed tube ≈ blade length (`night.jpeg`) | **`night.jpeg` wins for calyx/epicalyx anatomy** (only file that shows it fully); **hero wins for how much shows in the target front-oblique view** (almost none — calyx mouth covered by reflexed outer petals). Both statements go into §5. |
| Leaves | Dense glaucous basal mound (`orange.jpg`), single linear leaves (`orange-2.jpg`, `white-pink.jpg`, `night.jpeg`), none visible (`odd-red.jpg`, `white-red.webp`) | **`orange.jpg`/`night.jpeg` win for leaf shape** (long, linear, pointed, grey-green). For the hero Bouquet framing (cone), no leaf is required in frame. |
| Buds | Green ovoid pointed buds, ≈⅓ D, on branched stalks (`orange.jpg`, `white-night.jpg`, `orange-2.jpg`) | Uncontested where shown; included in §5 as Bouquet dressing, not part of the hero Bloom. |

## 5. Shared target checklist — one coded carnation (GLOSSARY terms)

The target is **one hero Bloom** of the carnation Species, drawn in the Solid mesh
Look, possibly with sibling Blooms and buds in the Bouquet converging to one Root.
Each item is checkable on a screenshot against the named reference. "Hero" below
means `odd-red.jpg` unless another file is named.

### Bloom silhouette and layers (Petal toolkit → Bloom)

- [ ] Face-on projected W/H ≈ **1.0–1.15**; a 1.2+ projection must come from Bloom
      facing/camera obliquity (~30–45° off axis, as in `odd-red.jpg`), not from a
      flattened geometry. Depth along axis ≈0.7–0.85 D (flattened ball, side petals
      wrap down) — checked in a side/oblique screenshot vs `orange-2.jpg` left bloom.
- [ ] **≥12 distinct outer blade tips** visible around the perimeter, plus ≥2 inner
      crumpled layers inside them (hero: 12–15 tips). No visible total-petal claim
      is made from photos; layering, not count, is the check.
- [ ] Outer blades are broad fans: where traceable, rim-arc width ≈0.28–0.35 D,
      heart→rim length ≈0.5 D, **W/L ≈0.55–0.75** (`white-red.webp`, `white-pink.jpg`,
      `white-night.jpg`). Narrow strap petals (W/L <0.4 face-on) fail, except the
      innermost heart petals, which are visibly narrower in all doubles.
- [ ] Silhouette is lobed, not circular-smooth: perimeter scallops from rim teeth
      and fold lobes break the outline everywhere (all double files).

### Petal blade: folds, rim, heart (Petal toolkit)

- [ ] **Major folds:** 2–4 across each outer blade, wavelength ≈0.25–0.5× blade
      width, relief gentle (fold valleys keep petal colour; no black creases, no
      sharp knife creases). Blade centres of outer petals stay comparatively smooth.
- [ ] **Fine crinkle** (wavelength ≈0.05–0.1× blade width) only in the last
      ~10–20% of blade length before the rim, and in the heart layers — not
      uniformly over the whole blade (`orange.jpg` texture is the counter-example).
- [ ] **Rim teeth:** rounded scallops (crenate), **8–14 per outer petal**,
      depth ≈2–6% of blade width, rounded tips. Pointed triangular teeth at
      `night.jpeg` depth (8–12%) fail for this Bloom.
- [ ] **Heart:** closed knot ≈0.15–0.25 D across, slightly recessed, made of
      narrower crumpled inner petals; no hole, no stamens, no flat spiral
      (`night.jpeg` open centre and `white-pink.jpg` flat heart both fail this).
- [ ] Petals imbricate irregularly: neighbouring outer blades differ visibly in
      length, tilt and fold phase; no perfect ring of identical petals (every file).

### Colour and markings (Species palette in the Solid mesh Look)

- [ ] **Solid radial gradient, hero hues** (scene-referred targets under matched
      warm indoor light; relative ordering is the invariant):
      heart/folds deepest `#F24729`-family → lit mid-blade `#EC462E`–`#FC5B53` →
      rim feather paler/desaturated over the outer 10–20% of blade, reaching
      salmon-pink highlights (`#FF7F73` sampled) only on light-catching rim ridges.
      Rim is never a separate band colour and never near-white in the hero palette.
- [ ] Per-petal tone varies slightly (lit samples already span `#EC462E`–`#FC5B53`
      on one bloom by fold angle alone); no two outer petals share an identical flat
      fill in the same light.
- [ ] **Underside:** same hue, slightly deeper/duller than the lit face
      (`odd-red.jpg` `#E45447` vs lit `#EC462E`); no contrasting underside colour
      in any file.
- [ ] **Veins:** faint longitudinal lines radiating from the claw, ~6–10 visible
      per blade, **fading out before the rim**, spacing irregular and
      heart-concentrated. Uniform evenly-spaced print lines fail on every file;
      strong magenta streaking (`white-pink.jpg`) belongs to that cultivar, not
      the hero Species palette.
- [ ] Zone transitions (where present) feather over ~10–25% of blade length along
      the blade axis (`white-red.webp`, `white-night.jpg` architecture) — hard
      painted boundaries fail.

### Surface behaviour (Look)

- [ ] Matte-to-soft-sheen: broad highlights on raised folds, **no sharp specular
      dot** on any petal (all eight files). Rim edges glow pale peach-pink where
      thin/backlit; the effect is strongest at the rim and absent mid-blade.
- [ ] Fold shadows retain saturated petal colour (hero valleys stay coral);
      shadow collapse to black-red is the `red-bright.jpeg` hard-sun bound and
      fails under the target warm diffuse light.
- [ ] No foil edge-on read: at the silhouette the petal edge shows the pale rim
      colour band, not a colour discontinuity line (`odd-red.jpg` rim ridges;
      profile thickness evidence in `night.jpeg` at the claw).

### Calyx, epicalyx, stem, leaf, buds (Species parts of the Bouquet)

- [ ] **Calyx:** green tube with small pointed teeth at the mouth and small pointed
      epicalyx scales at its base/mouth (`night.jpeg` anatomy; `white-pink.jpg`
      mouth teeth). In the hero front-oblique view it is **almost entirely hidden**
      behind reflexed outer petals — a long exposed pale tube in front view fails
      (`night.jpeg` exposure is a profile-view trait).
- [ ] Buds (when present in the Bouquet): smooth green ovoids ≈⅓ D long, pointed
      tip, clear of open Blooms (`orange.jpg`, `white-night.jpg`).
- [ ] Stems: slender grey-green, converging to the single Root below frame in a
      Bouquet (`orange-2.jpg` stem `#697238` hue family; hero stems hidden in cone).
- [ ] Leaves (when present): long, linear, pointed, grey-/glaucous-green, length
      ≫ Bloom diameter for the basal leaves (`orange.jpg` mound; `night.jpeg`
      single leaf `#7D846C`). No broad or oval leaves in any file.

### Light and camera for the target screenshot

- [ ] Warm indoor diffuse key, soft-edged shadows, colour retained in fold valleys
      (`odd-red.jpg`); neither `red-bright.jpeg` hard sun nor `white-night.jpg`
      teal grade.
- [ ] Camera 30–45° off the Bloom axis, hero Bloom filling ≈⅓–⅖ of frame width;
      use the `(464,688,1019,1195)` crop of `odd-red.jpg` as the framing reference.
- [ ] Background may be anything (all eight files use candid backgrounds); the
      checklist above is background-independent.

---

## 6. Check of the prior hypotheses against the photos

`docs/research/realistic-soft-carnation-and-multi-bloom.md` §2 listed target traits
derived mainly from `orange-2.jpg`/`orange.jpg` + literature. Against all eight files:

- "Broad soft lobes first, fine crinkle only at the very edge" — **confirmed** by
  `odd-red.jpg`, `orange-2.jpg`, `white-night.jpg`; `orange.jpg` is a denser-textured
  counter-example cultivar, not the hero.
- "Rounded scallops, not points" — **confirmed for all doubles**; `night.jpeg`
  (open form) is the exception with deeper pointed teeth, so the rule is
  form-dependent, which the earlier note did not distinguish.
- "Fleshy, turgid blade; fan-shaped petal, narrow claw, broad limb" — **confirmed**
  where blades are traceable (`white-pink.jpg` W/L ≈0.7, `white-red.webp` ≈0.6,
  `white-night.jpg` ≈0.55) and by the thick pale claw in `night.jpeg` profile.
- "Translucency/backlight rim glow; peach-lit crevices" — **confirmed** in
  `odd-red.jpg` and `orange-2.jpg`; absent under flash/hard sun (`night.jpeg`,
  `red-bright.jpeg`), i.e. it is a lighting behaviour to reproduce, not a
  constant albedo trait.
- "Matte-but-not-chalky / matte-shiny" — **confirmed**: no file shows a sharp gloss
  highlight on petals, including the flash-lit `night.jpeg`.
- "Warm depth, pale feathered rim, irregular veins fading at rim" — **confirmed**
  for the hero; vein irregularity/heart-concentration is corroborated most strongly
  by `white-pink.jpg`.
- "Irregular imbrication; regularity is the enemy" — **confirmed** in every file.
- "Short calyx mostly hidden by reflexed outer petals" — **half-confirmed**: true
  face-on in all doubles, but `night.jpeg` shows the calyx is intrinsically long
  (≈ blade length) and simply covered in the pompom view. The checklist (§5) keeps
  both halves.
- The earlier note's patent-derived outer-petal W/L ≈0.64 sits inside the
  photo-traced range 0.55–0.75 above — consistent, with the photo range wider
  because it spans cultivars and traceable-petal selection.

## 7. Uncertainties and limits

- **Petal totals are unobservable** in every double file; §5 therefore specifies
  visible tips + layers, not a total count. Any coded total is a modelling choice,
  not a photo measurement.
- **Blade W/L and fold amplitude are visual estimates** from crops (foreshortening
  uncorrected, except where labelled face-on/traceable). Ranges in §5 are widened
  accordingly; do not treat the midpoints as measurements.
- **All hex values are scene-referred.** `white-night.jpg` is teal-graded and
  shallow-focus (its samples are cast-dominated and reported for relative pattern
  only); `night.jpeg` is flash-lit (calyx/leaf hexes are flash-brightened);
  `red-bright.jpeg` spans `#FA534D`→`#570206` within one cultivar by light alone;
  `odd-red.jpg` samples carry the warm indoor cast. Matching §5 colour items
  requires matching render light to the hero file's light, or matching only the
  relative heart→rim ordering.
- **Resolution limits:** `orange-2.jpg` (500 px), `orange.jpg` (386 px),
  `red-bright.jpeg` (502 px) and `night.jpeg` (415 px) cannot support tooth- or
  vein-level claims finer than reported; `white-night.jpg` foreground bloom is
  slightly out of focal plane despite its 4000-px width.
- **Hero underside colour** rests on one partly shadowed drooping petal in
  `odd-red.jpg` (the white carnation below occludes the hero's underside); the
  "same hue, deeper/duller" rule is corroborated by `orange-2.jpg` and
  `night.jpeg`, but its magnitude is the least certain number in §5.
- **Cultivar mixing:** three files contain more than one cultivar/form
  (`odd-red.jpg` yellow/white carnations + asters, `white-pink.jpg` two cultivars);
  traits were attributed per-bloom, and aster traits were excluded entirely.
- No file shows the hero Bloom's calyx, epicalyx, stem or leaves; those §5 items
  are won by `night.jpeg`/`white-pink.jpg`/`orange.jpg` as recorded in §4, and a
  front-view screenshot cannot verify them — they need a side/oblique check view.
