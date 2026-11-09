/**
 * GPGPU + render shaders for the Cortex (SILVIA_LANDING.md §8.3–8.4).
 * Cheap trig flow fields instead of curl noise keep 65k particles at 60fps.
 */

const COMMON = /* glsl */ `
uniform sampler2D uTarget;
uniform float uTime;
uniform vec3 uScaleA;
uniform vec3 uScaleB;
uniform vec3 uOffsetA;
uniform vec3 uOffsetB;
uniform float uSpinA;
uniform float uSpinB;
uniform float uTiltX;
uniform float uTiltY;
uniform float uReach;

vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 rotZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }

vec3 flow(vec3 p, float t) {
  return vec3(
    sin(p.y * 1.7 + p.z * 0.9 + t) + sin(p.z * 3.1 - t * 0.7) * 0.5,
    sin(p.z * 1.3 + p.x * 1.1 - t * 0.8) + sin(p.x * 2.7 + t * 0.6) * 0.5,
    sin(p.x * 1.5 + p.y * 1.2 + t * 0.9) + sin(p.y * 2.9 - t * 0.5) * 0.5
  ) * 0.66;
}

vec3 hash3(float n) {
  return fract(sin(vec3(n * 127.1, n * 311.7, n * 74.7)) * 43758.5453) - 0.5;
}

// Decode w = group * 100 + kind + param, animate per kind, then place in world space.
vec3 targetWorld(vec4 t) {
  float info = t.w;
  float group = step(99.5, info);
  float rem = info - group * 100.0;
  float kind = floor(rem + 0.0001);
  float param = rem - kind;
  vec3 p = t.xyz;

  if (kind > 0.5 && kind < 4.5) {
    // robot arm forward kinematics, distal joint first, rest-pose pivots
    vec3 P1 = vec3(-0.3, -0.55, 0.0);
    vec3 P2 = vec3(-0.18, 0.28, 0.0);
    vec3 P3 = vec3(0.42, 0.5, 0.0);
    float a1 = sin(uTime * 0.7) * 0.1 - uReach * 0.22;
    float a2 = sin(uTime * 0.9 + 1.3) * 0.16 + uReach * 0.3;
    float a3 = sin(uTime * 1.4 + 0.4) * 0.28 - uReach * 0.2;
    float yaw = sin(uTime * 0.33) * 0.55;
    if (kind > 3.5) p = rotZ(p - P3, a3) + P3;
    if (kind > 2.5) p = rotZ(p - P2, a2) + P2;
    if (kind > 1.5) p = rotZ(p - P1, a1) + P1;
    vec3 Y = vec3(-0.3, 0.0, 0.0);
    p = rotY(p - Y, yaw) + Y;
  } else if (kind > 4.5 && kind < 5.5) {
    p.y += sin(p.x * 4.2 - uTime * 1.7 + param * 6.2831) * 0.12 + sin(p.x * 9.0 + uTime * 1.1 + param * 3.0) * 0.03;
  } else if (kind > 5.5 && kind < 6.5) {
    float ch = floor(param * 8.0 + 0.01);
    float burst = smoothstep(0.6, 1.0, sin(uTime * 0.7 + ch * 1.3));
    p.y += (sin(p.x * 7.0 + uTime * 2.0 + ch * 1.7) * 0.5
          + sin(p.x * 17.0 - uTime * 3.3 + ch * 2.9) * (0.3 + burst * 0.4)
          + sin(p.x * 41.0 + uTime * 5.7 + ch * 0.7) * 0.14) * 0.085;
  } else if (kind > 6.5 && kind < 7.5) {
    p += flow(p * 1.4, uTime * 0.12) * 0.05;
  } else if (kind > 7.5 && kind < 8.5) {
    p += flow(p * 5.0, uTime * 1.6) * 0.035;
  } else if (kind > 8.5) {
    p = rotY(p, uTime * 0.5);
  }

  vec3 sc = mix(uScaleA, uScaleB, group);
  vec3 off = mix(uOffsetA, uOffsetB, group);
  float spin = mix(uSpinA, uSpinB, group);
  p = rotY(p, spin + uTiltY);
  p = rotX(p, uTiltX);
  return p * sc + off;
}
`;

