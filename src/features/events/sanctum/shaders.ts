import * as THREE from "three";
import { HERITAGE_PALETTE } from "@/lib/three-studio";

export function createVolumetricShaftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.36 },
      uColorDeep: { value: new THREE.Color(HERITAGE_PALETTE.amberDeepHex) },
      uColorHot: { value: new THREE.Color(HERITAGE_PALETTE.amberSignalHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorDeep;
      uniform vec3 uColorHot;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float facing = abs(dot(n, v));
        float edgeFade = pow(clamp(facing, 0.0, 1.0), 1.85);
        float verticalRamp = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
        float wave = 0.84 + 0.16 * sin(vUv.y * 12.0 - uTime * 0.5 + vUv.x * 6.2831);
        float sideFeather = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

        float alpha = edgeFade * verticalRamp * sideFeather * wave * uIntensity * 0.32;
        vec3 col = mix(uColorDeep, uColorHot, pow(vUv.y, 0.65) * 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** Single-pass analytical obsidian floor shader used across all tiers (no multi-pass reflector bloat). */
export function createObsidianFloorShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFocusZ: { value: -18.5 },
      uBaseColor: { value: new THREE.Color("#060608") },
      uGridColor: { value: new THREE.Color("#1c1c20") },
      uAmberReflection: { value: new THREE.Color(HERITAGE_PALETTE.amberCoreHex) },
      uHotAmber: { value: new THREE.Color(HERITAGE_PALETTE.amberSignalHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFocusZ;
      uniform vec3 uBaseColor;
      uniform vec3 uGridColor;
      uniform vec3 uAmberReflection;
      uniform vec3 uHotAmber;

      varying vec3 vWorldPos;

      void main() {
        vec2 tile = abs(fract(vWorldPos.xz * 0.32 - 0.5) - 0.5) / max(fwidth(vWorldPos.xz * 0.32), vec2(0.0001));
        float line = 1.0 - min(min(tile.x, tile.y), 1.0);

        float centerTrack = exp(-abs(vWorldPos.x) * 0.55);
        float sanctuaryWash = exp(-length(vec2(vWorldPos.x * 0.45, vWorldPos.z - uFocusZ)) * 0.16);
        float pulse = 0.88 + 0.12 * sin(vWorldPos.z * 0.45 - uTime * 1.1);

        float distFade = exp(-length(vWorldPos.xz - cameraPosition.xz) * 0.036);
        vec3 col = mix(uBaseColor, uGridColor, line * 0.42 * distFade);
        col += uAmberReflection * centerTrack * 0.2 * pulse * distFade;
        col += uHotAmber * sanctuaryWash * 0.3;
        col = mix(vec3(0.014, 0.014, 0.018), col, clamp(distFade * 1.15, 0.08, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createEnergyFilamentMaterial(baseIntensity = 0.45): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uFocusMix: { value: baseIntensity },
      uDeep: { value: new THREE.Color(HERITAGE_PALETTE.amberDeepHex) },
      uCore: { value: new THREE.Color(HERITAGE_PALETTE.amberCoreHex) },
      uSignal: { value: new THREE.Color(HERITAGE_PALETTE.amberSignalHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFocusMix;
      uniform vec3 uDeep;
      uniform vec3 uCore;
      uniform vec3 uSignal;

      varying vec2 vUv;
      varying vec3 vNormalView;

      void main() {
        float waveA = 0.5 + 0.5 * sin(vUv.y * 12.0 - uTime * 2.2);
        float waveB = 0.5 + 0.5 * sin(vUv.x * 8.0 + uTime * 1.4);
        float energy = mix(0.28, 1.0, waveA * 0.65 + waveB * 0.35);

        vec3 base = mix(uDeep, uCore, energy);
        vec3 col = mix(base, uSignal, uFocusMix * 0.65);
        vec3 finalColor = col * (0.72 + uFocusMix * 0.95);
        gl_FragColor = vec4(finalColor, mix(0.6, 0.98, uFocusMix));
      }
    `,
  });
}

export function createHorizonGlowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uInner: { value: new THREE.Color(HERITAGE_PALETTE.amberCoreHex) },
      uOuter: { value: new THREE.Color("#070709") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInner;
      uniform vec3 uOuter;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - vec2(0.5, 0.45)) * vec2(1.4, 1.8));
        float glow = exp(-d * d * 4.2);
        vec3 col = mix(uOuter, uInner * 0.45, glow);
        gl_FragColor = vec4(col, glow * 0.72);
      }
    `,
  });
}
