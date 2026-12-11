# The beautiful flower photo: light, lens, background and camera traits

Research for ticket #26, a child of map #22 ("a realistic, beautiful Still of the Odd-red bouquet"). It feeds ticket #29 ("Light, background and lens"), which renders and compares the setups below.

Dated 2026-12-12. Nothing here has been rendered yet: every number is a starting value to test in #29, not a measured result. Where a claim is my own reasoning rather than a cited fact, it says so.

Naming note. Two words collide with the glossary. "Bloom" in the glossary is one flower head, but Blender also has a glow effect named Bloom: I write "glow (Blender's Bloom node)" for that. "Look" in the glossary is a Preview drawing mode, but Blender's colour settings also have a "Look" dropdown: I write "film-response preset" for that. "Backdrop" is the glossary's grey threads, so the picture's backdrop is called the background here.

## 1. The short answer

A good photographer shoots a bouquet like this with **one big soft light from the side and slightly behind** (a window, or a cloud-covered sky), a **medium-telephoto lens** (about 85 mm) stepped back to about 1.3 m, an **aperture around f/4** (the opening in the lens that sets how much is sharp), and **focus on the nearest frilly edge of the coral hero Bloom**. The background sits well behind the bouquet, so it melts into a smooth, even blur. The white Cone is the brightest thing in the frame but is never allowed to go flat white.

What makes it look like a photograph, rather than a render, is mostly small imperfections applied in the right order: the picture is cleaned of render noise first, then a little fine grain is added, the corners fall off slightly in brightness (vignetting), bright areas roll off softly instead of clipping, and a hint of colour fringing shows at the far corners. Each is subtle. Overdone, each becomes the cue that gives a fake away.

Three setups are worked out below for #29 to render side by side:

| Setup | One-line idea | Light | Lens | Background | Tone curve |
|---|---|---|---|---|---|
| **A. Soft window** (start here) | Airy, high-key, honest colours | HDRI `lebombo`, window about 60 degrees to one side | 85 mm, f/4 | Warm pale wall, blurred | Khronos PBR Neutral |
| **B. Golden backlight** | Petals glow at the edges | HDRI `evening_meadow` (neutral hard sun) or `grasslands_sunset` (orange sun), sun behind and to one side | 100 mm, f/2.8 | Out-of-focus green grass | AgX |
| **C. Studio, dark background** | Moody, matches the Original's dark counter | Lamps (code-built soft box plus white card), no HDRI | 85 mm, f/5.6 | Near-black warm brown-grey `#1A1915` | AgX with extra contrast |

Plain terms used above, defined once:

- **HDRI**: a panoramic photograph of a real place that stores true brightness (the sun is thousands of times brighter than a wall, not just "white"). A renderer uses it as light coming from all directions at once, so a photo of a bright room lights the bouquet the way that room would. Poly Haven's are free and CC0 (public domain).
- **Focal length** (mm): how "zoomed in" a lens is. 85 mm is a classic portrait/flower lens: narrow view, little perspective stretching.
- **f-number** (f/4): the size of the lens opening. Smaller number means a bigger opening, more light, and a thinner slice of the scene that is sharp.
- **Depth of field (DOF)**: the thickness of that sharp slice. Everything in front of and behind it is blurred.
- **Bokeh**: the look of the blur, in particular the shape small bright spots take (discs or polygons).
- **Sensor size**: the size of the light-catching chip. Here every setup uses a 24 x 32 mm frame (a full-frame 24 x 36 mm sensor cropped to 3:4 portrait). Bigger sensor at the same framing means shallower DOF, so "85 mm f/4" only means something once the sensor is stated.
- **Tone curve** (also "view transform"): the rule that squeezes the renderer's huge brightness range into what a screen can show. A good one rolls bright areas off gently and keeps hues from shifting.
- **Vignetting**: corners darker than the centre. **Grain/noise**: fine random speckle. **Chromatic aberration (CA)**: coloured fringes at high-contrast edges, strongest near the corners.
- **White balance (WB)**: shifting colours so something that should be neutral (the white Cone) looks neutral. Measured in kelvin: low (about 3000 K) is orange light, high (about 7000 K) is blue light.

