# How light passes through a carnation petal, and how to model a thin petal in a path tracer

Research ticket #25 (child of map #22, "a realistic, beautiful Still of the Odd-red bouquet").
Date of research: 2026-12-12. Branch `research/petal-optics` (never merged).

This note answers one question: **what optical numbers should the renderer for the Still take for
coral, cream-white and yellow carnation petals, aster ray florets, leaves and stems, and how does each
candidate renderer express them?** It builds on, and does not repeat, the two earlier notes
(`docs/research/realistic-soft-carnation-and-multi-bloom.md`, `docs/research/ultra-realistic-petal-material-round2.md`),
which were about the real-time Preview in three.js.

Every number carries a tag:

- **[M]** measured in a cited paper (on some plant, named in the row).
- **[S]** stated by renderer documentation or read from renderer source code.
- **[E]** an estimate: derived by me from [M]/[S] values, or from the reference photo, or a plain
  guess. These are starting values to tune, not facts.

## 1. The short answer, in plain words

A carnation petal is a very thin, soft sheet (roughly a tenth of a millimetre to a bit more) made of
cells with air pockets in between. Light hitting it does three things:

1. A **small** part (about 3 to 5 percent) bounces straight off the waxy skin like off a plastic
   surface. That is the only "shiny" part, and the petal's velvety cells scatter even this.
2. Most of the rest goes **in**, bounces around among the cells and air pockets, loses the
   colours the petal's pigment absorbs, and then **leaves again, either back out the front or out the
   back**. The back-out part is what makes a backlit petal glow.
3. Very little is truly absorbed outside the pigment's own colour band.

Measured thin petals (poppy, the closest hard numbers found) send about 35 percent of the unabsorbed
light back and pass about 65 percent through. Because the light is scattered in all directions, a petal
behaves like a **soft diffuse sheet that is a little see-through**, not like glass and not like wax.

For a path tracer (a renderer that traces many random light paths per pixel to simulate real lighting) the
best-fitting model is therefore:

> **A two-sided diffuse sheet: diffuse reflection plus diffuse transmission (light passing through and
> coming out in all directions), a faint glossy skin with ordinary plant-surface gloss (refractive index
> 1.40 to 1.45), and a weak velvet ("sheen") lobe.** No volume or subsurface scattering is needed for a
> single petal. Per colour channel, reflection R and transmission T are given by a simple slab model
> (Section 3) and satisfy R + T <= 1.

Inside a dense Bloom the glow also comes from light passing through one petal and landing on the next. A
path tracer gets this for free once petals can transmit light, which is the main reason a Still can look
more photographic than the Preview.

**Which renderer can say that?** Blender Cycles can say it exactly (a Diffuse BSDF plus a Translucent
BSDF; both terms defined in Section 2). three-gpu-pathtracer can only approximate it, with its "thin wall
transmission" lobe, which is a blurred see-through lobe rather than true diffuse transmission, and it
does **not** read the repo's current `MeshSSSNodeMaterial` or its per-vertex `aux` attribute. Details in
Section 5.

## 2. Terms used in this note

- **Reflectance (R)**: the fraction of light that comes back out of the front. **Transmittance (T)**: the
  fraction that comes out of the back. **Absorptance (A)**: the fraction that is turned to heat. They
  sum to one: A = 1 - R - T. Each is different for red, green and blue light, which is what colour is.
- **Albedo**: the reflectance of a surface for diffuse light, one number per colour channel between 0
  and 1. A white sheet of paper is about 0.8; fresh coal is about 0.05.
- **Linear RGB**: colour numbers proportional to light energy. The sRGB numbers in image files are
  curved (gamma-encoded); renderers do their maths in linear. All colour values below are linear unless
  marked sRGB.
- **Diffuse (Lambertian)**: light leaving a surface equally in every direction, so it looks equally bright
  from any angle. **Specular**: mirror-like reflection concentrated in one direction. **Roughness**:
  how blurred the specular reflection is (0 = mirror, 1 = fully blurred).
