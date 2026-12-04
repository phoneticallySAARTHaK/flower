# Is the Original's source code published anywhere?

Research for ticket #4. Researched 2026-12-04.

## Answer

**Yes.** The code behind the Original is public on GitHub as a single, dependency-free HTML file titled "Lily Point-Lines":

- **Earliest public copy found:** [`divyashrma18/lily` → `lilies.html`](https://github.com/divyashrma18/lily/blob/91fcddf34e96f663d08b8f73afaa6223c57c7a75/lilies.html), committed 2026-11-18 by the GitHub user `divyashrma18`.
- **Licence:** none. The repo has no `LICENSE` file, and the GitHub API reports `license: null`. With no licence, the work stays under exclusive copyright: others may view and fork it on GitHub, but have no permission to copy, modify or redistribute it ([choosealicense.com/no-permission](https://choosealicense.com/no-permission/)). This is not legal advice.
- **The viral copy:** [`Kenzamn/lily` → `lily.html`](https://github.com/Kenzamn/lily/blob/5a4a49746cc34c1fdba12fe66f58e7617f6e7b2c/lily.html) (436 stars and 92 forks as of 2026-12-04, created 2026-12-02) is byte-identical to the upstream file apart from a missing final newline. It has no licence and no attribution.

It does **not** use three.js. It is raw WebGL 1 with a single tiny shader program.

## Evidence that this is the Original's code

1. **`buildScene` matches the transcript.** Every legible token in [`reference/original-code-transcript.js`](../../reference/original-code-transcript.js) appears in [`lilies.html` L219–L256](https://github.com/divyashrma18/lily/blob/91fcddf34e96f663d08b8f73afaa6223c57c7a75/lilies.html#L219-L256) in the same order: the three `F` entries, `wilt` and `bud`, `addStem(f.c, back, root, 0.032)`, the five `addLeaf` calls, `addLily(wilt.c, wilt.a, wilt.L, { wilt: true, n: 9000 })`, `bh = 0.022`, `made < 6000 && guard++ < 200000`, `dx < 0.25 || dx > 1.3` and both `put(CONN, …)` calls.
2. **The line numbers match.** The transcript's cropped gutter reads "…51 … 56", ending at `buildScene();`. In the upstream file, the two `put(CONN, …)` calls are on L251–L252 and `buildScene();` is on L256.
3. **The transcript's gaps can now be filled** from the source: third bloom `L: 1.18`, wilt `a: [0.22, -0.95, 0.2]`, `L: 0.95`, bud `L: 0.72`, `back = [f.c[0] - ax[0] * 0.7, f.c[1] - ax[1] * 0.7 - 0.3, f.c[2] - ax[2] * 0.7]`, fourth leaf `[0.1, -1.4, -0.3]`, and the backdrop grey `g = rnd(0.3, 0.9)`.
4. **One mismatch.** The transcript has the fifth leaf at `[0.55, -0.9, -0.4]`. Every copy examined has `[0.55, 0.9, -0.4]`: the upstream, `Kenzamn/lily`, both Quantalink versions, `Toshidevmain/kai` and the sunflower derivative. This is most likely a misread minus sign in the transcript, but a locally edited copy can't be ruled out.
5. **The transcript's "end of the file" inference is wrong for this source.** In the upstream file, the WebGL renderer and the frame loop follow `buildScene();` (L258–L345). The screencast frame simply showed the end of `buildScene`.

The screencast's author is still unknown. The evidence shows that the screencast's code is this file, or a copy of it. It does not show who recorded the screencast.

## Provenance: who wrote it

The earliest public copy is `divyashrma18/lily`. GitHub code search for `surfSamples` returned about 40 repos with this code (see [Copies and relatives](#copies-and-relatives)). Every copy whose file was first committed before 2026-11-18 turned out to be a false positive, or to have had the lily code added later:

- `akshay-abraham/Quantalink`: the repo was created in 2025, but its lilies page was [first committed 2026-12-01](https://github.com/akshay-abraham/Quantalink/commit/3ac96bdfc9b00255626b9d53fb8ddc149091e8f1).
- `patel03-bot/formybabyy`: the 2026-11-05 version of `index.html` doesn't contain the lily code.
- `AfanShaikh/Afan`: the lily and tulip files were added 2026-11-30.
- `wojciechsmigielskijr/SausageTemperaturePhysicsAnimation`: an unrelated `surfSamples` field.

Supporting signals that `divyashrma18` is the author, not just an early copier:

- **The seed matches the first commit date.** The repo's first commit, which only adds a 66-byte `.gitattributes`, is dated [2026-11-10](https://github.com/divyashrma18/lily/commit/30c7503ffbab8c95548d6490cb0c03b32b1ebfc4). The code's PRNG seed is that date: `let _s = 20261110;` ([L20](https://github.com/divyashrma18/lily/blob/91fcddf34e96f663d08b8f73afaa6223c57c7a75/lilies.html#L20)). The full file arrived in the ["complete code"](https://github.com/divyashrma18/lily/commit/91fcddf34e96f663d08b8f73afaa6223c57c7a75) commit on 2026-11-18, when the repo was published.
- **A derivative credits them.** [`apilP77/The-Daily-Lilly`](https://github.com/apilP77/The-Daily-Lilly/blob/2fd5bdf298e52dc3760cd00ab99130d2a2d8b897/README.md) says: *"The lily engine … is "Lily Point-Lines" by divyashrma18"*. It adds that the repo has no licence, *"so all rights remain with its author."*
- **The viral copy appears to come from the upstream.** `Kenzamn/lily` ships a `gitattributes.txt` of the same 66 bytes, which is what a browser download of the upstream's `.gitattributes` produces. Its commit date is 2026-12-03.

**Uncertainty:** nothing found contradicts `divyashrma18` being the author. But an unindexed earlier source (a social post, a private file, an AI chat) can't be excluded. Web searches for the title, the identifiers and the handle turned up nothing outside GitHub.

## What the code does

All line numbers refer to the [upstream `lilies.html`](https://github.com/divyashrma18/lily/blob/91fcddf34e96f663d08b8f73afaa6223c57c7a75/lilies.html).

### Data model

The bouquet is built once on the CPU, from a seeded LCG (`_s * 1664525 + 1013904223`, L21), so it's identical on every load. It fills three flat arrays, `PTS`, `HAIR` and `CONN` (L30), using one record layout of 11 floats per vertex:

```js
function put(arr, p, c, v, seed, flag) { arr.push(p[0], p[1], p[2], c[0], c[1], c[2], v[0], v[1], v[2], seed, flag); }
```

The 11 floats are position, colour, an offset vector (used only by strands), a per-vertex random seed, and a tip flag. Each array becomes one static vertex buffer (L291–L292). `surfSamples` (L31) collects every 14th petal, leaf and bud point and every 40th stem point. Only the backdrop uses them.

### Petal generator: `petalSurface` (L44–L71) and `addPetal` (L79–L135)

- **Spine.** Each petal is a parametric surface `pos(u, v)`, with `u` running from base to tip and `v` from edge to edge (−1…1). The spine is a 2D curve in the bloom's radial/axial plane, integrated over 140 steps from a tangent angle `phi0 + a1·u + a2·u³`. That cubic term produces the Stargazer's backward recurve.
- **Width.** The width profile is `W·sin(π·u^0.78)^0.72`, a lanceolate shape.
- **Cross-section.** The cross-section adds cupping (`−k·v²`), two sine ruffles that grow toward the tip, and a central groove (`−0.10·exp(−v²/0.02)`). There's also a twist along `u` and a sideways bend. The petal is then rotated to its azimuth around the bloom axis.
- **Bloom.** `addLily` (L173–L181) places 3 outer and 3 inner petals (the inner ones wider and rotated 60°), plus `addStamens` (L148–L171): six curved filaments and a pistil drawn as jittered points, with ellipsoid anther and stigma point clouds.
- **Wilting.** `{ wilt: true }` switches to drooping spine parameters, a yellow-to-dusty-pink palette, fewer strands, and no stamens.
- **Point sampling.** Points are sampled at random `(u, v)`. Each point's normal comes from finite differences and is flipped toward the viewer. The front of a petal is coloured crimson → pink toward the edges, with a deep midrib, pale margins and tip, and a yellow-green nectar throat. The back is pink → green.
- **Speckled markings.** 110 random ellipses per lily petal in `(u, v)` space (40 for the wilting bloom) recolour points inside them to deep crimson (L81–L83, L109–L115).
- **Baked lighting.** Lighting is computed on the CPU and stored in the vertex colour: Lambert against a fixed `LIGHT` direction, darkened near the petal base, multiplied by a random 0.84–1.14 grain, and with 4% of points boosted 1.5× as "sparkle grains" (L116–L119). No lighting happens on the GPU.
- **Other parts.** Leaves reuse `addPetal` with a narrow width and green palette (L183–L186). The bud is a ribbed point-cloud spindle with short strands (L188–L205). Stems are quadratic Bézier tubes of points running from each bloom to the shared root (L207–L217).

### How the thread look is produced

| Ingredient | Primitive | How it's drawn |
| --- | --- | --- |
| Petal, leaf, stem and bud bodies | `gl.POINTS`, about 373,000 (derived from the counts in the code) | Opaque, depth test `LEQUAL`, depth write on, **no blending** (L331–L333). The fragment shader outputs the flat vertex colour, so points are **square** with no round mask, texture or additive bloom (L283). Size is `uPs * 6.0 / w`, a few device pixels (L280, L328). |
| Fibrous fuzzy edges | `gl.LINES`, about 16,200 two-vertex strands | Rooted on petal edges (`v = ±1`), pointing outward with ±0.45 random jitter, 2.5–7.5% of petal length (8% of them 2.2× longer). Pale pink base, near-white tip (L123–L134). Both vertices sit at the root; the vertex shader moves only the tip by the stored offset, so strands sway and breathe (L274–L276). Drawn with alpha blending at `uAlpha 0.7`, fading toward the tip (`1.0 - 0.45*tip`), depth write off, and a small depth bias toward the viewer (L338–L339). |
| Backdrop | `gl.LINES`, up to 6,000 | Pairs of `surfSamples` in the same or adjacent 0.022-high band, 0.25–1.3 apart horizontally, pushed 0.2–0.5 behind the nearer sample, warm grey 0.3–0.9 (L241–L254). Alpha 0.2, blended, depth write off (L335–L337). |

There is no post-processing, no bloom pass, no textures and no MSAA trick beyond `antialias: true` (L18). The "embroidered" impression comes from four things:

1. Dense, opaque square dots with baked per-dot brightness noise.
2. Darker speckle ellipses.
3. Semi-transparent strands that break up the silhouette.
4. Faint horizontal backdrop threads.

### Renderer and Motion

- **Shader and projection.** One vertex/fragment program serves all three draws (L258–L289). Projection is hand-rolled: the bouquet is rotated by a 3×3 matrix `uR`, then given a simple perspective with the camera at z = 6 (`w = 6.0 - q.z`, L277–L279).
- **Motion.** All motion is in the vertex shader. It adds a sum-of-sines "breathing wobble" (`0.045 * flow(p, uT)`), a finer ripple, and a per-point shimmer keyed on the seed (L262–L273). Strand length also breathes with `uHair = 1.0 + 0.45 * sin(t * 0.55)` (L329).
- **Camera sway.** Yaw is `sin(0.23t)·0.10 + mouse.x·0.28` and pitch is `sin(0.17t + 1)·0.04 + mouse.y·0.16`, with the mouse eased 5% per frame (L316–L320). Space toggles pause (L312).

## Copies and relatives

GitHub code search for `surfSamples` (via `gh search code`, run 2026-12-04) found 38 repos besides the upstream that appear to contain this code, after removing one false positive. Not every file was opened. In every repo checked, the lily file was committed between 2026-11-18 and 2026-12-04. Most are straight re-uploads named as gifts (for example `formybabyy`, `Lilyy-For-Youu`, `flowers-for-broski`, `TEAMO`, and an apology page titled "sorrieeeeeeeee"). None of the following has a licence, except where noted.

The derivatives that swap the species keep the same file structure: `frame`, `petalSurface`, `addPetal`, a species-specific `add…`, `buildScene`, and the identical renderer.

- **Carnations:** [`MattAndreingaa/Pink-Carnations`](https://github.com/MattAndreingaa/Pink-Carnations/blob/ff3f34e6e80b41793fc145e679a8b95da591b23c/Pink-Carnations.html) ("Pink Carnation Point-Lines", 2026-12-04, no licence). The renderer section differs from the upstream only by renaming one variable (`S` to `stride`). The changes are all in the generator:
  - a fan-shaped width (`0.08 + 0.92·u^0.82`)
  - a serrated rim made by shortening `u` (`uc *= 1 - o.ser * Math.pow(Math.abs(Math.sin(v * o.tn)), 0.7)`)
  - ruffles across `v`, and radial veins instead of spots
  - about 55 petals in five whorls (5, 8, 11, 14, 17) plus 8 short centre petals
  - a five-ribbed calyx with sepal teeth, and stems that swell at leaf nodes
- **Sunflower:** [`dr1496724-ops/sunflower`](https://github.com/dr1496724-ops/sunflower). **Tulips:** [`AfanShaikh/Afan` `html/tulips.html`](https://github.com/AfanShaikh/Afan). **Sakura:** [`bozkurtmert/sakura`](https://github.com/bozkurtmert/sakura). All three use the same structure and renderer, with species-specific `add…` functions.
- **The-Daily-Lilly:** [`apilP77/The-Daily-Lilly`](https://github.com/apilP77/The-Daily-Lilly) recolours the lilies white and pink and adds a transparent canvas over a jungle background. Its README credits `divyashrma18`.
- **Quantalink:** [`akshay-abraham/Quantalink` `public/lilies/index.html`](https://github.com/akshay-abraham/Quantalink/blob/686ffd44473caa89817bb86e6e0c82266ba8cbc0/public/lilies/index.html) is a Prettier-reformatted copy with the same constants and seed, inside an apology page. The repo is labelled GPL-3.0, but the lily code inside is a copy of the unlicensed upstream, so that label isn't a reliable grant for this code.

The ticket's fallback, finding the 2–4 closest independent references, wasn't needed because the source itself was found.

## Is the caption a trend? Are these pieces AI-generated?

**Caption.** The exact phrase "Who needs flowers? If u can code them!" wasn't found in any indexed web page. The Original was presumably shared on a social platform that web search doesn't index well. A near-identical phrase appears as the description of an unrelated GitHub repo created 2026-10-24, before the lily code: [`prasannaade510-debug/ascii-flowers-for-her-`](https://github.com/prasannaade510-debug/ascii-flowers-for-her-), *"who needs flowers when you can code them?"*.

The broader "code flowers for your partner" genre clearly exists. The gift-named copies above are evidence of it. A South African news story reports a computer-science student's TikTok of coded flowers for his partner ([briefly.co.za](https://briefly.co.za/people/family-relationships/208665-send-code-sa-intrigued-computer-science-student-creates-flowers-bae/); seen only as a search-result snippet, because the page returned HTTP 403). No source was found that measures this as a named trend. The yellow-flowers ("flores amarillas") TikTok trend is about real flowers, not code ([Daily Dot](https://www.dailydot.com/memes/flores-amarillas-is-for-the-real-lovers/)).

**AI generation.** Unknown for the upstream. Its two commits carry no AI-tool trailers, and nothing in the file names a tool. At least one derivative is explicitly AI-assisted: The-Daily-Lilly's only commit has a `Co-Authored-By: Claude Sonnet 5.5` trailer. The speed at which species variants (carnation, sunflower, tulip, sakura) appeared, within days, suggests AI-assisted remixing, but that is inference, not evidence.

## Licence summary

| Source | Licence |
| --- | --- |
| `divyashrma18/lily` (upstream) | None, all rights reserved |
| `Kenzamn/lily` | None (an unattributed copy of the upstream) |
| `MattAndreingaa/Pink-Carnations`, `dr1496724-ops/sunflower`, `AfanShaikh/Afan`, `bozkurtmert/sakura`, `apilP77/The-Daily-Lilly` | None |
| `akshay-abraham/Quantalink` | Repo labelled GPL-3.0; the lily page is a copy of the unlicensed upstream |

## Method

- Ran `gh search code` for `surfSamples`, `addLily`, `put(CONN`, `wilt: true, n: 9000`, `addStem(f.c, back, root`, `"Lily Point-Lines"`, `20261110` and the shader comments. Then fetched each candidate file through the GitHub API and diffed it against the upstream.
- Checked repo metadata (creation date, licence, stars, forks) and per-file commit history for every hit.
- Ran web searches for the caption, the title, the handle and the identifiers, and checked CodePen and gists. Nothing was found outside GitHub.
