# What are the thread look's techniques and designs called, and is there a standard?

Research for ticket #7. Researched 2026-12-04.

What the Original does comes from [original-source.md][os], on branch `research/original-source`. Limits of WebGPU and three.js come from [threejs-webgpu-fallback.md][tw]. Botany details come from [botany-lily-carnation.md][bl]. This note describes the Original in words and copies none of its code.

## Answer

**No standard covers the look.** No spec or standards body defines it, and it has no settled name. It is a hand-tuned style. Each of the four vocabularies has words for some of its parts:

- **Computer graphics.** The Original is **non-photorealistic rendering (NPR)**, done as **point-based rendering**. About 373,000 opaque square points sample **parametric petal surfaces**, and their colour holds **baked Lambert lighting**. The fuzzy edges are a crude kind of **strand (hair) rendering**: about 16,200 alpha-blended line segments. The backdrop is faint lines strung between surface points. Motion is **vertex-shader animation** built from sums of sines. The closest research idea is Meier's **painterly rendering** (1996), where marks stick to a 3D surface. Graphics does have a small **embroidery rendering** field, but it renders real stitch layouts, which the Original doesn't have.
- **Art and creative coding.** It is **generative art** made by **creative coding**. Making an image from dots is **pointillism** or **stippling**. Coders loosely call such dots **particles** or a **point cloud**, and call points joined by lines a **plexus**. "Point-lines" is not a term. It is only the Original's title.
- **Textile craft.** The petal surface looks like **silk shading** (also called needle painting or thread painting), which is worked in **long-and-short stitch**. The speckles look like **seeding** and **French knots**. The fuzzy edges look like cut **pile**, as in **turkey rug stitch** or **punch needle**. These names come from teaching bodies and museums. None of them is standardised.
- **Botany and flower design.** The petals are **parametric surfaces**. The lily's six tepals sit in **two whorls** of three, not on a **golden-angle spiral**. Botanists do have conventions: **floral formulas and diagrams**, the **ICNCP** rules for cultivar names (*Lilium* 'Star Gazer'), and the **RHS Colour Chart**.
- **The standards that matter for the code** are the platform specs: **WebGPU** and **WGSL** (W3C Candidate Recommendation Drafts) and **WebGL 2.0** (Khronos). File formats exist for point clouds (glTF, PLY, LAS, E57) and for embroidery machines, but the project needs none of them.

## 1. Computer graphics

Facts in the "In the Original" column come from [os] unless marked otherwise.

