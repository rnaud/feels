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
- The production view offers Still (default) and Movement. Still pauses the scene clock while painting continues to converge. Production also holds the stroke-placement seed after 48 passes to reduce moving-scene shimmer; camera changes restart the coverage sequence without clearing paint. This is an intentional temporal adjustment, not part of the original reference. The comparison fixture keeps the unmodified, continuously advancing reference seed.
- Changes to scenes and canvas size explicitly reset history. Camera movement uses selective refresh, as in the reference's default mode.

## Comparison fixture

`test/painting-reference.html` uses the exact reference lemon model, camera `[-5, 2.5, 11]`, FOV 25, near/far 1/200, model centering/rotation/scale, ambient intensity 1.25, directional intensity 3 at `[10, 10, 10]`, blue gradient background, and translucent floor. Open it alongside the source URL after `npm run dev`. It is excluded from Vite's production HTML inputs.

## Attribution

- Painting algorithms and preset: Maxime Heckel, source URL above.
- Paper and pigment lookup textures: downloaded from the reference's `/assets/paper/watercolor.png` and `/assets/mixbox-lut.png`; served locally without alteration.
- Mixbox pigment mixing: [Mixbox by Secret Weapons](https://scrtwpns.com/mixbox/); its polynomial and lookup representation are used by the reference. See the upstream project for licensing terms.
- Test-only model: **Lemons**, by [freemodels](https://sketchfab.com/uploadingfreemodelseveryday), [source model](https://sketchfab.com/3d-models/lemons-1797641807d946ae9ae2309ddfe6ffd3), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The files preserve the model's embedded attribution. The model does not appear in the production scenes.

## Faster convergence without reducing paint quality

Production enables `fastSettle` in addition to stable brush placement. It executes the same 48 ordered paint iterations in batches of four per displayed frame. For a still scene, it reuses the unchanged beauty/depth image and structure tensor. Once settled, only the final surface-light pass runs. Moving scenes continue refreshing at up to 30 Hz; pausing completes a full refresh budget. A new camera view restarts coverage without discarding pigment history. Resolution, stroke count, brush rules, Mixbox mixing, and relief are unchanged. The reference comparison fixture retains the original scheduling by default.

`test/painting-performance.html` provides a real WebGL comparison. It warms shader programs, waits for both textures, renders identical frozen geometry with each schedule, and hashes the final RGBA pixels. Four alternating runs help avoid favoring a warmed second path. It excludes network loading and initial shader compilation, and is excluded from production builds.

Local Chrome measurements on the redesigned scenes were 2,022–2,103 ms versus 193–217 ms for home and aquarium at 900×600 and home at 390×560. All four final-pixel hashes matched within each comparison. These are local computer measurements, including a phone-sized canvas, not real-phone hardware measurements or a universal startup-time guarantee. The fixture can be rerun against the current layouts.
