# three.js WebGPURenderer: WebGPU vs. the WebGL2 fallback, and the limits that matter for the thread look

Research for issue #3. Sources checked against three.js **r187** (released 30 Oct 2026) and browser status as of **4 Dec 2026**.

Each claim is marked:

- **Confirmed**: read directly in the cited source (code, spec, docs, release notes, bug tracker).
- **Uncertain**: inferred, or the source is indirect, silent or possibly out of date.

Source links to three.js code point at the `r187` tag, so they stay valid.

## Short answer

- `WebGPURenderer` falls back to WebGL2 on its own whenever WebGPU initialisation throws. `forceWebGL: true` forces WebGL2. TSL node materials compile to WGSL or GLSL, so one codebase runs on both backends. **Confirmed.**
- **Points and lines are 1 px on both backends.** Points of any other size have to be instanced quads (`Sprite` + `PointsNodeMaterial`/`SpriteNodeMaterial`). Wide lines have to be `Line2`/`LineSegments2` + `Line2NodeMaterial`, and that material **can't alpha-blend** in r187. **Confirmed.**
- On WebGL2, compute is emulated with transform feedback. It works when each point updates only its own data. Scatter writes, barriers, workgroup memory, storage textures, subgroups and indirect dispatch are missing. **Confirmed.**
- `ShaderMaterial` and `RawShaderMaterial` (GLSL) are **not supported** by `WebGPURenderer`. Custom shading has to be TSL. **Confirmed.**
- `three/webgpu` and `three/tsl` are package exports, and `@types/three@0.187.0` covers them. **Confirmed.**
- On Linux with AMD graphics, WebGPU is **not on by default** in Chromium/Brave (flag-gated, needs Vulkan) or Firefox stable (Nightly only). So the target laptop will run the **WebGL2 backend** by default. **Confirmed** for the defaults. Whether a Vulkan driver plus flags is enough to get WebGPU there is **uncertain**.

## 1. Fallback mechanics

