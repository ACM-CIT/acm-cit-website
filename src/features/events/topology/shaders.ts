import * as THREE from "three";
import { HERITAGE_PALETTE } from "@/lib/three-studio";

/**
 * Calibrated obsidian measurement floor shader with subtle radial datum arcs fading into #050507.
 */
export function createTopologyFloorMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uAmber: { value: new THREE.Color(HERITAGE_PALETTE.amberCoreHex) },
      uLine: { value: new THREE.Color("#2a2c35") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform vec3 uAmber;
      uniform vec3 uLine;

      void main() {
        float dist = length(vWorldPos.xz);
        float outerMask = 1.0 - smoothstep(2.9, 4.35, dist);

        // Delicate radial rings around central core (r = 1.15, 2.25, 3.15)
        float r1 = smoothstep(0.018, 0.0, abs(dist - 1.15));
        float r2 = smoothstep(0.018, 0.0, abs(dist - 2.25));
        float r3 = smoothstep(0.016, 0.0, abs(dist - 3.15));
        float ringMask = clamp(r1 + r2 + r3, 0.0, 1.0);

        // Orthogonal compass axes
        float axisX = smoothstep(0.012, 0.0, abs(vWorldPos.z)) * smoothstep(0.85, 1.2, dist);
        float axisZ = smoothstep(0.012, 0.0, abs(vWorldPos.x)) * smoothstep(0.85, 1.2, dist);
        float gridMask = clamp((axisX + axisZ) * 0.45, 0.0, 1.0);

        vec3 color = mix(uLine, uAmber, ringMask * 0.58);
        float alpha = outerMask * (ringMask * 0.34 + gridMask * 0.16);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

/**
 * Conduit trace shader carrying animated amber energy packets outward from Chapter core to each cluster dais.
 */
export function createConduitBusMaterial(initialMix = 0.35): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uHighlight: { value: initialMix },
      uBaseColor: { value: new THREE.Color("#2b1c12") },
      uAmberColor: { value: new THREE.Color(HERITAGE_PALETTE.amberCoreHex) },
      uSignalColor: { value: new THREE.Color(HERITAGE_PALETTE.amberSignalHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHighlight;
      uniform vec3 uBaseColor;
      uniform vec3 uAmberColor;
      uniform vec3 uSignalColor;

      void main() {
        float phase = fract(vUv.x * 2.2 - uTime * 0.42);
        float pulse = smoothstep(0.0, 0.25, phase) * (1.0 - smoothstep(0.25, 0.72, phase));
        vec3 base = mix(uBaseColor, uAmberColor, clamp(uHighlight * 0.78 + 0.16, 0.0, 1.0));
        vec3 col = mix(base, uSignalColor, pulse * (0.35 + uHighlight * 0.65));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