- **Refractive index (IOR)**: how strongly a material bends light and reflects off its surface. Reflection
  at straight-on view is ((n-1)/(n+1))^2, so n = 1.45 gives 3.4 percent.
- **BSDF** (bidirectional scattering distribution function): the rule a renderer uses for a material,
  "given light arriving from here, how much leaves toward there". A **Diffuse BSDF** reflects diffusely; a
  **Translucent BSDF** is the same thing for the far side, i.e. Lambertian diffuse transmission.
- **Sheen**: a soft bright rim at grazing angles, standing in for tiny fibres or velvety cells.
  **Clearcoat**: a thin glossy layer on top of a base material.
- **Integrating sphere**: a hollow, white-coated ball that gathers light scattered in all directions, used
  to measure R and T of leaves and petals.
- **Kubelka-Munk (K-M) theory**: a two-flux model of a slab that absorbs (coefficient K) and scatters
  (coefficient S). For thickness d, S* = S*d is the "amount of scattering" the slab provides. For a
  non-absorbing slab, R = S*/(1+S*) and T = 1/(1+S*). With absorption, the slab values are
  R = sinh(bS*)/(a sinh(bS*) + b cosh(bS*)) and T = b/(a sinh(bS*) + b cosh(bS*)), where a = 1 + K/S and
  b = sqrt(a^2 - 1).
- **Thin-wall mode**: a renderer treating a surface as a zero-thickness sheet: light that goes through
  continues straight on, with no bending and no travel inside.
- **Subsurface scattering (SSS)**: light entering a solid object, wandering inside, and leaving
  elsewhere. A **random walk** SSS simulates each wander step by step inside a closed volume; **Christensen-Burley**
  SSS is a cheaper approximation.
- **Anthocyanin, chalcone, carotenoid**: the pigment families behind red/pink/purple (anthocyanin), the
  carnation's yellow (chalcone; carnations make no carotenoid yellow by normal breeding) and orange-yellow
  of other flowers (carotenoids). **Papillae**: tiny bumps or cones on the petal's skin cells.
- **CIELAB (L*, a*, b*)**: a colour measurement where L* is lightness (0 black, 100 white), a* runs green
  (negative) to red (positive), b* runs blue (negative) to yellow (positive).

## 3. What the measurements say (the evidence)

### 3.1 Petals are thin, strongly scattering slabs with little surface gloss

| Finding | Value | Source |
|---|---|---|
| Typical flower reflectance | 20 to 50 percent of incident light | [M] van der Kooi, Dyer, Kevan & Lunau 2019, *Ann Bot* 123:263, doi 10.1093/aob/mcy119 |
| Surface (specular) reflectance, near-perpendicular light | below 5 percent | same |
| Surface reflectance of a petal facing air | about 0.03, "quite compatible for plant material with refractive index of 1.40 to 1.45" | [M] Stavenga & van der Kooi 2016, *Planta* (*Nolana*), PMC4698304, doi 10.1007/s00425-015-2395-0, citing Gausman et al. 1974 |
| Brewster angle (angle where reflection of one polarisation vanishes) | about 55 degrees, "like a water surface" | [M] van der Kooi et al. 2019, *J Comp Physiol A* (poppies), PMC6579775, doi 10.1007/s00359-018-01313-1 |
| Poppy thickness, mean | *Papaver rhoeas* 108 um, *P. dubium* 101 um, *Meconopsis cambrica* 142 to 157 um, *Argemone polyanthemos* 266 um | [M] same poppy paper, Table 1 |
| Unabsorbed (above 900 nm) plateau in a poppy petal | T about 0.65, R about 0.35 | [M] same |
| What scatters inside | scatterers sit just below the epidermis, so scattering does **not** grow with thickness; interior air cavities are the strongest scatterers (soaking a petal in water removes them and the reflection falls) | [M] same, and Stavenga & van der Kooi 2016 |
| Layer model used to fit petals | upper surface, pigmented layer, unpigmented scattering layer, lower surface (each effective layer about 40 um in *Nolana*) | [M] Stavenga & van der Kooi 2016 |
| R and T are similar across species | 39 species, 23 families; "remarkably similar" fractions reflected and transmitted | [M] van der Kooi, Elzenga, Staal & Stavenga 2016, "How to colour a flower", *Proc R Soc B* 283:20160429, doi 10.1098/rspb.2016.0429 (abstract only read) |
| Pigment placement | pigment in the outer epidermal layers matters most (light crosses it twice, in and out); intermediate pigment amounts look most vivid, very high amounts look dull | [M] van der Kooi et al. 2019 *Ann Bot* |

