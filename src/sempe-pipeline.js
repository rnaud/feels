import * as THREE from 'three';
import { PAPER_HEX } from './pen-material.js';

// Screen-space Sempé ink-and-wash pipeline:
// 1. 4x MSAA beauty pass renders silky antialiased pen strokes, wash and geometry.
// 2. Normal+Depth pass renders solid front-facing meshes with 24-bit hardware DepthTexture.
// 3. Composite pass extracts delicate crow-quill silhouettes & architectural creases,
//    adds a whisper-loose Sempé sketch retrace, lays soft watercolor contact wash
//    in corners/crevices, applies cold-press cotton rag paper grain, and outputs sRGB.
export function createSempePipeline(renderer) {
  const beautyTarget = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    samples: 4,
  });

  const depthTexture = new THREE.DepthTexture(1, 1);
  depthTexture.type = THREE.UnsignedIntType;
  depthTexture.minFilter = THREE.NearestFilter;
  depthTexture.magFilter = THREE.NearestFilter;

  const normalTarget = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    depthTexture,
    samples: 0,
  });

  const normalOverride = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNorm;
      void main() {
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNorm;
      void main() {
        vec3 n = normalize(vNorm);
        gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
      }
    `,
  });

  const paperColor = new THREE.Color(PAPER_HEX);
  const uniforms = {
    tColor: { value: beautyTarget.texture },
    tDepth: { value: depthTexture },
    tNormal: { value: normalTarget.texture },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uCameraNear: { value: 0.04 },
    uCameraFar: { value: 120.0 },
    uGaze: { value: new THREE.Vector2(0, 0) },
    uPaperLinear: { value: new THREE.Vector3(paperColor.r, paperColor.g, paperColor.b) },
  };

  const compositeMaterial = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      #include <packing>
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform sampler2D tNormal;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform vec2 uGaze;
      uniform vec3 uPaperLinear;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float viewDist(vec2 uv) {
        float d = texture2D(tDepth, clamp(uv, 0.001, 0.999)).x;
        if (d >= 0.9999) return uCameraFar;
        return -perspectiveDepthToViewZ(d, uCameraNear, uCameraFar);
      }

      vec3 readNormal(vec2 uv) {
        vec4 s = texture2D(tNormal, clamp(uv, 0.001, 0.999));
        if (s.a < 0.5) return vec3(0.0, 0.0, 1.0);
        return normalize(s.rgb * 2.0 - 1.0);
      }

      // Delicate crow-quill silhouette + interior architectural crease detector.
      float detectEdge(vec2 uv, vec2 px, out float outDist) {
        float cD = viewDist(uv);
        outDist = cD;
        vec3 cN = readNormal(uv);

        float dL = viewDist(uv - vec2(px.x, 0.0));
        float dR = viewDist(uv + vec2(px.x, 0.0));
        float dU = viewDist(uv + vec2(0.0, px.y));
        float dB = viewDist(uv - vec2(0.0, px.y));

        float minD = min(cD, min(min(dL, dR), min(dU, dB)));
        float depthDiff = max(
          max(abs(cD - dL), abs(cD - dR)),
          max(abs(cD - dU), abs(cD - dB))
        );
        float relDepth = depthDiff / max(minD * 0.14 + 0.09, 0.09);
        float silEdge = smoothstep(0.72, 1.80, relDepth);

        vec3 nL = readNormal(uv - vec2(px.x, 0.0));
        vec3 nR = readNormal(uv + vec2(px.x, 0.0));
        vec3 nU = readNormal(uv + vec2(0.0, px.y));
        vec3 nB = readNormal(uv - vec2(0.0, px.y));
        float normDiff = max(
          max(length(cN - nL), length(cN - nR)),
          max(length(cN - nU), length(cN - nB))
        );
        float isGeo = step(cD, uCameraFar * 0.92);
        float creaseEdge = smoothstep(0.46, 0.95, normDiff) * isGeo;

        return max(silEdge, creaseEdge * 0.72);
      }

      void main() {
        vec2 px = 1.0 / uResolution;
        vec2 paperCoord = vUv * (uResolution / 900.0) + uGaze * vec2(0.85, -0.65);

        // Subtle organic nib-hand wobble (~0.6px) breaks geometric rigidity while keeping details crisp.
        vec2 wobble = vec2(
          vnoise(paperCoord * 22.0 + vec2(1.7, 9.2)) - 0.5,
          vnoise(paperCoord * 22.0 + vec2(8.3, 2.8)) - 0.5
        ) * px * 0.72;

        vec2 wUv = clamp(vUv + wobble, 0.001, 0.999);
        vec3 beauty = texture2D(tColor, vUv + wobble * 0.30).rgb;

        // Hair-fine primary dip-pen contour & architectural crease.
        float dist;
        float edge = detectEdge(wUv, px * 0.80, dist);

        // Whisper-loose Sempé double-stroke retrace on foreground silhouettes only.
        vec2 retraceOff = vec2(
          sin(paperCoord.y * 15.0) * 0.6 + 1.15,
          cos(paperCoord.x * 13.0) * 0.6 - 0.85
        ) * px;
        float dist2;
        float retrace = detectEdge(clamp(wUv + retraceOff, 0.001, 0.999), px * 0.78, dist2);
        float retraceMask = smoothstep(9.0, 2.0, min(dist, dist2));
        float looseNib = smoothstep(0.55, 0.98, retrace) * 0.18 * retraceMask;

        // Variable nib pressure + tiny dry-nib paper tooth skips.
        float pressure = 0.66 + 0.42 * vnoise(paperCoord * 16.0 + vec2(4.1, 7.5));
        float paperSkip = smoothstep(0.14, 0.38, vnoise(paperCoord * 90.0));
        float finalEdge = clamp(edge * pressure * (0.76 + 0.24 * paperSkip) + looseNib, 0.0, 0.88);

        // Screen-space contact ambient occlusion -> delicate Sempé watercolor wash in crevices.
        float centerD = viewDist(vUv);
        float ao = 0.0;
        if (centerD < uCameraFar * 0.88) {
          float radius = clamp(10.0 / max(centerD * 0.45 + 0.75, 0.75), 3.0, 11.5);
          float angle0 = hash21(floor(gl_FragCoord.xy)) * 6.2831;
          for (int i = 0; i < 8; i++) {
            float a = angle0 + float(i) * 0.785398 + float(i & 1) * 0.18;
            float r = radius * (0.45 + 0.55 * float(i + 1) / 8.0);
            float sampleD = viewDist(vUv + vec2(cos(a), sin(a)) * px * r);
            float delta = centerD - sampleD;
            float rangeCheck = smoothstep(0.70, 0.05, abs(delta));
            ao += smoothstep(0.015, 0.22, delta) * rangeCheck;
          }
          ao /= 8.0;
        }
        float washTex = 0.70 + 0.48 * vnoise(paperCoord * 11.0);
        float contactWash = smoothstep(0.15, 0.74, ao) * 0.22 * washTex;

        // Fine diagonal pen ticks inside the deepest contact corners.
        float hatchCoord = (paperCoord.x * 0.82 + paperCoord.y * 0.57) * 195.0
                         + (vnoise(paperCoord * 36.0) - 0.5) * 0.7;
        float hatchTick = 1.0 - smoothstep(0.05, 0.13, abs(fract(hatchCoord) - 0.5));
        float contactHatch = smoothstep(0.50, 0.84, ao) * hatchTick * 0.28 * smoothstep(8.5, 2.0, centerD);

        // Linear-space warm India ink & atmospheric distance palette.
        float distFade = smoothstep(4.8, 17.5, min(dist, centerD));
        vec3 nearInk = vec3(0.015, 0.013, 0.011);
        vec3 farInk = vec3(0.24, 0.22, 0.195);
        vec3 edgeCol = mix(nearInk, farInk, distFade * 0.72);
        vec3 washTint = vec3(0.68, 0.65, 0.61);

        float beautyLuma = dot(beauty, vec3(0.299, 0.587, 0.114));
        vec3 col = mix(beauty, beauty * washTint, contactWash * smoothstep(0.06, 0.35, beautyLuma));
        col = mix(col, edgeCol, contactHatch * smoothstep(0.08, 0.30, beautyLuma));
        col = mix(col, edgeCol, finalEdge * smoothstep(0.03, 0.22, beautyLuma));

        // Tactile cold-press cotton rag paper grain across the entire sheet.
        vec2 grainPx = gl_FragCoord.xy * 0.52;
        float fineFiber = vnoise(grainPx * 0.85) * 0.55 + vnoise(grainPx * 2.1 + vec2(5.2, 1.3)) * 0.45;
        float broadPaper = vnoise(paperCoord * 6.0);
        float paperGrain = (fineFiber - 0.5) * 0.032 + (broadPaper - 0.5) * 0.018;
        col += vec3(paperGrain, paperGrain * 0.96, paperGrain * 0.86);

        // Subtle Sempé sketchbook page margin softening in the outer corners.
        vec2 centered = (vUv - 0.5) * 2.0;
        float corner = length(centered * vec2(0.92, 0.96));
        float marginSoft = smoothstep(1.22, 1.58, corner) * 0.26;
        vec3 paperBase = uPaperLinear + vec3(paperGrain * 0.6);
        col = mix(col, paperBase, marginSoft);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compositeMaterial);
  quad.frustumCulled = false;
  quadScene.add(quad);

  const hiddenInNormalPass = [];

  function setSize(width, height, pixelRatio) {
    const w = Math.max(1, Math.floor(width * pixelRatio));
    const h = Math.max(1, Math.floor(height * pixelRatio));
    if (beautyTarget.width !== w || beautyTarget.height !== h) {
      beautyTarget.setSize(w, h);
      normalTarget.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
    }
  }

  function render(scene, camera, activeWorld, yaw, pitch) {
    // Pass 1: 4x MSAA Beauty pass
    renderer.setClearColor(PAPER_HEX, 1);
    renderer.setRenderTarget(beautyTarget);
    renderer.clear();
    renderer.render(scene, camera);

    // Pass 2: View-space normals + 24-bit depth of solid front-facing meshes
    hiddenInNormalPass.length = 0;
    if (activeWorld) {
      activeWorld.traverse(obj => {
        if (!obj.visible) return;
        const skip =
          obj.isLine ||
          obj.isLineSegments ||
          obj.isPoints ||
          (obj.isMesh && (obj.material?.side === THREE.BackSide || obj.material?.userData?.isWash));
        if (skip) {
          obj.visible = false;
          hiddenInNormalPass.push(obj);
        }
      });
    }
    const prevOverride = scene.overrideMaterial;
    scene.overrideMaterial = normalOverride;
    renderer.setClearColor(0x8080ff, 0);
    renderer.setRenderTarget(normalTarget);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = prevOverride;
    for (const obj of hiddenInNormalPass) obj.visible = true;
    hiddenInNormalPass.length = 0;

    // Pass 3: Sempé Ink, Crease, Wash & Rag-Paper Composite -> sRGB screen
    uniforms.uCameraNear.value = camera.near;
    uniforms.uCameraFar.value = camera.far;
    uniforms.uGaze.value.set(yaw, pitch);
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCamera);
  }

  return { setSize, render };
}