| Fact | Status | Source |
|---|---|---|
| By default `WebGPURenderer` builds a `WebGPUBackend` and registers a `getFallback` that logs `WebGPURenderer: WebGPU is not available, running under WebGL2 backend.` and returns a `WebGLBackend`. | Confirmed | [WebGPURenderer.js L57-71](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/WebGPURenderer.js#L57-L71) |
| `forceWebGL: true` picks `WebGLBackend` directly. The manual presents it as the switch for testing WebGL2 or for excluding WebGPU. | Confirmed | same file; [manual: WebGPURenderer](https://threejs.org/manual/#en/webgpurenderer) |
| Detection happens in async `init()`: `Renderer.init()` awaits `backend.init()`, and **any** error goes to the fallback. That includes no `navigator.gpu` (the `requestAdapter` call throws), `requestAdapter()` returning `null` (three.js throws `Unable to create WebGPU adapter.`) and `requestDevice()` failing. | Confirmed | [Renderer.js L905-930](https://github.com/mrdoob/three.js/blob/r187/src/renderers/common/Renderer.js#L905-L930), [WebGPUBackend.js L201-228](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/WebGPUBackend.js#L201-L228) |
| Init is asynchronous. Either use `setAnimationLoop()` (it waits for init) or `await renderer.init()` before using the renderer. | Confirmed | [manual: WebGPURenderer](https://threejs.org/manual/#en/webgpurenderer) |
| The WebGL2 backend uses `getContext('webgl2')` and sets `backend.isWebGLBackend = true`, so after init the app can tell which backend it got (`renderer.backend.isWebGLBackend`). | Confirmed | [WebGLBackend.js](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/WebGLBackend.js) (L61, L227) |
| three.js asks for the adapter with `featureLevel: 'compatibility'`. If the device lacks `core-features-and-limits` (WebGPU compatibility mode), three.js sets `samples` to 0, so MSAA is **off**. | Confirmed | [WebGPUBackend.js L215-262](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/WebGPUBackend.js#L215-L262) |
| Chrome offers compatibility mode only on OpenGL ES 3.1, opt-in, starting with Android, so it isn't a Linux desktop path. | Confirmed (as of Chrome 146) | [Chrome: New in WebGPU 146](https://developer.chrome.com/blog/new-in-webgpu-146) |
| Devices get the WebGPU **default limits** unless `requiredLimits` is passed: 128 MiB per storage-buffer binding, 256 MiB per buffer, 8 vertex buffers, 16 KiB workgroup storage. Even 10^6 points × 16 B is about 16 MB, well inside these. | Confirmed (limits); the size estimate is arithmetic | [WebGPUBackend.js L245-248](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/WebGPUBackend.js#L245-L248), [WebGPU spec: limits](https://gpuweb.github.io/gpuweb/#limits) |
| The manual still calls the renderer "experimental" and says `WebGLRenderer` is still the recommended choice for pure WebGL 2 apps. | Confirmed | [manual: WebGPURenderer](https://threejs.org/manual/#en/webgpurenderer) |

## 2. What TSL and compute lose on WebGL2

| Fact | Status | Source |
|---|---|---|
| The manual and docs say TSL transpiles to WGSL or GLSL and works on both backends. Regular node materials (vertex and fragment work) are portable. | Confirmed | [manual](https://threejs.org/manual/#en/webgpurenderer), [docs/llms.txt](https://threejs.org/docs/llms.txt) |
| `renderer.compute()` on WebGL2 runs the compute node as a **vertex shader with transform feedback** and `RASTERIZER_DISCARD`. One invocation per element. | Confirmed | [WebGLBackend.js L928-1047](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/WebGLBackend.js#L928-L1047) |
| The GLSL builder declares `storageBuffer: false`. Writes to a storage array can only target the invocation's **own element**: the index is dropped, so there are no scatter writes. Reads of other elements go through PBO-backed textures. | Confirmed | [GLSLNodeBuilder.js L102-106](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js#L102-L106), [StorageArrayElementNode.js](https://github.com/mrdoob/three.js/blob/r187/src/nodes/utils/StorageArrayElementNode.js) |
| On WebGL, `workgroupBarrier()` and similar barriers compile to a **comment** (no-op). | Confirmed | [BarrierNode.js L55-58](https://github.com/mrdoob/three.js/blob/r187/src/nodes/gpgpu/BarrierNode.js#L55-L58) |
| Subgroups, 16-bit floats (`shader-f16`) and dual-source blending raise errors on WebGL. | Confirmed | [GLSLNodeBuilder.js L1383-1440](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js#L1383-L1440) |
| Storage-texture writes (`textureStore`) and workgroup-scoped arrays exist only in the WGSL builder. The GLSL builder has neither. | Confirmed (absence in source) | compare [WGSLNodeBuilder.js](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/nodes/WGSLNodeBuilder.js) and GLSLNodeBuilder.js |
| Atomics on WebGL2: no GLSL path found, and GLSL ES 3.00 has no atomic operations. | Uncertain (inferred) | GLSLNodeBuilder.js |
| On WebGL the dispatch `count` must be a single number. Array dispatch and `IndirectStorageBufferAttribute` are rejected with a warning. | Confirmed | [WebGLBackend.js L966-978](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/WebGLBackend.js#L966-L978) |
| 27 official `webgpu_*` examples refuse to run without WebGPU, among them `compute_birds` and `compute_cloth` ("TODO: Fix example with WebGL backend"), `compute_sort_bitonic`, `compute_particles_fluid` and `tsl_vfx_linkedparticles`. By contrast `webgpu_compute_particles` (200,000 sprites) and `webgpu_tsl_compute_attractors_particles` (262,144 sprites) are **not** gated, so they're meant to run on both. | Confirmed | [examples/](https://github.com/mrdoob/three.js/tree/r187/examples) (`WebGPU.isAvailable() === false` checks), e.g. [webgpu_compute_cloth.html L83-85](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_compute_cloth.html#L83-L85) |
| r187 change: `renderer.compute(node, dispatchSize)` throws if the node was made with `.compute(count)`. | Confirmed | [TSL guide](https://github.com/mrdoob/three.js/blob/r187/tsl/content/Guide.md) (around L2539), [r187 release notes](https://github.com/mrdoob/three.js/releases/tag/r187) |

**What this means for the thread look:** compute where each point only updates itself (Motion offsets, per-point jitter) is portable. Anything that needs points to interact, a GPU sort or scatter (binning, per-pixel accumulation) is WebGPU-only.

## 3. Points and lines (1 px primitives)

| Fact | Status | Source |
|---|---|---|
| WebGPU point primitives rasterise to a **single** fragment location. Line primitives are 1 px wide. | Confirmed | [WebGPU spec: point rasterization](https://gpuweb.github.io/gpuweb/#point-rasterization), [line rasterization](https://gpuweb.github.io/gpuweb/#line-rasterization) |
| three.js's WebGL2 backend also writes `gl_PointSize = 1.0` in every vertex shader, so `THREE.Points` is **1 px on both backends**. | Confirmed | [GLSLNodeBuilder.js L1749](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js#L1749) |
| `PointsNodeMaterial` docs: with `Points` the size can't be set ("`sizeNode` has no effect"). For sized points, use a `Sprite` with instancing, for example `new THREE.Sprite(new THREE.PointsNodeMaterial({ positionNode: instancedBufferAttribute(positions) }))` with `sprite.count = N`. Supports `sizeNode`, size attenuation, rotation, `opacityNode`, etc. | Confirmed | [PointsNodeMaterial.js L18-60](https://github.com/mrdoob/three.js/blob/r187/src/materials/nodes/PointsNodeMaterial.js#L18-L60), [docs](https://threejs.org/docs/pages/PointsNodeMaterial.html), [example webgpu_instance_points](https://threejs.org/examples/webgpu_instance_points.html) |
| A `Sprite` is a shared 4-vertex, 2-triangle quad. `object.count` becomes the instance count, so N sized points = N instanced quads = 2N triangles. | Confirmed | [Sprite.js](https://github.com/mrdoob/three.js/blob/r187/src/objects/Sprite.js), [RenderObject.js L689-703](https://github.com/mrdoob/three.js/blob/r187/src/renderers/common/RenderObject.js#L689-L703) |
| Alternatives in official examples: `SpriteNodeMaterial` + `instancedArray(...).toAttribute()` + `Sprite.count` (compute-driven), or `SpriteNodeMaterial` on an `InstancedMesh` of a `PlaneGeometry`. Round points use `opacityNode: shapeCircle()` with `alphaToCoverage`. | Confirmed | [webgpu_compute_particles](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_compute_particles.html), [webgpu_tsl_compute_attractors_particles](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_tsl_compute_attractors_particles.html), [webgpu_instance_points](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_instance_points.html) |
| Wide lines: `Line2` / `LineSegments2` / `Wireframe` from `three/addons/lines/webgpu/` with `Line2NodeMaterial`. `linewidth` is in pixels, or in world units with `worldUnits: true`. | Confirmed | [examples/jsm/lines/webgpu/](https://github.com/mrdoob/three.js/tree/r187/examples/jsm/lines/webgpu), [webgpu_lines_fat](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_lines_fat.html), [docs](https://threejs.org/docs/pages/Line2NodeMaterial.html) |
| Each wide segment is one instance of an 8-vertex, 18-index geometry (**6 triangles per segment**). Round end caps and dashes are cut with fragment `discard`. | Confirmed | [LineSegmentsGeometry.js](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/lines/LineSegmentsGeometry.js), [Line2NodeMaterial.js L322-400](https://github.com/mrdoob/three.js/blob/r187/src/materials/nodes/Line2NodeMaterial.js#L322-L400) |
| **`Line2NodeMaterial` forces `blending = NoBlending`** ("transparency is not supported, yet") and turns on alpha-to-coverage. With `transparent: true` it mixes its colour with `viewportOpaqueMipTexture()` (a copy of the opaque pass) instead of hardware blending, so overlapping semi-transparent wide lines don't blend with each other or with other transparent objects. | Confirmed | [Line2NodeMaterial.js L494-504, L534-536](https://github.com/mrdoob/three.js/blob/r187/src/materials/nodes/Line2NodeMaterial.js#L494-L536) |
| Plain `LineSegments` with a node line material stays a 1 px line on both backends, which is the cheapest way to draw the Backdrop if 1 px is acceptable. | Confirmed (1 px), from the spec and the backend code above | as above |

**Cost (geometry only):** for the Original's scale (the wilting Bloom alone is `n: 9000` points, the Backdrop is 6,000 segments, and the whole Bouquet is in the hundreds of thousands of points), sprite quads mean about 2 triangles per point and wide lines 6 triangles per segment. Vertex counts like that are small for any GPU. The likely bottleneck is fill rate and overdraw on the integrated GPU. **Uncertain**: three.js publishes no numbers for this, and it hasn't been measured.

## 4. Many transparent points: blending, depth, overdraw

| Fact | Status | Source |
|---|---|---|
| Blending modes: `NoBlending`, `NormalBlending` (alpha), `AdditiveBlending`, `SubtractiveBlending`, `MultiplyBlending` (the last two need `premultipliedAlpha`), `CustomBlending`. | Confirmed | [WebGPUPipelineUtils.js](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/utils/WebGPUPipelineUtils.js) |
| Transparent objects are sorted back to front **per render item (object)**, not per point or instance. Inside one instanced sprite draw, alpha-blended points composite in buffer order. | Confirmed | [RenderList.js L45, L403-404](https://github.com/mrdoob/three.js/blob/r187/src/renderers/common/RenderList.js#L403-L404) |
| Order-independent options used in official examples: `AdditiveBlending` with `depthWrite: false` (the attractors example, 2^18 sprites), or `alphaToCoverage: true` (instance-points and compute-particles examples). | Confirmed | examples linked in section 3 |
| `alphaToCoverage` only takes effect with MSAA (`antialias: true`). The WebGPU pipeline enables it only when `sampleCount > 1`, the WebGL state only when `currentSamples > 0`. MSAA is forced off in WebGPU compatibility mode. | Confirmed | [WebGPUPipelineUtils.js L212](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/utils/WebGPUPipelineUtils.js#L212), [WebGLState.js L976](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl-fallback/utils/WebGLState.js#L976) |
| With the default output (tone mapping or sRGB conversion), the renderer draws into an intermediate RGBA render target of type `outputBufferType` (default **`HalfFloatType`**, MSAA'd if `samples` is set) and resolves it to the canvas. The docs say `UnsignedByteType` "might be used" to save memory and bandwidth, at some cost to quality. | Confirmed | [Renderer.js L1886-1910, L2932](https://github.com/mrdoob/three.js/blob/r187/src/renderers/common/Renderer.js#L1886-L1910), [WebGPURenderer.js L44-45](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgpu/WebGPURenderer.js#L44-L45) |
| Overdraw cost scales with (points × on-screen sprite area × samples × bytes per pixel). Half-float plus 4× MSAA multiplies the blending bandwidth. | Uncertain (general GPU reasoning, not measured) | |
| Official guidance specific to very large point counts on integrated GPUs: **none found** in the three.js manual, docs or examples. | Confirmed (absence) | |

## 5. Custom shaders: TSL vs GLSL

| Fact | Status | Source |
|---|---|---|
| The manual: `ShaderMaterial`, `RawShaderMaterial` and `onBeforeCompile()` are **not supported** in `WebGPURenderer` and must be ported to node materials and TSL. `EffectComposer` is also unsupported (a TSL post-processing stack replaces it). | Confirmed | [manual: Migration](https://threejs.org/manual/#en/webgpurenderer) |
| In code, a material with no node mapping (such as `ShaderMaterial`) logs `NodeBuilder: Material "ShaderMaterial" is not compatible.` and is **silently replaced** by a default `NodeMaterial`. It doesn't throw. | Confirmed | [NodeBuilder.js L3628-3634](https://github.com/mrdoob/three.js/blob/r187/src/nodes/core/NodeBuilder.js#L3628-L3634), [NodeLibrary.js](https://github.com/mrdoob/three.js/blob/r187/src/renderers/common/nodes/NodeLibrary.js) |
| Raw GLSL snippets inside TSL: `glslFn` runs natively only on the WebGL backend, and WebGPU needs WGSL (`wgslFn`). The TSL guide shows a manual GLSL-to-WGSL transpile wrapper as a workaround. | Confirmed | [TSL guide](https://github.com/mrdoob/three.js/blob/r187/tsl/content/Guide.md) (around L7259) |
| The reverse route exists: `WebGLNodesHandler` (added March 2026) lets the classic `WebGLRenderer` run node materials and TSL, with listed limitations (no MRT, transmission, WebGPU post stack or storage textures, and more). | Confirmed (exists); maturity uncertain | [WebGLNodesHandler.js](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/tsl/WebGLNodesHandler.js), [PR #32851](https://github.com/mrdoob/three.js/pull/32851) |

## 6. Tooling: Vite + TypeScript

| Fact | Status | Source |
|---|---|---|
| `three@0.187.0` exports `"./webgpu": "./build/three.webgpu.js"` and `"./tsl": "./build/three.tsl.js"`. Use `import * as THREE from 'three/webgpu'` and `import { ... } from 'three/tsl'`. | Confirmed | [package.json](https://github.com/mrdoob/three.js/blob/r187/package.json), [manual](https://threejs.org/manual/#en/webgpurenderer) |
| `three.webgpu.js` and `three.module.js` both import their shared classes from `three.core.js`, so addons that import from `'three'` (such as controls) share the same core classes as `'three/webgpu'`. For import maps the manual maps `"three"` to the WebGPU build. | Confirmed | `build/` files in the [r187 tag](https://github.com/mrdoob/three.js/tree/r187/build), [manual](https://threejs.org/manual/#en/webgpurenderer) |
| Whether importing both `'three'` and `'three/webgpu'` in a Vite build adds dead `WebGLRenderer` code to the bundle. | Uncertain | |
| The installation manual recommends Vite. TypeScript types are community-maintained (three-types/three-ts-types). | Confirmed | [manual: installation](https://threejs.org/manual/#en/installation) |
| `@types/three@0.187.0` (published 30 Oct 2026, same day as r187) ships `three.webgpu.d.ts`, `three.tsl.d.ts`, `WebGPURenderer.d.ts` (including `forceWebGL`), node materials, and `examples/jsm/lines/webgpu/*`. The README says `src` types aim to be complete, while examples aren't guaranteed. | Confirmed | [npm @types/three](https://www.npmjs.com/package/@types/three/v/0.187.0), [three-ts-types](https://github.com/three-types/three-ts-types) |

## 7. Browser support on Linux + AMD (Dec 2026)

| Fact | Status | Source |
|---|---|---|
| Chromium on Linux enables WebGPU by default only for **Intel Gen12+** (Chrome 144) and **NVIDIA driver 535.183.01+ on Wayland** (Chrome 147). Everything else, AMD included, is **behind a flag**: `--enable-unsafe-webgpu --ozone-platform=x11 --use-angle=vulkan --enable-features=Vulkan,VulkanFromANGLE`. | Confirmed (wiki edited 2 Oct 2026) | [gpuweb Implementation Status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status), [Chrome 144](https://developer.chrome.com/blog/new-in-webgpu-144), [Chrome 147-148](https://developer.chrome.com/blog/new-in-webgpu-147-148) |
| On Linux, Chromium's WebGPU runs on **Vulkan** while the rest of the browser stays on OpenGL. Chrome called AMD expansion a "tentative plan". The WebGPU news index (up to 155-156) has no AMD Linux launch. | Confirmed | [Chrome 144](https://developer.chrome.com/blog/new-in-webgpu-144), [WebGPU news](https://developer.chrome.com/docs/web-platform/webgpu/news) |
| Chromium 157/158 status for AMD Linux: no "New in WebGPU" posts found for those versions. | Uncertain | |
| Brave v1.93 (Aug 2026) blanks the WebGPU adapter info (vendor/architecture/device) as an anti-fingerprinting measure. It doesn't say WebGPU is disabled. Whether Brave's GPU gating matches Chrome's isn't documented. | Confirmed (adapter info) / Uncertain (gating) | [Brave privacy update #38](https://brave.com/privacy-updates/38-webgl-webgpu-fingerprinting-protections) |
| Firefox on Linux: WebGPU is on by default **only in Nightly**. Release and Beta need `dom.webgpu.enabled = true` in `about:config`. No WebGPU entry appears in the Firefox 149-160 release notes. | Confirmed | [MDN: Firefox experimental features](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Experimental_features), [gpuweb wiki](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status), [Firefox 160 notes](https://www.firefox.com/en-US/firefox/160.0/releasenotes/) |
| Mozilla's "[meta] Release WebGPU on Linux" is still open. A bug fixed for Firefox 162 keeps Linux gated to Nightly ("we still don't want to ship to Stable yet"). The AMD-on-Linux meta bug was resolved fixed in Aug 2026. The wiki's "expects to ship on Linux in 2026" now looks unlikely. | Confirmed (bugs) / Uncertain (ship date) | [bug 2006676](https://bugzilla.mozilla.org/show_bug.cgi?id=2006676), [bug 2088573](https://bugzilla.mozilla.org/show_bug.cgi?id=2088573), [bug 2050260](https://bugzilla.mozilla.org/show_bug.cgi?id=2050260) |
| Firefox's WebGPU (wgpu) uses Vulkan on Linux. | Uncertain (inferred from Vulkan-related Linux bugs) | Bugzilla, Graphics: WebGPU |

**For the target laptop (integrated AMD Vega, Mesa, no Vulkan driver yet):** in both Brave and Firefox stable, `WebGPURenderer` will take the **WebGL2 backend** by default. That follows from the defaults above and is **confirmed**. After a Vulkan driver is installed, WebGPU should become reachable with the Chromium flags or Firefox's `about:config` pref. That is **uncertain** until it's tried.

## Open points (facts the decision still needs, not decided here)

1. **Fill-rate budget on the target integrated GPU.** How many sprite points of what on-screen size, with how much overdraw, hold the frame rate on each backend. Nothing published answers this; it needs a measurement.
2. **Backdrop line style.** 1 px `LineSegments` (cheap, portable, blends normally) or `Line2` (wide, but no alpha blending in r187). The Original's Backdrop draw call isn't visible in the transcript. Whether `Line2NodeMaterial.blending` can be safely overridden is untested.
3. **Blending model for the thread look.** Additive with `depthWrite: false` and alpha-to-coverage (needs MSAA) are both order-independent and work on both backends. True back-to-front alpha within one point cloud needs a per-point sort: a GPU sort is WebGPU-only in practice, and a CPU sort has unmeasured cost.
4. **Which backend is the primary target.** WebGL2 is what the target laptop will run by default, and the manual still recommends `WebGLRenderer` for pure WebGL 2 apps. `WebGLNodesHandler` is a third option (TSL on `WebGLRenderer`).
5. **Import strategy in Vite.** Importing only `three/webgpu`, or aliasing `three` to it, and the bundle-size effect of mixing the two.
6. **Firefox Linux stable ship date.** Unknown; follow bug 2006676.
