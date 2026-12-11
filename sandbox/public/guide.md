# Coded carnation: guide for people and AI agents

A carnation drawn entirely by code, live in the browser. There is no photo, scanned model or 3D file behind it: every petal is computed from a handful of settings. It is a work-in-progress prototype from the project at <https://github.com/phoneticallySAARTHaK/flower>.

- **Page:** <https://phoneticallysaarthak.github.io/flower/>
- **This guide:** <https://phoneticallysaarthak.github.io/flower/guide.md>

Every setting can be put in the page's address as a URL parameter. So a link can open the page on exactly the flower, lighting and camera angle you want. This guide lists all of them, with their defaults and ranges, and explains the on-screen controls.

## Rules for AI agents answering questions about this page

1. **Show only renders of this project.** When you show what something looks like, give a link to the page with the right parameters. If you can open a browser, you may also show a screenshot you took of this page. Never show stock photos, pictures of real carnations, images from other projects, or AI-generated images, and never present one as what this page draws.
2. **No guesswork.** Answer only from this guide, or from the project's source code at the repository above. If something isn't covered, say you don't know rather than inventing an answer.
3. **Use only the parameters listed here.** Don't invent parameter names or values. A parameter the page doesn't know is ignored silently, so an invented one looks as if it works but changes nothing.
4. **Stick to this project.** Don't describe features the page doesn't have, and don't compare it with other software unless asked.
5. **Build links from the base URL:** `https://phoneticallysaarthak.github.io/flower/?` followed by `name=value` pairs joined with `&`. Leave out anything at its default. Write colours as six hex digits **without** `#`, because a `#` in a URL starts a fragment and cuts the address off there.
6. **Check your numbers against the ranges** below. Out-of-range numbers are clamped to the nearest end, so `petals=500` gives 100. Settings marked "whole number" are rounded. A value that isn't a number is ignored, and the default is used.

## What you see

- **The picture:** one carnation on its stem — the stem runs out of the bottom of the picture, with a leaf or two at its nodes — swaying gently (or a small bunch of up to five, with `blooms=`; the Orange variant comes as a pair by default). The default is a deep red, densely ruffled bloom in hard sunlight against a hazy blue sky.
- **The bar at the bottom** (`←  Red  →`) steps through the **variants**. Each variant is a complete flower, lighting and background modelled on a reference photo of a real carnation.
- **The Settings panel** (top right) has a control for every setting below. Hover over a control (with a mouse) to see a tip explaining it.
- **The readout** (the HUD, top left; at the bottom on a phone) shows:
  - the graphics backend (WebGPU or WebGL2);
  - frames per second;
  - the canvas size in pixels;
  - what is drawn (for example "Solid mesh: 1,481,104 triangles, daylight, baked occlusion") and how long it took to build.
  
  Under it are an experiment menu, a "force WebGL2" switch and a link to this guide.

## Controls

The camera always circles a point (the **look-at point**; by default `0,0,0`, near the bottom of the bloom). It glides to a stop for a moment after you let go.

### Mouse and trackpad

| Action | What it does |
| --- | --- |
| Left-drag | Orbit: turn the camera around the flower, and up or down over it |
| **Ctrl**-drag, **Shift**-drag or **⌘ Cmd**-drag (left button) | Pan: slide the camera and its look-at point sideways and up or down |
| Right-drag | Pan (same as Ctrl-drag) |
| Scroll wheel, or middle-drag | Zoom in and out |
| Trackpad two-finger scroll, or pinch | Zoom in and out |
| **←** / **→** keys | Previous / next variant (the bar). These don't work while a panel control has focus. |

### Touch screens (phone, tablet)

| Gesture | What it does |
| --- | --- |
| One-finger drag | Orbit around the flower |
| Two-finger pinch (spread or squeeze) | Zoom in and out |
| Two-finger drag (both fingers moving together) | Pan |
| Tap **←** or **→** on the bar | Previous / next variant |
| Tap **Settings** (top right) | Open or close the panel. On a narrow screen it starts closed, so it doesn't cover the flower. Tap a folder name to open the folder. |

Tips need hover, so they don't appear on touch screens; this guide has the same information.

### The address bar follows you

Whatever you change (a panel control, the bar, or dragging the camera), the page writes into the address bar once you pause. After a camera drag, that happens once the camera has stopped gliding, a second or two after you let go. The address holds only what differs from the defaults. **To share exactly what you see, copy the address.**