## 2. Setups ready to render

All three share the camera frame and finishing order below, then differ in light, lens settings, background and tone curve.

### 2.1 Shared camera frame (Blender 5.3 Cycles)

- Output 1290 x 1720 px, portrait 3:4.
- Camera: `sensor_fit = VERTICAL`, `sensor_height = 32 mm`. Blender then derives the width from the aspect ratio, giving 24 x 32 mm. (Blender manual, Cameras page: Vertical fit lets you set the sensor height and the width follows the resolution aspect ratio.)
- Depth of field on, **Focus Object** set to an empty placed on the nearest ruffled petal edge of the hero coral Bloom (not on the middle of the bouquet), F-Stop and focal length as per setup. Blades 9 (rounded, near-circular blur discs; Zeiss's bokeh paper opens by advertising a lens with nine rounded diaphragm blades, and Cambridge in Colour notes large blur circles are normally 5-8-sided polygons, so try 7 and 9 and keep the nicer).
- The subject is about 450 mm tall in frame (Cone plus asters). That fixes the distance, because DOF and framing are tied together:

  | Lens | Subject distance | Total sharp depth at f/2.8 | f/4 | f/5.6 |
  |---|---|---|---|---|
  | 85 mm | 1.28 m | 3.6 cm | 5.1 cm | 7.1 cm |
  | 100 mm | 1.51 m | 3.6 cm | 5.1 cm | 7.1 cm |

  Total sharp depth is the same for any lens at the same framing (Cambridge in Colour; Zeiss). So a whole Bouquet cannot be sharp front to back at f/4: only about 5 cm is. The hero's near petals are sharp, the asters at the sides and the far Cone edge go soft. That is how a real photo of this subject looks, and it is the point of focusing on the nearest hero petal.
- Background blur, as the blur disc's share of the frame height (my script, thin-lens model, 0.030 mm blur budget on the 24 x 32 sensor):

  | Lens, aperture | Background at infinity | Background 1.5 m behind the Bouquet |
  |---|---|---|
  | 85 mm f/2.8 | 6.7 % | 3.6 % |
  | 85 mm f/4 | 4.7 % | 2.5 % |
  | 85 mm f/5.6 | 3.4 % | 1.8 % |
  | 100 mm f/2.8 | 7.9 % | (not computed; larger than 85 mm) |
  | 135 mm f/4 | 7.5 % | |

  For scale, 3 % of 1720 px is about 50 px: a window edge turns into a smear about 50 px across. That is enough to erase wall texture and make the HDRI's detail unreadable, which is what we want.
- Do not stop down past about f/11: diffraction (light bending around the opening's edge) softens the whole picture. Its blur spot is about 2.44 x 0.00055 mm x f-number, so f/8 gives 10.7 micrometres, f/11 14.8 and f/16 21.5, against a 30 micrometre sharpness budget (Cambridge in Colour). The f/4 to f/5.6 used here is far from it.

### 2.2 Shared finishing order

Do the steps in this order, because each later step would be damaged by an earlier mistake:

1. **Denoise first** (Cycles' OpenImageDenoise, with at least the Albedo pass, preferably Albedo and Normal). Blender's sampling page names OpenImageDenoise the highest-quality denoiser and recommends at least the Albedo pass.
2. **Then add grain and noise on purpose.** My reasoning, not a cited fact: a denoised render is unnaturally smooth and "waxy", and a real photo never is; grain added afterwards also hides faint denoiser smearing. Use the compositor's **Film Grain** node (preset "35 mm Portra 400", "fine, pleasant grain suitable for portrait photography"; Factor 0 to 1, start at 0.3) and optionally **Sensor Noise** (Luminance Noise low, Chroma Noise very low). The Still is only 1290 x 1720, so grain that looks right at 100 % zoom is barely visible: judge at 100 %, not on a shrunk thumbnail.
3. **Glow**: Blender's Bloom node (a Glare node set to Bloom) simulates light scattering in lenses. Use it only in Setup B, lightly, because the backlit rim is where real glare appears.
4. **Vignette** (compositor Vignette node: Factor, Feather, Corner Roundness, Scale, Offset). Aim for a **measurable target**: the corners about 0.15 to 0.4 stop darker than the centre (about 0.9 to 0.77 of the linear value). Why: the unavoidable "natural" fall-off follows cosine to the fourth power of the angle to the corner (Cambridge in Colour says natural vignetting cannot be removed by stopping down). At 85 mm on this frame the corner angle is 12.4 degrees, which gives 0.91 (0.14 stop); at 50 mm it would be 20.5 degrees, 0.77 (0.38 stop); at 100 mm 0.93. Real lenses wide open add some more "optical" vignetting on top, so 0.15 to 0.4 stop is the plausible band. The node's strength scale is undocumented, so tune the Factor until a measurement of the corner pixels matches.
5. **Chromatic aberration** last, very small: compositor Chromatic Aberration node, type **Scale** (channels scaled slightly differently from the centre, so the fringe grows toward the corners like real lateral CA, which Cambridge in Colour describes as cyan/magenta fringes along the radial direction that grow toward the corners). Target 1 to 2 px of red/blue separation at the extreme corners (about 0.1 % scale difference; the half-diagonal is about 1075 px). This 1 to 2 px figure is my starting value, not a cited one. Setup B, with its bright rim, is where it shows most.

Exposure and white balance targets (for all three; my reasoning, to check on the first renders):

- **Exposure**: place the lit face of the white Cone at about sRGB 225 to 240 in the final image, and make sure no petal channel is pinned at 255. Cone white sets the picture's brightest area; if it clips, the picture reads as a render. Blender's Exposure control is in stops (output = render x 2 to the power exposure).
- **White balance**: Blender's colour settings now have a White Balance control (temperature plus tint, default D65 which is 6500 K, with an eyedropper). Click the eyedropper on the lit face of the Cone, then, if you like, warm it very slightly (red about 2 to 3 % above blue) so cream and coral read as sunlit rather than clinical. Setups A and B come with coloured light, so WB matters most there. Photographers describe the light in kelvin like this (Cambridge in Colour): candle 1000 to 2000 K, tungsten bulb 2500 to 3500, sunrise and sunset 3000 to 4000, daylight 5000 to 6500, overcast 6500 to 8000, shade 9000 to 10000.

### 2.3 Setup A: Soft window (recommended starting point)

Why: a bouquet photographed beside a big soft window is the most common "good photo" and the easiest to get believable: a large soft source gives a gentle shadow gradient on each petal, no hard shadow edges, and keeps coral, cream and purple true. Adobe, Adorama and Digital Camera World all steer flower photographers to diffused light and away from harsh sun.

- **Light**: HDRI `lebombo` (Greg Zaal, CC0): a sunlit living room with soft morning light through sheer curtains, warm wall lamps, low contrast. My analysis of its 1k version: its brightest pixel is only about 49 times the median pixel (no hard sun disc; peak luminance about 23 in the file's linear units), the lightest 5 % of the sky-sphere carries about 35 % of the light (so the light is broad), its bright window area is roughly 30 to 50 degrees to the right of the image centre, and the whole map leans warm (red-to-blue ratio 1.27). Rotate the HDRI (Mapping node, Z rotation, in a Blender Environment Texture setup) so the window sits about 60 to 65 degrees off the camera axis. Alternatives with the same character: `brown_photostudio_03` (window straight ahead, so rotate it to the side; neutral cooler light) and `photo_studio_london_hall` (very low contrast, pale).
- **Fill**: a white card, built from code (a plain white diffuse plane about 40 x 60 cm), on the shadow side at roughly 40 cm from the Bouquet, to lift shadows by about one stop. Photographers use reflectors the same way (Adobe, Adorama).
- **Lens**: 85 mm, f/4, 24 x 32 mm frame, subject 1.28 m away, focus on the nearest hero petal edge. DOF about 5 cm.
- **Background**: a pale warm wall about 1.5 m behind, as the HDRI shows or as a code-built plain surface (see the technique in 2.6). Brightness should sit about one stop darker than the lit Cone so the white Cone still separates from it (the Cone must stay the brightest object). Warm greige to cream suits coral and purple.
- **Tone**: **Khronos PBR Neutral** (`Khronos PBR Neutral` in Blender's view transform list). It keeps petal base colours faithful (it subtracts a small offset, with no hue shifts, in the 0.08 to 0.8 range and only compresses from 0.76 upward), matches the Preview's three.js tone mapping, and the light here never gets very bright, so it will not need heavy compression.
- **Finishing**: Film Grain 0.3, vignette to about 0.2 stop, CA 1 px. No glow.
- **WB**: neutralise the Cone with the eyedropper; the HDRI's warm walls will otherwise tint everything (Poly Haven's API lists 4200 K for `lebombo`, the lowest of the six, which fits its warm look).

### 2.4 Setup B: Golden backlight

Why: backlit petals look as if they glow, because thin petals pass light through them (Digital Photography School; Nature TTL). This is the "beautiful" setup, and the riskiest: it only works if the petal material has translucency (light passing through thin petals). That belongs to the petal materials work (round 2 research), not to the light. Check that first, or the rim will look like plastic.

- **Light**: HDRI `evening_meadow` (Alexander Scholten): a low neutral-white sun with a green meadow, partly cloudy. My analysis: sun at roughly +36 to +39 degrees azimuth and 17 to 21 degrees elevation, the sun disc's peak luminance about 8000 in the file's linear units (against 23 for `lebombo`; about 54000 times the median pixel), and 17 % comes from the single sun cell. Warmer alternative: `grasslands_sunset` (deep orange sun disc at 3 degrees elevation over green grass), which will push everything toward orange; `evening_field` is a soft golden sky with no hard sun disc (gentlest option, but a weaker rim). Rotate so the sun is **behind the Bouquet and about 25 to 40 degrees off the camera axis, just outside the frame**: Nature TTL says the strongest backlight effect is when the sun is almost in the frame, and says to use a lens hood against flare (so keep some glare/glow, since a real lens would show it).
- **Fill**: because the sun is behind, the front of the Bouquet is lit only by sky. Add a code-built white card (about 60 x 80 cm) in front, about 0.8 m away, aimed at the Bouquet, so the shadow side sits about 2 stops under the highlights (key-to-fill about 4:1). The ratio is my starting point.
- **Lens**: 100 mm, f/2.8, subject 1.51 m away, same framing. DOF about 3.6 cm, so focus is critical; the background blur is about 7.9 % of the frame height at infinity. Green grass is a good bokeh colour for coral and purple (Digital Photography School: green backgrounds make orange and red flowers stand out).
- **Background**: green and gold grass blur. At this blur it reads as colour, not as grass.
- **Tone**: **AgX**. Blender's manual says AgX "improves on Filmic" with about 16.5 stops of dynamic range and desaturates strongly overexposed colours to mimic film, and it has been Blender's default since 4.0. That matters when a sun thousands of times brighter than the wall sits near the frame: the hot rim should wash toward cream-white rather than turn into a saturated red-orange blob.
- **Finishing**: Film Grain 0.3, vignette about 0.3 stop, glow (Bloom node) light, CA 2 px.
- **Cost**: heavy background blur plus a tiny very bright sun is the worst case for Cycles noise (the sun cell is hard to sample). Not measured. Test with Cycles' adaptive sampling (Noise Threshold typically 0.1 to 0.001 per the Blender manual) and OpenImageDenoise before trusting the 30-minute budget.

### 2.5 Setup C: Studio with a dark background

Why: the Original sits on a black granite counter. A dark, quiet background makes the white Cone and cream Bloom pop, and the lighting is fully in code, so it can be controlled and reproduced without any HDRI. The Lamps setting of the glossary applies here.

- **Light** (Lamps): a key light as a large soft rectangle (area light) about 1.2 x 1.2 m, 1 m from the Bouquet, 45 degrees to one side and 30 degrees above the lens axis; a white card on the other side as fill (key-to-fill about 3:1, about 1.6 stops: my starting point); a narrow rim light behind and to the opposite side, about half the key's strength, so the Cone's top edge and the hero's upper petals pick up an outline. A bigger light, relative to the subject, gives softer shadows: that is why the size is stated.
- **Alternative HDRI**: `studio_kontrast_01` (Grzegorz Wronkowski, "warm indoor studio with soft umbrella key and a lamp rim, medium contrast and infinity cyc walls"). I have not pinned its key direction well (my two cell analyses disagreed), so test the rotation. `white_studio_05` is a low-contrast alternative.
- **Lens**: 85 mm, f/5.6. DOF about 7 cm: this keeps more of the hero's whole face and the cream Bloom sharp, which the dark background rewards (no distracting blur). Background blur about 3.4 % at infinity; with a dark flat background there is nothing to blur anyway.
- **Background**: near-black warm grey `#1A1915` (the Original's counter, from the earlier research). Keep it slightly lit, never pure `#000000`: a pure black reads as a cut-out. A faint light fall-off on it (a soft gradient from the key) reads as a real surface.
- **Tone**: **AgX**, with a punchier film-response preset (the Look dropdown) if one is available: the Blender manual describes presets that "roughly emulate the look of certain film types", applied before colour conversion, but I did not find the preset names in the manual pages I could read, so check the dropdown in the installed Blender. Do not stack a strong preset on a hard fill; contrast is already high.
- **Finishing**: Film Grain 0.35, vignette about 0.3 stop, CA 1 px.

### 2.6 One useful technique for #29: separate light from background

In Cycles, the shader node "Light Path" has an output **Is Camera Ray** (1 for rays that come straight from the camera, 0 for the bounced light rays) (Blender manual, Light Path node). Mixing two worlds by this value lets an HDRI light the Bouquet but shows a different, plain or hand-blurred picture to the camera. This gives full control of the background (colour, brightness) without changing the light, which matters because in Setups A and B the HDRI's own picture may not be flattering behind the Bouquet. I did not test it. It is the documented input, but the end result needs a quick check in #29.

## 3. Free CC0 HDRIs (Poly Haven)

All CC0 (Poly Haven: "Our assets are all licensed as CC0", commercial use allowed, no attribution required but appreciated; https://polyhaven.com/license). File names follow `https://dl.polyhaven.org/file/ph-assets/HDRIs/{hdr|exr}/{1k|2k|4k}/<id>_<res>.<ext>`. **2k is enough** for these setups: the background is blurred by about 50 to 130 px (section 2.1), and an 85 mm lens on this frame sees only about 16 x 21 degrees, which is about 90 x 120 pixels of a 2k panorama (5.7 px per degree) stretched up to the 1290 x 1720 frame. That is fine only because the area is heavily blurred; if a setup ever keeps the background fairly sharp (f/8 check, uncertainty 3), step up to 4k. The original capture resolutions are 16K to 29K, available on the pages if ever needed. Do not commit these files (about 6 MB each for `.hdr`): download at render time into a gitignored folder.

| id | Name | Author(s) | Role | 2k `.hdr` size | Page |
|---|---|---|---|---|---|
| `lebombo` | Lebombo | Greg Zaal | Setup A: soft warm window room | 6.0 MB (2k exr 3.7 MB) | https://polyhaven.com/a/lebombo |
| `brown_photostudio_03` | Brown Photostudio 03 | Sergej Majboroda | Setup A alternative: cooler, windows straight ahead | 6.4 MB | https://polyhaven.com/a/brown_photostudio_03 |
| `photo_studio_london_hall` | Photo Studio London Hall | Sergej Majboroda | Setup A alternative: very low contrast, pale | 6.4 MB | https://polyhaven.com/a/photo_studio_london_hall |
| `evening_meadow` | Evening Meadow | Alexander Scholten | Setup B: low neutral sun, green | 6.7 MB | https://polyhaven.com/a/evening_meadow |
| `grasslands_sunset` | Grasslands Sunset | Dimitrios Savva (photo), Jarod Guest (processing) | Setup B warmer: orange sun, green grass | 6.6 MB (2k exr 24 MB) | https://polyhaven.com/a/grasslands_sunset |
| `studio_kontrast_01` | Studio Kontrast 01 | Grzegorz Wronkowski | Setup C alternative: soft box studio | 5.7 MB | https://polyhaven.com/a/studio_kontrast_01 |

Download URLs (2k `.hdr`, which Blender and three.js both read):

- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/lebombo_2k.hdr
- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/brown_photostudio_03_2k.hdr
- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/photo_studio_london_hall_2k.hdr
- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/evening_meadow_2k.hdr
- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/grasslands_sunset_2k.hdr
- https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/studio_kontrast_01_2k.hdr

(Replace `hdr` and the extension with `exr` for the OpenEXR version, and `2k` with `1k` or `4k` for other sizes.) Poly Haven's terms forbid scraping the site, so the only machine access used for this research was its documented public API (`https://api.polyhaven.com/assets?t=hdris`, `/info/<id>`, `/files/<id>`).

What Poly Haven says about each, from the API's descriptions: `lebombo`, "empty sunlit living room with soft morning light through sheer curtains, warm wall lamps and low-contrast shadows on wood floor"; `brown_photostudio_03`, "brown modern studio with soft natural morning/afternoon light, low-contrast shadows and warm, neutral window highlights"; `photo_studio_london_hall`, "Victorian themed studio with soft midday natural light, low contrast, airy ambiance"; `evening_meadow`, "soft evening meadow light with low sun, partly cloudy sky, warm natural tones and medium contrast"; `grasslands_sunset`, "wide-open grassland at sunset with a low golden sun, soft pastel sky and scattered clouds"; `studio_kontrast_01`, "warm indoor studio with soft umbrella key and a lamp rim, medium contrast and infinity cyc walls".

How to read the colour-temperature numbers the API reports (`whitebalance`): lebombo 4200, brown_photostudio_03 5650, photo_studio_london_hall 6600, evening_meadow 5400, grasslands_sunset 5539, studio_kontrast_01 5100. I did not confirm what the field means exactly (the capture's white balance setting, probably), so treat them as hints only.

## 4. Evidence

### 4.1 Light

- Soft, diffused light is the standard advice for flowers: Adobe, "flower photography" (golden hour or diffuse light, reflector); Adorama Learning Center (diffuser, reflectors, and held background paper about a foot behind the flower to blur it); Digital Camera World (avoid harsh midday sun, clean background).
- Backlight makes translucent petals glow: Digital Photography School ("almost look like they are glowing"; overcast gives even light; green background makes orange and red flowers stand out; an example caption "85mm, f/2.8, 1/500 s, ISO 560"); Nature TTL (backlight suits translucent petals; the effect is strongest when the sun is almost in the frame; use a lens hood against flare).
- These are practitioner sources (the closest to a primary source there is for "what photographers do"). None gives light-ratio numbers, so the fill ratios above (about 3:1 and 4:1) are my starting values.

### 4.2 Lens, depth of field, bokeh

- Cambridge in Colour, "Depth of field": DOF depends on aperture, subject distance and sensor size (through the circle of confusion, the largest blur still read as sharp), not on focal length at the same framing. Their table shows 0.40 to 0.48 m for 10 to 400 mm at f/4 on a 1.6x crop camera. Longer lenses look shallower mainly because they enlarge the background blur.
- Zeiss (Nasse), "Depth of Field and Bokeh" paper: DOF depends on the imaging scale and not on focal length; for distant backgrounds the maximum blur is lower for shorter focal lengths than for longer ones; bokeh is the "character of the blur". This is the optics-manufacturer source. The paper is binary (PDF) and I read its extract only for these points.
- Cambridge in Colour, "Diffraction": the Airy disc is about 2.44 x wavelength x f-number; diffraction becomes visible around f/11 on a Canon 20D crop camera. The numbers above use 550 nm.
- Cambridge in Colour, "Camera lenses": 70 to 135 mm is the medium telephoto / portrait range.
- The DOF and blur tables are computed by `docs/research/beautiful-flower-photo-tools.py dof`, a thin-lens model with a 0.030 mm blur budget on the 24 x 32 mm frame. Run it to see all rows (50, 85, 100 and 135 mm; f/1.8 to f/5.6).
- Not read: Canon, Sony and Nikon pages (blocked to automated fetching, so I did not use them).

### 4.3 Camera traits

- Vignetting, chromatic aberration, noise: Cambridge in Colour, "Lens corrections" (vignetting has physical, optical and natural forms; optical can be reduced by stopping down, natural is independent of lens setting) and "Image noise" (random noise grows with ISO; the digital cousin of grain).
- Blender 5.3 manual, compositor "Camera Lens Effects" nodes: Bloom (Glare node), Chromatic Aberration (types Offset, Scale, Directional Blur, Lens Dispersion), Film Grain (presets such as "35 mm Portra 400"; Factor 0 to 1 blends the effect in), Sensor Noise (Luminance and Chroma Noise), Vignette (Factor, Feather, Corner Roundness, Scale, Offset, Angle). Parameter scales are not documented beyond these names. Film Grain arrived in Blender 5.2 (release notes), the others with the 5.0 built-in compositor assets.
- Denoising: Blender manual, Denoise node ("Albedo ... better preserve detail ... use the Denoising Albedo render pass") and Cycles Sampling page (adaptive sampling noise threshold, OpenImageDenoise highest quality).
- Filter width: the Cycles Film page lists pixel filters; Blackman-Harris is the default, and a wider filter is softer but has less aliasing. Keep the default.

### 4.4 Tone curve

- Blender 5.3 manual, Color Management "Displays and Views": the list of views (Standard, ACES 1.3, ACES 2.0 which is "more neutral" with a gentler roll-off, Khronos PBR Neutral, AgX, Filmic (deprecated), Filmic Log, False Color, Raw); AgX "improves on Filmic", 16.5 stops, desaturates highly exposed colours; Khronos PBR Neutral "reproduces sRGB base colours faithfully under grey-scale lighting" and targets product photography; the film-response preset (Look) is applied before colour conversion; Exposure is in stops; the White Balance control has a temperature and tint.
- Khronos ToneMapping repo, PBR Neutral specification: F90 = 0.04, compression starts at 0.76, desaturation speed 0.15, invertible, no hue shift, maps linear Rec.709 to sRGB.
- Earlier research (#18, `research/ultra-realistic-photo-matching`) chose three.js Neutral tone mapping for the Preview. Choosing PBR Neutral for the Still in Setup A keeps the Preview and the Still on the same curve, so an unfair difference between them will not come from the curve.
- My recommendation (reasoned, not measured): Neutral for the soft, low-range Setup A; AgX where the light has a hard bright source (B, C). The cheapest comparison: render once, save a full-range image (EXR), and apply each view transform to the same file. #29 should do this for all three setups, since it costs seconds.

### 4.5 HDRI choice

- Licence: https://polyhaven.com/license (CC0, commercial use allowed, no attribution needed).
- Metadata from the Poly Haven API (name, authors, maximum resolution 16384 to 29522 px wide, capture dates, categories, description) plus my own decoding of the 1k `.hdr` files with `docs/research/beautiful-flower-photo-tools.py hdri DIR` (a pure-Python Radiance decoder). It prints, per file: the brightest direction cells (11.25 degree cells), the share of light carried by the brightest 5 % of cells (how directional the light is), the red-to-blue ratio, and the peak against the median. Direction values are degrees right of the image centre in the panorama and elevation up from the horizon; I have not confirmed how Blender's Environment Texture node maps these onto world axes. Verify the rotation visually in #29.
- Selected from about 1000 HDRIs by: indoor or soft light, low contrast, no heavy clutter in the 16 x 21 degree window the lens will see, and one or two sunset/sun options for backlight.

## 5. Open uncertainties

1. **Nothing is rendered yet.** All numbers (fill ratios, grain 0.3, CA 1 to 2 px, vignette 0.15 to 0.4 stop, white target 225 to 240) are starting values. #29 should render and measure, then change them.
2. **Backlight needs petal translucency and depends on the petal material.** Setup B may look like plastic with an opaque petal shader; that is a material problem, not a light problem. Also its noise and render time (tiny bright sun plus heavy blur) are untested against the 30-minute budget, and I did not read Cycles' world-sampling (importance map) documentation.
3. **How the Blind test is judged.** The Original is a hand-held phone snapshot with deep focus and a messy background. If Blind-test viewers compare against phone photos, shallow DOF could read as "too good", while f/5.6 and a cluttered/dark background read as more real. My inference: very shallow DOF is a common tell for renders because it is easy to overdo, so the f/4 to f/5.6 range is the safer one; #29 should include one deliberate f/8 check.
4. **HDRI rotation and axis convention in Blender** are not verified. Light directions here are from decoding the panoramas, not from a Blender render. The Is Camera Ray background trick (2.6) is documented but untested.
5. **Blender 5.3 compositor node scales are undocumented** (Film Grain Factor, Vignette Factor, Chromatic Aberration strength). Targets in 2.2 are stated as measurable outcomes instead. The film-response preset names for AgX were not available to me; Blender is not installed here and the manual pages did not list them.
6. **Source quality.** Photography Life's vignetting page was blocked; Canon, Sony and Nikon pages were blocked, and I did not circumvent that. The flower-light advice rests on practitioner pages (Adobe, Adorama, Digital Camera World, Digital Photography School, Nature TTL); there is no measured study of "what makes a flower photo beautiful".
7. **Setup C's HDRI alternative** (`studio_kontrast_01`) has unclear key direction between my two analyses; use the code-built Lamps first.

## 6. Source list

- Blender 5.3 manual: Cameras https://docs.blender.org/manual/en/latest/render/cameras.html ; Displays and Views https://docs.blender.org/manual/en/latest/render/color_management/displays_views.html ; Film Grain https://docs.blender.org/manual/en/latest/compositing/types/camera_lens_effects/film_grain.html ; Sensor Noise .../sensor_noise.html ; Vignette .../vignette.html ; Chromatic Aberration .../chromatic_aberration.html ; Bloom .../bloom.html ; Denoise https://docs.blender.org/manual/en/latest/compositing/types/filter/denoise.html ; Cycles Sampling https://docs.blender.org/manual/en/latest/render/cycles/render_settings/sampling.html ; Cycles Film https://docs.blender.org/manual/en/latest/render/cycles/render_settings/film.html ; Light Path node https://docs.blender.org/manual/en/latest/render/shader_nodes/input/light_path.html ; Environment Texture node https://docs.blender.org/manual/en/latest/render/shader_nodes/textures/environment.html
- Blender developer release notes 5.0 (Color Management, Compositor) and 5.2 (Compositor) at https://developer.blender.org/docs/release_notes/
- Khronos PBR Neutral tone mapping: https://github.com/KhronosGroup/ToneMapping/tree/main/PBR_Neutral
- Cambridge in Colour: https://www.cambridgeincolour.com/tutorials/depth-of-field.htm ; .../diffraction-photography.htm ; .../white-balance.htm ; .../image-noise.htm ; .../camera-lenses.htm ; .../lens-corrections.htm
- Zeiss, "Depth of Field and Bokeh" (Nasse), Zeiss lens technical papers.
- Poly Haven: https://polyhaven.com/license ; API https://api.polyhaven.com ; assets `https://polyhaven.com/a/<id>`
- Practitioner sources: Adobe "flower photography" guide; Adorama Learning Center flower tips; Digital Camera World flower photography; Digital Photography School backlit and flower pages; Nature TTL on backlighting flowers.
- This repo: `GLOSSARY.md`; `docs/research/beautiful-flower-photo-tools.py`; earlier research branch `research/ultra-realistic-photo-matching`.