K-M applied to the poppy plateau (R = 0.35) gives S* = R/(1-R) = 0.54. I use this as the lower end of
the scattering amount for a single carnation petal, and S* = 1.5 (R = 0.60, T = 0.40) as the upper end [E].

### 3.2 Velvet look and the carnation's own skin

- Conical cells reduce surface gloss and give a velvety look; backscatter from the interior has a cosine
  (Lambertian) angular dependence, so the flower acts like a near-perfect diffuse reflector [M]
  Stavenga, Staal & van der Kooi 2020, *Faraday Discuss* 223, doi 10.1039/d0fd00055h (abstract read).
- Conical-papillate cells focus light 3.5 to 4.7 times inside their pigmented interiors, against 2.1 to 2.7
  times for domed cells, which changes the colour depth [M] Gorton & Vogelmann 1996, *Plant Physiol*
  112:879, doi 10.1104/pp.112.3.879 (abstract read; *Antirrhinum*).
- Conical cells have no significant warming effect and mainly affect colour, wetting, scent and pollinator
  grip [M] Whitney et al. 2011, *Ann Bot*, doi 10.1093/aob/mcr065.
- In carnations specifically, velvety cultivars have oblong, papilla-like adaxial (upper-side) cells plus
  high delphinidin-anthocyanin; non-velvety cultivars, and 'Velvet Rouge', have dome-shaped cells
  [M] Morimoto et al. 2021, *Horticulture Journal* 90(4):428, 110 cultivars, jstage 90_UTD-271.