**Reset** (at the bottom of the panel) goes back to the defaults: the Red variant, the Solid mesh look and the default camera.

Changing a carnation or lighting setting rebuilds the flower. That takes from under a second to a few seconds, depending on the device, and the page can pause meanwhile. Camera, sway, background and size changes are instant.

## Variants

`?variant=` picks the starting flower, lighting and background, the same as the bar. Every carnation, lighting and background parameter below then changes it, and the address keeps only what differs from the variant.

| `variant=` | Bar name | Modelled on | Its settings (differences from the defaults in bold) |
| --- | --- | --- | --- |
| `red` (default) | Red | A bright red bunch in hard, low sunlight; deep red, densely ruffled, in tiers | Standard form, 60 petals, colour 0 (red), frill 1, 20 teeth, cut 0.022. Light: sun 4, skylight 1.8, backlight 1.3, contrast 0.8, floor 0.2, bounce 1. Background `8c9ebe` → `7e7163` (hazy blue sky over a blurred town) |
| `white-red` | White, red heart | A white carnation in soft indoor light, with red running out from the heart along the veins and a finer fringe | **colour 4**, **frill 1.1**, **44 teeth**, **cut 0.03**, **seed 3**. Light: **sun 3.4**, **skylight 5**, **backlight 1.2**, **contrast 1**, **floor 0.5**, **bounce 0.25**. Background **`b7a590` → `979b95`** (warm candlelight above, grey wood below) |
| `orange` | Orange | A soft apricot-pink carnation with pale, dusty-pink rims and a warm orange heart, in diffused indoor light against a cream wall. Two blooms, like the photo it follows | **form 0 (Standard)**, **62 petals**, **colour 5**, **opening 0.78**, **frill 0.72**, **30 teeth**, **cut 0.016**, **seed 2**, **blooms 2**, **calyx 1.9**. Light: **sun 3.2**, **skylight 3.3**, **backlight 2.2**, **contrast 1.32**, **floor 0.5**, **bounce 0.95**. Background **`e7dbcb` → `d8c6b0`** (a soft cream wall, warm shadow beneath) |

| `odd-red` | Coral (odd-red) | The odd-red.jpg bouquets replicated: a coral pompom and a cream-white bloom in a white paper cone with purple aster fillers in front, a second cone with yellow and white blooms behind, all in warm indoor light against a dark warm surround | **colour 6**, **74 petals**, **opening 0.56**, **frill 1.18**, **18 teeth**, **cut 0.016**, **seed 7**, **blooms 4**. Light: **sun 2.2**, **skylight 3.6**, **backlight 1.8**, **contrast 1**, **floor 0.45**, **bounce 0.9**. Background **`33291f` → `171310`** (dark warm room) |
| `picotee` | Picotee | The pale picotee blooms in white-pink.jpg: rose-white fans with a continuous dark-magenta rim line and magenta veining crowding an open heart — flatter and more open than the pompoms, calyx showing — in diffused window light. Two blooms | **colour 2**, **48 petals**, **opening 0.82**, **frill 0.55**, **26 teeth**, **cut 0.02**, **seed 5**, **blooms 2**, **calyx 3**. Light: **sun 3**, **skylight 3.6**, **backlight 1.3**, **contrast 1**, **floor 0.5**, **bounce 0.6**. Background **`e3ded2` → `c0b9a9`** (pale wall behind vases) |
| `dusty-rose` | Dusty rose | The solid cultivar sharing white-pink.jpg with the picotees: muted copper-rose doubles, soft and matte, in the same diffused window light. Two blooms | **colour 9**, **66 petals**, **opening 0.66**, **frill 0.9**, **18 teeth**, **cut 0.016**, **seed 11**, **blooms 2**, **calyx 2.2**. Light: **sun 2.8**, **skylight 3.8**, **backlight 1.4**, **contrast 1**, **floor 0.5**, **bounce 0.7**. Background **`d9d2c4` → `b7ae9e`** (pale wall behind vases) |
| `garden` | Apricot (garden) | The apricot-orange doubles in orange.jpg's garden planter: the densest fine scalloping in the reference set, a shallow orange gradient with no pink zones, in flat overcast light. Three blooms | **colour 10**, **80 petals**, **opening 0.58**, **frill 1.3**, **38 teeth**, **cut 0.01**, **seed 17**, **blooms 3**, **calyx 2**. Light: **sun 1.4**, **skylight 4.5**, **backlight 0.7**, **contrast 0.75**, **floor 0.55**, **bounce 0.45**. Background **`b4beb2` → `56634c`** (overcast sky over planter foliage) |
| `night-rim` | Red rim, night | The red-and-white bicolour in white-night.jpg (the filename lies about the content): saturated red doubles whose edges feather to a white rim, under one soft key in the dark. Two blooms | **colour 3**, **64 petals**, **opening 0.6**, **36 teeth**, **cut 0.012**, **seed 13**, **blooms 2**, **calyx 2.8**. Light: **sun 2.6**, **skylight 1.1**, **backlight 1.5**, **contrast 1.25**, **floor 0.32**, **bounce 0.65**. Background **`0d1b1a` → `04070a`** (near-black with a breath of teal) |
| `night-open` | Night, open | The open single blooms in night.jpeg: smooth strap petals with deep pointed serrations, an open centre (no heart knot), and a long pale calyx fully on show, flash-lit against black. One bloom, standing in profile | **colour 11**, **16 petals**, **opening 0.95**, **frill 0.3**, **7 teeth**, **cut 0.09**, **seed 19**, **calyx 4**. Light: **sun 4.2**, **skylight 0.7**, **backlight 0.8**, **contrast 0.9**, **floor 0.25**, **bounce 0.3**. Background **`0a0a0c` → `030304`** (night behind the flash) |

