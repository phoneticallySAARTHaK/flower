# Is there a ready-made flower model or generator we could use?

Research for ticket #12. Researched 2026-12-04.

## Answer

**Build our own. Use a few existing projects as references only.**

Nothing we found fits. Four things decide it.

1. **No usable carnation model exists under a licence we want.** Every downloadable carnation on Sketchfab is CC-BY or CC-BY-SA, so it carries an attribution duty. Poly Haven and Smithsonian 3D are CC0, but neither has a lily or a carnation. We found no spray-form carnation anywhere.
2. **The only CC0 lilies are photogrammetry scans.** Photogrammetry means a mesh rebuilt from many photos. They are tiger and Siberian lilies, not Stargazers. Each is 0.3 to 1.1 million triangles. A scan is one fused skin. It has no separate petals and no clean petal edges, so we could not root strands on edges or swap parameters.
3. **No free procedural flower library exists for three.js.** The npm search returned no flower generator. The GitHub generators we found are 2D canvas, Unity, or raw WebGPU. None targets three.js with TSL (three.js Shading Language), and none has a lily or a spray carnation.
4. **A Species is data plus a surface function.** The Original already draws petals as parametric surfaces (a surface given by a formula over two coordinates, u and v). A carnation is another formula with ~65 to 87 petals, so changing species means changing parameters. A model library cannot do that. Each flower would be a separate asset, with no wilt, bud or variation.

What we can still take:

