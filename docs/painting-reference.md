# Painting9 reference and port

Reference: [Maxime Heckel, painting9](https://r3f.maximeheckel.com/painting9). The live reference was inspected on December 2, 2026, including its `painting9-be9153177bd57416.js` bundle. This replaces an earlier, looser two-layer brush approximation.

## Preserved algorithms and settings

| Reference pass | WebGL implementation |
| --- | --- |
| `computeTensor` | Full-resolution RGB Sobel tensor with a four-pixel footprint; signed Jxy; perspective depth and detail adaptation |
| `computeRefresh` | Per-pixel source reference plus 48-frame repaint budget; maximum-channel motion threshold 0.03 |
| `poolRefresh` / `expandRefresh` | 16×16 maximum pooling and brush-footprint expansion; separate pixel and stroke-center budgets |
| `computeStrokes` | One jittered grid, correlated brush families, four source-color rules, tangent orientation, curved strokes, HSV variation and saturation ×1.2 |
| `computePainting` | Ordered neighboring strokes onto paper/history; procedural coverage and paint height; Mixbox latent pigment interpolation |
| `lightPainting` | Sobel normals from paint height and paper, diffuse light and restrained specular highlight in the same color space |

Oil preset: grid 22; size 1.2; variation 0.6; length 1.4; thinness 1.2; roundness 0.65; opacity 0.85; hue variation 0.75; grain 0.65; softness 0.12; streak length 1.5; dry edge 0.3; bristles 28; relief 0.15. Adaptive depth influence 0.7; detail influence 1; size range 0.55–1.6; depth range 5–25. Surface light `(1.2, 1.2, 0.5)`; paper texture 0.15. The reference's four Scene color rules override the base preset in the same order.

## Necessary implementation differences

- WGSL compute/storage buffers become GLSL fragment passes and WebGL2 float render targets. Stroke records retain the same five-vec4 layout, stored in five texture bands.
- WebGL uses bottom-up texture coordinates. Tensor Y, paper sampling, and the final surface light are adapted consistently. Floating-point/hash precision and the WebGL scene renderer can produce individual stroke differences; this is not claimed to be pixel-identical.
- The production scene view fills its existing frame and caps render buffers at 1,400 pixels. The controlled comparison enables the reference's white margin and allows 2,560 pixels, matching the browser used for visual validation.
- Optional video input, disabled outline controls, and the demo's settings panel are not included. The unused transparency history is omitted because outlines are disabled. The demo's flow fallback is disabled for its 3D scene and is likewise disabled here.
- The production view offers Still (default) and Movement. Still pauses the scene clock while painting continues to converge. Production also holds the stroke-placement seed after 48 passes to reduce moving-scene shimmer; camera changes now restart coverage on the current colored source (see the camera correction below). This is an intentional temporal adjustment, not part of the original reference. The comparison fixture keeps the unmodified, continuously advancing reference seed.
- Changes to scenes and canvas size explicitly reset history. The reference fixture retains selective refresh during camera movement; production now discards screen-space paint when the view changes.

## Comparison fixture

`test/painting-reference.html` uses the exact reference lemon model, camera `[-5, 2.5, 11]`, FOV 25, near/far 1/200, model centering/rotation/scale, ambient intensity 1.25, directional intensity 3 at `[10, 10, 10]`, blue gradient background, and translucent floor. Open it alongside the source URL after `npm run dev`. It is excluded from Vite's production HTML inputs.

## Attribution

- Painting algorithms and preset: Maxime Heckel, source URL above.
- Paper and pigment lookup textures: downloaded from the reference's `/assets/paper/watercolor.png` and `/assets/mixbox-lut.png`; served locally without alteration.
- Mixbox pigment mixing: [Mixbox by Secret Weapons](https://scrtwpns.com/mixbox/); its polynomial and lookup representation are used by the reference. See the upstream project for licensing terms.
- Test-only model: **Lemons**, by [freemodels](https://sketchfab.com/uploadingfreemodelseveryday), [source model](https://sketchfab.com/3d-models/lemons-1797641807d946ae9ae2309ddfe6ffd3), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The files preserve the model's embedded attribution. The model does not appear in the production scenes.

## Faster convergence without reducing paint quality

Production enables `fastSettle` in addition to stable brush placement. It executes the same 48 ordered paint iterations in batches of four per displayed frame. For a still scene, it reuses the unchanged beauty/depth image and structure tensor. Once settled, only the final surface-light pass runs. Moving scenes continue refreshing at up to 30 Hz; pausing completes a full refresh budget. A new production camera view restarts coverage on its own colored source; a stationary view retains pigment history. Resolution, stroke count, brush rules, Mixbox mixing, and relief are unchanged. The reference comparison fixture retains the original scheduling by default.

`test/painting-performance.html` provides a real WebGL comparison. It warms shader programs, waits for both textures, renders identical frozen geometry with each schedule, and hashes the final RGBA pixels. Four alternating runs help avoid favoring a warmed second path. It excludes network loading and initial shader compilation, and is excluded from production builds.

Local Chrome measurements on the redesigned scenes were 2,022–2,103 ms versus 193–217 ms for home and aquarium at 900×600 and home at 390×560. All four final-pixel hashes matched within each comparison. These are local computer measurements, including a phone-sized canvas, not real-phone hardware measurements or a universal startup-time guarantee. The fixture can be rerun against the current layouts.


## Painted lighting and production brush treatment (December 3, 2026)

Production now opts into `painterly`, an intentional art-direction departure from the reference preset. The controlled lemon/reference fixture keeps it disabled.

- Scene materials group illumination into broad warm light and cool shadow colors, with feathered transitions and restrained object-anchored pigment variation. Cast shadows still ground the objects, but light no longer washes their colors toward white.
- The first coat uses a lightly blurred, colored source rather than exposed white paper. Brush gaps therefore reveal underpainting. Production surface lighting is matte; additive white specular highlights are disabled. Paper tooth and relief remain at reduced strength.
- Marks have broader coverage, less fragmented dry edges, and pigment loading variation along their bristles. Hue scatter is reduced. The ordered 48-pass process, selective refresh, and Mixbox mixing remain.
- Important open structural paths are painted as width-controlled ribbons. Their original position buffers remain the animation source, and ribbons update only when those buffers change. Book details and atmospheric lines stay light. Thin rods/tubes gain cross-section without shifting their anchors.
- Small organic forms gain slight deterministic irregularity. Architectural shells retain exact joins. Aquarium kelp now has filled, animated leaf blades in addition to its original paths.

Validation includes all 37 desktop and portrait compositions, stationary/moving/paused browser checks, animated ribbon and geometry regression tests, and the GPU performance fixture. That fixture also renders a deliberately empty brush layer: production must show a blue first coat at every pixel while the reference path retains white paper. Its speed comparison uses the production brush treatment on both schedules, so identical hashes test scheduling equivalence, not equivalence to the previous visual style.

With the new production treatment, the same local GPU comparison measured 203–208 ms for the fast schedule versus 2,024–2,188 ms for the original schedule, with identical final pixels in each pair. The empty-brush probe produced blue underpaint `[51, 87, 112]` instead of reference paper `[249, 249, 249]`. These exclude loading and shader compilation and are not physical-phone measurements.

## Camera motion correction (December 3, 2026)

Production enables `resetOnViewChange`. Previously, every camera change restarted the stable brush seed but retained the old screen-space pigment. Slow easing repeatedly applied the first four stroke layers over an unrelated previous view, leaving trails and displaced edges. Now a changed view or projection starts its four ordered layers from the current colored underpainting. Once the camera stops, the remaining layers converge as before. Object animation with a fixed camera still uses selective refresh. The reference preset keeps its original history policy by default; this is an explicit production interaction adjustment, not a claim of identical behavior to painting9.

`test/painting-interaction.html` exposes `paintingReview.show(key, yaw, pitch)` for multi-angle visual inspection and `paintingReview.cameraCheck(key)` for real GPU regression checks. The latter pans through fifteen views, then compares the moving-view pixels with a fresh render at that exact camera, and the settled pixels with a fresh 48-layer painting. Both must match. `?legacy` disables the new camera policy to reproduce the old accumulation behavior. Test pages are excluded from production builds.
