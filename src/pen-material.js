import * as THREE from 'three';

// Warm archival rag paper and charcoal-sepia ink palette shared across the ink edition.
export const PAPER_HEX = 0xfaf8f3;
export const INK_HEX = 0x1c1916;

// Sempé-inspired pen-and-wash surface shader:
// - Lit paper surfaces match PAPER_HEX seamlessly in linear space so objects
//   and untouched page background live on the exact same sheet of cotton paper.
// - Shaded turns receive uneven translucent ink wash + broken, tapered,
//   hand-drawn vertical/contour nib strokes that soften with distance.
// - Dark materials (cats, coats, awning recesses) hold velvety charcoal ink
//   wash and dense hatching while preserving crisp sunlit rim highlights.
export function penPaper(density = 0) {
  const material = new THREE.MeshBasicMaterial({ color: PAPER_HEX });
  material.onBeforeCompile = shader => {
    shader.uniforms.penDensity = { value: density };
    shader.vertexShader =
      'varying vec3 penP; varying vec3 penN; varying float penDist;\n' +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 objScale = vec3(
        length(modelMatrix[0].xyz),
        length(modelMatrix[1].xyz),
        length(modelMatrix[2].xyz)
      );
      penP = position * objScale;
      penN = inverseTransformDirection(normalize(normalMatrix * normal), viewMatrix);
      vec4 penMv = modelViewMatrix * vec4(position, 1.0);
      penDist = -penMv.z;`
    );
    shader.fragmentShader =
      `varying vec3 penP; varying vec3 penN; varying float penDist; uniform float penDensity;
      float penHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float penNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = penHash(i);
        float b = penHash(i + vec2(1.0, 0.0));
        float c = penHash(i + vec2(0.0, 1.0));
        float d = penHash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      // Broken, subtly wobbly, tapered parallel dip-pen strokes along uv.y.
      float nibStrokes(vec2 uv, float spacing, float dashFreq, float thickness, float fill) {
        float col = uv.x * spacing;
        float id = floor(col);
        float h1 = penHash(vec2(id, 3.7));
        float h2 = penHash(vec2(id, 17.3));
        float wobble = (penNoise(vec2(id * 1.37, uv.y * 5.0)) - 0.5) * 0.22
                     + sin(uv.y * 17.0 + h1 * 6.283) * 0.048;
        float f = fract(col + wobble) - 0.5 + (h1 - 0.5) * 0.14;
        float along = uv.y * dashFreq + h2 * 7.13;
        float segId = floor(along);
        float segFrac = fract(along);
        float segKeep = step(1.0 - fill, penHash(vec2(id, segId + 11.0)));
        float taper = smoothstep(0.04, 0.22, segFrac) * smoothstep(0.96, 0.78, segFrac);
        float width = thickness * (0.65 + 0.55 * taper) * (0.84 + 0.32 * h2);
        float fw = max(fwidth(col) * 0.78, 0.024);
        float stroke = 1.0 - smoothstep(width, width + fw, abs(f));
        float moireFade = 1.0 - smoothstep(0.38, 0.85, fwidth(col));
        return stroke * segKeep * taper * moireFade;
      }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec3 n = normalize(penN);
      vec3 an = abs(n);
      vec3 lightDir = normalize(vec3(0.56, 1.12, 0.80));
      float ndl = dot(n, lightDir);

      vec2 p = an.y > 0.72 ? penP.xz : (an.x > an.z ? penP.zy : penP.xy);
      float cloud = penNoise(p * 2.6) * 0.65 + penNoise(p * 7.8) * 0.35;

      // Lit 'paper' stays clean; 'shaded' gets sculpted shadow pockets;
      // 'dark' (density ~0.68) holds rich velvety ink-and-hatch contrast with crisp sunlit rims.
      float darkBoost = smoothstep(0.45, 0.70, penDensity);
      float rawShade = clamp(0.42 - ndl * 0.60 + penDensity * 0.58 + darkBoost * 0.22, 0.0, 1.0);
      float shade = clamp(rawShade + (cloud - 0.5) * 0.20, 0.0, 1.0);

      // Vertical-dominant hatching on walls, cups, chairs and figures; airy diagonal on flat tops.
      vec2 hUV = an.y > 0.72
        ? vec2(p.x * 0.86 + p.y * 0.51, -p.x * 0.51 + p.y * 0.86)
        : vec2(p.x + p.y * 0.10, p.y - p.x * 0.10);
      vec2 cUV = vec2(p.x * 0.64 - p.y * 0.77, p.x * 0.77 + p.y * 0.64);

      float distSoft = smoothstep(4.8, 17.0, penDist);
      float spacing = mix(27.0, 15.0, distSoft);

      float primaryMask = smoothstep(0.38, 0.64, shade);
      float fill1 = mix(0.44, 0.92, smoothstep(0.38, 0.84, shade));
      float h1 = nibStrokes(hUV, spacing, 2.3, 0.042, fill1) * primaryMask;

      float crossMask = smoothstep(0.62, 0.84, shade);
      float fill2 = mix(0.32, 0.85, smoothstep(0.62, 0.94, shade));
      float h2 = nibStrokes(cUV, spacing * 0.88, 2.6, 0.038, fill2) * crossMask;

      // Delicate translucent warm grey-sepia watercolor wash under shadow lines.
      // Exact linear value of PAPER_HEX (0xfaf8f3) so lit surfaces match the clear color.
      vec3 paperLin = diffuseColor.rgb;
      vec3 washLin = vec3(0.56, 0.53, 0.48);
      vec3 darkWashLin = vec3(0.11, 0.098, 0.088);
      vec3 nearInkLin = vec3(0.015, 0.013, 0.011);
      vec3 farInkLin = vec3(0.24, 0.22, 0.195);
      vec3 inkLin = mix(nearInkLin, farInkLin, distSoft * 0.72);

      float washPatch = smoothstep(0.24, 0.78, cloud);
      float midWash = smoothstep(0.36, 0.88, shade) * (0.04 + 0.14 * penDensity) * (0.70 + 0.45 * washPatch);
      float richDark = darkBoost * smoothstep(0.48, 0.92, shade) * (0.42 + 0.24 * washPatch);

      vec3 col = mix(paperLin, washLin, clamp(midWash, 0.0, 0.42));
      col = mix(col, darkWashLin, clamp(richDark, 0.0, 0.68));

      float strokes = max(h1, h2 * 0.92);
      float strokeInk = strokes * (0.56 + 0.44 * smoothstep(0.40, 0.82, shade));
      col = mix(col, inkLin, clamp(strokeInk, 0.0, 0.94));
      diffuseColor.rgb = col;`
    );
  };
  material.customProgramCacheKey = () => `feels-sempe-pen-v2-${density}`;
  return material;
}