- **Ideas, from MIT projects.** See the table. Copying their code would bring a small MIT duty (keep the copyright notice). Reading them for ideas brings none.
- **`MeshSurfaceSampler` for an optional import path.** It exists in three.js r187 (see [Confirmed](#confirmed-meshsurfacesampler-in-r187)). We do not need it for parametric surfaces, because we can pick (u, v) directly. It is only useful if we later import a mesh.
- **A CC0 scan as a colour and shape check.** It has no attribution duty. It is not a Stargazer, so it is a loose check only.

### Best candidates

| Candidate | What it is | Licence | Fit | Verdict |
|---|---|---|---|---|
| [CC0 tiger lily scans on Sketchfab](https://sketchfab.com/3d-models/cc0-tiger-lily-lilium-lancifolium-36b6f1f3181a4fe1801aed4d0b06aca4) (also [this one](https://sketchfab.com/3d-models/ea70184ba52f4e998b61c6c92c12082f), [Siberian](https://sketchfab.com/3d-models/cb851e66c8674117b8c9ee13da686584), [Taiwan](https://sketchfab.com/3d-models/7bd37dfa1f0246e5a60749a007082a82)) | Photogrammetry scans of whole lily plants. 314k to 1.06M faces. | CC0, no credit | Wrong lily. Petals not separable (inferred, see below). No species swap. Too heavy for Vega unless decimated. | Optional visual reference only. |
| [Sketchfab "Single flower / Carnation"](https://sketchfab.com/3d-models/single-flower-carnation-red-1f051fc353e746869844ca45412c850b) (pocketpastel456) | Hand-modelled single carnation, 10,905 faces. Several colour variants. | CC BY 4.0, credit required | Light enough. Standard form only, no spray. Petal structure not checked. | Reject: attribution. |
| [Sketchfab "Carnation"](https://sketchfab.com/3d-models/carnation-915ecf2404004668befcd2e02b4a8c03) (akionux) | Single carnation, 11,638 faces. | CC BY-SA 4.0 | Same as above. | Reject: credit plus share-alike on any modified version. |
| Poly Haven models | CC0 model library, 522 models. | CC0, no credit | No lily or carnation. Only wildflowers and shrubs. | Not applicable. |
| Smithsonian 3D | CC0 museum scans. | CC0 | No lily or carnation (0 hits). Orchids only among flowers. | Not applicable. |
| [LingDong-/nonflowers](https://github.com/LingDong-/nonflowers) | Generates paintings of invented flowers in browser JavaScript. 2D canvas. | MIT (LICENSE file read) | 2D, so no direct reuse. Useful as an example of describing a flower by a handful of parameters. | Reference for parameter design. |
| [siliconjungle/inkwell-webgpu-flowers](https://github.com/siliconjungle/inkwell-webgpu-flowers) | Raw WebGPU flower field. GPU culling, curved petals, wind. | MIT (LICENSE file read) | Raw WGSL, not three.js or TSL. Its 60 fps figure is on Apple Metal 3, not Vega. | Reference for GPU patterns only. |
| [mattatz/unity-procedural-flower](https://github.com/mattatz/unity-procedural-flower) | Unity procedural flower mesh generator. Petals, leaves, growth animation. | MIT (LICENSE file read) | C# and Unity. Single bloom, parameter-driven, so the concept matches. Last push 2017. | Reference for petal parameters. |
| [openalea/lpy](https://github.com/openalea/lpy) (L-Py) | L-system plant modelling in Python. | Unclear. See Details. | Desktop authoring tool, not a web library. No ready lily or carnation. | Skip. |
| [algorithmicbotany/vlab](https://github.com/algorithmicbotany/vlab) | The Virtual Laboratory (vlab) plant-modelling environment. | GPL-3.0 | Desktop tool. No flower models shipped that we found. | Skip. |

## Details

### 1. 3D models

#### Sketchfab

I queried the Sketchfab public API (`api.sketchfab.com/v3`) for downloadable models and read each model's licence record. Licence is set per model, so it differs between uploads.

**Carnations.** Searching "carnation" returned about 15 flower models (the rest were games, a tank and a cat). All flower models are CC BY 4.0 except one CC BY-SA 4.0 (akionux). None is CC0. Face counts range from 8,868 to 2.09 million.

| Model | Faces | Licence |
|---|---|---|
| [Single flower / Carnation](https://sketchfab.com/3d-models/single-flower-carnation-red-1f051fc353e746869844ca45412c850b), five colours by pocketpastel456 | 10,905 | CC BY 4.0 |
| [Carnation](https://sketchfab.com/3d-models/carnation-5940c0dabc0448d8bc003280c62ebaa0) by sv.stats | 26,000 | CC BY 4.0 |
| [Carnation](https://sketchfab.com/3d-models/carnation-915ecf2404004668befcd2e02b4a8c03) by akionux | 11,638 | CC BY-SA 4.0 |
| [Grace Carnation!!](https://sketchfab.com/3d-models/14994bfadaa047e8915d2e54f806e6ba) | 8,868 | CC BY 4.0 |
| ["PHN Carnation" and "Carnation, BV-06"](https://sketchfab.com/3d-models/f0766c5df6c44083826f85917a41c3a1) by Cheer_Up_Ship | 365k to 2.09M | CC BY 4.0 |
| [Potted carnation](https://sketchfab.com/3d-models/78ec336851a94277aab633130b764654) variants (pocketpastel456) | 16,663 to 32,204 | CC BY 4.0 |

The pocketpastel456 "Single flower" description says it comes from a virtual flower shop. The sv.stats description calls it a first attempt at a flower model.

None of these is described as a spray carnation. Searches for "dianthus" and "clove pink" gave no extra flower models.

**Lilies.** Searching "stargazer" and "oriental lily" returned no Stargazer or Oriental lily flower. Matches were a game costume, a fish, a car and a lotus cluster. Searching "lilium" found these CC0 models, all by ffishAsia-and-floraZia:

| Model | Faces |
|---|---|
| [Tiger lily, Lilium lancifolium](https://sketchfab.com/3d-models/36b6f1f3181a4fe1801aed4d0b06aca4) | 314,054 |
| [Tiger lily (second scan)](https://sketchfab.com/3d-models/ea70184ba52f4e998b61c6c92c12082f) | 667,182 |
| [Tiger lily (Lilium lancifolium)](https://sketchfab.com/3d-models/b11d9f411194426bb16883aed176e4e6) | 454,846 |
| [Taiwan lily, Lilium formosanum](https://sketchfab.com/3d-models/7bd37dfa1f0246e5a60749a007082a82) | 680,076 |
| [Siberian lily, Lilium pensylvanicum](https://sketchfab.com/3d-models/cb851e66c8674117b8c9ee13da686584) | 1,064,901 |

The licence record for the first one reads "CC0 Public Domain. Credit is not mandatory. Commercial use is allowed." The model page's own text says "License: CC0".

I could not open the files. Sketchfab downloads need a login, so I did not check formats or petal structure. These are scans of real plants, and I infer they are one fused mesh without separate petals. That is the usual outcome of photogrammetry, but I did not confirm it for these models.

Other lily results were CC BY or worse:

| Model | Faces | Licence |
|---|---|---|
| [Lilium Auratum](https://sketchfab.com/3d-models/b791988b787149c3ae0782fa57b6121f) | 148,291 | CC BY |
| [Lilium (TahirNilin)](https://sketchfab.com/3d-models/cc518ec481154c51b1effbc67dd685ff) | 17,160 | CC BY |
| [Day 150: Lily](https://sketchfab.com/3d-models/0fb5137fda7e4278b8e23ffd60ce634b) | 13,525 | CC BY-NC-SA, so non-commercial and share-alike |
| [Lilies](https://sketchfab.com/3d-models/45755df496804cb7a36f6f32305b57a7) (hand painted) | 9,140 | CC BY |

**What the licences mean** (from Sketchfab's licence records):

- CC0 requires no credit.
- CC BY requires the author to be credited.
- CC BY-SA also requires modified versions to use the same licence.
- NC means non-commercial only.
- ND means no derivatives.

Sketchfab's own Standard licence applies to some free models too. It needs no credit, but it only lets you edit and share beyond personal use if you change the model significantly. We saw none in our carnation or lily results.

#### Poly Haven

All assets are CC0. The licence page says "Our assets are all licensed as CC0" and credit is not needed. I listed all 522 models through the Poly Haven API and filtered by name, tags and categories. There is no lily and no carnation. The flowers are wildflowers (celandine, dandelion, gazania and similar), meant as ground cover.

#### Smithsonian 3D

Models are CC0 and offered in glTF. I queried the Smithsonian Open Access API for 3D models matching "lilium", "lily", "carnation" and "dianthus". Result: 0, 1, 0 and 2 hits. The hits were corals and a crinoid (a sea animal), not flowers. The Smithsonian Gardens flower scans that turn up are orchids.

#### Poly Pizza, Kenney, Quaternius

- **Poly Pizza** is a low-poly site with CC0 and CC-BY 3.0 models. Its "lily" search returned lily pads, not flowers. I did not find a lily or carnation there. Its FAQ page returned 404, so I could not read its licence text.
- **Kenney Nature Kit** is CC0 with 330 assets. Its page lists tags tree, rock and foliage. It does not mention flowers.
- **Quaternius Stylized Nature MegaKit** is CC0 (FBX, OBJ, Blend, glTF). It has "35 plants and flowers", unnamed. A stylised pack will not look like a Stargazer lily or a carnation.

#### BlenderKit

Each creator picks either a "royalty-free" or a CC0 licence per asset. The BlenderKit licence docs say the royalty-free one does not let you resell the 3D models, even modified. I did not search its catalogue. Its asset pages need the Blender add-on or a login, so I could not check lily or carnation holdings.

#### CGTrader, TurboSquid, Free3D

Search results show lilies and carnations here, some free. They are not CC. CGTrader's Royalty Free Licence (read from its terms, section 21A) says a product may not be "sold, given, or assigned to another person or entity in the form it is downloaded". It also forbids "resale or redistribution" of any product from the site. This repo is public, so committing such a model file breaks that rule. One free3d carnation listing showed an "Editorial Only" licence. I did not check TurboSquid's terms.

#### Verdict on models

| Need | Result |
|---|---|
| CC0 Stargazer or Oriental lily | None found |
| CC0 carnation, standard | None found |
| Spray carnation | None found |
| Separate petals, UVs, clean edges | Not confirmed for any model. Could not download. Scans are very unlikely to have them. |

### Confirmed: MeshSurfaceSampler in r187

`MeshSurfaceSampler.js` exists in three.js at tag `r187` under `examples/jsm/math/`. The npm package `three@0.187.0` serves it and maps `three/addons/*` to `./examples/jsm/*`. It is MIT-licensed like three.js. The file has `setWeightAttribute`, `build`, `setRandomGenerator` and `sample(position, normal, color, uv)`. It picks random points on triangles weighted by area.

It would let us sample a mesh. Sampling alone does not find petal edges. A scan has no petal structure to detect. A hand-built mesh would need its petals as separate objects or marked edges, which I could not check.

### 2. Procedural flower generators and libraries

#### npm

The npm search for "procedural flower" and "threejs flower generator" returned font packages, CSS art and unrelated tools. No three.js flower generator. The closest generator is [`@dgreenheck/ez-tree`](https://github.com/dgreenheck/ez-tree), a **tree** generator for three.js (MIT, 1.8k stars). It shows the shape of a good three.js plant generator, but it makes no flowers.

#### GitHub (LICENSE read via the API)

| Repo | What | Licence | Notes |
|---|---|---|---|
| [LingDong-/nonflowers](https://github.com/LingDong-/nonflowers) | 2D painted flowers, JavaScript canvas | MIT | 658 stars, last push 2021 |
| [siliconjungle/inkwell-webgpu-flowers](https://github.com/siliconjungle/inkwell-webgpu-flowers) | WebGPU flower field | MIT | Raw WebGPU, not three.js. Its README says 126k visible flowers at 60 fps on Apple Metal 3 at 1440x900. No Vega or Linux numbers. |
| [mattatz/unity-procedural-flower](https://github.com/mattatz/unity-procedural-flower) | Unity petal generator | MIT | 262 stars, last push 2017 |
| [Platane/Procedural-Flower](https://github.com/Platane/Procedural-Flower) | Animated flower growth on 2D canvas | MIT | Last push 2024 |
| [tantaneity/bouquet-gen](https://github.com/tantaneity/bouquet-gen) | Unity bouquet generator, 12 species including "carnations with frilled petals" | MIT | See the note below. |
| [cristianglezm/FlowerEvolver-WASM](https://github.com/cristianglezm/FlowerEvolver-WASM) | C++ WebAssembly evolver of 2D/3D flowers | Apache-2.0 (file read) | Not looked into further. |
| [Wally869/Floraison](https://github.com/Wally869/Floraison) | Rust WebAssembly 3D flower generator | **None** | No licence file, so all rights reserved. Unusable. |
| [jpmadrigal07/flower-bloom](https://github.com/jpmadrigal07/flower-bloom) | three.js and Vite bloom animation | **None** | Unusable. |
| [alikim-com/lush](https://github.com/alikim-com/lush) | three.js trees and flowers | **None** | Unusable. |
| [anokhee/botanicals](https://github.com/anokhee/botanicals) | L-system flowers | **None** | Unusable. |

**On bouquet-gen:** its README says it began as an attempt to recreate a generative bouquet clip, and it has a Unity-only carnation. I read only the README and did not open its source. I do not know how it relates to the Original, and it needs Unity. Treat it as a README-level reference for how a bouquet might be composed. Other derivatives of the Original also exist. I excluded them and did not read them.

**Licence note for MIT code:** MIT lets us copy and change code, but copies must keep the copyright notice and licence text. That is a small attribution duty. Reading a project and writing our own code carries none.

#### Forum and demo projects

None of these states a licence, so none is reusable. Useful as ideas only.

- [Petals 2020](https://discourse.threejs.org/t/petals-2020-for-ny-contest/11623) by prisoner849: flowers and petals as point clouds, flowers scattered with `MeshSurfaceSampler`. No source link, no licence. It is the closest match to our look in three.js, and it shows the technique works.
- [Procedural flowers](https://discourse.threejs.org/t/procedural-flowers/22772) and the [ibiblio three.js flowers](https://ibiblio.org/e-notes/Splines/three.htm): cartoon flowers built by lathing (spinning a profile around an axis). The page has no licence or copyright statement.
- [Red Blob Games webgl-flowers](https://observablehq.com/@redblobgames/webgl-flowers): petals built in a vertex shader. The page returned HTTP 429, so I could not read its licence.
- [Digital Garden](https://discourse.threejs.org/t/digital-garden-a-four-season-flower-garden-three-js-webgpu-houdini-gltf/95709): three.js with WebGPU and WebGL2 fallback, plants made in Houdini and exported to glTF. The post says "The main garden implementation and production assets remain private." No licence.
- Two Codrops articles surfaced in search ([Still](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/) and [Garden Anomaly](https://tympanus.net/codrops/2026/08/06/garden-anomaly-a-tiny-webgpu-and-tsl-experiment/)). Both sit behind a bot check (HTTP 403). I could not read them or find a repo for either. Unverified.

#### Blender and similar tools

- **Sapling Tree Gen** is for trees. Its leaf options have no flower settings (per its manual and extension page).
- I scanned the name and tagline text of the Blender Extensions listing for flower-related words. The scan returned only two colour themes, so no free flower generator turned up. I do not trust the scan's coverage fully, as the API returned more entries than expected.
- Paid add-ons exist on Superhive or Blender Market. For example [Flower Creator](https://superhivemarket.com/products/flower-creator) is $15, GPL, for Blender 4.5+. It builds stylised flowers from one base petal and says it is not a scientifically accurate simulator. Output is a mesh for Blender, not a web library, and it is not free. I did not look at whether its output has a clear licence.
- **Houdini and SpeedTree:** not checked. Both are commercial.

#### Academic code

- **L-Py** ([openalea/lpy](https://github.com/openalea/lpy)): README says it is released under CeCILL, "compatible to the GNU GPL". Its README badge says GPL-3.0. The `LICENSE.txt` in the repo is an **empty file** (0 bytes on master). GitHub reports the licence as NOASSERTION. The terms are unclear, so I would not copy code from it. It is a desktop modelling tool in Python anyway.
- **vlab** (Virtual Laboratory, algorithmicbotany.org): its [GitHub repo](https://github.com/algorithmicbotany/vlab) is GPL-3.0. The vlab web page states no licence. It is an authoring environment for L-systems. We found no flower models shipped with it.
- **"Floral diagrams and inflorescences"** (Ijiri, Owada, Okabe and Igarashi, ACM Transactions on Graphics, 2005): I found no source code or project page. A floral diagram is a botanist's top-down chart of a flower's whorls (rings of petals, sepals, stamens). It is good background for the Species data model.
- **"Modeling Dense Inflorescences"** (Owens, Cieslak, Hart, Classen-Bockhoff and Prusinkiewicz, SIGGRAPH 2016): the [project page](https://www.algorithmicbotany.org/papers/inflorescence.sig16.html) links the PDF and videos only. No code or licence is mentioned. It covers petal modelling, including fused petals.

### 3. Similar look

I found no existing project that draws flowers as opaque points plus semi-transparent strands with an embroidery or thread look. Searches for "embroidery three.js", "thread shader" and "stitch shader" found nothing relevant.

Nearest matches:

| Project | Look | Licence | Use |
|---|---|---|---|
| Petals 2020 (prisoner849) | Flowers and petals as points, sampled on surfaces | none stated | Idea only. |
| [inkwell-webgpu-flowers](https://github.com/siliconjungle/inkwell-webgpu-flowers) | Painted petals, GPU wind | MIT | Idea for wind and performance measurement. |
| Digital Garden | Three.js WebGPU with WebGL2 fallback, flower garden | none stated, private source | Proof that WebGPU with WebGL2 fallback runs flowers in a browser. |

### Per-candidate judgement against the ticket's three questions

| Candidate | Swap species by data? | ~60 fps on Vega? | Both carnation forms? |
|---|---|---|---|
| CC0 lily scans | No. One fixed shape per file. | No, not as is. 0.3 to 1.1M faces. You would decimate, or sample a lower point count (a few hundred thousand points matches the Original's 373k, so it could work after sampling). | No carnation. |
| Sketchfab carnations | No. | Likely yes at 5k to 26k faces. Not measured. | Standard only, and the attribution duty makes them poor candidates. |
| nonflowers, mattatz | Yes in spirit (parameters drive shape), but they are 2D or Unity. | Not applicable. | Neither has spray form. |
| inkwell-webgpu-flowers | Five painted petal variants per species. Not a data-driven species system for our modules. | Unknown on Vega. | No. |

## Method

- **Tools:** web search, page fetch, the `gh` CLI (GitHub API), and `curl` on public JSON APIs.
- **Primary sources used:**
  - Sketchfab API v3 model records, for licence, face count and author.
  - Poly Haven's asset API and licence page.
  - Smithsonian Open Access API (with the public demo key).
  - GitHub's licence API and the actual LICENSE files for the repos in the table.
  - three.js tag `r187` on GitHub, and the `three@0.187.0` package on unpkg.
  - CGTrader's terms of service.
  - The Blender Extensions API.
  - Product pages for Kenney, Quaternius and Superhive.
- **Search terms:** for models, carnation, dianthus, clove pink, stargazer, oriental lily, lilium and lily flower. For code, "procedural flower", "flower generator", "flower three.js", "bouquet three.js", "L-system flower", MeshSurfaceSampler combinations, and thread/embroidery/stitch.
- **No personal details** went into any search or request.
- **The Original** (`divyashrma18/lily`) and its copies were not fetched, read or quoted.

### Could not verify

- **Model internals.** Sketchfab downloads need a login. I could not check formats, mesh structure, UVs or petal separation for any model. The scan-has-no-separate-petals point is an inference.
- **Poly Pizza.** Its FAQ returned 404, and its search page was not parsed. Licence text unread. I did not look for lily or carnation there beyond the search page.
- **BlenderKit's catalogue.** Not searched.
- **Red Blob Games page** (HTTP 429) and the **two Codrops articles** (HTTP 403). Not read.
- **TurboSquid and Free3D licence text.** Not read.
- **Blender Extensions scan.** Coverage uncertain, so I cannot say for certain there is no free flower add-on.
- **Frame rates.** None of these candidates was run on the target machine. Any 60 fps statement is from the project's own README, on other hardware.
- **Sketchfab results are a snapshot** from 2026-12-04. Authors can change a model's licence or remove it.
