# How others model dense, frilled flowers like the carnation

Research for issue #13. Facts and formulas with sources, not a design: the design is #11. Every fact carries a source tag like [S3]; "(own)" marks my own arithmetic or a plain-words option that no source states.

Conventions used below: `pos(u, v)` is our petal surface, `u` runs base to tip and `v` edge to edge. Some sources use `u` and `v` the other way round; this is noted where it matters.

## Sources and trust

No code was read from any source, so there are no code licences to note. All are papers or book chapters, and I read the full text of every one marked "full text".

| Tag | Source | Trust note |
|---|---|---|
| S1 | Prusinkiewicz & Lindenmayer, *The Algorithmic Beauty of Plants*, Springer 1990, chapters 4 (Phyllotaxis) and 5 (Models of plant organs). Free PDFs: [ch. 4](http://algorithmicbotany.org/papers/abop/abop-ch4.pdf), [ch. 5](http://algorithmicbotany.org/papers/abop/abop-ch5.pdf) | Primary, full text of both chapters. Classic, 1990, so the methods are old but well-defined. |
| S2 | Owens, Cieslak, Hart, Classen-Bockhoff, Prusinkiewicz, "Modeling dense inflorescences", ACM TOG 35(4), 136, SIGGRAPH 2016. [PDF](https://www.algorithmicbotany.org/papers/inflorescence.sig16.pdf) | Primary, full text. Peer reviewed. Models daisies and similar heads, not carnations. |
| S3 | Ijiri, Owada, Okabe, Igarashi, "Floral diagrams and inflorescences", ACM TOG 24(3), 2005. [PDF](https://www-ui.is.s.u-tokyo.ac.jp/~takeo/papers/ijiri_siggraph2005_flower.pdf) | Primary, full text (skimmed). Peer reviewed. A sketch-based editor, so it gives structure rather than formulas. |
| S4 | Ijiri, Yokoo, Kawabata, Igarashi, "Surface-based growth simulation for opening flowers", Graphics Interface 2008. [PDF](https://www-ui.is.s.u-tokyo.ac.jp/~takeo/papers/ijiri_GI2008_FlowerOpening.pdf) | Primary, full text (skimmed). Peer reviewed. Lily and Eustoma, a physics simulation. |
| S5 | Sharon, Roman, Marder, Shin, Swinney, "Buckling cascades in free sheets", Nature 419:579, 2002. [Copy](https://blog.espci.fr/benoitroman/files/2018/04/Sharon02.pdf) | Primary, full text (one page). Experiments on torn plastic plus simulation; the link to flowers is argued, not shown on flowers. |
| S6 | Marder, "The shape of the edge of a leaf", [arXiv:cond-mat/0208232](https://arxiv.org/abs/cond-mat/0208232) (v2, 2002). Published version: Marder, Sharon, Smith, Roman, "Theory of edges of leaves", Europhys. Lett. 62(4):498, 2003 [S6b](https://blog.espci.fr/benoitroman/files/2018/04/Marder03.pdf) | Primary, full text. Preprint plus peer-reviewed version. Theory for strips and cylinders, not petals. |
| S7 | Vetter, Stoop, Wittel, Herrmann, "Simulating thin sheets: buckling, wrinkling, folding and growth", [arXiv:1507.08758](https://arxiv.org/abs/1507.08758) | Primary, full text, section 6 only. A preprint. Useful because it states the growth law that gives cascades. |
| S8 | Liang & Mahadevan, "Growth, geometry, and mechanics of a blooming lily", PNAS 108(14):5516, 2011. [PMC3078366](https://pmc.ncbi.nlm.nih.gov/articles/PMC3078366) | Primary, but I could only read the abstract (full text blocked). Details beyond the abstract are not verified here. |
| S9 | Wang et al., "Mapping a double flower phenotype-associated gene DcAP2L in *Dianthus chinensis*", J Exp Bot 71(6):1915, 2020. [PMC7242084](https://pmc.ncbi.nlm.nih.gov/articles/PMC7242084). CC BY 4.0 | Primary, full text. Counts organs by scanning electron microscopy. Species is *D. chinensis*, a close relative, not *D. caryophyllus*. |
| S10 | Jin et al., "AGAMOUS correlates with the semi-double flower trait in carnation", Ornamental Plant Research 2:11, 2022. [DOI](https://doi.org/10.48130/OPR-2022-0011), open access | Primary, full text. Counts organs on four true carnation cultivars (n small, mean ± SD given). |
| S11 | Wang et al., "...C-Class Genes Associated with Double Flower Trait in Carnation", Plants 9(1):87, 2020. [PMC7020439](https://pmc.ncbi.nlm.nih.gov/articles/PMC7020439) | Primary, full text. Gives petal counts; says nothing on how the extra petals arise. |
| S12 | Office of the Gene Technology Regulator (Australia), *The Biology of Dianthus caryophyllus L. (Carnation)*, v2, 2015. [PDF](https://bangladeshbiosafety.org/wp-content/uploads/2017/06/Biology_of_Carnation_Au-1.pdf) | Government reference document that cites the horticultural literature. Good for plain morphology facts, secondary for anything specific. |
| S13 | Fassou et al., "Taxonomy of *Dianthus*", PhytoKeys 196:91, 2022. [PMC9849041](https://pmc.ncbi.nlm.nih.gov/articles/PMC9849041) | Primary taxonomy; I read the first part only. Gives petal anatomy words. |
| S14 | Wei & Ronse De Craene, "What is the nature of petals in Caryophyllaceae?", Annals of Botany 124(2):281, 2019. [DOI](https://doi.org/10.1093/aob/mcz075) | Primary, abstract and first part. Five other genera, not *Dianthus*. Sepal order only. |
| S15 | Harada et al., "Cloning, characterization, and expression of XTH and expansin genes associated with petal growth and development during carnation flower opening", J Exp Bot 62(2):815, 2011. [PMC3003822](https://pmc.ncbi.nlm.nih.gov/articles/PMC3003822). CC BY-NC 2.5 | Primary, full text. Defines six opening stages of a carnation. |
| S16 | In, Binder, Falbel, Patterson, "Analysis of gene expression during the transition to climacteric phase in carnation flowers", J Exp Bot 64(16):4923, 2013. [PMC3830478](https://pmc.ncbi.nlm.nih.gov/articles/PMC3830478) | Primary, full text. Describes in-rolling and petal angles. |
| S17 | Deguchi et al., "Localized repression of two bHLH genes is involved in the formation of white margins and white abaxial surfaces in carnation petals...", Horticulture Journal 91(1):68, 2022. [J-STAGE](https://www.jstage.jst.go.jp/article/hortj/91/1/91_UTD-313/_html/-char/en) | Primary, first two thirds read. Only about white-margin carnations. |
| S18 | Yamane et al. (2018), "Temperature-dependent flower malformation in carnations", Horticulture Journal 87(3). [J-STAGE](https://www.jstage.jst.go.jp/article/hortj/87/3/87_OKD-151/_article) | Abstract only, seen through a search summary. |
| S19 | A 1972 Michigan State University PhD thesis on organ initiation in Chabaud-type carnation (author not confirmed; one of [etd 12883](https://d.lib.msu.edu/etd/12883) or [etd 39863](https://d.lib.msu.edu/etd/39863)) | Abstract only, seen through a search summary; the repository blocked the full text, and the author is not confirmed. Treat as a lead, not evidence. |
| S21 | Gattolin et al., "Mutations in orthologous PETALOSA TOE-type genes cause a dominant double-flower phenotype", J Exp Bot 71(9):2585, 2020. [PMC7210751](https://pmc.ncbi.nlm.nih.gov/articles/PMC7210751). CC BY 4.0 | Primary; abstract and gene content only. Genetics of doubling in carnation, petunia and rose; nothing on layout. |
| S20 | Kim, Son, Lee, Oh, "The inrolling phenomena of petals during senescence in cut carnations", J Plant Biology, 1998. [DOI](https://doi.org/10.1007/BF03030332) | Paywalled. Citation checked via Crossref; the findings below come from a search summary of its abstract. Treat as unverified. |

---

## 1. Petal arrangement in double flowers

### What the graphics sources give

- **Vogel's planar model, for a flat disc of seeds or florets** [S1 §4.1]. Floret number n = 0, 1, 2, ... counted outward from the centre:

  `φ_n = n · 137.5°,  r_n = c · √n`  

  φ is the angle round the centre and r the distance from it. The divergence angle (the turn between neighbours) is the golden angle, 360°·τ⁻² ≈ 137.5°, where τ = (√5+1)/2. [S1] says 137.5° is far harder to justify than the √n spacing, and that 137.3° or 137.6° visibly break the pattern into rays.
- **Cylindrical version, for scales on a cone or tube** [S1 §4.2]: `φ_n = n·α, r = const, H = h·n`, with α the turn per step and h the rise per step.
- **Dense flowers built from it.** [S1 §4.1] makes zinnias, water lilies and roses by this same spiral and then changing each petal's height, size and tilt linearly with n: higher n gives lower, bigger, flatter petals. Inner petals stand upright, outer ones spread out. This is the one worked "many-petalled head" recipe in the sources.
- **Extended Ridley model** [S2 §4]: lets the supporting surface (the receptacle, i.e. the dome the petals sit on) be any shape of revolution, with organ size A varying along it. Organ i+1 is placed along the generating curve s so that `∫ 2πr(s)/A(s) ds = 1` between neighbours, with the angle step still the golden angle. Plain words: each new organ claims a ring of surface of area equal to its own size, so smaller inner organs pack closer.
- **Floral diagrams** [S3 §2] are the botanists' picture of how many sepals, petals, stamens and pistils sit in which ring. [S3]'s editor places parts by such a diagram and takes the counts from the user; I found no double-flower rule in it.

### What botany says about carnations

- **Wild and single carnations are five-petalled** [S12 §2.1, §3.2]: 5 sepals, 5 petals, 10 stamens, two fused carpels with two styles. [S10] counts 5 / 5 / 10 exactly (SD 0) in the single cultivar.
- **Double and semi-double counts.** Semi-double cultivars: 29.0 ± 3.3, 29.2 ± 3.3 and 26.0 ± 2.8 petals, with only 5.2, 4.9 and 4.3 stamens left [S10 Table 1]. 'Master' (a standard double) has "more than 40 petals" [S11]. Border doubles "as many as 40" [S12]. I did not find a source for 87 petals.
- **The extra petals are not just converted stamens.** The semi-doubles in [S10] lost about 5 stamens but gained about 24 petals. The *D. chinensis* double 'X4' has 25.4 ± 3.2 petals, 13.6 ± 2.3 stamens (more than the single's 10) and 3.4 ± 1.9 half-petal, half-stamen organs, about 55 organs in all against 22 in the single; its floral primordium (the bud tip where organs form) has a surface area of 0.442 mm² against 0.081 mm² for the single, which the paper sums up as "~2.5 times larger" [S9]. [S9]'s conclusion: in *Dianthus*, doubling is "probably not associated with homeotic conversion of stamens to petals" but with more organ primordia (the bumps that become organs). The older view, from a 1917 report quoted in [S9], was petals made from stamens. Both papers see some half-petal, half-stamen organs [S9, S10], so both effects exist. Genes involved (AGAMOUS, miR172/AP2-like, PETALOSA) are in [S9, S10, S11, S21] and add nothing about layout.
- **Whorls or spiral?** I found no paper that maps the petal positions of a full double carnation. What exists:
  - A larger bud tip gives more organs in total [S9]; organs still initiate in the order sepals, petals, stamens, carpels (verified for *D. chinensis* in [S9]; for carnation also reported in [S19], unverified).
  - The normal carnation pattern is centripetal whorls (rings made from the outside inwards); a mutant 'pine cone' switches to a "spiral-like" initiation [S19, abstract only, unverified].
  - Caryophyllaceae sepals are laid down in a 2/5 spiral (each sepal 144° from the last) with overlapping ("quincuncial") buds [S14]; this is for the family, not for *Dianthus* specifically.
  - So the literature supports "five-fold rings that multiply when the bud tip is bigger", not a proven golden spiral. I could not settle whether the many extra petals sit in extra rings of five or in a spiral. This is an open gap.
- **Environment.** A temperature-sensitive carnation mutant makes malformed flowers below 15–20 °C, with secondary flower buds and irregular organs [S18, abstract only]. Not a model of normal doubles.

### Suits `pos(u, v)`

- Each petal is one `pos(u, v)` surface placed by a rigid transform (move + rotate) onto the receptacle. Two ways to pick the transform, both from [S1]/[S2]: (a) Vogel/cylinder spiral with petal pitch, size and height as linear functions of n; (b) rings of 5 (or any m) with a ring-to-ring twist offset. Both are cheap; nothing in the sources picks one for carnations. The look of a dense double is ring-like layers of crinkled petals either way.
- To reproduce [S1]'s zinnia progression, a petal's pitch angle θ(n), scale s(n) and height z(n) each need to be a single parameter at construction. (own mapping)

---

## 2. Petal surface construction

### What the sources give

- **Bicubic patches** [S1 §5.1]: each coordinate is a degree-3 polynomial in two parameters:  
  `x(s,t) = Σ_{i,j=1..4} a_ij · s^(4−i) · t^(4−j)`, and likewise for y and z. The coefficients are set by dragging control points. Sunflower, zinnia, water-lily and rose petals in [S1] are made this way. A patch is placed with a contact point (where it attaches), heading vector and up vector (its orientation).
- **Clamped B-spline surfaces** [S2 §2, S3]: the modern version of the above, a net of control points that a smooth surface follows. [S2] controls "u and v directions" with the polyline in the **v** direction running base to tip (opposite to our convention), supports mirror symmetry, n-fold repeat (one petal copied round the flower) and fused petals (control points on the boundary pinned to the symmetry plane). [S3] starts from three outline strokes (a flat petal) and then pushes control points perpendicular to the base plane. Neither gives a formula for a petal shape; they are editors.
- **Sampling.** A regular grid in (u, v) makes thin triangles where the petal is narrow and fat ones where it is wide [S2 §2]. Their fix: a spacing function λ(v) (vertices spaced so that `∫ dv/λ(v) = 1` between neighbours) and a count function η(v) (how many vertices across at each row), then triangulating in parameter space so the mesh does not change when the petal moves. For a petal with a narrow claw and a wide fan this means choosing the number of samples across `v` as a function of `u`.
- **Notched margins** [S1 §5.2]: the rose leaf is a strip of trapezoids with two corners on the midrib and two at the tips of side branches; an offset module makes notches at the margin, and a second rule sets their size. It is a growth rule, not a surface formula.
- **Toothed margins in leaf models.** Runions, Tsiantis & Prusinkiewicz, New Phytologist 216:401, 2017 ([PDF](https://www.algorithmicbotany.org/papers/leaves.nph.2017.pdf)) model serration by margin patterning plus blade growth. I only saw its abstract (via search); trust moderate.

### What botany says about the shape

- Dianthus petals have a distinct claw and blade; the claw is long and pale, the blade (limb) usually bright; the blade is "entire, dentate to laciniate, fimbriate" [S13]. A carnation petal bends outward at the claw/blade boundary during opening [S15].

### Suits `pos(u, v)`

All of the following are options, unsourced except where tagged:
- Width profile `w(u)`: narrow constant claw up to `u_c`, then widening to the limb, e.g. `w(u) = w_claw + (w_max − w_claw)·smoothstep((u − u_c)/(1 − u_c))`. (own)
- Toothed rim: shorten the tip end as a periodic function of `v`, e.g. `u_end(v) = 1 − d·tri(k·v)` with tri a triangle wave (sharp teeth) or `|sin|` (scallops). Deep cuts or fringes (laciniate/fimbriate [S13]) need `d` large and `k` high. (own)
- Control-grid Bézier/B-spline petals with a few control rows are enough for the midrib curve; the crinkle in §3 is added on top. [S1, S2]
- Sample count across `v` should depend on `u` [S2].

---

## 3. Frills and ruffles

### Why edges ruffle

- **Excess edge growth.** In a flat sheet, if material near the rim is stretched along the rim and the middle is not, the rim is too long to stay flat. Thin sheets bend far more easily than they stretch, so the sheet buckles (folds into waves) instead [S5]. Torn plastic sheets show exactly this, the edge region is stretched along its length, and the sheet answers with **waves on waves**: a buckling cascade [S5]. [S5] and [S6] suggest the same growth process explains crinkled leaf and petal edges ("No genetic coding is needed to instruct pieces of a leaf to curl up and curl down", [S5]), but they test it on plastic, not petals.
- **Measured numbers for torn plastic** [S5, Fig. 1]: successive wave levels are self-similar with a **scale factor of 3.2** (each finer wave is about 1/3.2 as long); wave amplitude `A = 0.15·λ` (λ = wavelength), over 2.5 orders of magnitude of λ, stopping at about 6.5 sheet thicknesses; the sheet length along the edge, relative to its original length, rises to about **1.6 at the very edge** (Fig. 1c) and decays smoothly to 1.0 over a few millimetres. [S6] finds in theory a long wave about 3 times a short one.
- **Which growth profile gives cascades.** [S7 §6] gives the longitudinal growth `F_g = diag(1 + g_l(z), 1, 1)` with `g_l(z) = 1/(1 + z/l)`, where z is distance from the free edge and l a length scale. They say the feature that makes a cascade is a **non-constant geometric length scale** `l_geo(z) = −g(z)/g'(z)`; power laws `g ∝ (1 + z/(p·l))^(−p)` and `g ∝ (1 − z/(p·l))^p` give similar edges. They also say wavy flowers like some orchids show a single-wavelength undulation instead of a cascade. (My reading: a pure exponential `g` has constant `l_geo`, so should give one wavelength; [S7] does not state this.)
- **Hyperbolic surface, in plain words.** Gaussian curvature K says whether a surface is bowl-like (K > 0), flat or cylinder-like (K = 0), or saddle-like (K < 0, "hyperbolic": a ruffle is locally a saddle, which has more rim length than a flat disc of the same radius). For a sheet whose edge length stretches by `√g_xx(y)` at distance y from the rim, [S6 Eq. 3]: `K = −(1/√g_xx) · ∂²√g_xx/∂y²`, so K is negative wherever √g_xx is curving upward toward the edge. [S6 Eq. 8]: a ring-shaped sheet (flower-like, radius R) stays rotationally symmetric only while `|R · ∂√g_xx/∂y| ≤ 1` at the rim; beyond that it must ripple, and [S6] notes the left side of this "might" count the ripples (not verified further).
- **Petals specifically.** The lily blooms because its **edges** grow faster than the rest; the edges wrinkle as it opens [S8, abstract]. Petals modelled as growing elastic meshes also produce wrinkles on their own [S4, S2 §2 citing Li et al. 2015; I did not read Li et al.].

### How graphics papers imitate it

- **Physics:** grow each triangle's rest length and let an energy minimiser settle [S4]; slow (minutes), and the final shape is hard to steer [S2 §2].
- **Hand-placed shape:** a spline petal with extra control rows, as in [S1, S2]. No source gives a ripple-sum recipe; the next item is mine, built from [S5].

### Suits `pos(u, v)`: a cheap imitation (own, from [S5])

A "ripple sum": add a displacement along the petal normal (the direction pointing out of the surface) at each point:

`z(u, v) = E(u) · Σ_k a_k · sin(2π f_k · s(v) + φ_k)`

where `s(v)` is distance along the rim, `E(u)` is 0 in the claw and rises toward the tip, `f_(k+1) = 3.2 · f_k` (the factor from [S5]), `a_k = 0.15 / f_k` (so `A = 0.15·λ`, [S5]) and `φ_k` random phases. Two or three levels already look like a cascade. For dense carnation crinkles, push `E(u)` to peak at the rim and use more levels, so the finest waves have the same size as the teeth. Whether real carnation edges follow `A = 0.15·λ` is not known; the number comes from plastic.

An excess-length check (own, small-slope approximation): a sine of wavelength λ and amplitude A lengthens a line by a factor of about `1 + (πA/λ)²`. Setting this to the edge-length ratio s gives `A ≈ (λ/π)·√(s − 1)`. With s = 1.4–1.6 as in [S5], one single wave level would need A ≈ 0.2–0.25·λ; since the real excess is shared among several levels, the 0.15·λ per level is consistent in order of magnitude. Treat as a sanity check only.

---

## 4. Opening and wilting

### Opening

- **Real carnation, six stages** [S15]: 1 petals just emerged from the bud; 2 petals elongate vertically; 3 petal clusters expand; 4 outer petals start to bend outward; 5 outer petals bent outward; 6 fully open with outer petals at right angles to the stem. Growth goes: elongation first, then expansion with outward bending, then expansion of the whole area. The bending starts at the claw/blade boundary [S15]. Outer petals measured at about 45°, 90° and 120° (three distinct stages in the cultivar 'Glacier') [S16]. Opening is by cell growth (the cells enlarge) [S15].
- **Graphics, key poses** [S2 §2]: model the petal at two or three key poses (bud, open) with the **same control-grid topology**, then blend. Plain linear blending of control points is wrong because petals turn through large angles and would shrink on the way. So they take, for each control polyline in the base-to-tip direction, a rotation-minimising frame (a coordinate frame carried along a curve that does not twist), and interpolate segment **lengths** linearly and **rotations** spherically (the shortest path). This is the "intrinsic" blending of Sederberg et al. 1993.
- **Graphics, physics** [S4]: grow the mesh with per-region growth maps (length growth, width growth, inner vs outer side growth), then relax. Opening comes from different growth rates on the inner and outer faces [S4].
- **Lily** [S8]: edge growth drives the opening; midrib and inner-outer differences are minor (abstract only).
- Older: [S1 / S2] mention Prusinkiewicz et al. 1993 (control points supported by a branching skeleton that is gradually changed) and 2001 (generalised cylinders for petal axes).

### Wilting and in-rolling

- **Order of events** [S16]: ethylene exposure causes the petals to roll inward, then wilt. About 10 h of ethylene gave in-rolling followed by recovery; 12 h or more gave in-rolling that did not recover.
- **Why they curl** (unverified, [S20] via summary): the two faces of the petal end up different lengths, with the upper (adaxial) face shorter and the lower (abaxial) face longer; treating only the lower part of the petal with ethylene is enough to roll it. A turgor-loss model for the upper face is proposed in [S16]'s discussion (I did not see the wording).
- No source gives a formula for a rolled petal; it is a bending that grows over time.

### Suits `pos(u, v)` (own)

- Opening: keep one petal grid and animate a handful of parameters (pitch angle of the claw/blade bend, 45° to 120° [S15, S16]; petal length and width scale) from bud to open, or use [S2]'s key-pose blend for full control.
- In-rolling: add to the surface a curl about the midrib that rises with time and toward the edges, e.g. `Δz = κ(t) · v²`, with edges rolling toward the face that carries the colour, plus a drop in `E(u)` height and an increase in rim crinkle as petals dry. Order of magnitude only.

---

## Colour patterns and petal position

- **Carnation pattern classes** [S12 §3.2]: self (one colour), bizarre (two or three colours), flaked (stripes), picotee (petal edged in a different colour). Other classifications of ten types, with "coloured bottom" (base), streak and picotee as typical, are known only through search summaries of Nakayama 2020 and Yamaguchi 1992, not read.
- **White rim.** In white-margined cultivars, the central part of the petal is red only on the upper (adaxial) face; the margin (about 1 mm band measured) has no anthocyanin (the red pigment), and the lower (abaxial) face is also white. Plain red cultivars are pigmented on both faces [S17]. So the pattern is a function of distance from the rim and of which face you are looking at, and a rim-coloured picotee (dark edge on a pale petal) is the same idea inverted (own reading).
- **Red base on a white petal (colored bottom).** Seen in your photos; I found no first-hand carnation source on its mechanism, so it is only a pattern name here.
- **Position within the bloom (outer vs inner petals):** nothing found.
- **For a shader or vertex colour:** colour = f(distance to rim, distance from base `u`, face) is the simplest function consistent with [S17].

---

## Not found / gaps

- A source for 25–87 petals (found 26–29 and "more than 40").
- Any paper that describes where petals sit in a full double carnation (rings of five vs spiral). Nothing in the sources contradicts rings; nothing proves them.
- Full text of S8, S19, S20 and the Nakayama 2020 / Yamaguchi 1992 colour-pattern papers. PMC, MSU's repository and Springer blocked automated reading.
- A carnation-specific petal-edge growth study. Ripple numbers (3.2, 0.15) are from plastic.
- Li et al. 2015 (physics-based petal wrinkling) was not read.
- I skipped web carnation code (a MATLAB post, an OpenSCAD model) on the clean-room rule because I could not rule out a link to the excluded lily work, and did not look at any other code.