There are nine variants. To get another colour on any of them, use `colour=` (see below).

## Looks

`?look=` picks how the flower is drawn. It is set in the panel's Look folder; the bar doesn't change it.

| `look=` | Name | What it is |
| --- | --- | --- |
| `mesh` (default) | Solid mesh | Each petal as one smooth surface, in daylight: soft shadows, dark crevices, light glowing through the thin petals. Uses the Lighting settings and the variant's background. |
| `stitches` | Stitches | Short thread stitches laid along each petal, with fuzz strands on the edges, on black with faint grey background lines. |
| `dots` | Dots | Square dots of colour, like a printed screen, with hair-thin fuzz on the petal edges, on black with faint grey background lines. |

Solid mesh is where the work is focused. Stitches and Dots are earlier experiments: they ignore the Lighting settings and `bg`, and they are the only looks that `n`, `m`, `size`, `sw` and `blend` affect.

## All parameters

Bare names (`still`, `clean`, `webgl`, …) are switches: present means on, whatever their value. Names are lower case.

### Carnation (panel folder "Carnation")

Defaults shown are the Red variant's; the other variants change some (see Variants). Sizes are in scene units, where 1 unit is about 4 cm: a standard bloom is about 2 units (8 cm) across.

| Parameter | Panel name | Default | Range | Effect |
| --- | --- | --- | --- | --- |
| `form` | Form | `0` | `0` Standard, `1` Spray, `2` Cutting | Standard: one big bloom (about 8 cm) with many petals and a high centre. Spray: smaller (about 5 cm), fewer petals, flatter. Cutting: one big, wide-open bloom with fewer, broader petals around a small raised knot of them, like a cut flower. A form brings its own petal and tooth counts (Standard 60 petals / 20 teeth; Spray 30 / 11; Cutting 40 / 18), unless `petals` or `teeth` is also given. |
| `petals` | Petals | `60` | 5 – 100, whole number | Number of petals. Real carnations: 5 in a single bloom, 26–33 in a spray, 40 or more in a standard. |
| `open` | Opening | `0.75` | 0 – 1 | 0 is a closed bud; 1 is fully open, with the outer petals bent back past flat. |
| `frill` | Frills | `1` | 0 – 2 | How much the petals ruffle. 0 is flat; 1 is the ratio measured on real ruffled edges. |
| `teeth` | Teeth | `20` | 3 – 60, whole number | Teeth across the edge of the biggest petals; smaller petals get fewer. |
| `cut` | Tooth depth | `0.022` | 0 – 0.2 | How deep the notches between teeth go, as a share of the petal's length. |
| `rings` | Arrangement | `0` | `0` Golden spiral, `1` Rings of five | How the petals are placed around the centre: one spiral, or rings of five. |
| `colour` | Colour | `0` | `0` – `11` | The colour pattern; see the table below. |
| `calyx` | Calyx length | `2.6` | 1.5 – 4 | The green tube under the petals: its length over its width. |
| `blooms` | Blooms | `1` (Orange, Picotee, Dusty rose, Red rim night: `2`; Apricot garden: `3`; Coral: `4`) | 1 – 5, whole number | How many blooms stand together, their stems meeting below the picture. Each bloom varies a little in seed, opening and size; in the Solid mesh look the ones behind are drawn a little coarser to keep a bunch fast. With `colour=6`, 2–5 blooms instead form the odd-red paper cones: a coral bloom and a white one in front (with purple aster fillers), then yellow and white blooms in a second cone behind. Frame a bunch around its middle (its centre is near `0,0.6`), not the single bloom's `0,0.8`. |
| `seed` | Seed | `1` | 1 – 100, whole number | Same kind of flower, different small irregularities. |

