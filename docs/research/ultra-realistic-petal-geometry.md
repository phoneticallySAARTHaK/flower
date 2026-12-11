# Petal geometry: measurable targets for a fleshy, not foil, blade

Wayfinder ticket #17, map #14 ("Map: an ultra-realistic coded carnation, matched
to the reference photos"). Question: what petal geometry makes a coded carnation
read fleshy instead of foil — measurable targets for blade shape, ruffle, rim
teeth, thickness and heart closure?

Method: primary sources only — peer-reviewed morphometry and development papers,
UPOV TG/25/9 Rev. *Dianthus*, US plant patents (cultivar descriptions are primary
DUS-style records), this repo's earlier research branches, the installed three.js
r187 source, and this repo's own code (cited as `file:line`, labelled repo
evidence). Ticket #5 was checked on GitHub (`gh issue view 5
--repo phoneticallySAARTHaK/flower`); its resolution comment summarises the
botany findings but contains no numeric ruffle wavelength/amplitude, so ruffle
numbers trace to Sharon et al. 2002 via the modelling-frilled branch (below).
The hero reference photo `/home/sarthak/git/flower/reference/local/carnations/odd-red.jpg`
was viewed directly (coral-red bloom front-centre; yellow and white blooms
behind): broad soft-lobed outer petals, scalloped (not pointed) rims, fine
crinkle concentrated at the rim edge, and a tight closed centre with no green
calyx mouth showing. Photo observations are used only as sanity checks, never
as measurements.

Scale used throughout: this repo's convention, 1 world unit ≈ 4 cm
(`sandbox/src/experiments/thread-look/carnation/settings.ts:4`), so a standard
80 mm bloom is 2 units wide and 1 mm = 0.025 units. "Repo evidence" below means
values read from the code on this branch, with current line numbers.

## TL;DR — target table

| Quantity | Measurable target | Source |
|---|---|---|
| Petals, standard cut double | 40–87 (code range 60–65 sits mid-range) | patents + ticket #5 (below) |
| Petals, spray cut | 26–33 (code 30 ✓) | ticket #5 / botany branch |
| Petals, pot carnation | 10–25 | Klemm patents |
| Whole-petal width/length, outer | **0.52–0.70** (target 0.55–0.70) | PP29,480; PP23,537; FLORIAGATE |
| Whole-petal width/length, inner | ≈0.50; inner length 0.71× outer, inner width 0.56× outer | PP23,537 |
| Rim width in code terms (`2·halfWidth / (claw+blade)`) | 0.55–0.75 (code today: 1.03–1.24 — the single biggest foil cue) | derived, §2 |
| Claw share of petal path length | 0.35–0.50 (derived; no cultivated measurement found) | §2, flagged uncertain |
| Bend position | at the claw/blade boundary, opening stages 4–5 | Harada et al. |
| Ruffle amplitude/wavelength | **A ≈ 0.15·λ per cascade level**, successive λ ÷ ≈3.2 | Sharon et al. 2002 (plastic; transfer unverified) |
| Primary lobes across a 29 mm blade | 2–4 lobes; λ ≈ 8–18 mm, A ≈ 1.2–2.7 mm | derived from Sharon + photo |
| Fine rim crinkle | λ ≈ 1.5–3 mm, A ≈ 0.2–0.45 mm, last 10–15 % of blade | derived |
| Tooth (incision) depth | 0–2 mm typical, occasional to 4 mm, on a 43–45 mm petal (0–4.5 % of petal length) | PP29,480; PP23,537 |
| Tooth pitch | ≈1.5–3 mm ⇒ ≈15–20 teeth on a corrected-width standard petal | derived |
| Tooth shape | crenate/sinuate (rounded scallop), not dentate point | UPOV char. 50 |
| Thickness strategy | single surface, DoubleSide + **rim-only skirt band**; not a solid double layer, not `transmission` | §5 |
| Heart closure | inner petals 0.7–0.85× outer blade length, 0.5–0.65× outer width, inner angle ≈20–30° at opening 0.75, heart dome radius ≤ calyx mouth | §6 |

The one-line diagnosis: the current blade is roughly **twice too wide for its
length** (repo evidence, §2), which forces the flat, overlapping, tiered look;
the ruffle amplitudes are now close to the measured buckling ratio (§3); the
notch depth is already in the patent range and its shape is already rounded
(§4); and the zero-thickness silhouette is best fixed with a cheap rim band,
not a solid petal (§5).

---

## 1. Anatomy and petal counts, by form

### 1.1 What a carnation petal is

- Wild *Dianthus caryophyllus* is single and **five-petalled**, with 10 stamens
  (OGTR, *The Biology of Dianthus caryophyllus* v2.1, Feb 2020:
  https://www.ogtr.gov.au/sites/default/files/files/2021-07/the_biology_of_carnation_-_v2.1_february_2020.pdf).
  "Double flowers have more than 5 petals" (UPOV TG/25/9, https://www.upov.int/documents/d/upov/tg-documents-en-tg025.pdf).
- The petal has two distinct domains, a narrow **claw** (strap) and a broad
  **blade/limb** (Chacón et al. 2013, PLOS ONE 8(12):e82165,
  https://doi.org/10.1371/journal.pone.0082165: "the petals have a complex
  morphology, with two distinct domains, the blade and the claw"; they measured
  mature petals "from the outer whorl of the corolla" of 78 cultivars — 55
  standard, 22 spray, 1 pot).
- The claw is "long" in the genus and the limb is "irregularly toothed or
  divided … or entire to notched" (Jepson eFlora, *Dianthus*:
  https://ucjeps.berkeley.edu/eflora/eflora_display.php?tid=10431). In the
  caryophyllus group, *D. minae* has petal 4 cm with **claw 3 cm**, limb
  "rounded, irregularly dentate" (Mazzola et al. 2004, Bocconea 17:307–312,
  https://herbmedit.org/storage/2561/17-307.pdf); *D. pinifolius* has limb
  5–8 mm and **claw 6–8 mm** (Dönmez 2014, Hacettepe J. Biol. & Chem. 42(4),
  https://hjbc.hacettepe.edu.tr/site/assets/files/1109/hjbc_42_4_479-484.pdf).
  Wild relatives therefore have claw ≥ limb. No equivalent claw-length
  measurement for cultivated doubles was found in this pass (see §7).
- Opening is mechanical: petals elongate mainly in the claw early, then expand
  in the blade, and "started to bend outward at the boundary between the claw
  and blade at stage 4, and this bending proceeded … at stage 5" (Harada et al.
  2011, J. Exp. Bot. 62(2):815–823, https://pmc.ncbi.nlm.nih.gov/articles/PMC3003822/,
  describing the six opening stages of Harada et al. 2010, J. Exp. Bot.
  61(9):2345–2354). Outermost petals reach ≈45 mm at full opening in that study.
  The code already bends at the join: `theta()` blends claw→blade angle over
  `smooth(uc-0.1, uc+0.22, u)` (repo evidence,
  `sandbox/src/experiments/thread-look/carnation/petal.ts:94-97`). Keep this.
- Pigment and surface: anthocyanin sits in epidermal cells over unpigmented
  tissue, and most cultivars have **dome-shaped epidermal cells on both faces**
  (Morimoto et al. 2021, Hort. J. 90(4):428–449,
  https://www.jstage.jst.go.jp/article/hortj/90/4/90_UTD-271/_html/-char/en —
  'Velvet Rouge' and 'Princes Blue' dome-shaped adaxially and abaxially;
  'Velvet Blue' adaxially conical-papillate-like, abaxially dome). The
  "75 µm" in that paper is the micro-slicer section thickness used for
  microscopy, **not** petal thickness — do not quote it as such (checked in
  the full text). Cultivar descriptions say "Matte-shiny" petals, "Undulating"
  blade surface (US PP23,537, below).

### 1.2 Counts by form (totals; per-whorl counts for doubles are not published)

| Form | Petal count (primary) | Source |
|---|---|---|
| Wild / single | 5; 5 sepals, 10 stamens | OGTR (above); Jin et al. 2022 single cultivar counts 5/5/10, via repo branch `research/modelling-frilled-flowers:docs/research/modelling-frilled-flowers.md` §1 |
| Semi-double carnation | 26.0–29.2, with 4.3–5.2 stamens left | Jin et al. 2022, Ornamental Plant Research 2:11, https://doi.org/10.48130/OPR-2022-0011, via modelling-frilled branch §1 |
| Pot carnation, double | 20–25 "in whorls"; petal 30–40 × 16–20 mm, spoon-shaped, crenate, margin depth medium | US PP30,989 'KLEDP18255', https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP30989 |
| Pot carnation, semi-double | 10–12 "arranged in several whorls"; petal 35 × 20–25 mm | US PP26,738 'KLEDP13122', https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP26738 |
| Spray, potted | 24 per flower; outer petal 44.5 × 28.6 mm, inner 31.8 × 15.9 mm | US PP23,537 'CFPC Mele', https://patents.google.com/patent/USPP23537P3/en (full text read in this pass) |
| Spray, cut | 26–33; bloom 50–55 mm, depth ≈0.5× diameter | ticket #5 resolution comment (gh, 2026-12-04) summarising patents PP5545/PP5754; source file `research/botany-lily-carnation:docs/research/botany-lily-carnation.md` §2 |
| Standard / garden double, cut | 40–50, petal 43–45 × 28–30 mm, fan-shaped, crenate-dentate | US PP29,480 'WP15 MOW08', https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP29480 |
| Standard, transgenic line | mean 43.3 petals; petal 45.2 × 23.4 mm; margin crenate; calyx 28.4 mm | US 2010/0162451 'FLORIAGATE', https://patents.google.com/patent/US20100162451P1/en (full text read in this pass) |
| Standard, cut (older patents) | ≈65–87; bloom 7.6–8.5 cm, depth ≈0.7× diameter | ticket #5 resolution comment, summarising PP7185/PP7300/PP7124 via the botany branch file §2 |

Repo evidence (current code): `FORMS` = Standard {petals: 60, teeth: 34},
Spray {petals: 30, teeth: 14}, Cutting {petals: 40, teeth: 30}
(`settings.ts:50-55`); Orange variant uses Standard form with 62 petals
(`carnation/variants/orange.ts:15`). All three counts sit inside the primary
ranges above. **No change needed to counts**, except optionally Standard
60 → 65 if the width in §2 is reduced (more, narrower petals preserve
coverage; see §7).

Per-whorl counts: patents say only "in whorls" / "several whorls" (above);
UPOV distinguishes single vs double only by ">5 petals". The modelling-frilled
branch (§1) records that no paper maps petal positions in a full double — rings
of five vs golden spiral is unresolved, and doubling in *Dianthus* appears to
involve more primordia on a larger bud tip, not only stamen→petal conversion
(Wang et al. 2020, *D. chinensis*, via that branch). The code's
`rings` switch (golden spiral ↔ rings of five, `settings.ts:23-24`,
`bloom.ts:154-157`) is therefore an aesthetic choice, not a measurable error.
Do not chase a "correct" packing law; chase irregularity (§6).

### 1.3 Form-level targets for the code's three FORMS

| Code form | Bloom Ø | Petals | Depth/Ø | Match |
|---|---|---|---|---|
| Standard (`settings.ts:50`) | 2.0 u = 80 mm ✓ (76–85 mm, ticket #5) | 60 ✓ (40–87) | comment says ≈0.7 ✓ | keep; 60–65 |
| Spray (`settings.ts:52`) | 1.35 u = 54 mm ✓ (50–55 mm) | 30 ✓ (26–33) | ≈0.5 ✓ | keep |
| Cutting (`settings.ts:55`) | 2.0 u, 40 petals | 40 = low end of standard range | open, reflexed | keep; this is a camera/form choice, not a botanical form |

---

## 2. Blade proportions: the width problem

### 2.1 Measured whole-petal proportions (patents, primary)

| Cultivar record | Petal L × W (mm) | W/L | Notes |
|---|---|---|---|
| PP29,480 'WP15 MOW08' | 43–45 × 28–30 | 0.62–0.70 | fan shape; "petal base strap-shaped, tapering towards base"; blade vs strap coloured differently |
| PP23,537 'CFPC Mele', outer | 44.5 × 28.6 (1¾ × 1⅛ in) | 0.64 | fan shape (UPOV type 4); matte-shiny; undulating |
| PP23,537, inner | 31.8 × 15.9 (1¼ in × ⅝ in) | 0.50 | inner/outer: length 0.71×, width 0.56× |
| FLORIAGATE | 45.2 × 23.4 | 0.52 | margin crenate |
| PP30,989 (pot) | 30–40 × 16–20 | 0.40–0.67 | spoon-shaped |

Population check (Chacón et al. 2013, 78 cultivars, outer-whorl petals):
petal area in standards 6.61±0.40 to 11.95±1.64 cm²; in sprays <3 to
6.43±0.57 cm². Ellipse-fit aspect ratio (major/minor chord of the whole petal
including claw) extremes: standard 1.04 ('Viper') to 1.81 ('Falicon'); spray
1.29 ('Lagos') to 2.22 ('Collin'). Petal solidity near 0.86 = "petals with
large and entire blades and short and wide claws" ('Duque' standard 0.86,
'Lagos' spray 0.82); below 0.65 = long thin claw, small blade ('Casper',
'Pink Amelie'). Serration is best measured in the distal region only, and
larger petals tend to be more dissected (their §Discussion). These are
ellipse/hull descriptors, not bounding-box L×W — use the patents for
bounding-box targets and Chacón for the shape envelope.

**Target (outer petals): whole-petal W/Ltot = 0.55–0.70; inner ≈0.50.**
In code units for a standard petal (Ltot ≈ 44 mm = 1.1 u), rim width
28–31 mm = 0.70–0.78 u, i.e. `halfWidth` ≈ 0.35–0.39 u.

### 2.2 What the code does today (repo evidence, recomputed from the formulas)

`halfWidth = blade · 0.92 · (0.88+0.24·rand) · (0.55+0.45·smooth(0,0.35,t))`
(`bloom.ts:184`), so for outermost petals (t=1) full rim width =
2·0.92·blade·(0.88–1.12) = **1.62–2.06 × blade length** (nominal 1.84).
Claw length is `hidden + 0.03·outerBlade` (`bloom.ts:179`), `hidden` being the
distance from the receptacle start to the calyx mouth (`bloom.ts:159-162`).
Recomputing `bloomSurfaces` arithmetic at defaults (opening 0.75,
`settings.ts:64`; mid-range random draws; lopsided ≈1):

| Form, t | blade (mm) | claw, total path (mm) | claw share uc | rim W / blade | rim W / Ltot |
|---|---|---|---|---|---|
| Standard t=0 (innermost) | 27 | 23 | 0.46 | 1.01 | 0.55 |
| Standard t=0.5 | 36 | 24 | 0.39 | 1.84 | 1.11 |
| Standard t=1 (outermost) | 33 | 24 | 0.43 | 1.84 | 1.06 |
| Orange variant t=1 (calyx 1.9) | 32 | 18 | 0.36 | 1.84 | 1.18 |
| Spray t=0 / t=1 | 15 / 22 | 16 / 17 | 0.53 / 0.44 | 1.01 / 1.84 | 0.48 / 1.03 |
| Cutting t=0 / t=1 | 20 / 33 | 23 / 24 | 0.53 / 0.43 | 1.01 / 1.84 | 0.47 / 1.06 |

(mm at 1 u = 40 mm.) Two facts stand out:

1. **Outer petals are ~1.7× too wide.** W/Ltot 1.03–1.24 vs measured
   0.52–0.70. The innermost petals, thanks to the ×0.55 narrowing
   (`bloom.ts:184`), land at W/Ltot ≈0.5 — matching PP23,537's inner petals
   (0.50) almost exactly. The fix is one multiplier: base 0.92 → **0.52–0.62**
   (giving W/blade ≈1.04–1.24 and W/Ltot ≈0.62–0.74 at uc≈0.4), keeping the
   inner ×(0.55+0.45·smooth) taper. Width is currently justified in code by
   overlap ("neighbours overlap and hide each other's straight sides",
   `bloom.ts:181-183`) — with narrower blades, coverage must come from petal
   count, cup and curl instead (§7, change 2). This needs a screenshot A/B;
   it is the highest-value geometry change in this note.
2. **Claw share uc ≈0.33–0.53** (total path including the hidden part inside
   the calyx). Wild relatives have claw ≥ limb, but most of a cultivated
   petal's claw is inside the 25–29 mm calyx (PP29,480 calyx 25 mm;
   FLORIAGATE calyx 28.4 mm; code Standard calyx length at default
   `calyx: 2.6` is 2.6·2·0.14 = 0.728 u = 29 mm, `bloom.ts:129`). A
   claw-share target of 0.35–0.50 of total path length is consistent with
   everything above but is **derived, not measured**, for doubles. The bend
   sits at uc either way (Harada), and the code's bend window
   `smooth(uc−0.1, uc+0.22, u)` (`petal.ts:96`) is reasonable. Do not tune
   uc on aesthetics alone; there is no cultivated number to tune it to.

Width profile along the petal: patents describe a tapering strap base widening
to a fan blade (PP29,480). The code profile
`HW = halfWidth·(0.1+0.9·sin(wπ/2)^1.2)` (`petal.ts:114`) gives ≈0.16·halfWidth
at the claw/blade join, reaching full width at ≈85 % of length, with the rim
arc `0.4·(1−√(1−v²))` rounding the corners (`petal.ts:138-144`). That is the
right family of shape; with the narrower base multiplier its proportions land
in the patent envelope. The rim arc coefficient 0.4 (rim centre stands
0.4·bladeFrac ahead of the corners) is stronger than a typical fan outline —
worth an A/B at 0.3–0.4, but it is not contradicted by any source found.

---

## 3. Ruffle: wavelength and amplitude scales

### 3.1 The measured buckling cascade (primary, but on plastic)

Sharon et al. 2002, "Buckling cascades in free sheets", *Nature* 419:579
(full text: https://blog.espci.fr/benoitroman/files/2018/04/Sharon02.pdf,
read in this pass; also the modelling-frilled branch §3): torn plastic sheets
buckle into a self-similar cascade along the free edge — **successive wave
levels scale by 3.2**, amplitude relates to wavelength by **A ≈ 0.15·λ** at
every level (sheet thicknesses 0.012–0.5 mm), the fractal scaling spans 2.5
orders of magnitude and **stops at ≈6.5× sheet thickness**, and the edge
length (relative to original) rises to ≈1.6 at the very edge, decaying to 1.0
over a few millimetres (their Fig. 1c). The authors argue the same mechanism
operates in wavy leaves/petals via differential growth along the edge, but
they demonstrate it on plastic, not on petals. **Whether real carnation edges
follow A = 0.15·λ is not known** — treat 0.15 as a ceiling/scale law, not a
carnation measurement.

UPOV scores the same trait qualitatively: char. 48, petal undulation absent or
weak / medium / strong (TG/25/9, verified in the PDF text). The hero photo
(`odd-red.jpg`, viewed) shows a few large soft lobes per outer petal with fine
crinkle only in the last ≈1–2 mm of the rim — consistent with a cascade whose
energy decays inward, not with uniform folds over the whole blade.

Ticket #5 check (per instructions): `gh issue view 5` resolution comment
contains **no numeric ruffle wavelength/amplitude** — only petal counts,
sizes, angles and the UPOV incision axes. Any earlier summary attributing
ruffle numbers to ticket #5 is unverified; the numbers trace to Sharon 2002
via `research/modelling-frilled-flowers:docs/research/modelling-frilled-flowers.md` §3.

### 3.2 Target scales (derived: Sharon ratios × carnation sizes)

For a standard outer petal (blade ≈44 mm whole-petal, width ≈29 mm):

| Level | λ target | A target (=0.15λ) | Where |
|---|---|---|---|
| Primary lobes | 8–18 mm (2–4 across the blade) | 1.2–2.7 mm | outer half of blade, growing to rim |
| Secondary | 3–6 mm (÷≈3) | 0.45–0.9 mm | distal third |
| Fine crinkle | 1.5–3 mm | 0.2–0.45 mm | last 10–15 % of blade only |
| Cutoff | stop refining below ≈6.5× visual thickness | — | §5 |

In code ratios (in units of half-width hw): λ₁ ≈ 0.6–1.2·hw… expressed more
usefully as **A/λ ≤ 0.15–0.18 at every level**, successive λ ratio ≈2.5–3.2,
and the finest level confined to bf ≥ 0.8.

### 3.3 Audit of the current code (repo evidence)

The current `petal.ts` no longer uses the old sine WAVE/HEIGHT stack criticised
in the previous research doc (§1.2 there); it uses a hashed lobe field. Audit
of the four normal-offset terms (`petal.ts:166-171`), with λ estimated from
knot spacing (for the hashed fields, λ ≈ 2× knot spacing across the width
2·hw; envelope `env` at bf=0.8 is ≈0.61):

| Term | Code | λ (×hw) | Peak A | A/λ peak (env-typical) | Verdict |
|---|---|---|---|---|---|
| Lobe field 1 | `0.16·hw·env·uneven·sampleLobe`, 8×7 knots (`petal.ts:48-49,168`) | ≈0.57 | 0.16·hw·env | 0.28 (0.17) | at/above ceiling — reduce to ≈0.12 |
| Lobe field 2 | `0.06·hw·env·…`, 16×12 knots (`petal.ts:66-67,169`) | ≈0.27 | 0.06·hw·env | 0.23 (0.14) | ok-typical, peaky — ≈0.045 |
| Fold sine | `0.055·hw·sin(π·2.3·v+…)`, from bf 0.55 (`petal.ts:170`) | 0.87 | 0.055·hw | 0.06 | amplitude fine, but **perfectly regular sine across every petal** — the pleat risk |
| Fine sine | `0.022·hw·sin(π·13·v+…)`, from bf 0.8 (`petal.ts:171`) | 0.154 | 0.022·hw | 0.14 | ratio ✓; regular sine, confine is already right |

Successive λ ratios today: 0.57→0.27 (÷2.1), 0.27→0.154 (÷1.75) — finer
steps than the 3.2 cascade, so the levels overlap instead of nesting. The
turgid belly (`puff·hw·sin(π·bf)^1.5·(1−v²)`, `petal.ts:163`, puff
0.03–0.075) is mid-blade flesh, not a wave, and should stay. The envelope
`env = smooth(0.18,1,bf)·(0.45+0.55·smooth(0.6,1,bf))` (`petal.ts:166`) starts
lobes at bf=0.18 — earlier than the photo suggests; raising the lobe start to
bf≈0.3–0.35 (belly still handles mid-blade) matches "crinkle concentrated at
the rim" without touching counts. Note `frill` multiplies all terms
(`bloom.ts:198`, default 1 at `settings.ts:65`; Orange 0.72 at
`variants/orange.ts:15`) — the old doc's "code's 0.22 medium level exceeds
0.15λ" no longer applies to this surface; do not re-apply that correction.

---

## 4. Rim teeth: depth, shape, count

### 4.1 Primary targets

UPOV TG/25/9 (verified in PDF): char. 49 number of incisions absent/few /
medium / many; char. 50 type **sinuate, crenate, spinose-dentate, dentate,
crenate-dentate**; char. 51 depth very shallow → shallow → medium → deep →
very deep (notes 1/3/5/7/9). Crenate/sinuate = rounded scallops; dentate =
pointed. Most commercial carnations in the patents below are crenate or
crenate-dentate, i.e. the rounded end of the scale.

- PP29,480: margin "crenate-dentate", indentations "mainly narrow (0 to 2 mm)
  but some up to 4 mm deep", on a 43–45 mm petal → **typical depth
  0–4.5 % of petal length, occasional to ≈9 %**.
- PP23,537: petal edge "serrated: width 1/16 in, depth 1/16 in; edge type
  crenate-dentate" → depth 1.59 mm on 44.5 mm ≈ **3.6 % of petal length**,
  tooth width ≈1.6 mm ⇒ pitch ≈3 mm.
- FLORIAGATE: margin "crenate" (no depth given).

**Targets: depth/Ltot 0–0.045 typical (occasional 0.09); rounded crenate
profile; pitch 1.5–3 mm.** On a corrected-width standard petal (W≈29 mm) that
is **10–19 teeth**; on today's inflated width (W≈58 mm) it is 19–39.

### 4.2 Code audit (repo evidence)

- Shape: `notch = depths[k] · sin(π·frac)^1.35` (`petal.ts:133`) — a rounded
  scoop with zero slope at the tooth tip, deliberately replacing the old
  triangle wave. This is already the crenate profile UPOV/patents describe.
  Keep it.
- Depth: `depths = cut·(0.8+0.4·hash)` (`petal.ts:123`); `cut` defaults 0.022
  (`settings.ts:67`), Orange 0.016 (`variants/orange.ts:15`), white-red 0.03
  (`variants/white-red.ts:9`). On a 33 mm code blade: Standard 0.56–0.84 mm,
  Orange 0.41–0.61 mm, white-red 0.77–1.15 mm — all inside the patent typical
  band (0–2 mm). **Depth is not the problem; do not deepen.**
- Count: `teeth` Standard 34 / Spray 14 / Cutting 30 (`settings.ts:50-55`),
  scaled per petal by `sqrt(blade/(outerBlade·grow))·(0.85–1.15)`
  (`bloom.ts:199`). At today's width, pitch = 58 mm/34 ≈ 1.7 mm (in-band).
  If §2's width correction lands (W≈29–38 mm), 34 teeth gives pitch
  0.85–1.1 mm — finer than any patent suggests and a likely "finely pinked"
  cue. Teeth count must scale down with width (Standard → ≈18–22,
  Cutting → ≈16–20, Spray → ≈10–12), or be derived from pitch in
  `bloom.ts:199` instead of from blade length.
- The rim also carries a slow wobble (`petal.ts:124`, 65 points, ±0.2 tooth)
  and per-tooth depth variance 0.8–1.2× — both good anti-stamp measures; keep.

---

## 5. Thickness and edge strategy in three.js r187

Sandbox pins `three ^0.187.0` (`sandbox/package.json:17`); installed source is
0.187.0. All claims below from that source (paths relative to
`sandbox/node_modules/three/src/`) or the official docs it ships with.

### 5.1 Option A — single surface, DoubleSide (current)

- The petal is one surface, `closed: false` (`petal.ts:188`), drawn with
  `side: DoubleSide` on a physical/SSS node material (`looks/mesh.ts:163,171`).
  `Material.side` defines "which side of faces will be rendered — front, back
  or both", default `FrontSide` (`materials/Material.js:83-88`).
- Backface shading is correct: the fragment shader flips the normal by
  `faceDirection = gl_FrontFacing ? 1.0 : -1.0` under `DOUBLE_SIDED`
  (`renderers/shaders/ShaderChunk/normal_fragment_begin.glsl.js:2,14-16`).
- Costs/artefacts: (i) the silhouette is a zero-thickness line — the foil cue;
  (ii) front/back colour is chosen **per vertex** by `facingColor`
  (`thread-look/gpu.ts:70-73`, `select(dot(n, viewDir) ≥ 0, front, back)` fed
  by `col`/`colb` attributes, `mesh.ts:140-150,172`), so triangles straddling
  the silhouette interpolate front→back colour across one facet — mostly
  hidden at current rim densities, visible on coarse/LOD grids;
  (iii) with `shadowSide` unset (null), DoubleSide means **both sides cast
  shadows** (`materials/Material.js:332-342`) — self-shadowing acne on thin
  overlapping petals is handled only by `normalBias = 0.015` (`mesh.ts:210`);
  (iv) `forceSinglePass` (`materials/Material.js:420-431`) concerns only
  *transparent* double-sided objects (two draw calls) — irrelevant here since
  petals are opaque; do not set it.
- Triangle cost (current grids, `petal.ts:190-193`: [36, max(280, teeth·10)]):
  Standard 60 petals × teeth 34 → nv 340 → 2·36·340 ≈ 24.5k tris/petal ≈
  **1.47M tris/bloom**. This matches the guide example cited in the previous
  research doc.

### 5.2 Option B — solid petal (front + back + rim skirt)

- The repo already tried this: "solid-thickness petals were also tried and
  rejected (edge-on petals read as dark rods)" (`looks/mesh.ts:160-161`), at
  thicknesses 0.022 and 0.01 units, ≈2× triangles (previous research doc
  §6/verdict; repo evidence). Front+back+skirt costs ≈2.06× Option A
  (≈3.0M tris for Standard) plus ≈2× occlusion stamps; the failure mode was
  perceptual (dark rod outlines edge-on), not just cost.
- `ExtrudeGeometry` is not a shortcut to a solid *curved* petal: it extrudes a
  flat 2D shape along a straight depth with optional bevel
  (`geometries/ExtrudeGeometry.js:91-95,899-902` — `depth`, `bevelThickness`,
  `bevelSize`, `bevelSegments`); a ruffled, cupped, twisted blade would need
  the custom grid anyway. `ParametricGeometry` (examples/jsm, slices/stacks)
  is likewise a single surface. A solid petal here means hand-built double
  grids — the thing already rejected.

### 5.3 Option C — rim-only solid band (recommended trial)

Keep Option A's single surface and add a thin skirt strip **only along the
free edges** (rim s=1 and sides |v|=1): duplicate the edge row offset by
−normal·t, stitch a quad band, colour it as pale rim edge. Cost: perimeter
segments ≈ nv + 2·ns ≈ 340 + 72 ≈ 412 quads ≈ 0.8k tris/petal (**+3 %**),
no change to occlusion cost beyond the band. t = 0.006–0.010 units
(0.24–0.4 mm at repo scale) — a visual exaggeration, see §5.5.

This puts a finite edge exactly where the eye looks for flesh (the
silhouette) while leaving folded interiors single-surface. Risks: the band can
read as a dark outline if t is too large or lit from behind (the exact
failure of Option B) — hence the A/B gate and the small t range; and the band
needs the back/edge colour, not the front colour, or it will glow.

### 5.4 Normals: keep the rim smoothing pass

Vertex normals come from `frame()` finite differences at e=1e-3
(`surface.ts:119-138`), finer than the mesh facets at the rim, which is why
`mesh.ts:98-124` already applies one [1,2,1] smoothing pass along v for
s>0.7. That pass is the right idea and should stay. The library alternative,
`BufferGeometry.computeVertexNormals()` (`core/BufferGeometry.js:991-1000` —
area-averaged face normals for indexed geometry), would smooth everywhere
including the lobe field; if trialled, A/B it against the current pass — do
not replace blindly. Note the current mesh builds normals from `frame()`, not
from triangles, so `computeVertexNormals` is a behaviour change, not a free
substitute.

### 5.5 What "thickness" must not mean

- **No primary carnation petal-thickness measurement was found** in this pass
  (patents, morphometry and microscopy papers checked; Morimoto's 75 µm is a
  sectioning thickness, §1.1). The previous doc's poppy numbers (mean 108 µm,
  3 cell layers, van der Kooi & Stavenga 2019) are a different species and are
  **not** transferred here. Any t in §5.3 is a rendering exaggeration chosen
  for silhouette readability, and should be labelled as such in code.
- `MeshPhysicalMaterial.thickness` is an *optical* volume parameter ("the
  thickness of the volume beneath the surface… if 0 the material is
  thin-walled", `materials/MeshPhysicalMaterial.js:297-304`), not geometry.
  Setting `transmission > 0` triggers `useTransmission`
  (`materials/nodes/MeshPhysicalNodeMaterial.js:365-367`) and an extra
  full-scene transmission render pass (`renderers/WebGLRenderer.js:2015+`,
  `renderTransmissionPass`) — wrong look (refraction, not scattering) at
  ≈2× scene cost over ~1.5M double-sided triangles. Keep `transmission = 0`.
- Translucency is already handled correctly by the experimental SSS term:
  `MeshSSSNodeMaterial` is "an experimental extension of
  MeshPhysicalNodeMaterial" (`materials/nodes/MeshSSSNodeMaterial.js:70`),
  enabled iff `thicknessColorNode !== null` (ibid. :143-145), adding a
  per-light wrap-scattering term in `direct()` (ibid. :47-63) with **no extra
  pass**. The repo's current settings (`mesh.ts:171-182`: attenuation 0.35,
  scale 3, power 2.5, distortion 0.15, ambient 0.04, through-glow cut to
  0.35×) are consistent with that design. Keep SSS; it is scattering, not
  thickness.

**Recommendation: Option A + C** (single DoubleSide surface, rim skirt
t≈0.006–0.010 u, existing rim-normal smoothing, existing SSS), gated on a
screenshot A/B at hero size. If the band reads as outline, fall back to
Option A with the §2 width fix — the width correction alone removes much of
the "flat tiered sheet" read that made the zero edge obvious.

---

## 6. Inner petals and heart closure

### 6.1 Measured inner-petal behaviour

- PP23,537 gives the only direct inner/outer pair found: inner petal
  31.8 × 15.9 mm vs outer 44.5 × 28.6 mm — **inner length 0.71× outer, inner
  width 0.56× outer, inner W/L 0.50 vs outer 0.64**. Inner petals are not just
  scaled-down outers; they are relatively narrower.
- Development: outer petals bend at the claw/blade boundary (stage 4–5) while
  inner petals are still elongating upright; the centre stays a standing dome
  after the outers have reflexed (Harada et al. 2010/2011, §1.1). In highly
  bred doubles the reproductive organs may be completely enclosed by petals
  (OGTR, §1.1) — i.e. a closed centre is the normal commercial state, not a
  modelling convenience.
- Photo check (`odd-red.jpg`, viewed): outer petals reflexed and lobed; centre
  a tight raised knot with no green calyx mouth and no stamens showing.

### 6.2 Code audit (repo evidence)

- Inner length: `innerBlade` form factor (Standard 0.75, Spray 0.6, Cutting
  0.56, `settings.ts:50-55`) multiplies the reach-to-sphere, but upright reach
  is longer, so derived innermost/outermost blade ratios (§2.2 method) are
  ≈0.82 (Standard), ≈0.66 (Spray), ≈0.61 (Cutting). Against the PP23,537
  length ratio 0.71: Standard is fine, Spray/Cutting inners are short — but
  Spray and Cutting are *open* forms by design, where a lower centre is
  correct. Target: keep Standard ≈0.75–0.85; raise Spray innerBlade
  0.6 → ≈0.65 and Cutting 0.56 → ≈0.65 **only if** their centres read hollow
  at the §2 width; otherwise leave.
- Inner width: the ×(0.55+0.45·smooth(0,0.35,t)) taper (`bloom.ts:184`) gives
  inner/outer width ≈0.55× at equal blade — matching PP23,537's 0.56. Keep.
- Inner attitude: `innerAngle = mix(0.03, 0.5, opening)` (`bloom.ts:141`) →
  ≈22° from axis at opening 0.75 — inside the target 20–30°. Twist is least
  for innermost petals (`petal.ts:75`: ×(0.3+0.7t)) — correct, a twisted
  narrow blade spears across the heart. Cup is deepest at the centre
  (`bloom.ts:196`: ≈0.17–0.32 at t=0 vs 0.04–0.08 at t=1, ≈4×) and innermost
  curl tucks inward, dying out by t=0.3 (`bloom.ts:193`). The previous
  prototype kept these (repo doc verdict, §6 there: "innermost narrower and
  more deeply cupped … centre is a tight roll instead of flat fans"). Keep,
  but if §2 narrows the blades, re-check that the centre does not open gaps —
  the heart dome (below) is the backstop.
- Heart dome: `heartSurface` (`bloom.ts:97-121`) — radius 0.92× calyx radius
  (covers the mouth), height = calyx radius ×(0.7+1.5·smooth(0.2,0.7,opening))
  (`bloom.ts:99`; at opening 0.75 the height term is ≈2.2× radius ≈12 mm,
  peaking ≈10 mm above the mouth plane after the z0 offset,
  for Standard), 5- and 11-fold scalloping (`bloom.ts:101`), `closed: true`,
  grid [16,40]. This is the right mechanism for "no green speck". One
  form-dependence is missing: the dome height does not vary by form, so
  Cutting (open form) gets the same raised knot as Standard. Target: scale
  heart height by form openness (e.g. ×(0.6+0.4·innerBlade/0.75) or an
  explicit form field) so Cutting reads flatter. Low priority; A/B first.

**Heart-closure targets:** inner blade length 0.7–0.85× outer (Standard),
inner width 0.5–0.65× outer width, inner standing angle 20–30° at opening
0.75, heart dome radius ≤0.95× calyx mouth radius, dome peak 0.7–2.2× calyx
radius scaled by opening (and, for open forms, reduced). No source was found
that measures heart-dome height directly; these are derived from PP23,537 +
Harada staging + the calyx dimensions in §1–2, and are labelled as such.

---

## 7. Ordered change list for `petal.ts` / `bloom.ts` (then `mesh.ts`)

Values are current repo evidence with `file:line`; targets are from §2–6.
Do them in this order, screenshot A/B at each step (`&clean&still&aa&dpr=2`
plus one `&webgl` per material change, per the existing guide).

1. **Blade width multiplier** — `bloom.ts:184`: base `0.92` → **0.52–0.62**
   (keep `(0.88+0.24·rand)` and the inner ×(0.55+0.45·smooth(0,0.35,t)) taper
   unchanged). Effect: outer W/Ltot 1.06 → ≈0.65–0.74, into the patent band
   (§2.1). Biggest single change; also changes tooth pitch (→2) and coverage
   (→2). If gaps appear at the rim, first raise Standard petals 60 → 65
   (`settings.ts:50`) before touching angles.
2. **Teeth count follows width** — `settings.ts:50-55` defaults:
   Standard teeth 34 → **≈20**, Cutting 30 → **≈18**, Spray 14 → **≈11**;
   better, derive in `bloom.ts:199` from pitch (W / 0.05 u ≈ 2 mm) rather
   than from `sqrt(blade/…)`. Keep `cut` defaults (0.022 / Orange 0.016 are
   in the patent depth band, §4.2); white-red 0.03 (`variants/white-red.ts:9`)
   → 0.022 for consistency. Keep the rounded notch (`petal.ts:133`) and
   depth variance (`petal.ts:123`) exactly as they are.
3. **Ruffle levels to the cascade ceiling** — `petal.ts:168-171`:
   lobe1 `0.16 → 0.12`, lobe2 `0.06 → 0.045`; fold sine `0.055 → 0.03` and
   consider replacing its regular `sin(π·2.3·v+…)` with a hashed low-frequency
   term (the lobe field already provides irregularity; a perfect sine is the
   remaining pleat risk, §3.3); fine sine `0.022` keep (A/λ≈0.14 ✓). Raise
   lobe envelope start `smooth(0.18,1,bf)` → `smooth(0.3,1,bf)` (`petal.ts:166`);
   belly/puff (`petal.ts:163`) untouched. `frill` defaults (1.0, Orange 0.72)
   untouched.
4. **Inner-petal length (small)** — `settings.ts:52,55`: Spray `innerBlade`
   0.6 → 0.65, Cutting 0.56 → 0.65, **only if** step 1 opens the centre.
   Standard 0.75 keep. Inner width taper, twist (`petal.ts:75`), cup and curl
   (`bloom.ts:193-196`) keep.
5. **Heart dome by form (small)** — `bloom.ts:99`: multiply height by a
   form-openness factor so Cutting/Spray domes sit lower than Standard's.
   Radius 0.92× (`bloom.ts:98`) and folds (`bloom.ts:101`) keep.
6. **Rim skirt band (mesh builder, not petal geometry)** — `looks/mesh.ts`
   surface builder (`mesh.ts:67-124` region): add edge-band quads along
   s=1 and |v|=1 offset −normal·t, t = 0.006–0.010 u, coloured from the back
   (rim) colour. Gate on screenshot A/B (§5.3). Do **not** build the solid
   double layer (already rejected, `mesh.ts:160-161`).
7. **Do not change:** bend at claw/blade join (`petal.ts:94-97`); rounded
   notch shape (`petal.ts:133`); rim-normal smoothing pass (`mesh.ts:98-124`);
   SSS translucency defaults (`mesh.ts:171-182`); petal counts except as in
   step 1 fallback; opening angle ranges (`bloom.ts:140-141` — 94° at
   opening 0.75, 123° at 1.0, consistent with the 45°/90°/120° UPOV stages
   via ticket #5).

Explicitly **not** recommended (would regress measured targets or cost):
triangular teeth / deeper `cut` (patents say depth is already right);
solid-thickness petals (rejected in-repo, §5.2); `transmission` (§5.5);
`forceSinglePass` on opaque petals (§5.1); uniform sine ruffles over the
whole blade (§3.3).

---

## 8. Verification of the previous hypothesis doc

`docs/research/realistic-soft-carnation-and-multi-bloom.md` (on main) was
checked claim-by-claim against this pass. It has **already been partly
applied**: the triangle-wave notch it criticised is now a rounded scoop
(`petal.ts:133`), its puff/twist proposals exist (`petal.ts:73-76,162-163`),
rim-normal smoothing exists (`mesh.ts:98-124`), the physical+SSS material it
proposed is the default (`mesh.ts:171-182`), and multi-bloom exists
(`bloom.ts:39-89`). What still holds from it: zero-thickness foil diagnosis
(§1.4 there → §5 here, with the cheaper rim-band remedy it did not consider),
width excess (§1.8 there → measured here in §2), and the transmission warning
(§3.3 there → §5.5 here, re-verified in r187 source).

Corrections to that doc found in this pass:

- It attributes "outer petal 44 × 29 mm, crenate-dentate, depth 1/16 in" to
  US PP21,362. The PP21,362 PDF (`image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP21362`)
  is a scanned image with no text layer and could not be re-verified here;
  the **identical dimensions verified in full text belong to US PP23,537**
  'CFPC Mele' (outer 1¾ × 1⅛ in, edge depth 1/16 in, crenate-dentate, 24
  petals, inner petals also given). Cite PP23,537 for those numbers; treat
  the PP21,362 attribution as unverified until its scan is OCR-checked.
- Its §1.2 ruffle critique ("HEIGHT 0.22 exceeds 0.15λ") described the
  pre-prototype surface. The current hashed-lobe surface is at/near the
  ceiling (§3.3 here) — applying the old correction again would double-count.
- Its WA
...[truncated 8421 chars]