export const velocityShader = /* glsl */ `
${COMMON}
uniform float uDt;
uniform float uStiffness;
uniform float uDamping;
uniform float uBreath;
uniform vec3 uMouse;
uniform float uMouseRadius;
uniform float uMouseForce;

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 pos = texture2D(texturePosition, uv);
  vec4 vel = texture2D(textureVelocity, uv);
  float seed = vel.w;

  vec3 target = targetWorld(texture2D(uTarget, uv));
  target += flow(target * 0.9 + seed * 3.0, uTime * 0.35) * uBreath;

  vec3 acc = (target - pos.xyz) * uStiffness * (0.55 + seed * 0.9);

  // the cursor dissolves the brain; the spring heals it
  vec3 dm = pos.xyz - uMouse;
  dm.z *= 0.3;
  float fall = 1.0 - smoothstep(0.0, uMouseRadius, length(dm));
  if (fall > 0.0) {
    vec3 dir = normalize(dm + hash3(seed * 91.7) * 1.1 + vec3(0.0, 0.0, 0.001));
    acc += dir * fall * uMouseForce;
  }

  vec3 v = (vel.xyz + acc * uDt) * pow(uDamping, uDt);
  gl_FragColor = vec4(v, seed);
}
`;

export const positionShader = /* glsl */ `
${COMMON}
uniform float uDt;
uniform float uSnap;
uniform vec3 uMouse;
uniform float uMouseRadius;
uniform float uHeatGain;

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 pos = texture2D(texturePosition, uv);
  vec4 vel = texture2D(textureVelocity, uv);

  vec3 p = pos.xyz + vel.xyz * uDt;
  if (uSnap > 0.5) p = targetWorld(texture2D(uTarget, uv));

  vec3 dm = pos.xyz - uMouse;
  dm.z *= 0.3;
  float fall = 1.0 - smoothstep(0.0, uMouseRadius, length(dm));
  float heat = pos.w * pow(0.955, uDt);
  heat = max(heat, fall * uHeatGain);
  heat = max(heat, clamp(length(vel.xyz) * 7.0, 0.0, 1.0) * 0.6);
  gl_FragColor = vec4(p, heat);
}
`;

export const pointsVertex = /* glsl */ `
uniform sampler2D uPositions;
uniform sampler2D uTarget;
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform vec4 uPulses[4];
attribute vec2 reference;
attribute float aSeed;
varying float vB;

void main() {
  vec4 p = texture2D(uPositions, reference);
  float pulse = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uTime - uPulses[i].w;
    if (age > 0.0 && age < 2.6) {
      float r = age * 1.25;
      float d = distance(p.xyz, uPulses[i].xyz);
      float q = (d - r) / 0.09;
      pulse += exp(-q * q) * (1.0 - age / 2.6);
    }
  }
  vec4 mv = modelViewMatrix * vec4(p.xyz, 1.0);
  float heat = p.w;
  float near = clamp((mv.z + 6.0) * 0.32 + 0.5, 0.0, 1.0);
  float info = texture2D(uTarget, reference).w;
  float rem = info - step(99.5, info) * 100.0;
  float param = rem < 1.0 ? rem : 0.0; // static points carry a brightness hint (brain ridges)
  vB = clamp(0.06 + aSeed * 0.2 + near * 0.2 + param * 0.62 + pulse * 1.2 + heat * 1.0, 0.0, 1.6);
  gl_PointSize = uSize * mix(0.7, 1.5, aSeed) * (1.0 + heat * 1.1 + pulse * 0.7) * uPixelRatio * (6.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const pointsFragment = /* glsl */ `
uniform float uIntensity;
varying float vB;

vec3 ramp(float b) {
  vec3 c0 = vec3(0.043, 0.165, 0.502); // --signal-deep
  vec3 c1 = vec3(0.145, 0.388, 0.922); // --neural-blue
  vec3 c2 = vec3(0.376, 0.647, 0.980); // --pulse
  vec3 c3 = vec3(0.541, 0.894, 0.984); // --glow
  vec3 c4 = vec3(0.918, 0.965, 1.000); // --glow-core
  if (b < 0.3) return mix(c0, c1, b / 0.3);
  if (b < 0.62) return mix(c1, c2, (b - 0.3) / 0.32);
  if (b < 0.95) return mix(c2, c3, (b - 0.62) / 0.33);
  return mix(c3, c4, clamp((b - 0.95) / 0.45, 0.0, 1.0));
}

void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float a = 1.0 - smoothstep(0.0, 0.5, r);
  a *= a;
  float alpha = a * uIntensity * (0.45 + vB * 0.6);
  gl_FragColor = vec4(ramp(vB) * alpha, alpha);
}
`;