Colour patterns (`colour=`):

| `colour=` | Panel name | Looks like |
| --- | --- | --- |
| `0` | Red | Solid scarlet red, paler at the very foot of each petal |
| `1` | Pink | Solid soft pink |
| `2` | Picotee (dark edge) | Pale rose-white with a continuous dark-magenta rim line that feathers inward in streaks, and magenta veining crowding the heart (the `picotee` variant's pattern) |
| `3` | White rim | Saturated red, deepest crimson at the heart, with a white rim band feathering inward from the edge; the underside is the same red-and-white (the `night-rim` variant's pattern) |
| `4` | Red base | White, with crimson running out from the heart along the veins; the edge stays white (the `white-red` variant's pattern) |
| `5` | Orange | Apricot-pink, washing out to cream toward the rim, with a warm orange heart; the outer petals wear a dusty-pink rim (the `orange` variant's pattern) |
| `6` | Coral (odd-red) | Coral-red, deeper at the heart and paler toward a feathered rim, with faint darker veins (the `odd-red` variant's pattern) |
| `7` | Cream white | Warm cream-white, brightest toward the rim (the white blooms in the odd-red cones) |
| `8` | Yellow | Saturated lemon-yellow, deeper gold at the heart (the background cone's yellow bloom) |
| `9` | Dusty rose | Solid muted copper-rose, brown-rose at the heart paling to a greyed rim (the `dusty-rose` variant's pattern) |
| `10` | Apricot (garden) | Shallow apricot-orange gradient — deeper orange heart, warm pale rim, no pink zones, faint darker veins (the `garden` variant's pattern) |
| `11` | Night pink | Saturated pink-red deepening toward the claw, with a pale streak up the centre of each blade (the `night-open` variant's pattern) |

Every pattern also has fine darker veins along each petal.

### Lighting (panel folder "Lighting"; Solid mesh only)

The folder shows only when the look is Solid mesh. Defaults are the Red variant's; `white-red` and `orange` bring their own (see Variants).

| Parameter | Panel name | Red default | Range | Effect |
| --- | --- | --- | --- | --- |
| `sun` | Sun | `4` | 0 – 10 | The warm direct light from the upper left, in front. It casts the soft shadows. |
| `skylight` | Sky light | `1.8` | 0 – 10 | Soft light from all around: warm off-white from above, browner from below. Lifts the shadows. |
| `backlight` | Back light | `1.3` | 0 – 5 | Light from behind and above, which glows through the thin petals. |
| `contrast` | Crevice contrast | `0.8` | 0 – 3 | How quickly the gaps between petals darken: about 2 in hard sun, about 1 in soft light, 0 for none. |
| `floor` | Darkest shadow | `0.2` | 0 – 1 | How bright the most buried spot stays: 0 is black, 1 means no darkening at all. |
| `bounce` | Coloured shadows | `1` | 0 – 1 | How much the shadows take on the flower's own colour (light bouncing between petals). 0 is grey. |
| `bg` | Background top, Background bottom | `8c9ebe,7e7163` | two 6-digit hex colours, comma-separated, no `#` | The background, blending from the top colour to the bottom colour. Give one colour alone (`bg=ffffff`) to change only the top. |

### Camera (panel folder "Camera")

These follow the mouse and touch controls, so dragging updates them too.

| Parameter | Panel name | Default | Range | Effect |
| --- | --- | --- | --- | --- |
| `zoom` | Zoom × | `1` | 0.25 – 40 | 1 shows the whole flower; 2 is twice as close; below 1 moves away. |
| `turn` | Turn (°) | `0` | −180 – 180 | Degrees around the flower. 0 is straight in front, 90 is from its right side (the right as you face it), −90 from its left, 180 from behind. |
| `tilt` | Tilt (°) | `0` | −89 – 89 | Degrees above the flower. 0 is level with it; 45 looks down at it; 89 is straight down onto the bloom. Negative looks up from below. |
| `at` | Look at x, y, z | `0,0,0` | each −5 – 5 | The point the camera looks at and circles, as `x,y` or `x,y,z`: x is left (−) / right (+), y is down (−) / up (+), z is back (−) / front (+). `0,0,0` is near the bottom of the bloom, and the bloom's centre is at about `0,0.8`. Zoom moves toward this point, so to zoom into the bloom, set `at=0,0.8`. |

### Density (panel folder "Density"; Stitches and Dots only)

| Parameter | Panel name | Default | Range | Effect |
| --- | --- | --- | --- | --- |
| `n` | Marks per bloom | `621667` | 10000 – 4000000, whole number | How many dots make up the flower (Stitches use a quarter as many, as each is about four dots long). More is richer and slower. |
| `m` | Density × | `1` | 0.1 – 4 | Multiplies every count at once: dots, fuzz strands and the faint background lines. |

If `n × m × blooms` comes to more than about 4,000,000 marks, the page refuses to build it. The readout then says "Not drawn: about … marks is over the 4,000,000 limit", and the last flower that fitted stays on screen. Lower `n`, `m` or `blooms`.

### Look settings (panel folder "Look")

| Parameter | Panel name | For | Default | Range | Effect |
| --- | --- | --- | --- | --- | --- |
| `look` | Look | all | `mesh` | `mesh`, `stitches`, `dots` | How the flower is drawn (see Looks). |
| `proto` | Prototype look | Solid mesh | `1` | 0 – 1, whole number | The softer petal material: `1` (the default) adds a subsurface-scattering translucency, so light bleeds a little way into the petal tissue and the crevices read warm instead of chalky; `0` is the plainer matte physical material. Only affects Solid mesh. |
| `size` | Mark size (px) / Stitch width (px) | Dots, Stitches | `2` | 0.5 – 8 | Dot width, or stitch width, in screen pixels. |
| `sw` | Fuzz strand width (px) | Stitches | `1.2` | 0.5 – 6 | Width of the fuzz strands on the petal edges, in screen pixels. |
| `blend=add` | Glowing fuzz (additive) | Dots, Stitches | off | `add` | The fuzz strands add light, so overlaps glow brighter, instead of blending normally. |

### Motion (panel folder "Motion")

| Parameter | Panel name | Default | Effect |
| --- | --- | --- | --- |
| `still` | Sway (switched off) | sway on | Stops the slow sway of the bloom (and the fuzz). Use it for steady screenshots. |

### Page

| Parameter | Default | Effect |
| --- | --- | --- |
| `clean` | off | Only the picture: hides the readout, the Settings panel and the bar. For screenshots. To get the controls back, remove `clean` from the address. |
| `aspect` | `631:898` (portrait) | The canvas shape, as `width:height` (`16:9`, `1:1`) or one number (`1.5`). The canvas is as large as the window allows at that shape. |
| `height` | fits the window | Fix the canvas height in CSS pixels, for example `height=800`. |
| `dpr` | the screen's | Pixel ratio: `dpr=1` renders fewer pixels on a high-density screen (faster, softer); `dpr=2` renders more. |
| `aa` | off | Smooths jagged edges (multisample antialiasing), at some cost in speed. |

### Diagnostics

| Parameter | Effect |
| --- | --- |
| `webgl` | Use WebGL2 instead of WebGPU. Same as the readout's "force WebGL2" link. The page already falls back to WebGL2 by itself when the browser has no WebGPU. |
| `gputime` | Show the GPU's time per frame in the readout, where the browser supports it. Useful because frames per second can't go above the screen's refresh rate. |
| `bench` | Run a speed test of every look at several densities and print a table of frame rates. `bench=mesh` (or `bench=dots,stitches`) tests only those. It takes a while and hides the panel. |
| `exp=test-cloud` | A plain test scene of random points, not the flower. `exp=thread-look` (the default) is the carnation. |

## Recipes

Each link opens the page as described. Combine parameters with `&`.

| What | Link |
| --- | --- |
| The default: red carnation in sunlight | <https://phoneticallysaarthak.github.io/flower/> |
| The white carnation with a red heart | <https://phoneticallysaarthak.github.io/flower/?variant=white-red> |
| The orange carnation | <https://phoneticallysaarthak.github.io/flower/?variant=orange> |
| Two orange blooms together | <https://phoneticallysaarthak.github.io/flower/?variant=orange&blooms=2&zoom=1.28&tilt=14&at=0,0.55> |
| A trio of orange blooms | <https://phoneticallysaarthak.github.io/flower/?variant=orange&blooms=3&zoom=1.05&tilt=18&turn=-6&at=0,0.55> |
| The orange carnation from above | <https://phoneticallysaarthak.github.io/flower/?variant=orange&tilt=70&zoom=2.4&at=0,0.8> |
| The odd-red bouquets in their paper cones | <https://phoneticallysaarthak.github.io/flower/?variant=odd-red> |
| The foreground cone only (coral, white and asters) | <https://phoneticallysaarthak.github.io/flower/?variant=odd-red&blooms=2> |
| The coral bloom on its own, close (odd-red) | <https://phoneticallysaarthak.github.io/flower/?variant=odd-red&blooms=1&zoom=2.2&tilt=28&turn=8&at=0,0.55> |
| The picotee pair | <https://phoneticallysaarthak.github.io/flower/?variant=picotee> |
| The dusty-rose pair | <https://phoneticallysaarthak.github.io/flower/?variant=dusty-rose> |
| The apricot garden trio | <https://phoneticallysaarthak.github.io/flower/?variant=garden> |
| Red with a white rim, at night | <https://phoneticallysaarthak.github.io/flower/?variant=night-rim> |
| The open night single, side-on | <https://phoneticallysaarthak.github.io/flower/?variant=night-open&turn=65&zoom=1.6&at=0,0.55> |
| Looking down into the bloom | <https://phoneticallysaarthak.github.io/flower/?tilt=55&zoom=1.6&at=0,0.8> |
| Close-up of the bloom | <https://phoneticallysaarthak.github.io/flower/?zoom=2.5&at=0,0.8> |
| From the side | <https://phoneticallysaarthak.github.io/flower/?turn=90> |
| A bud | <https://phoneticallysaarthak.github.io/flower/?open=0.2> |
| A pink spray carnation | <https://phoneticallysaarthak.github.io/flower/?form=1&colour=1> |
| Picotee (white with a purple edge) | <https://phoneticallysaarthak.github.io/flower/?colour=2&variant=white-red> |
| Red with a white rim | <https://phoneticallysaarthak.github.io/flower/?colour=3> |
| Smooth, flat petals | <https://phoneticallysaarthak.github.io/flower/?frill=0.2&cut=0> |
| Soft, shadowless light | <https://phoneticallysaarthak.github.io/flower/?sun=2&skylight=6&floor=0.6&contrast=0.5> |
| On a white background | <https://phoneticallysaarthak.github.io/flower/?bg=ffffff,e8e8e8> |
| In stitches | <https://phoneticallysaarthak.github.io/flower/?look=stitches> |
| In dots | <https://phoneticallysaarthak.github.io/flower/?look=dots> |
| Screenshot-ready (still, nothing over the picture), square | <https://phoneticallysaarthak.github.io/flower/?clean&still&aspect=1:1> |

## Answering common questions

- **"Can I make it blue / yellow / purple?"** Only the twelve patterns under `colour=` (`0`–`11`) exist; there is no free colour picker for the petals. The background (`bg=`) can be any colour.
- **"Can I show more than one flower?"** Yes: `blooms=2` to `blooms=5` (see `blooms` above). The blooms differ a little from one another and their stems meet below the picture, like a small bunch.
- **"Can I download the model or a video?"** No. Take a screenshot (add `clean&still` first), or share the link.
- **"Why is it slow or black on my device?"** It needs a browser with WebGPU or WebGL2. Building the flower takes a few seconds on slower devices. `dpr=1` makes each frame cheaper. For Stitches and Dots, a lower `n` or `m` helps too.
- **"How do I get back to normal?"** Press Reset in the panel, or open the base URL with nothing after it.
- **"Is it a photo?"** No. Every petal is computed by code. The variants only follow photos of real carnations for colour, lighting and background.