- Consequence for the Still: papillae are about 20 to 50 um (round 2's scale argument), far below one
  pixel, so do **not** model them as geometry. Model their effect: low specular strength, high roughness,
  a weak sheen lobe, and a Lambertian-like diffuse term [E].

### 3.3 Carnation colour (what the pigment does)

Measured with a colorimeter on 110 cut-carnation cultivars [M] Morimoto et al. 2021:

| Group | L* | a* | b* | Pigment |
|---|---|---|---|---|
| White | about 90 | about 0 | about 0 | colourless or pale-yellow flavonoids ('Mantua': very low) |
| Yellow | about 90 | -14.8 to -6.6 | 22.8 to 49.7 | chalcone Ch2'G |
| Red | 36.6 to 48.7 | 48.2 to 64.0 | 23.5 to 38.4 | pelargonidin/cyanidin-type anthocyanins |
| Deep pink | 46.2 to 74.9 | 31.9 to 66.9 | -5.6 to 19.4 | anthocyanins |
| Dark red | not extracted | 23.8 to 60.0 | 4.0 to 20.6 | anthocyanins |
| Purple | not extracted | 56.7 to 69.5 | -21.5 to -10.2 | anthocyanins |
| Pale green | 80.6 to 86.1 | -17.2 to -10.5 | 27.9 to 50.3 | chlorophyll a/b |

Orange carnations come from pelargonidin-anthocyanin plus chalcone Ch2'G, spanning between yellow and red;
its L*a*b* range was in an image table I could not read. The Odd-red bouquet's coral bloom sits between "red"
and that orange range, so Morimoto's Red group is only a lower bound on its lightness.

My conversion of these ranges to linear RGB (D65 white, no gamut mapping) [E]: white at L* = 90 is 0.763
in every channel; yellow midpoint (L* 90, a* -10, b* 36) is about (0.81, 0.79, 0.34); red midpoint
(L* 42, a* 56, b* 31) is about (0.49, 0.03, 0.03).

## 4. Parameter sets

How to read the tables: **R** and **T** are per-channel (red, green, blue) reflectance and transmittance
of a **single petal** lit from one side, in linear RGB. They come from the K-M slab formulas in Section 2,
with the pigment colour as the thick-stack albedo and S* as the scattering amount. I computed them with a
throw-away script; they are [E] because the albedo and S* are estimates. Use **S* = 1.0** as the default
and the range 0.5 to 1.5 as the tuning knob (thinner, more see-through petals at the low end). The K-M model
assumes pigment spread evenly through the slab; real pigment sits in the skin cells, so real petals lose a
little less light on the way out. That only deepens colour slightly.

For comparison, the Odd-red reference photo (a phone JPEG, uncalibrated, 24 by 24 pixel averages) reads, as
sRGB, in the lit coral petals around (251,63,44), (248,78,42), at the paler rim and tips around (236,99,76),
(237,86,68); the cream bloom around (218,189,149); the yellow bloom around (246,229,77) lit and (209,185,22)
in shade; aster petals around (182,108,147) and (172,98,166); the paper Cone around (213,205,191). A phone
boosts saturation, so these are upper bounds for albedo, which I scaled down by about 20 percent for the
albedo estimates below [E].

### 4.1 Carnation petals

| Material | Thick-stack albedo (linear RGB) [E unless noted] | Slab R / T at S* = 1.0 (R,G,B) [E] | Slab R / T at S* = 1.5 [E] | Basis |
|---|---|---|---|---|
| Coral (Odd-red bloom), body | (0.75, 0.10, 0.06) | R (0.48, 0.10, 0.06), T (0.48, 0.01, 0.00) | R (0.57, 0.10, 0.06), T (0.37, 0.00, 0.00) | Photo lit samples scaled down; red/orange pelargonidin + chalcone [M] Morimoto 2021 |
| Coral, paler rim and tips (less pigment) | (0.75, 0.18, 0.12) | R (0.48, 0.18, 0.12), T (0.48, 0.07, 0.02) | R (0.57, 0.18, 0.12), T (0.37, 0.02, 0.00) | Photo samples at rim (236,99,76); pigment is thinner at edges [E] |
| Cream-white | (0.85, 0.72, 0.50) | R (0.49, 0.48, 0.41), T (0.49, 0.47, 0.38) | R (0.59, 0.56, 0.46), T (0.39, 0.36, 0.25) | Photo sample (218,189,149); Morimoto white is L* about 90, neutral, pale-yellow flavonoids [M] |
| Pure white | (0.76 to 0.80, same, same) | R 0.49, T 0.48 (all channels, albedo 0.78) | R 0.58, T 0.38 | Morimoto white L* about 90 = linear 0.763 [M], slab split [E] |
| Yellow (Ch2'G chalcone) | (0.90, 0.78, 0.15) | R (0.50, 0.49, 0.15), T (0.50, 0.48, 0.04) | R (0.60, 0.58, 0.15), T (0.40, 0.38, 0.01) | Photo sample (246,229,77); Morimoto yellow blue channel is higher (0.22 to 0.34 linear) so raise B if the bloom is paler [M]/[E] |

Notes:

- Chalcone absorbs blue light only, leaving transmitted light yellow, so a backlit yellow petal does not turn
  green or orange. Anthocyanins (pink, coral) absorb blue and green, so transmitted light is red and the
  inside of a backlit coral Bloom glows red-orange [E].
- A single measured thin-petal split (poppy) is R 0.35 / T 0.65 where nothing is absorbed. Putting
  S* = 1.0 as the default gives 0.50 / 0.50 for white, between that poppy value and the denser S* = 1.5
  end [E]. **No measured R, T or thickness for a carnation petal was found in this pass.**
- Petal thickness: use 100 to 200 um for any geometry-based model [E] (poppies 100 to 266 um [M]; carnation not
  found). Measuring one real carnation petal with a micrometer would settle this cheaply.

### 4.2 Aster ray florets (the Filler)

| Material | Albedo (linear RGB) [E] | R / T at S* = 0.75 [E] | Basis |
|---|---|---|---|
| Purple ray floret | (0.45, 0.14, 0.33) | R (0.35, 0.14, 0.29), T (0.43, 0.07, 0.33) | Photo samples (182,108,147) and (172,98,166) scaled; anthocyanin purple |
| Yellow-orange disc | use the yellow carnation set | same | Visible in the photo; not measured |

No measured reflectance or transmittance spectra for aster ray florets were found (only an old UV-reflectance
survey of Astereae). Rays are narrow and thin, so lean towards the thin end (S* 0.5 to 1.0). The values above
are my K-M run at S* = 0.75 for that colour [E].

### 4.3 Green leaves and stems

| Material | Value | Basis |
|---|---|---|
| Leaf thickness | 0.18 to 0.31 mm; mean 0.24 mm | [M] "Light scattering in stacked mesophyll cells...", *Sci Rep* 2023 (PMC10033640, doi 10.1038/s41598-023-31718-1); 0.178 mm *Hedera*, 0.311 mm *Pittosporum* |
| Visible absorptance | about 0.79 to 0.88 (so visible R + T is only 0.12 to 0.21) | [M] same |
| Green reflectance peak | at about 550 nm; chlorophyll absorbs least there (Jacquemoud & Ustin, leaf optical properties review) | [M] same and Jacquemoud & Ustin |
| Leaf diffuse reflectance (linear RGB) | (0.06, 0.13, 0.04) | [E] consistent with the absorptance above; the photo's shaded leaf reads (71,71,51) sRGB |
| Leaf diffuse transmittance (linear RGB) | (0.04, 0.08, 0.015) | [E] a thin leaf passes roughly half as much as it reflects at the green peak |
| Leaf surface | roughness about 0.4, specular IOR 1.45, no sheen | [E] cuticle is waxier than a petal |
| Stems and calyx | opaque (millimetres thick); diffuse (0.08, 0.16, 0.05), roughness 0.5, transmission 0 | [E]; no stem optical data found |

The calyx (the green cup at the bloom's base) and bud sepals are best treated like leaves but opaque.

### 4.4 Surface terms shared by every petal [E]

| Term | Value | Why |
|---|---|---|
| IOR | 1.45 (Cycles: IOR 1.45; three: `ior` 1.45) | measured plant-surface range 1.40 to 1.45 gives about 3 percent reflection [M] Stavenga & van der Kooi 2016 |
| Specular strength | physical default (Cycles IOR Level 0.5; three `specularIntensity` 1.0) | the measured 3 percent is just ordinary Fresnel reflection at n = 1.45. The Preview's `specularIntensity` 0.35 is a hand-tuned constant, not a measured value; with a measured IOR it would not be needed |
| Roughness | 0.55 to 0.7 | velvet cells scatter the highlight widely [M] Stavenga 2020; value [E] |
| Sheen weight and roughness | 0.25 to 0.5 and 0.45 to 0.65 | carried over from round 2; [E] |
| Sheen tint | the petal's own colour, lightened | [E] |
| Coat | none on petals; 0.1 to 0.2 on moist-looking leaves | [E] |

## 5. Modelling approach per candidate renderer

All three options below take the same R and T numbers; they differ in how faithfully they can express them.
The "cost" column is relative; none was timed here (that is ticket #23).

| Model | What it simulates | Fits a petal? | Cost |
|---|---|---|---|
| **Two-sided diffuse** (diffuse reflection + diffuse transmission) | the petal as an infinitely thin sheet that scatters some light back and some forward | best fit; matches how petals are measured (R and T) | cheap |
| Thin-walled SSS (Blender "Thin Wall" Principled) | a slab with its layers mirrored around the base, "thickness assumed zero" | good; this is what Blender documents for "papers, leaves, and window sheets" | cheap |
| Random-walk SSS | volumetric scattering inside a closed solid | poor fit for an open, one-sided petal mesh: Blender states it "works best for closed meshes. Overlapping faces and holes can cause problems" | slowest; needs petals meshed as closed slabs of real thickness |

### 5.1 Blender Cycles (CPU, headless)

Source: Blender 5.3 manual, docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html,
.../translucent.html, .../sheen.html [S].

- The **Principled BSDF** is based on OpenPBR Surface and has **no** diffuse-transmission weight. Its
  Transmission is glass-style refraction. So the petal recipe is a node mix, not a single Principled node.
- **Translucent BSDF**: "used to add Lambertian diffuse transmission"; its Color is "the probability that
  light is transmitted for each wavelength" [S]. This is exactly T.
- **Recipe (maps straight onto Section 4):** Add Shader of
  (a) **Principled BSDF** with Base Color = R, Roughness 0.6, IOR 1.45, Specular IOR Level 0.5,
  Sheen Weight 0.3, Sheen Roughness 0.5, Sheen Tint petal colour, Subsurface Weight 0,
  and (b) **Translucent BSDF** with Color = T. Because R + T <= 1 for every channel, the sum conserves energy.
  The sum's absorption already matches the pigment, with no extra tint.
- **Thin Wall** is not needed for this recipe, because Translucent already passes light to the back side. It
  is the alternative if a single-node material is preferred (Principled with Thin Wall on and Transmission
  Weight about T/(R+T), Base Color about R+T); it uses glass-style rather than diffuse transmission, so it is
  a worse match to measurements [S]/[E].
- **Sheen**: Principled has Sheen Weight, Roughness and Tint ("very small fibers... soft velvet like reflection
  near edges"); the standalone Sheen BSDF offers Ashikhmin or Microfiber (multiple scattering between fibres)
  distributions [S].
- **Per-vertex values** (pigment depth, edge thinning, S*): Cycles reads Color Attributes and generic
  attributes via Attribute nodes, so R and T can be driven per vertex [S, general Blender feature; not
  retested here].
- **Subsurface** (Random Walk, Christensen-Burley) is optional and only worth testing on the thick,
  closed parts (a bud, a calyx), not on petals [S]/[E].

Blender 5.3 is not installed; the user plans to install it only if research says it is a contender. Whether
it is a contender overall is ticket #23's call; for petals, Section 5.4 ranks it first.

### 5.2 three-gpu-pathtracer v0.0.31 (WebGPU)

Source: github.com/gkjohnson/three-gpu-pathtracer, `src/webgpu/API.md`, `src/webgpu/shadingModels/GLTFShadingModel.js`,
`src/webgpu/nodes/material.wgsl.js`, `src/webgpu/compute/wavefront/SubsurfaceKernel.js`, CHANGELOG v0.0.31 [S].

- **Supported materials:** `MeshStandardMaterial` and `MeshPhysicalMaterial` (plus node-material graphs with limits).
  It supports sheen (Charlie velvet distribution, with a code note that a better LTC sheen is what Cycles and
  OpenPBR use), clearcoat, iridescence, anisotropy, dispersion, emissive (sampled as light), bump maps, and
  `vertexColors` (tints the material colour).
- **Thin wall** is detected exactly as `thickness === 0 && attenuationDistance === Infinity` (lines 793, 1010 of
  `GLTFShadingModel.js`). Then transmission is a **specular lobe passing straight through**, whose roughness is
  widened by `thinWallTransmissionRoughness`, `alpha * sqrt(3.4 (eta-1)(eta-0.5)^2 / eta^3)` from Imageworks 2017
  (the same formula Cycles uses). At IOR 1.5, that is about 0.71 times the surface roughness [S]. This is **not**
  true diffuse transmission: at high roughness it approximates it, but one roughness value drives both the
  gloss and the see-through blur.
- **How the maths splits** (lines 275 to 367 of the same file): diffuse = (1 - transmission) * diffuse reflection
  tinted by `color`; transmitted = transmission * thin-wall lobe, tinted by `color` (in a volume the tint is
  `sqrt(color)`, but thin wall uses `color` directly) [S].
- **Mapping Section 4 to it [E]:** `color` = R + T per channel (about (0.94, 0.10, 0.06) for coral at S* = 1.0),
  `transmission` = the scalar T/(R+T) (about 0.5 at S* = 1.0, 0.4 at S* = 1.5; for the pigmented
  channels the leftover mismatch is under 0.05), `thickness` 0, `attenuationDistance` Infinity, `roughness`
  0.7 to 1.0 so the transmitted lobe is wide, `ior` 1.45, `specularIntensity` 1, `sheen` 0.3, `sheenRoughness`
  0.5, `diffuseRoughness` (EON rough diffuse is supported) a little above 0.
- **Cannot be expressed:** a different R/T per channel beyond the colour tint (only one scalar `transmission`),
  and truly Lambertian transmission. Backlit petals will show a blurred but directional image of the light
  instead of an even glow [E].
- **Not honoured:** the repo's `MeshSSSNodeMaterial` (its custom lighting model is ignored); `thicknessNode`,
  `attenuationDistanceNode`, `attenuationColorNode`, `positionNode`, `vertexNode`, `fragmentNode`, `outputNode`,
  `aoNode`, `lightsNode`, `envNode`; custom vertex attributes and UV channels past `uv1`. So the per-vertex `aux`
  `vec4` from round 2 would have to be re-encoded as vertex colours or `uv`/`uv1` [S].
- **Volume SSS** exists (`scatterStrength`, `multiscatterColor`, `scatterAnisotropy`, up to 256 bounces, Cycles-style
  random walk in `SubsurfaceKernel.js`) but it activates only for non-thin transmissive materials and so needs closed,
  thick meshes, with the same drawback as above [S].
- It is WebGPU-only in this version (v0.0.31, the WebGPU rewrite) [S]; whether the repo's test browser runs it was not tested here.

### 5.3 Other candidates named in #23 (one line each)

- **Mitsuba 3** has `principledthin`: its `diff_trans` parameter is "the fraction that the energy of diffuse
  reflection is given to the transmission (0.0: only diffuse reflection, 2.0: only diffuse transmission)", plus
  `sheen`, `flatness` (fake subsurface) and `spec_trans`; it is based on Burley 2012 and 2015
  (mitsuba.readthedocs.io, BSDF plugins page) [S].
- **pbrt-v4** has `DiffuseTransmissionMaterial` with separate `reflectance` and `transmittance` spectrum textures
  and a `scale` (src/pbrt/materials.h) [S]. That is exactly R and T.

### 5.4 Ranking for the petal question only

1. **Cycles** can express R and T per channel exactly, plus sheen, and has documented thin-sheet modes. It is the
   best fit for this ticket's question.
2. **pbrt-v4 and Mitsuba 3** can also express R and T per channel, but whether they beat Cycles on cost is
   ticket #23's question.
3. **three-gpu-pathtracer** works if the Still is accepted as an approximation: coloured transmission with a
   scalar weight, diffuse-ish via roughness. A Preview-to-Still material port is needed either way, because its
   node-material support ignores the current SSS material.

The renderer choice itself belongs to #23 and #28; this ticket only fixes the material inputs.

## 6. Open uncertainties

1. **No carnation-specific R, T or petal thickness was found.** All petal splits derive from poppy (about 100
   um) and *Nolana* data plus a K-M model. The S* range (0.5 to 1.5) is the main tuning knob; ruffled
   multi-petal stacks add extra scattering that single-slab numbers do not capture. Cheapest closure: a micrometer
   reading and a held-up-to-the-window photo of one real petal.
2. **The orange and coral colour numbers come from one uncalibrated phone photo**, not from measurement. Carnation
   orange L*a*b* was not extracted. The 20 percent albedo scale-down is a guess.
3. **Aster, leaf green-channel split and stem values are estimates.** No aster ray-floret spectrum, no stem optical
   data, and no exact 550 nm leaf R and T were found. Leaf thickness and the 0.79 to 0.88 absorptance are measured.
4. **three-gpu-pathtracer's thin-wall transmission is a blurred specular lobe, not diffuse transmission.** Whether
   it looks right on a backlit petal must be tested; if not, Cycles (or Mitsuba/pbrt) is required for the Still.
5. **Sheen and roughness values are tuned guesses** carried over from round 2, not measurements. The only
   measured fact is that velvet cells suppress gloss and give near-Lambertian backscatter.
6. **Not read in full:** van der Kooi 2016 (abstract only), Gonnet & Hieu 1992 (carnation in-situ
   micro-spectrophotometry, found only as a citation), and the OpenPBR specification itself (Blender's manual says
   Principled follows it).

## 7. Sources

Papers

- van der Kooi, Elzenga, Staal, Stavenga 2016. How to colour a flower: on the optical principles of flower
  coloration. *Proc R Soc B* 283:20160429. doi 10.1098/rspb.2016.0429. PMC4874715.
- van der Kooi, Dyer, Kevan, Lunau 2019. Functional significance of the optical properties of flowers for visual
  signalling. *Ann Bot* 123:263-276. doi 10.1093/aob/mcy119.
- van der Kooi et al. 2019. Vividly coloured poppy flowers due to dense pigmentation and strong scattering in thin
  petals. *J Comp Physiol A*. doi 10.1007/s00359-018-01313-1. PMC6579775.
- Stavenga & van der Kooi 2016. Coloration of the Chilean Bellflower, *Nolana paradoxa*, interpreted with a
  four-flux model. *Planta*. doi 10.1007/s00425-015-2395-0. PMC4698304.
- Stavenga, Staal, van der Kooi 2020. Conical epidermal cells cause velvety colouration and enhanced patterning in
  *Mandevilla* flowers. *Faraday Discuss* 223. doi 10.1039/d0fd00055h.
- Gorton & Vogelmann 1996. *Plant Physiol* 112:879-888. doi 10.1104/pp.112.3.879.
- Whitney et al. 2011. Why do so many petals have conical epidermal cells? *Ann Bot*. doi 10.1093/aob/mcr065.
  PMC3170151.
- Vignolini et al. 2012. Directional scattering from the glossy flower of *Ranunculus*. *J R Soc Interface*.
  doi 10.1098/rsif.2011.0759 (petal structure only, not carnation).
- Morimoto et al. 2021. *Horticulture Journal* 90(4):428-449 (110 carnation cultivars). jstage 90_UTD-271.
- Light scattering in stacked mesophyll cells ... natural leaves. *Sci Rep* 2023. doi 10.1038/s41598-023-31718-1.
  PMC10033640.
- Jacquemoud & Baret 1990 (PROSPECT leaf model); Jacquemoud & Ustin (leaf optical properties review).

Renderer documentation and source

- Blender 5.3 manual: https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html ,
  .../translucent.html , .../sheen.html
- three-gpu-pathtracer: https://github.com/gkjohnson/three-gpu-pathtracer ; API docs
  https://gkjohnson.github.io/tools/docs/three-gpu-pathtracer/
- Mitsuba 3 BSDF plugins: https://mitsuba.readthedocs.io/en/latest/src/generated/plugins_bsdfs.html
- pbrt-v4: https://github.com/mmp/pbrt-v4/blob/master/src/pbrt/materials.h
- Imageworks 2017, "Physically based shading at Imageworks" (thin-wall transmission roughness, referenced from
  the Cycles and three-gpu-pathtracer code).
