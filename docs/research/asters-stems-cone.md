# Asters, stems and the paper Cone: what makes each read as real up close?

Research for wayfinder ticket #27 (child of map #22, the Odd-red **Still**). Prior carnation botany lives in `docs/research/botany-lily-carnation.md` on `origin/research/botany-lily-carnation` (calyx, epicalyx, stem and leaf numbers); it is reused here, not redone. Code read: `sandbox/src/experiments/thread-look/carnation/aster.ts`, `cone.ts`, `calyx.ts`, and the odd-red placement in `bloom.ts`.

Tags: **[S#]** = a source below. **[P]** = read off `reference/local/carnations/odd-red.jpg` (the photo; gitignored, never committed). **[A]** = my own arithmetic or inference, not a source. Photo-derived sizes assume a carnation **Bloom** about 70 mm across, which is typical of a standard carnation but not measured; scale every [P] length by (real Bloom width / 70 mm).

Graphics words, defined once: a **mesh** is a surface made of many small flat triangles. **Albedo** is a surface's base colour with no lighting on it. **Roughness** is how blurry a surface's reflections are (0 = mirror, 1 = chalk). **Specular** is the shiny reflection of a light on a surface. **Translucency** (also "transmission") is light passing through a thin material, so a backlit petal or sheet of paper glows. **Subsurface scattering (SSS)** is light entering a soft material, bouncing around inside, and leaving somewhere else; it is what makes flesh, wax and petals look soft instead of plastic. **Path tracing** simulates light by following many random rays; it gives real soft shadows and colour bounce for free. **Baked shading** means a darker or lighter number is multiplied into the colour by hand (the code's `light()` function) instead of letting light do it. **Normal map / bump** is a fine texture that fakes tiny surface relief without more triangles. **Alpha cutout** means a flat card with a transparent-background image of a shape, which flowers must not be.

---

## 1. The short answer

**The aster is a Michaelmas daisy, most likely a New York aster type (_Symphyotrichum novi-belgii_ and its hybrids), not a China aster (_Callistephus_).** The photo's heads are small (about 2.5–3 cm), with 20–25 thin lilac-to-magenta rays around a yellow disc, green leafy bracts (the **phyllaries**: the small green scales that cup the head) and a branched leafy stalk carrying buds at every stage from tight green burr to open daisy. This is a firm match to the genus and a probable match to the species; see uncertainty U1.

**What makes the asters look real up close, in order of importance:**

1. A branched stalk, not a single stick: a stem that forks, with slender side-stalks (pedicels), narrow leaves that shrink toward the top, and 3–6 buds and heads at different ages on one stalk (closed green burr, burr with purple tips peeking out, half-open "shuttlecock", flat open, and one tired head).
2. Each head built from separate parts: 20–25 individual ray florets (the thin petal-like strips), each a different length and each twisted a little, over a disc made of dozens of tiny tubes, in a green cup of overlapping bracts. Today's code makes one star-shaped sheet with 13 points, which is why it looks like clip-art.
3. Colour that changes within a ray (paler and whiter at the base, saturated magenta-lilac in the middle, a lighter edge) and rays that glow a little when light shines through them.

**What makes the Cone look real:** it is a thin (about 0.1 mm) matte sheet, white outside and black inside, whose real cues are the **overlap**: the free edge of the sheet lies across the front as a curved line with a hairline dark gap and shadow where the inside shows; a mouth rim that is a slightly lopsided curve, not a circle; soft light gradients that come from real lighting on a curved surface, plus colour bounce (the paper picks up warm light from the nearby cushion and skin). Individual paper fibres are NOT visible at this scale in the photo; do not add a fibre texture. Today's Cone is a perfect analytic cone with grey shading painted in by hand, which is the "smooth grey shell".

**Carnation stems, leaves, calyx:** in this photo the carnation's green parts are almost hidden. What shows is a long, narrow, grey-green, arching leaf (length about 15 times its width) with a broad clasping base folded around the stem. The calyx is barely visible. These are lower priority than the asters and Cone.

---

## 2. Aster Filler

### 2.1 Which aster is it

Evidence, all against the photo [P]:

| Photo trait [P] | _S. novi-belgii_ (New York aster) [S1][S2][S3] | China aster (_Callistephus chinensis_) | Verdict |
|---|---|---|---|
| Head about 2.5–3 cm, many small heads per branched stalk | "Heads in open to dense, branching clusters", flowers "up to 2 inches across" [S2][S3] | one large head (often 5+ cm) per stem [A] | novi-belgii type |
| About 20–25 narrow rays, lilac to violet, flat | "Ray florets 15–35; corollas usually blue-violet or purple, rarely pink or white" [S1] | many broad, often incurved rays [A] | novi-belgii type |
| Yellow disc ageing orange-brown | "Disc florets 28–68; corollas yellow becoming reddish brown to purple, 4–7.5 mm" [S1] | disc often hidden by ray density [A] | novi-belgii type |
| Green, leafy, spreading bracts under the head; burr-like buds | "Phyllaries in 3–4 series, oblong-oblanceolate or -spatulate (outer)"; involucre "campanulate, 6–9 mm" [S1] | big leafy outer bracts, clearly different [A] | novi-belgii type |
| Narrow leaves, base wrapping the stem | "Sessile and clasping to the stem", "lanceolate to oblanceolate", upper leaves 13–62 × 3–15 mm [S1][S3] | broad toothed leaves [A] | novi-belgii type |

Hybrids and relatives (_S. dumosum_, _S. lateriflorum_, hybrids with _S. lanceolatum_ named in [S2]) overlap in these traits; florists' "aster" stems are usually named cultivars of this group, so the species name is a best fit, not a proven one.

### 2.2 Per-part targets

Lengths below: FNA values [S1] where given, otherwise [P] with the 70 mm Bloom assumption.

| Part | Target | Source |
|---|---|---|
| Head width (open) | 25–30 mm; big heads about 0.35–0.45 × Bloom width, small side heads about 0.25 × | [P], plus "up to 2 in." [S3] |
| Ray florets per open head | 20–25 (allowed range 15–35); each head gets its own count | [S1], [P] |
| Ray length / width | about 9–12 mm long × 1.5–2.5 mm wide (length:width about 5:1); each ray scaled 0.8–1.15 and one or two short ones | [P]; FNA lamina size not obtained from primary text (U2) |
| Ray form | flat strip, parallel fine grooves (veins), tip blunt with two or three tiny teeth; rays overlap slightly at the base and spread like a shallow dish; individual rays twist about 10–30 degrees along their length and tip back or forward a little | [P], general Asteraceae anatomy [A] |
| Ray colour | pale lilac-pink base to saturated magenta-lilac mid to lighter edge. Measured photo averages (white-balance dependent, so a guide only): mid ray about `#BA5FB1`, deep ray about `#A3529D`, pale ray about `#B16196`, deepest small-head ray about `#AC348F` | [P] |
| Disc | domed, 8–10 mm wide (0.3 × head width); 28–68 tiny tubular florets in the spiral pattern sunflower centres show, each about 1 mm; open florets form an outer ring with yellow pollen, unopened ones in the middle are greener; yellow about `#D69B44`–`#A58A03` depending on exposure, turning brown-orange on old heads | [S1], [P], phyllotaxis [A] |
| Bracts (phyllaries) | 3–4 overlapping rows, green, the cup 6–9 mm across; outer bracts spreading with tips curving outward, giving the "burr" look on buds; margins slightly paler and papery | [S1], [P] |
| Bud stages | on one stalk show: tight green burr 5–8 mm; burr with violet tips emerging; half-open head with rays upright and bunched; open; one ageing head with ragged, curled, paler rays and a brown-orange disc | [P] |
| Stem and branches | main stalk about 3 mm wide, side branches 1–1.5 mm, green with a slightly paler, faintly hairy surface; forks at wide angles; pedicels 10–30 mm each ending in a bud or head. Reddish stems occur but the photo's are green | [P]; "Reddish stem with fine hairs" for some cultivars [S3]; stems "uniformly and densely hirsute" in var. _villicaule_, "glabrous or slightly hirsute in lines" otherwise [S4] |
| Leaves | narrow lance shapes, flat, thin, slightly arching; about 20–40 mm × 3–6 mm on the flowering branches, shrinking to small bract-like leaves near the heads; stem-clasping base; grey-green, upper face slightly rough ("hispidulous above, soft-pubescent below" [S3]) | [S1][S3][P] |
| Colours, stem and leaf | grey-green; photo averages about `#525732`–`#566441` (stem), `#5E634E` (leaf), `#575D38` (bud bracts) | [P] |
| Count per Bouquet | the front Cone shows two clusters: a tall branched stalk on the right with about 6 heads and buds, and a left spray with about 5 | [P] |

### 2.3 Materials, at close range

- **Rays:** thin, soft, slightly translucent: use a thin-walled, two-sided material with transmission (light passing through) tinted by the ray colour, low roughness variation, no clear coat. A faint velvet-like sheen (the soft rim glow of fine surface hairs) is correct; plastic gloss is not. Real petal pigment makes backlit rays glow a more saturated colour than front-lit ones.
- **Disc:** matte, bumpy, gritty: rough 0.7–0.9, a bump or real geometry for the floret tubes, and pollen as small bright specks. Do not paint speckles as colour only.
- **Bracts, stems, leaves:** like the carnation's green parts (matte, slightly waxy, almost no transmission except thin leaf edges). Stems should show a fine lengthwise lighter streak and, on some cultivars, short hairs (they catch light as a faint bright rim in backlight; model as a bump/sheen, not as individual hairs, at Still scale).

### 2.4 Real versus CG, up close

- Real heads are **never symmetric**: unequal ray lengths, a few rays missing or bent, the disc off-centre, the head tilted relative to the stalk. A perfect star with equal rays is the number-one tell; the current `rayVar()` gives 0.78–1.15 variation but only on one sheet.
- Rays **overlap and cast soft shadows on each other and on the disc**; path tracing gives this only when the rays are separate meshes.
- The disc has **visible individual florets** at crop scale (1–2 mm each) with a spiral arrangement and a ring of pollen; a smooth dome is instantly "toy".
- **Bracts** hide the head's underside; a head with no green cup looks like a sticker.
- **Stems are not clean tubes**: they fork, thicken at the fork, have small leaves at each branch, and may carry a short bend where the stalk was cut or lies on the Cone's rim.
- **Age variety on one stalk** (buds, open, tired) is what real bunches look like; matching ages looks like a catalogue image.

### 2.5 Biggest gaps in `aster.ts`

1. **One sheet per head.** `headSurface` is a single closed surface whose radius is a polar function: 13 "rays" (`RAYS = 13`) are lobes of one disc, with no gaps, no overlap, no twist, no ray veins. Needs 20–25 separate strips.
2. **The disc is a painted dome** with a sine "speckle" in colour; no florets, no pollen, no ring.
3. **No bracts.** The bud is the same sheet scaled 0.62 and coloured green-to-pale; the open head has none. Targets in 2.2 need 3–4 rows of 15–25 spatula-shaped scales.
4. **Stems are bare curves** (`stemSurface`): constant `rad = 0.03*(1-0.3*s)+0.004`, no forks, no side-stalks, no leaves. `oddRedAsters` hard-codes 8–11 independent stem+head pairs; the photo has branched stalks with many buds.
5. **Baked shading.** `light(s)` returns 0.72–1.0 and 0.55–0.85 multipliers that darken parts by hand. Under path tracing these double-count the shadow real light will give; remove them for the Still.
6. **Head size:** `radius` 0.1–0.3 world units against a Cone mouth radius of 1.3 (`bloom.ts:132`); on the Bloom scale the photo suggests the larger heads are somewhat bigger than the code's (ratio about 0.35–0.45 × Bloom width versus roughly 0.15–0.3 in the code, if the Bloom is about 2 units across: unverified, check in `bloom.ts`).
7. **Colour**: `ASTER_DEEP #84379E` / `ASTER_PALE #BE6FD2` are bluer and more electric than the photo's rays (about `#A3529D`–`#BA5FB1`, pinker); the photo also shows a pale base-to-rim lilac.

---

## 3. Carnation stems, leaves and calyx in a cut bouquet

The measured botany (calyx 5 fused sepals with 5 teeth and about 4 epicalyx scales; swollen nodes; glaucous grey-green; leaves linear, opposite, joined at the node; standard leaves 13–17 cm × 0.85–1.3 cm; stem colours RHS 189A/B `#5B6A58`/`#81958A`; leaf L:W about 11–19:1) is in `docs/research/botany-lily-carnation.md` §2.3 and §2.7 [S5]; read that, not this. Added here:

- **What the photo shows [P]:** one long arching leaf over the coral Bloom's top-right, grey-green, narrow, about 15:1, with a pale midrib and a broad clasping base visible where it folds round the stem low on the right; a second, short leaf curling near the white Bloom. Calyces and epicalyx are hidden by petals and the Cone; one tan-green calyx edge shows under the white Bloom. The stems are hidden inside the Cone. So in this Still, leaves matter and the calyx rarely does.
- **Calyx splitting:** cut carnations often have a split calyx (the petals burst it); extension sources say splitting rises with colder growing conditions and petal count [S6]. A split or ragged calyx on a full Bloom is a realism cue worth one variant.
- **Material:** the "glaucous" look is a wax bloom: a matte, whitish-blue-grey haze over green that scatters light, so highlights are broad and soft, not sharp. Model as a high-roughness (0.55–0.7) green with a slight lightening at grazing angles, not as a darker colour mixed with grey.

### Real versus CG, carnation green parts

- Leaves are **opposite pairs at 90 degrees to the next pair**, clasping the node. Single leaves placed alone read as stuck on.
- Leaves **arch and twist**, are keeled along the midrib, and are not flat or straight. The photo's leaf is gently S-curved.
- Wax bloom and a pale midrib make the leaf paler at the spine and at the base, darker at the tip [P].

### Biggest gaps in `calyx.ts`

- `leafSurface` is a single leaf per call; no code makes opposite decussate pairs or a sheath at a node. (Arrangement may do so; check `bloom.ts` before building.)
- Colour is two palette values mixed with `GLAUCOUS`; no wax-bloom roughness behaviour; `clearcoat 0.1–0.22` on stem, calyx and leaf adds a plastic sheen the real wax haze does not have. Set clearcoat to 0.
- `thin: 0.3` on leaves gives them petal-style glow; real thin leaf blades transmit only at their edges and in strong backlight (leaves in the photo are opaque dark green). Reduce.
- No split calyx variant; no cut-stem end (only matters if a stem end is visible).

---

## 4. The white paper Cone

### 4.1 What the photo shows [P]

- **Outside:** a pale, smooth, matte, neutral-to-warm white. Measured averages: lit area `#D7CEBE`, shaded near the point `#CFC9C3`, upper left `#C7BCAC`. The colour cast shifts with light and bounce (the camera's white balance makes parts look blue-grey), so treat the paper as an albedo of about 0.75–0.85 white and let the light and bounce make it grey. Existing `PAPER_WHITE #E9E4D8` is a reasonable albedo.
- **Inside:** black or near-black, flat, with soft sheen at grazing angles; no print pattern. The inside colour is darker than the existing `PAPER_INSIDE #2A231B`; call it about 3–6% reflectance (a 2-sided, black-printed sheet).
- **Structure:** a single wrapped sheet. The sheet's free edge crosses the front of the foreground Cone as a smooth curve from the mouth rim on the right, sweeping down and left to the rim; along it a hairline black gap shows the inside, and the outer layer rests slightly proud of the inner layer (a visible step plus a soft shadow line). This is the "seam" the ticket asks about.
- **Rim:** a thin crisp edge about the width of a pencil line, lighter on top where it catches light, the black inner face showing as a dark line below it. The rim is a smooth, slightly lopsided curve with a gentle dip and a mild wave, not a circle; the mouth is wider than the code's: roughly 1.8 × Bloom width across on its long axis in the photo versus 1.3 in the code (U3).
- **No visible fibres, no creases, no printing.** The sheet is clean and unfolded except the curl; the lit area shows only a faint smooth light gradient. Hands hold it, so there are small pressure waves near the grip (lower right).
- **Translucency:** none visible in the photo; the paper hides the dark interior and the hand behind it completely.

### 4.2 Paper targets, with sources

| Property | Target | Source |
|---|---|---|
| Thickness | about 0.10 mm (an 80 g/m² uncoated woodfree sheet is 100 µm; bulk 1.25 cm³/g) up to about 0.15 mm for a heavier florist sheet (a guess for 100–120 g/m²) | mill data sheets [S7]; florist weight is [A] |
| Edge visible at Still scale | 0.1 mm is below one pixel at 1290×1720 unless close; show it as a thin bright line of rim light on the paper edge, not as thick geometry | [A] |
| Fibres | pulp fibres are about 1–3 mm long and 17–27 µm wide (hardwood kraft about 0.76 mm × 17.7 µm, softwood kraft about 2.35 mm × 26.0 µm) [S8]; they only show as a faint cloudy mottle at close macro range, not as individual threads in a half-frame view | [S8] |
| Surface | matte, roughness about 0.8–0.9, a very faint satin sheen (sheen about 0.05 to 0.1); no clearcoat | existing code is right on this; [P] |
| Translucency | thin paper lets some light through (the "opacity" figure is how much stays hidden: contrast ratio over black vs white backing, 100% = fully opaque [S9]); 80 g/m² sheets are about 90% opaque or more [A: typical, not sourced here]. A Cone is lit from the front, so only add a weak backlit glow at the rim and near edges; do not make it glow | [S9], [A] |
| Black inner face | roughness 0.6–0.8, albedo about 0.03–0.06 | [P], [A] |
| Cone geometry | a developable surface (a sheet that bends but does not stretch), apex angle about 40–50 degrees from the photo; mouth rim a smooth non-circular curve | [P], [A] |

### 4.3 Real versus CG, up close

- **A cone from a rolled flat sheet has an overlap.** CG cones are usually a single closed shell with a painted line; real ones show two layers, a stepped edge and a shadow crease. This is the single strongest cue.
- **Light gradient, not baked grey.** The paper's smooth shading comes from real lighting on curved paper: bright where the surface faces the light, soft grey toward the point, warm bounce from the cushion. A Cone shaded by hand-multiplied numbers reads as a "smooth grey shell".
- **Thickness at the rim**: even a 0.1 mm edge catches a thin light line; a zero-thickness shell loses it.
- **Imperfection:** a slight lopsided rim, mild waves near where the hand grips, faint longitudinal curls. A mathematically perfect cone is a tell.
- **A hair of fibre-scale roughness** (a very subtle bump at roughly 0.5–1 mm scale) can stop the paper looking like plastic in macro crops; do not add visible fibres.

### 4.4 Biggest gaps in `cone.ts`

1. **Single shell, no overlap.** `coneSurface` returns one surface; the "darker overlap seam" is a colour mix (`seam = smooth(...)*0.3`) at a fixed angle, not a second layer with a free edge, a step and a shadow gap.
2. **Hand-baked shading.** `light()` returns 0.3–0.95 and the colour mixes `PAPER_DARK` up to 55%: the grey. Remove both; let the Still's lights shade the paper.
3. **No thickness**, so no rim highlight; the "paper corners" lift at the rim (`corner = ... 0.26 * c.radius`) is a guess at the cut sheet's corners; the photo's rim is smooth.
4. **Circular mouth**: `radius` constant with small sine wobble; `fuzz: 0` and no outline variation beyond 2% and 0.6%.
5. **Inside colour and shape**: `back` mixes `inside` and `outside` by 0.25 toward the point, so the inside brightens; the photo's inside is uniformly black. The inside should be a separate dark material.
6. **Mouth size**: 1.3 radius against the Bloom looks smaller than the photo's about 1.8 × Bloom across (U3).

---

## 5. Open uncertainties

- **U1: species.** I could not read the FNA treatment directly (the site blocked automated requests, 403); ray, disc, phyllary and leaf numbers come from search-result extracts of FNA and of a vPlants page that reproduces FNA, which should be checked against the full treatment. The identity "novi-belgii type" rests on photo traits and the sources' ranges; a cut-flower cultivar could belong to _S. dumosum_, _S. ericoides_ or a hybrid, which changes only the ray count and head size, not the build.
- **U2: ray size.** A search extract gave a lamina of "(6–)10–19 × 0.9–2.1 mm" next to the novi-belgii text but could not be confirmed as that species' value; the photo-derived 9–12 × 1.5–2.5 mm is what the targets use.
- **U3: scale.** All photo-derived lengths (head size, stem widths, Cone mouth) assume a 70 mm Bloom and a straight-on view; the foreground Cone's perspective and the Bloom's size are not measured. Bloom and Cone world sizes in `bloom.ts` need reading before building.
- **U4: paper weight and opacity.** The Cone's grammage is a guess (80–120 g/m²). The 90% opacity figure is a typical value I did not source; the photo shows no see-through, so its effect is small.
- **U5: Cone colours.** The photo's white balance makes paper colours drift from warm to blue-grey; I give an albedo range, not one hex. The inside's exact reflectance is unmeasured.
- **U6: carnation leaf pairs** in this photo (opposite pairs are not visible, only single leaves); the prior doc's botany says pairs.

## 6. Sources

- **[S1]** Brouillet L., Semple J.C., Allen G.A., Chambers K.L., Sundberg S.D. (2006) _Symphyotrichum novi-belgii_, in Flora of North America vol. 20. https://floranorthamerica.org/Symphyotrichum_novi-belgii (direct fetch blocked; numbers read from search extracts quoting it: ray florets 15–35; disc florets 28–68, 4–7.5 mm, yellow to reddish brown or purple; phyllaries in 3–4 series; involucre campanulate 6–9 mm; leaves, distal sessile, lance-ovate to linear-lanceolate, 13–62 × 3–15 mm; cypselae 2–4 mm).
- **[S2]** vPlants (Chicago region plant database, reproduces the FNA treatment): _Symphyotrichum novi-belgii_. https://vplants.org/portal/taxa/index.php?taxon=56921&clid=6288
- **[S3]** NC State Extension Plant Toolbox, _Symphyotrichum novi-belgii_. https://plants.ces.ncsu.edu/plants/symphyotrichum-novi-belgii/ (flowers up to 2 in.; leaves sessile, clasping, hispidulous above; reddish stem with fine hairs; purple to pink rays; yellow-orange disc).
- **[S4]** University of Waterloo Astereae Lab, _Symphyotrichum novi-belgii_. https://uwaterloo.ca/astereae-lab/research/asters/symphyotrichum/symphyotrichum-novi-belgii (stem hair and leaf-base variation by variety).
- **[S5]** This repo: `docs/research/botany-lily-carnation.md` on `origin/research/botany-lily-carnation` (carnation calyx, stem, leaf botany, with its own sources).
- **[S6]** NC State hortscans, "Calyx Splitting of Carnations". https://hortscans.ces.ncsu.edu/library/all/doc_id/1748/ (via search extract).
- **[S7]** Paper mill data sheets, 80 g/m² uncoated woodfree: 100 µm thickness, bulk 1.25 cm³/g (ISO 534), e.g. Kaskad folio paper and Lyreco woodfree data sheet, found via search; typical range 100–107 µm.
- **[S8]** ABB, "Characteristics of wood and papermaking fibers" and fibre-measurement article. https://www.abb.com/global/en/industries/pulp-paper/resources/articles/characteristics-of-wood-and-papermaking-fibers (softwood chemical pulp fibres 1.8–2.7 mm, hardwood 0.58–1.1 mm; kraft hardwood 0.76 mm × 17.7 µm, softwood 2.35 mm × 26.0 µm), via search extract.
- **[S9]** TAPPI T 425 (opacity, contrast-ratio method) and HunterLab's explainer. https://www.hunterlab.com/en/blog/contrast-ratio-opacity/ (opacity = reflectance over black ÷ reflectance over a white or thick-paper backing).
- **[S10]** Royal Horticultural Society, _Aster novi-belgii_ / _Symphyotrichum novi-belgii_ (cut-flower use; 30–180 cm cultivar heights). https://www.rhs.org.uk/plants/340057/wd/details
- **Photo:** `reference/local/carnations/odd-red.jpg` (never committed). Colours and sizes marked [P] were measured by averaging small patches and counting pixels against the coral Bloom.