| Term | What it is | In the Original | Primary source |
|---|---|---|---|
| Non-photorealistic rendering (NPR) | Rendering that aims for an artistic style (ink, paint, thread) rather than a photo. | Yes. The whole thread look is NPR. | Gooch & Gooch, *Non-Photorealistic Rendering*, A K Peters, 2001, ISBN 1-56881-133-0 (catalogue records only). Chen et al. 2012 (last row) calls embroidery a "traditional non-photorealistic art form". |
| Point-based rendering | Drawing a surface as many unconnected points instead of a triangle mesh. Levoy and Whitted proposed points as a "universal meta-primitive". | Yes. Petals, leaves, stems and buds are about 373,000 points placed at random (u, v) on each surface. | Levoy & Whitted, "The Use of Points as a Display Primitive", UNC TR 85-022, 1985. <https://graphics.stanford.edu/papers/points/> |
| Point cloud | A set of 3D points with no connections between them. | Yes. Each body is a point cloud held in a static vertex buffer. | three.js `Points`: "A class for displaying points or point clouds." <https://threejs.org/docs/pages/Points.html> |
| Particle system | Many small primitives, each born, moved and removed over time. Used for fuzzy things such as fire, clouds and water. | No. The dots have no lifetime or velocity. They are fixed surface samples that wobble. "Particle" is a loose name for them, and the glossary avoids "particle effect". | Reeves, "Particle Systems—a Technique for Modeling a Class of Fuzzy Objects", ACM TOG 2(2):91–108, 1983. doi:[10.1145/357318.357320](https://doi.org/10.1145/357318.357320) |
| Painterly rendering | Turning a 3D surface into a set of particles, then drawing each one as a 2D brush stroke. The strokes stay on the surface, so they don't slide across the image like a "shower door". | Closest analogue. The Original works the same way, but each mark is a flat square, not a brush stroke. | Meier, "Painterly Rendering for Animation", SIGGRAPH 96, pp. 477–484. doi:[10.1145/237170.237288](https://doi.org/10.1145/237170.237288) |
| Sprite / billboard | A flat quad that always faces the camera. | Indirectly. WebGL 1 draws each point as a screen-facing square, which works as a built-in billboard. WebGPU points are 1 pixel, so a port needs quads ([tw]). | three.js `Sprite`: "a plane that always faces towards the camera". <https://threejs.org/docs/pages/Sprite.html> |
| Instancing | Drawing one shape many times in a single draw call, with per-copy data. | No. A WebGPU port would use it to draw sized dots ([tw]). | three.js `InstancedMesh`: renders "a large number of objects with the same geometry and material(s)". <https://threejs.org/docs/pages/InstancedMesh.html> |
| Line primitive | The GPU's built-in line segment. | Yes. Strands and backdrop are drawn as lines. The WebGPU spec leaves line drawing loose (for example, a rectangle 1 pixel wide). three.js wide lines can't alpha-blend in r187 ([tw]). | WebGPU, rasterization section. <https://www.w3.org/TR/webgpu/> |
| Surface splatting | Point rendering in which each point is a small blended disc (a "splat"), filtered so the surface has no holes or jagged edges. | No. The dots are hard, opaque and unfiltered. | Zwicker, Pfister, van Baar & Gross, "Surface Splatting", SIGGRAPH 2001, pp. 371–378. <https://vcg.seas.harvard.edu/publications/20010101-surface-splatting> |
| 3D Gaussian splatting | A scene stored as millions of soft, see-through 3D Gaussians fitted to photos, then sorted and blended to draw. | No. It is the opposite approach: learned from photos, soft and sorted. The Original is procedural, hard-edged and opaque. | Kerbl, Kopanas, Leimkühler & Drettakis, ACM TOG 42(4), 2023. doi:[10.1145/3592433](https://doi.org/10.1145/3592433) |
| Stippling (NPR) | Placing dots so that how close they sit shows tone, like a hand stipple drawing. | Partly. It has dots, but it spreads them at random over (u, v) and shows tone through each dot's colour. | Secord, "Weighted Voronoi Stippling", NPAR 2002, pp. 37–44. Preprint: <https://www.cs.ubc.ca/labs/imager/tr/2002/secord2002b/secord.2002b.pdf> |
| Fur and hair rendering | Methods for drawing many thin strands. Kajiya and Kay drew fur as a 3D texture and gave a lighting model for thin hairs that still carries their names. **Shells** are stacked see-through layers over a surface. **Fins** are strips standing out from the surface at the silhouette. | A crude version. The fuzzy edges are single line segments from the petal edges. There is no hair lighting, and there are no shells or fins. | Kajiya & Kay, "Rendering Fur with Three Dimensional Textures", Computer Graphics 23(3):271–280, 1989. doi:[10.1145/74334.74361](https://doi.org/10.1145/74334.74361). Lengyel, Praun, Finkelstein & Hoppe, "Real-Time Fur over Arbitrary Surfaces", I3D 2001, pp. 227–232. <https://hhoppe.com/proj/fur/> |
| Alpha blending | Mixing a new colour over the old one in proportion to its opacity (alpha). Draw order matters. | Yes for strands (alpha 0.7, fading toward the tip) and for the backdrop (alpha 0.2). Dots are not blended. | Porter & Duff, "Compositing Digital Images", SIGGRAPH 84, pp. 253–259. <https://graphics.pixar.com/library/Compositing/> |
| Additive blending | Adding the new colour to the old one. Order doesn't matter, but overlaps brighten toward white. | No. That brightening is the "glow" the glossary avoids. | WebGPU blend state (blend factors such as `"one"`). <https://www.w3.org/TR/webgpu/> |
| Alpha-to-coverage | With multisampling (MSAA), alpha decides how many of a pixel's samples are covered, so soft edges need no sorting. | No. It is an option for a port ([tw]). | WebGPU: "an additional alpha-to-coverage mask of MSAA samples … based on the alpha". <https://www.w3.org/TR/webgpu/> |
| Order-independent transparency (OIT) | Ways to draw see-through things correctly without sorting them, such as depth peeling or weighted blending. | No. The Original avoids the problem: dots are opaque, and the faint strands and lines don't write depth. | McGuire & Bavoil, "Weighted Blended Order-Independent Transparency", JCGT 2(2):122–141, 2013. <https://www.jcgt.org/published/0002/02/09/>. Depth peeling: Everitt, "Interactive Order-Independent Transparency", NVIDIA, 2001 (search snippet only). |
| Depth test and depth write | The depth test hides a fragment behind something already drawn. Depth write records the new depth so that later draws can be hidden behind it. | Dots test and write. Strands and backdrop test but don't write. Strands are also nudged slightly toward the viewer (a depth bias). | WebGPU `depthWriteEnabled`: "Indicates if this GPURenderPipeline can modify depthStencilAttachment depth values." <https://www.w3.org/TR/webgpu/> |
| Lambert (diffuse) lighting | Brightness goes with the cosine of the angle between the light and the surface normal. | Yes, against one fixed light. | Lambert, *Photometria*, 1760. Scan of the 1892 German edition: <https://archive.org/details/bub_gb_zmpJAAAAYAAJ> |
| Baked per-vertex lighting | Working out lighting once on the CPU and storing it in each vertex's colour. Gouraud's classic method lights the vertices and blends between them. | Yes. Each dot is one vertex. Its colour holds the Lambert light, a random 0.84–1.14 "grain", and a 1.5× boost on 4% of dots ("sparkle"). The GPU does no lighting. | Gouraud, "Continuous Shading of Curved Surfaces", IEEE Trans. Computers C-20(6):623–629, 1971. doi:[10.1109/T-C.1971.223313](https://doi.org/10.1109/T-C.1971.223313) |
| Parametric surface | A surface given by a function of two numbers, pos(u, v). | Yes. Each petal is pos(u, v), with u running from base to tip and v from edge to edge. A curved spine, a width profile, cupping, ruffles and a central groove shape it. | Prusinkiewicz & Lindenmayer, *The Algorithmic Beauty of Plants* (ABOP), 1990, ch. 5 "Models of plant organs". <http://algorithmicbotany.org/papers/abop/abop.pdf> |
| Procedural modelling | Building shapes from rules and random numbers instead of by hand. | Yes. A seeded random-number generator drives all placement, so every run looks the same. | ABOP (above). |
| Vertex-shader animation | Moving vertices on the GPU each frame by a function of time. Sums of sine waves are the usual choice. | Yes. All points wobble by a sum of sines. Strand tips sway, and strand length "breathes". The camera sways. | Finch, "Effective Water Simulation from Physical Models", *GPU Gems*, ch. 1, 2004. <https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models>. For plants: Sousa, "Vegetation Procedural Animation and Shading in Crysis", *GPU Gems 3*, ch. 16, 2007 (uses triangle waves). <https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis> |
| Embroidery rendering | A small NPR field that lays out stitches (for example, from line drawings) and renders the thread. Chen et al. render stitches in texture space. | No. The Original has no stitches. This is the field to read if the look ever needs real stitch direction. | Chen, McCool, Kitamoto & Mann, "Embroidery Modeling and Rendering", Graphics Interface 2012, pp. 131–139. <https://graphicsinterface.org/?p=5103>. Chen's 2011 thesis: <https://uwspace.uwaterloo.ca/handle/10012/6056>. "Random-needle embroidery" NPR, e.g. Yang & Sun, *Multimedia Tools and Applications*, doi:10.1007/s11042-017-4882-8 (search snippet only). |

## 2. Art and creative coding

| Term | What it is | In the Original | Primary source |
|---|---|---|---|
| Generative art | Art in which the artist sets up a system (rules, code, chance) that then makes the work with some autonomy. Getty's art thesaurus treats it as process-based electronic art and sends static computed images to "algorithmic art". | Yes. Seeded rules build the bouquet, which then moves. | Galanter, "What is Generative Art?", 2003. <http://philipgalanter.com/downloads/ga2003_paper.pdf>. Getty AAT [300266042](http://vocab.getty.edu/aat/300266042) (generative art) and [300266041](http://vocab.getty.edu/aat/300266041) (algorithmic art). |
| Creative coding | The community name for writing code to make art. No formal definition was found. The Processing Foundation runs "programs that make creative coding accessible" and calls Processing "artist-friendly tools that let you sketch interactive 2D and 3D graphics with code". | Yes. The Original is a hand-written WebGL sketch in a single HTML file. | Processing Foundation. <https://processingfoundation.org/> |
| Pointillism / divisionism | Painting with small, separate touches of unmixed colour that blend in the eye. Fénéon named the movement Neo-Impressionism in 1886. Signac preferred "divisionism". | The idea but not the method. Dots build the image, but each dot is already a mixed colour. | Met, Heilbrunn Timeline essay (Amory, 2004). <https://www.metmuseum.org/essays/georges-seurat-1859-1891-and-neo-impressionism>. Getty AAT [300067450](http://vocab.getty.edu/aat/300067450). |
| Stippling | "Process of marking a surface with small flicks or dots." | Yes, in look. | Getty AAT [300053378](http://vocab.getty.edu/aat/300053378). |
| Plexus | The motion-graphics look of points joined by lines. The name comes from a popular After Effects plug-in that links particles by distance. | Close to the Backdrop: lines between surface points at about the same height and within a distance band. | Rowbyte Plexus. <https://aescripts.com/plexus/> |
| "Particles" | What three.js and Processing forums loosely call any image made of many dots or small marks. | Coders would likely call the dots this. The glossary avoids "particle effect". | three.js forum showcase threads such as "Ephemeral Flower" (search snippets only). An early art use: Karl Sims, *Particle Dreams*, 1988, "created using 3D particle systems techniques". <https://www.karlsims.com/particle-dreams.html> |
| "Hairy" or "fibrous" lines | Forum words for strokes that make a shape look furry, often drawn along noise or flow fields. | The fuzzy edges give this look with straight segments. | Processing forum, "Generating a hairy circle". <https://discourse.processing.org/t/generating-a-hairy-circle/25481> |
| String art | Images made by winding one thread between nails on a frame. Computed versions choose the order of nails. | No. The backdrop lines look a little like it. | Birsak, Rist, Wonka & Musialski, "String Art: Towards Computational Fabrication of String Images", CGF 37(2):263–274, 2018. doi:[10.1111/cgf.13359](https://doi.org/10.1111/cgf.13359) |
| Thread art | A loose name for string art and for images made of stitches. Not a defined term. | No. | Seen only in titles, e.g. "Stitch Based Image Stylization for Thread Art Using Sparse Modeling" (search snippet only). |
| Line art | "Drawings in which forms are indicated primarily by lines, with few or no areas of continuous tone." | No. The Original builds tone from dots. Lines only add edges and the backdrop. | Getty AAT [300100194](http://vocab.getty.edu/aat/300100194). |
| Generative embroidery | Code that writes real machine-embroidery files. | No, but this is where creative coding meets real stitches. | p5.embroider, "A p5.js Library for Digital Embroidery pattern creation". <https://github.com/nkymut/p5.embroider> |
| "Point-lines" | Not a term. | It is only the Original's title ("Lily Point-Lines") and the title of its carnation copy. | [os]. No other use found (see Method). |

**What these communities call the look.** There is no single name. three.js calls the primitive "points" or a "point cloud". Forum showcases say "particles". Motion designers call linked points a "plexus". Strands get called "hairy" or "fur". "Thread" and "embroidery" are used descriptively, not as names of a technique.

## 3. Textile craft

RSN is the Royal School of Needlework's Stitch Bank. Its pages list many aliases for each stitch, which shows the names are not fixed.

| Term | What it is | Where it shows in the Original | Source |
|---|---|---|---|
| Silk shading (needle painting, thread painting, opus plumarium) | A technique for realistic, smoothly shaded images, "predominantly stitched with just one stitch: long and short stitch". RSN separates "natural" from "tapestry" shading. | The petal surfaces: dense small marks whose tone blends smoothly. | RSN, Silk shading. <https://rsnstitchbank.org/technique/silk-shading> |
| Long-and-short stitch | Long, medium and short straight stitches packed close to fill an area, so colours can blend. | Same as silk shading. | RSN. <https://rsnstitchbank.org/stitch/long-and-short-stitch> |
| Satin stitch | Straight stitches laid side by side for a smooth, solid fill, often for "leaves and petals". | No. Satin is smooth and glossy. The Original's surface is grainy. | RSN, <https://rsnstitchbank.org/stitch/satin-stitch>. Getty AAT [300400689](http://vocab.getty.edu/aat/300400689). |
| Split stitch | A back stitch in which each stitch pierces the one before it. Used for faces in Opus Anglicanum. | No counterpart. | RSN. <https://rsnstitchbank.org/stitch/split-stitch> |
| Stem stitch (crewel stitch, outline stitch) | Overlapping slanted stitches that make a "rope-like line". | No. A natural choice if stems ever get outlines. | RSN, <https://rsnstitchbank.org/stitch/stem-stitch>. Getty AAT [300400690](http://vocab.getty.edu/aat/300400690). |
| French knot | "A bold raised knotted dot", used alone, packed or scattered. | Each dot reads like a tiny knot. | RSN, <https://rsnstitchbank.org/stitch/french-knot>. Getty AAT [300310096](http://vocab.getty.edu/aat/300310096). |
| Seeding (seed stitch, speckling stitch) | Tiny straight stitches scattered in random directions. Denser seeding gives darker shade. | The speckles (110 darker ellipses per petal) and the brighter "sparkle" dots. | RSN. <https://rsnstitchbank.org/stitch/seeding-stitch> |
| Turkey rug stitch (Ghiordes knot, Turkey work) | Knotted loops "normally trimmed to create a pile like a carpet". Found in 17th-century stumpwork. | The fuzzy edges look like cut pile along each petal's margin. | RSN. <https://rsnstitchbank.org/stitch/turkey-rug-stitch> |
| Velvet stitch, plush stitch | Canvaswork stitches that leave loops or cut pile. | Same as turkey rug stitch. | RSN, <https://rsnstitchbank.org/stitch/velvet-stitch> and <https://rsnstitchbank.org/stitch/plush-stitch> |
| Punch needle | A hollow needle pushed through from the back of the fabric to form loops, cut or uncut. | Same pile look. | Getty AAT [300425092](http://vocab.getty.edu/aat/300425092) ("embroidery punches"). A TRC Leiden page was seen only as a search snippet. |
| Crewelwork | Embroidery in fine two-ply wool, often floral. It is a style, not a stitch. | No direct link. It is the style to search for when looking at floral wool embroidery. | Getty AAT [300061977](http://vocab.getty.edu/aat/300061977). RSN. <https://rsnstitchbank.org/technique/crewelwork> |

## 4. Botany and flower design

| Term | What it is | In the Original | Source |
|---|---|---|---|
| Parametric petal | A petal modelled as a surface pos(u, v) controlled by shape numbers. | Yes (see section 1). | [os]. ABOP ch. 5. |
| Floral-diagram modelling | Building a flower from a floral diagram (where each organ sits) plus rules for how flowers branch (the inflorescence). | No. The Original fixes 3 outer and 3 inner tepals in code. | Ijiri, Owada, Okabe & Igarashi, "Floral diagrams and inflorescences: interactive flower modeling using botanical structural constraints", ACM TOG 24(3):720–726, 2005. doi:[10.1145/1073204.1073253](https://doi.org/10.1145/1073204.1073253) |
| Phyllotaxis, golden angle | Phyllotaxis is how organs are arranged around a stem. Vogel's model puts seed n at n × 137.5° and at a radius that grows with √n, which reproduces a sunflower head. | No. The lily uses two whorls of three, 60° apart. The carnation copy uses five whorls of 5, 8, 11, 14 and 17 petals. | Vogel, "A better way to construct the sunflower head", Mathematical Biosciences 44(3–4):179–189, 1979. doi:[10.1016/0025-5564(79)90080-4](https://doi.org/10.1016/0025-5564(79)90080-4). ABOP ch. 4 "Phyllotaxis". |
| L-system | A string-rewriting grammar for plant growth, drawn with turtle graphics. | No. | ABOP. <http://algorithmicbotany.org/papers/abop/abop.pdf> |
| Rose curve (rhodonea) | The polar curve r = a·cos(nθ). Odd n gives n petals; even n gives 2n. Guido Grandi named it between 1723 and 1728. | No. The petals are surfaces, not polar outlines. | MathWorld, "Rose Curve". <https://mathworld.wolfram.com/RoseCurve.html> |
| Superformula | Gielis's generalisation of the superellipse. A few numbers give many natural outlines, flowers among them. | No. | Gielis, "A generic geometric transformation that unifies a wide range of natural and abstract shapes", Am. J. Bot. 90(3):333–338, 2003. doi:[10.3732/ajb.90.3.333](https://doi.org/10.3732/ajb.90.3.333) |
| Floral formula | A one-line code for a flower: its symmetry, then the count in each whorl of organs. Brackets mark fused parts, and a mark on G shows where the ovary sits. | No, but a formula states what a Species has to draw. | Prenner, Bateman & Rudall, "Floral formulae updated for routine inclusion in formal taxonomic descriptions", Taxon 59(1):241–250, 2010. doi:[10.1002/tax.591022](https://doi.org/10.1002/tax.591022) |
| Floral diagram | A plan view of where a flower's organs sit. | Same as floral formula. | Ronse De Craene, *Floral Diagrams*, Cambridge University Press, 2010 (2nd ed. 2022). |
| Plane-shape terms | Agreed names for leaf and petal outlines, such as lanceolate and ovate. | None used, but they could name petal width profiles. | Systematics Association Committee for Descriptive Terminology, "Terminology of simple symmetrical plane shapes (Chart 1)", Taxon 11(5):145–156, 1962 (citation via a glossary site). |

**The two formulas.** Both are derived from family and genus descriptions. No source found gives them for these exact genera.

- **Lily (*Lilium*):** ✱ P3+3 A3+3 G(3), ovary superior. That is radial symmetry, 6 tepals in two whorls of 3, 6 stamens in two whorls, and 3 fused carpels. Sources: the University of Illinois "Digital Flowers" Liliaceae formula, ⚥ Ca3 Co3 A6 G(3) (<https://www.life.illinois.edu/help/digitalflowers/Liliaceae/1.htm>), and the ANBG Liliaceae description (<https://www.anbg.gov.au/angio/liliacea.htm>).
- **Carnation (*Dianthus*, wild form):** ✱ K(5) C5 A5+5 G(2), ovary superior. That is a tube of 5 fused sepals, 5 petals, 10 stamens and 2 carpels (2 styles). Sources: the Illinois Caryophyllaceae formula, ⚥ Ca(5) Co5 A10 G(2–5) (<https://www.life.illinois.edu/help/digitalflowers/Caryophyllaceae/1.htm>), and VicFlora's *Dianthus* page (<https://vicflora.rbg.vic.gov.au/flora/taxon/0f4bb01a-198a-4051-b55a-7948434fa11a>). Double cultivars have about 25–87 petals ([bl]).

## Is there a standard?

| Area | Standard? | Who, and status on 2026-12-04 | Matters here? |
|---|---|---|---|
| The thread look | **No.** No spec, no standards body and no settled name. | — | The project names it (see below). |
| WebGPU API | Yes. | W3C Candidate Recommendation Draft, 16 November 2026. <https://www.w3.org/TR/2026/CRD-webgpu-20261116/> | Yes. Points are 1 pixel and line drawing is loosely defined. |
| WGSL | Yes. | W3C Candidate Recommendation Draft, 28 November 2026. <https://www.w3.org/TR/2026/CRD-WGSL-20261128/> | Yes, as WebGPU's shading language. |
| WebGL 2.0 | Yes. | Khronos. "Derived from OpenGL ES 3.0". The spec page shows version 2.0.0 and a June 2026 editor's draft. <https://registry.khronos.org/webgl/specs/latest/2.0/> | Yes, as the fallback ([tw]). |
| glTF 2.0 | Yes, international. | Khronos. Published as ISO/IEC 12113:2022 in July 2022 ([Khronos press release](https://www.khronos.org/news/press/khronos-gltf-2.0-released-as-an-iso-iec-international-Standard)). The `KHR_gaussian_splatting` extension is "Ratified by the Khronos Group" and falls back to a plain point cloud ([README](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_gaussian_splatting)). | No, unless models get exported. |
| PLY | De facto only. | "Polygon File Format, also known as the Stanford Triangle Format". No standards body. <https://paulbourke.net/dataformats/ply/> | No. |
| LAS / LAZ | Yes, an industry standard. | ASPRS: "the remote sensing industry's most widely used file format for point cloud data". LAS 1.4 R16 and LAS 1.5 R00 came out in August 2025 (<https://github.com/ASPRSorg/LAS>). The OGC approved LAZ 1.4 as a Community Standard in 2026. | No (lidar data). |
| E57 | Yes. | ASTM E2807, "Standard Specification for 3D Imaging Data Exchange, Version 1.0", latest reapproval E2807-11(2026). <https://store.astm.org/standards/e2807> | No (3D scanner data). |
| ISO 4915:1991 | Yes, but for seams. | "Textiles — Stitch types — Classification and terminology". It covers stitch types "used in hand- and machine-sewn seams", in six classes (100 to 600). It does not cover decorative embroidery. [Preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+4915-1991.pdf). | No. |
| Hand-embroidery stitch names | **No.** | Recorded by teaching bodies and museums (RSN Stitch Bank, Getty AAT). Aliases vary. | Vocabulary only. |
| Machine-embroidery files (DST, PES and others) | **No open standard.** | Vendor formats (Tajima DST, Brother PES), documented by reverse engineering ([EduTechWiki](https://edutechwiki.unige.ch/en/Embroidery_format)). Ink/Stitch, a GPL-3.0 Inkscape extension, reads about 40 of them and writes several, including DST and PES ([file formats](https://inkstitch.org/docs/file-formats/)). | No. |
| Botanical names | Yes. | ICN, Madrid Code (2025), from the Madrid congress of July 2024. It replaces the Shenzhen Code (2018). <https://www.iaptglobal.org/madrid-code-online> | For writing species names in docs. |
| Cultivar names | Yes. | ICNCP, 9th edition (2016), Art. 14.1: "Cultivar status is indicated by enclosing the cultivar epithet within single quotation marks. Double quotation marks and the abbreviations cv. and var. are not to be used". So write *Lilium* 'Star Gazer', the registered spelling ([bl]). [PDF](https://www.publicgardens.org/wp-content/uploads/2018/09/scriptahorticulturae18.pdf). | Yes, in docs and on-screen text. |
| Flower colour | A de facto reference. | RHS Colour Chart, "a standardised referencing system of 920 shades", 6th edition (2015) ([RHS press release](https://www.rhs.org.uk/press/releases/rhs-reveals-top-plants-to-match-pantone%E2%80%99s-colo-(1))). US plant patents give colours as RHS codes ([bl]). | Yes. [bl] gives the target colours as RHS codes. |
| Floral formulas and diagrams | Conventions, not a formal standard. | Prenner et al. 2010; Ronse De Craene 2010 and 2022. | Optional, for describing a Species. |
| Plane-shape terms | A published recommendation. | Systematics Association, 1962. | Optional. |

## Names to use in this project

These are proposals only. GLOSSARY.md is unchanged. The glossary already fixes **thread look** and avoids "fur", "glow" and "particle effect".

| Thing | Proposed name | Why | Avoid |
|---|---|---|---|
| One opaque square mark on a surface | **dot** | Plain, and no other field claims it. In WebGPU "point" means a 1-pixel primitive, which misleads once dots are drawn as quads. "Particle" suggests a particle system. | point, particle, splat |
| The fuzzy edge strands, as a set | **fringe**, with one line called a **strand** | "Fringe" is the ordinary word for loose threads along an edge, and it doesn't suggest an animal. | fur, hair, fuzz |
| The faint lines behind the bouquet | Keep **Backdrop**; call one line a **backdrop thread** | The glossary entry already calls them "threads". "Plexus" is the outside name for the look. | connection, CONN, background lines |
| The overall style | Keep **thread look** | Already in the glossary. When writing for outsiders, "point-based NPR" names the technique. | point-lines, particle effect, fur, glow |
| A petal's shape function | **petal surface**, with **u** (base to tip) and **v** (edge to edge, −1 to 1) | Matches the Original's parameters and the graphics term "parametric surface". | mesh (there isn't one) |
| Darker markings on a petal | **speckles** | Matches the glossary's "speckled markings". | — |
| Random brightness per dot | **grain**, plus **sparkle** for the brighter 4% | The Original's own words for these. | noise |
| Time-based movement | **wobble** (surface), **sway** (strand tips and camera), **breathing** (strand length) | Short names for the three motions in the Original. | animation, physics |

## Module map

A proposed split: the Species supplies surfaces, colours and markings, and the Renderer turns them into dots and fringe.

| Term | Module |
|---|---|
| petal surface (u, v) | Petal toolkit, used by Species |
| speckles, palette, RHS colour codes, cultivar name | Species |
| whorls, phyllotaxis, floral formula | Species (Petal toolkit for petals around a centre) |
| dot (sampling, size, shape, depth) | Renderer |
| fringe and strands | Renderer (strand count and length could be Species settings) |
| grain, sparkle, baked Lambert lighting | Renderer |
| blending, depth write, alpha-to-coverage | Renderer |
| backdrop threads | Backdrop |
| wobble, sway, breathing | Motion |
| bloom positions, facing, root | Arrangement |

## Method

- Took the Original's technique from [os] and the WebGPU and three.js limits from [tw]. Did not re-read the Original's code. No code from the Original or its copies is in this note.
- Read primary sources directly: the W3C WebGPU spec (downloaded and searched), the Khronos WebGL 2.0 page, the glTF ISO press release and the `KHR_gaussian_splatting` README, the ASPRS LAS repo, the ASTM E2807 page, Ink/Stitch docs, RSN Stitch Bank pages, Getty AAT records (through its SPARQL endpoint), the Met essay, the Processing Foundation site, the ICNCP 9th edition PDF, the IAPT Madrid Code page, ANBG, VicFlora, the Illinois formula images, MathWorld, the Karl Sims site, the two NVIDIA GPU Gems chapters, and the project pages for Levoy & Whitted, Lengyel et al., Zwicker et al. and Chen et al.
- **Seen only as search snippets or secondary records:** the Gooch & Gooch book; the Secord DOI (not listed here; the preprint was used); Everitt 2001; the Yang & Sun embroidery papers; the three.js forum thread names; the "thread art" paper title; the ISO 4915 class list (from a third-party summary; ISO's page blocked the fetch); the glTF ISO number (from the Khronos press release; ISO's page blocked the fetch); the TRC Leiden punch-needle page; the Systematics Association 1962 citation; the Gouraud DOI (from reference lists). The Lambert scan is the 1892 German edition, not the 1760 Latin original. For ABOP, only the chapter titles were checked, not the chapter text.
- **Not found:**
  - No primary source for "brushed" or "felted" edges as an embroidery term.
  - No use of "point-lines" as a term outside the Original and its copies. This agrees with the searches in [os].
  - One search found no 2022–2026 SIGGRAPH or Eurographics paper on embroidery rendering.
  - No source gives floral formulas for *Lilium* or *Dianthus* directly. The two above are derived.
- **Fetches that failed:** the Tate pointillism page, ISO pages, the Library of Congress PLY page, a PMC article on the Madrid Code, the rsn.org.uk techniques page and the TRC Leiden page. Other sources were used instead.

[os]: https://github.com/phoneticallySAARTHaK/flower/blob/research/original-source/docs/research/original-source.md
[tw]: https://github.com/phoneticallySAARTHaK/flower/blob/research/threejs-webgpu-fallback/docs/research/threejs-webgpu-fallback.md
[bl]: https://github.com/phoneticallySAARTHaK/flower/blob/research/botany-lily-carnation/docs/research/botany-lily-carnation.md
