// Black hole hero shader (landing-page.md). Schwarzschild, rs = 1. Colours are the Aurora tokens
// (palette.md) written as sRGB and linearised with LIN().

// Shared by the scene, particle and composite shaders: Aurora colours, camera, temperature ramp.
const common = /* glsl */ `
#define LIN(c) pow(c, vec3(2.2))
#define BG LIN(vec3(0.020, 0.102, 0.090))
#define TEAL LIN(vec3(0.0, 0.76, 0.66))
#define LIGHT LIN(vec3(0.50, 0.81, 0.77))
#define ACCENT LIN(vec3(0.95, 0.545, 0.0))
#define TERT LIN(vec3(0.95, 0.0, 0.80))
const float CAM_D = 20.0;

void camera(out vec3 ro, out vec3 fw, out vec3 rt, out vec3 up) {
  float yaw = uCam.x;
  float pitch = uCam.y;
  ro = CAM_D * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  fw = -normalize(ro);
  rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  up = cross(rt, fw);
}

// Aurora temperature ramp: magenta (cool, outer) -> orange -> warm white (hot, inner).
vec3 ramp(float x) {
  x = max(x, 0.0);
  vec3 c = mix(LIN(vec3(0.35, 0.0, 0.28)), TERT, smoothstep(0.0, 0.35, x));
  c = mix(c, ACCENT, smoothstep(0.3, 0.7, x));
  return mix(c, LIN(vec3(1.0, 0.92, 0.82)), smoothstep(0.7, 1.25, x));
}
`

// The hero's sky (hash-grid stars and fbm nebula, in direction space). Needs `common`, `uOct` and `uTime`
// declared first. Also used by the page backdrop (skyLiveFragment).
const skyLib = /* glsl */ `
#ifndef NEB_GAIN
#define NEB_GAIN 1.0
#endif
#ifndef SKY_INTRO
#define SKY_INTRO smoothstep(0.0, 0.7, uIntro)
#endif
// Where the magenta and orange nebula open up, and how strong they are. The hero's values; the page
// backdrop opens them wider, since there is no disk there to supply the colour.
// SKY_PARALLAX (page backdrop): each star layer is shifted by uPar times its own factor, so nearer layers
// (bigger cells) move more than far ones when scrolling. Off in the hero.
#ifdef SKY_PARALLAX
#define PAR(k) vec3(0.0, uPar * (k), 0.0)
#else
#define PAR(k) vec3(0.0)
#endif
#ifndef MAG_LO
#define MAG_LO 0.50
#define MAG_HI 0.85
#define MAG_GAIN 0.55
#endif
#ifndef ORG_LO
#define ORG_LO 0.60
#define ORG_HI 0.90
#define ORG_GAIN 0.30
#endif
// NEB_NORM: scale the noise to the range 5 octaves give, so fewer octaves keep the 5-octave colour balance.
float h13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float h12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm3(vec3 p, int oct) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= oct) break;
    s += a * vn3(p);
    p = p * 2.03 + vec3(17.1, 3.7, 9.2);
    a *= 0.5;
  }
#ifdef NEB_NORM
  s /= 1.0 - pow(0.5, float(oct));
#endif
  return s;
}

// Hash-grid star layer sampled in direction space, so lensing bends the stars.
vec3 starLayer(vec3 d, float sc, float seed, float density) {
  vec3 p = d * sc;
  vec3 id = floor(p);
  vec3 f = p - id;
  float r = h13(id + seed);
  if (r > density) return vec3(0.0);
  vec3 o = vec3(h13(id + seed + 1.7), h13(id + seed + 2.9), h13(id + seed + 4.3)) * 0.6 + 0.2;
  float mag = h13(id + seed + 8.1);
  float tmp = h13(id + seed + 5.5);
  float sz = 0.10 + 0.12 * mag;
  float s = smoothstep(sz, 0.0, length(f - o));
  float tw = 0.78 + 0.22 * sin(uTime * (1.5 + 3.0 * tmp) + tmp * 40.0);
  vec3 c = mix(LIGHT, vec3(1.0), tmp);
  c = mix(c, ACCENT, step(0.93, tmp) * 0.8);
  return c * s * tw * (0.35 + 7.0 * mag * mag * mag);
}

#ifdef SKY_PARALLAX
// The scrolling star layer of the page backdrop: a flat 2D hash grid on the view plane, so scrolling slides
// the layer rigidly instead of sweeping the sphere through a 3D lattice (which made stars fade in and out).
// Stars are never thinner than about a pixel and dim as they shrink, so they do not crawl between pixels.
vec3 starLayerFlat(vec2 v, float sc, float seed, float density) {
  vec2 p = v * sc;
  float fw = fwidth(p.x); // before any early return: derivatives need uniform control flow
  vec2 id = floor(p);
  vec2 f = p - id;
  if (h12(id + seed) > density) return vec3(0.0);
  vec2 o = vec2(h12(id + seed + 1.7), h12(id + seed + 2.9)) * 0.6 + 0.2;
  float mag = h12(id + seed + 8.1);
  float tmp = h12(id + seed + 5.5);
  float sz = (0.10 + 0.12 * mag) * 0.55; // its cells are big (40), so shrink to match the 75-cell layer's star size
  float rad = max(sz, 0.75 * fw);
  float s = smoothstep(rad, 0.0, length(f - o)) * (sz * sz) / (rad * rad);
  float tw = 0.78 + 0.22 * sin(uTime * (1.5 + 3.0 * tmp) + tmp * 40.0);
  vec3 c = mix(LIGHT, vec3(1.0), tmp);
  c = mix(c, ACCENT, step(0.93, tmp) * 0.8);
  return c * s * tw * (0.35 + 7.0 * mag * mag * mag);
}
#endif

vec3 sky(vec3 d) {
  int o = uOct;
  vec3 q = d * 1.8;
  float t = uTime * 0.004;
  vec3 w = vec3(
    fbm3(q + vec3(0.0, 0.0, t), o - 1),
    fbm3(q + vec3(5.2, 1.3, 2.8), o - 1),
    fbm3(q + vec3(1.7, 9.2, 4.1), o - 1));
  float n = fbm3(q * 1.4 + 2.0 * w - 1.0, o);
  float b = dot(d, normalize(vec3(0.35, 0.9, 0.25)));
  float band = exp(-b * b * 7.0);
  float dust = smoothstep(0.46, 0.68, fbm3(q * 2.6 + w * 1.5 + 4.0, o)) * (0.35 + band);
  vec3 neb = TEAL * pow(n, 3.0) * 1.6
    + TERT * smoothstep(MAG_LO, MAG_HI, w.y) * n * MAG_GAIN
    + ACCENT * smoothstep(ORG_LO, ORG_HI, w.z) * n * ORG_GAIN;
  neb *= (0.22 + band * 1.7) * (1.0 - 0.85 * dust) * 0.2 * NEB_GAIN;
#ifdef SKY_PARALLAX
  vec3 st = starLayerFlat(d.xy / max(-d.z, 0.2) - PAR(0.30).xy, 40.0, 0.0, 0.14); // camera looks toward -z
#else
  vec3 st = starLayer(d, 40.0, 0.0, 0.14);
#endif
  st += starLayer(d, 75.0, 11.0, 0.18);
  if (uOct > 2) st += starLayer(d, 130.0, 23.0, 0.22);
  st *= (1.0 - 0.9 * dust) * (1.0 + 1.5 * band);
  return BG + (neb + st) * SKY_INTRO;
}

`

export const vertex = /* glsl */ `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`

export const fragment = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform vec2 uCenter;   // hole centre, drawing-buffer px, y up
uniform float uScale;   // px per unit of tan(angle)
uniform float uTime;
uniform float uIntro;   // 0..1, one-time intro
uniform vec2 uCam;      // yaw, pitch (rad)
uniform int uSteps;
uniform int uOct;
uniform float uStepK;
out vec4 outColor;

uniform float uFinal;   // 1: tone map and finish here (no HDR path); 0: output linear HDR
${common}
const float R_IN = 3.0;
const float R_OUT = 9.0;
const int MAX_STEPS = 150;

${skyLib}
// Thin disk sample at the equatorial crossing hp; vel = traced ray direction (camera -> scene).
void disk(vec3 hp, vec3 vel, inout vec3 col, inout float trans) {
  float r = length(hp.xz);
  float rout = mix(4.5, R_OUT, uIntro);
  if (r < R_IN || r > rout) return;

  // Keplerian: omega ~ r^-1.5, so the inner disk visibly outpaces the outer one.
  float ang = atan(hp.z, hp.x) - 3.0 * pow(r, -1.5) * uTime;
  float rr = r + 0.4 * uTime; // pattern slides inward: visible inflow
  vec3 P = vec3(vec2(cos(ang), sin(ang)) * (3.0 + r * 0.9), rr * 2.2);
  float n1 = vn3(P * vec3(1.0, 1.0, 1.6));
  float n2 = vn3(P * vec3(2.7, 2.7, 3.5) + 11.0);
  float n3 = vn3(P * vec3(6.1, 6.1, 8.0) + 23.0);
  float dens = clamp(0.15 + n1 * 0.7 + (n2 - 0.5) * 0.6 + (n3 - 0.5) * 0.5, 0.0, 1.4);
  dens *= 0.8 + 0.2 * sin(r * 14.0 + n1 * 6.0);
  float spark = smoothstep(0.80, 0.97, n3) * 1.6;

  float T = pow(R_IN / r, 0.75);
  float I = pow(T, 3.0);
  float beta = min(0.55, sqrt(0.5 / (r - 0.6)));
  vec3 vOrb = vec3(-hp.z, 0.0, hp.x) / r * beta;
  float mu = dot(vOrb, -normalize(vel));
  float dop = 1.0 / (inversesqrt(1.0 - beta * beta) * (1.0 - mu));
  float f = dop * sqrt(max(1.0 - 1.0 / r, 0.02)); // Doppler x gravitational redshift
  float Tp = T * f;

  vec3 emit = ramp(Tp) * I * pow(f, 3.2) * dens * 3.4 + ramp(Tp + 0.25) * I * pow(f, 3.2) * spark * 1.2;
  emit *= smoothstep(0.0, 0.7, uIntro);
  float alpha = clamp(dens * 0.85, 0.0, 0.92)
    * smoothstep(R_IN, R_IN + 0.25, r) * (1.0 - smoothstep(rout - 2.5, rout, r));
  col += trans * emit * alpha;
  trans *= 1.0 - alpha;
}

void main() {
  vec2 t = (gl_FragCoord.xy - uCenter) / uScale;
  vec3 ro, fw, rt, up;
  camera(ro, fw, rt, up);
  vec3 vel = normalize(fw + t.x * rt + t.y * up);
  vec3 pos = ro;

  vec3 hc = cross(pos, vel);
  float h2 = dot(hc, hc);

  vec3 col = vec3(0.0);
  float trans = 1.0;
  bool dead = false;
  float r = CAM_D;
  float introGlow = smoothstep(0.0, 0.5, uIntro);
  vec3 ringCol = mix(TERT, vec3(1.0, 0.9, 0.8), 0.45);

  for (int i = 0; i < MAX_STEPS; i++) {
    if (i >= uSteps) break;
    r = length(pos);
    if (r < 1.0) { dead = true; break; }
    if (r > 30.0 && dot(pos, vel) > 0.0) break;

    float dt = uStepK * clamp(r * 0.09 * (0.4 + 0.6 * smoothstep(1.5, 6.0, r)), 0.03, 2.2);
    vel += -1.5 * h2 * pos / (r * r * r * r * r) * dt;
    vec3 np = pos + vel * dt;

    if (pos.y * np.y < 0.0) {
      vec3 hp = mix(pos, np, pos.y / (pos.y - np.y));
      disk(hp, vel, col, trans);
    }

    // Photon ring glow and a faint hot haze around the disk plane.
    float g = exp(-pow((r - 1.5) * 2.6, 2.0) - pow((sqrt(h2) - 2.6) * 3.0, 2.0));
    col += trans * ringCol * g * dt * 0.28 * introGlow;
    col += trans * ACCENT * exp(-abs(pos.y) * 1.8 - pow((r - 4.2) * 0.35, 2.0)) * dt * 0.005 * introGlow;
    pos = np;
  }
  if (!dead && r < 2.2) { // still circling the photon sphere: part of the ring
    dead = true;
    col += trans * ringCol * 0.12 * introGlow;
  }

  if (!dead) col += trans * sky(normalize(vel));

  if (uFinal > 0.5) {
    // Tone map, gamma, light vignette, dither.
    col = 1.0 - exp(-col * 1.3);
    col = pow(col, vec3(1.0 / 2.2));
    vec2 uv = gl_FragCoord.xy / uRes;
    col *= 1.0 - 0.45 * pow(length(uv - 0.5) * 1.25, 2.2);
    col += (h12(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 128.0;
  }
  outColor = vec4(col, 1.0);
}
`

// ---------------------------------------------------------------------------------------------
// Post: bright-pass + downsample, separable blur, composite.

export const quadVertex = /* glsl */ `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`

export const downFragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;     // destination size in px
uniform float uThreshold;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 o = 0.5 / uSize;
  vec3 c = (texture(tMap, uv + vec2(-o.x, -o.y)).rgb + texture(tMap, uv + vec2(o.x, -o.y)).rgb
          + texture(tMap, uv + vec2(-o.x, o.y)).rgb + texture(tMap, uv + vec2(o.x, o.y)).rgb) * 0.25;
  float l = max(max(c.r, c.g), c.b);
  c *= max(l - uThreshold, 0.0) / max(l, 1e-4); // soft threshold
  outColor = vec4(c, 1.0);
}
`

export const blurFragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uDir;      // (1,0) or (0,1), scaled by blur spread
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 d = uDir / uSize;
  vec3 c = texture(tMap, uv).rgb * 0.2270270270
    + (texture(tMap, uv + d * 1.3846153846).rgb + texture(tMap, uv - d * 1.3846153846).rgb) * 0.3162162162
    + (texture(tMap, uv + d * 3.2307692308).rgb + texture(tMap, uv - d * 3.2307692308).rgb) * 0.0702702703;
  outColor = vec4(c, 1.0);
}
`

export const compositeFragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform vec2 uRes;
uniform float uTime;
uniform float uBloom;
uniform vec2 uCenter;
uniform float uScale;
uniform float uFringe;  // max channel offset in px
out vec4 outColor;
float h12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  // Chromatic fringing: red and blue split radially, strongest at the photon ring (~0.17 tan).
  vec2 d = gl_FragCoord.xy - uCenter;
  float rr = length(d) / uScale;
  vec2 off = normalize(d + 1e-4) * exp(-pow((rr - 0.165) / 0.045, 2.0)) * uFringe / uRes;
  vec3 col = vec3(texture(tScene, uv + off).r, texture(tScene, uv).g, texture(tScene, uv - off).b)
    + texture(tBloom, uv).rgb * uBloom;
  col = 1.0 - exp(-col * 1.3);
  col = pow(col, vec3(1.0 / 2.2));
  col *= 1.0 - 0.45 * pow(length(uv - 0.5) * 1.25, 2.2);
  col += (h12(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 128.0;
  outColor = vec4(col, 1.0);
}
`

// ---------------------------------------------------------------------------------------------
// Particle simulation. Pseudo-Newtonian (Paczynski-Wiita) potential, rs = 1, GM = 0.5:
//   r'' = L^2/r^3 - GM/(r - rs)^2, stable circular orbits outside ISCO = 3, plunge inside it.
// State A = (r, phi, y, seed), state B = (vr, L, vy, age). B is stepped first, then A uses new B.

const simCommon = /* glsl */ `
uniform float uTime;
uniform float uDt;
float hash(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float spawnCloud(float seed) { return step(0.9, hash(seed * 13.1 + uTime * 2.9 + 5.0)); }
float spawnR(float seed) {
  float u = hash(seed * 91.7 + uTime * 1.37);
  return spawnCloud(seed) > 0.5 ? mix(6.0, 17.0, hash(u * 57.3)) : mix(3.4, 12.0, pow(u, 0.75));
}
`

export const simVertex = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

export const simB = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap;   // B (old)
uniform sampler2D tA;     // A (old)
uniform float uDrag;
uniform vec3 uMouse;      // cursor on the disk plane
uniform float uMouseOn;
${simCommon}
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 a = texture(tA, vUv);
  vec4 b = texture(tMap, vUv);
  float r = a.x;
  float ph = a.y;
  float y = a.z;
  float seed = a.w;
  float vr = b.x;
  float L = b.y;
  float vy = b.z;
  float age = b.w + uDt;
  float life = 25.0 + 40.0 * hash(seed * 7.3);
  if (r < 1.12 || r > 24.0 || age > life || !(r == r)) {
    float rn = spawnR(seed);
    float vc = sqrt(0.5 * rn * rn * rn) / (rn - 1.0); // circular L
    outColor = vec4(0.0, vc * (0.9 + 0.1 * hash(seed * 3.1 + uTime)), 0.0, 0.0);
    return;
  }
  vec3 rh = vec3(cos(ph), 0.0, sin(ph));
  vec3 phh = vec3(-sin(ph), 0.0, cos(ph));
  float ar = L * L / (r * r * r) - 0.5 / ((r - 1.0) * (r - 1.0));
  float ay = -y * 0.5 / (r * (r - 1.0) * (r - 1.0));
  float aL = 0.0;
  // Cursor: a soft gravitational pull toward the point under the pointer.
  vec3 d = uMouse - vec3(r * rh.x, y, r * rh.z);
  vec3 am = uMouseOn * 2.0 * d / pow(dot(d, d) + 1.5, 1.5);
  ar += dot(am, rh);
  aL += r * dot(am, phh);
  ay += am.y;
  vr += ar * uDt;
  vy += ay * uDt;
  L += (aL - L * uDrag) * uDt; // drag bleeds angular momentum: slow spiral inward
  outColor = vec4(vr, L, vy, age);
}
`

export const simA = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tMap;   // A (old)
uniform sampler2D tB;     // B (new)
${simCommon}
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 a = texture(tMap, vUv);
  vec4 b = texture(tB, vUv);
  float seed = a.w;
  if (b.w == 0.0) { // B respawned this particle
    float rn = spawnR(seed);
    float th = spawnCloud(seed) > 0.5 ? rn * 0.7 : 0.3;
    outColor = vec4(rn, hash(seed * 5.7 + uTime) * 6.2831853, (hash(seed * 9.9 + uTime) - 0.5) * th, fract(seed * 13.7 + uTime));
    return;
  }
  float r = a.x + b.x * uDt;
  float ph = a.y + b.y / (r * r) * uDt;
  outColor = vec4(r, ph, a.z + b.z * uDt, seed);
}
`

// ---------------------------------------------------------------------------------------------
// Particle render: additive sprites. Each particle is drawn twice (aImg 0/1): primary and
// secondary lensed image from the point-mass lens equation, with magnification as brightness.

export const particleVertex = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tA;
uniform sampler2D tB;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uScale;
uniform vec2 uCam;
uniform float uIntro;
uniform float uPx;
uniform float uGain;
${common}
in vec2 aUv;
in float aImg;
out vec3 vCol;
out vec2 vDir;
out float vStretch;

float hash(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

void main() {
  vec4 A = texture(tA, aUv);
  vec4 B = texture(tB, aUv);
  float r = A.x, ph = A.y, y = A.z, seed = A.w;
  float vr = B.x, L = B.y, vy = B.z;

  vec3 ro, fw, rt, up;
  camera(ro, fw, rt, up);
  vec3 p = vec3(r * cos(ph), y, r * sin(ph));
  vec3 rel = p - ro;
  float zc = dot(rel, fw);
  vec2 beta = vec2(dot(rel, rt), dot(rel, up)) / zc;
  float zs = zc - CAM_D; // depth behind the lens plane

  float bm = length(beta);
  vec2 bh = bm > 1e-5 ? beta / bm : vec2(1.0, 0.0);
  float tE2 = zs > 0.0 ? 2.0 * zs / (CAM_D * zc) : 0.0; // Einstein angle^2 (rs = 1)
  float sq = sqrt(bm * bm + 4.0 * tE2);
  float sgn = aImg < 0.5 ? 1.0 : -1.0;
  float theta = 0.5 * (bm + sgn * sq);
  float mu = abs(theta / max(bm, 1e-4) * 0.5 * (1.0 + sgn * bm / max(sq, 1e-4)));

  float vis = smoothstep(1.1, 1.3, r);
  if (zs > 0.0) vis *= smoothstep(0.12, 0.17, abs(theta)); // hidden behind the shadow
  if (aImg > 0.5 && zs <= 0.0) vis = 0.0;                  // no second image for points in front

  vec3 tang = vec3(-sin(ph), 0.0, cos(ph));
  vec3 rad = vec3(cos(ph), 0.0, sin(ph));
  vec3 vw = tang * (L / r) + rad * vr + vec3(0.0, vy, 0.0);
  float speed = length(vw);
  float bb = min(0.65, speed);
  float mud = dot(vw / max(speed, 1e-4) * bb, normalize(ro - p));
  float dop = 1.0 / (inversesqrt(1.0 - bb * bb) * (1.0 - mud));
  float f = dop * sqrt(max(1.0 - 1.0 / r, 0.02)); // Doppler x gravitational redshift
  float T = pow(3.0 / r, 0.75);
  float hs = hash(seed * 3.7);
  vec3 col = ramp(T * f) * min(pow(f, 3.0), 5.0) * min(T * T, 2.5) * (0.4 + 1.2 * hs) * (1.0 - smoothstep(6.0, 13.0, r));

  // Plunging matter streaks along its screen-space velocity.
  float stretch = smoothstep(0.15, 0.7, abs(vr));
  vec3 rel2 = p + vw * 0.15 - ro;
  vec2 b2 = vec2(dot(rel2, rt), dot(rel2, up)) / dot(rel2, fw);
  vec2 dir = b2 - beta;
  vDir = length(dir) > 1e-6 ? normalize(dir) * sign(theta + 1e-6) : vec2(1.0, 0.0);
  vStretch = stretch;

  // Near-side matter stays fine and faint: big additive sprites in front of the hole read as mud.
  float near = smoothstep(0.0, 4.0, -zs);
  float depthK = clamp(CAM_D / zc, 0.6, 1.0) * mix(1.0, 0.5, near);
  gl_PointSize = clamp(uPx * (1.5 + 2.0 * hs * hs * hs) * depthK * (1.0 + 2.5 * stretch), 1.0, 48.0);
  vCol = col * uGain * vis * min(mu, 4.0) * mix(1.0, 0.4, near) * smoothstep(0.3, 1.0, uIntro);

  vec2 px = uCenter + bh * theta * uScale;
  gl_Position = vis > 0.001 ? vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`

export const particleFragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in vec2 vDir;
in float vStretch;
out vec4 outColor;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  float al = dot(c, vDir);
  float pe = dot(c, vec2(-vDir.y, vDir.x));
  float e = exp(-3.5 * (pe * pe * (1.0 + 2.0 * vStretch) + al * al / (1.0 + 5.0 * vStretch)));
  outColor = vec4(vCol * e, 1.0);
}
`

// The page backdrop below the hero: the hero's own sky (same camera, same stars with twinkle, same nebula),
// drawn live on a fixed canvas (SpaceBackdrop.vue). No black hole, so no lensing: the ray goes straight into
// sky(). uScale is px per unit of tan(angle), as in the hero. Tone mapped here since it goes to the screen.
export const skyLiveFragment = /* glsl */ `#version 300 es
#define SKY_INTRO 1.0
#define NEB_NORM
#define SKY_PARALLAX
#define NEB_GAIN 1.0
#define MAG_LO 0.40
#define MAG_HI 0.66
#define MAG_GAIN 0.9
#define ORG_LO 0.46
#define ORG_HI 0.72
#define ORG_GAIN 0.15
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime;
uniform int uOct;
uniform vec2 uCam; // yaw, pitch (rad), as the hero
uniform vec2 uMouse; // cursor, drawing-buffer px, y up
uniform float uLens; // 0..1, fades the cursor lens in and out
uniform float uPar; // scroll, in screens: the star layers' parallax
out vec4 outColor;
${common}
${skyLib}
const float EINSTEIN = 0.05; // lens radius, in units of tan(angle): a small cousin of the hero's hole
void main() {
  vec2 t = (gl_FragCoord.xy - 0.5 * uRes) / uScale;
  // The cursor is a small point-mass lens: the sky is sampled where the bent ray came from, so stars
  // near the cursor are pushed outward into an Einstein ring around a dark core.
  vec2 dd = t - (uMouse - 0.5 * uRes) / uScale;
  float re = EINSTEIN * uLens;
  float r2 = dot(dd, dd);
  t -= dd * (re * re / (r2 + 0.25 * re * re + 1e-7));
  vec3 ro, fw, rt, up;
  camera(ro, fw, rt, up);
  vec3 col = sky(normalize(fw + t.x * rt + t.y * up));
  col *= mix(1.0, smoothstep(0.2 * re, 0.7 * re, sqrt(r2)), uLens); // the dark core
  col = 1.0 - exp(-col);
  outColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}
`

// Still backdrop: the sky as seamless tiles (StillBackdrop.vue), drawn once and repeated by CSS. Flat
// coordinates u in 0..1 over the tile, every noise lattice and star grid wrapped so the edges match. Mode 0 is
// the nebula alone (opaque, screen-blended by CSS, drawn at a fraction of the resolution since it is soft); mode 1 is
// the big stars and mode 2 the two fine star layers, both on transparent. Same colours, gates and star shapes as the live sky; the nebula's diagonal band is a
// periodic cosine instead of a direction, and the stars are separate tiles, so dust does not darken them. uTile is the tile's
// size in CSS px, so star sizes match the live backdrop at any render scale.
export const skyTileFragment = /* glsl */ `#version 300 es
#define SKY_INTRO 1.0
#define NEB_GAIN 0.6
#define MAG_LO 0.40
#define MAG_HI 0.66
#define MAG_GAIN 0.22
#define ORG_LO 0.46
#define ORG_HI 0.72
#define ORG_GAIN 0.04
precision highp float;
precision highp int;
uniform vec2 uRes; // tile, drawing-buffer px
uniform float uTile; // tile size, CSS px
uniform int uMode; // 0 nebula, 1 big stars, 2 fine stars
uniform int uOct;
uniform float uTime;
uniform vec2 uCam;
out vec4 outColor;
${common}
${skyLib}
float h13p(vec3 i, vec2 per) {
  i.xy = mod(i.xy, per);
  return h13(i);
}
float vn3p(vec3 x, vec2 per) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h13p(i, per), h13p(i + vec3(1, 0, 0), per), f.x), mix(h13p(i + vec3(0, 1, 0), per), h13p(i + vec3(1, 1, 0), per), f.x), f.y),
    mix(mix(h13p(i + vec3(0, 0, 1), per), h13p(i + vec3(1, 0, 1), per), f.x), mix(h13p(i + vec3(0, 1, 1), per), h13p(i + vec3(1, 1, 1), per), f.x), f.y),
    f.z);
}
// fbm whose lattice wraps every 'per' cells in x and y; each octave doubles the frequency and the period.
float fbm3p(vec3 p, vec2 per, int oct) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= oct) break;
    s += a * vn3p(p, per);
    p = vec3(p.xy * 2.0 + vec2(17.1, 3.7), p.z * 2.03 + 9.2);
    per *= 2.0;
    a *= 0.5;
  }
  return s / (1.0 - pow(0.5, float(oct)));
}
// n cells per tile; szk scales the star radius, which is proportional to the cell size, so it is set per layer
// to keep star sizes in px when the cell count (density) changes.
vec3 starTile(vec2 u, float n, float seed, float density, float szk) {
  vec2 p = u * n;
  float fw = fwidth(p.x);
  vec2 id = floor(p);
  vec2 f = p - id;
  id = mod(id, n);
  if (h12(id + seed) > density) return vec3(0.0);
  vec2 o = vec2(h12(id + seed + 1.7), h12(id + seed + 2.9)) * 0.6 + 0.2;
  float mag = h12(id + seed + 8.1);
  float tmp = h12(id + seed + 5.5);
  float sz = (0.10 + 0.12 * mag) * szk;
  float rad = max(sz, 0.75 * fw);
  float s = smoothstep(rad, 0.0, length(f - o)) * (sz * sz) / (rad * rad);
  float tw = 0.78 + 0.22 * sin(uTime * (1.5 + 3.0 * tmp) + tmp * 40.0);
  vec3 c = mix(LIGHT, vec3(1.0), tmp);
  c = mix(c, ACCENT, step(0.93, tmp) * 0.8);
  return c * s * tw * (0.35 + 7.0 * mag * mag * mag);
}
vec3 tileNeb(vec2 u) {
  int o = uOct;
  vec3 q = vec3(u * 3.0, 0.7);
  vec2 p3 = vec2(3.0);
  vec3 w = vec3(
    fbm3p(q, p3, o - 1),
    fbm3p(q + vec3(5.2, 1.3, 2.8), p3, o - 1),
    fbm3p(q + vec3(1.7, 9.2, 4.1), p3, o - 1));
  float n = fbm3p(vec3(u * 4.0, 2.0) + 2.0 * w - 1.0, vec2(4.0), o);
  float bnd = 0.5 + 0.5 * cos(6.2831853 * (u.x + u.y));
  float band = bnd * bnd;
  float dust = smoothstep(0.46, 0.68, fbm3p(vec3(u * 5.0, 3.0) + w * 1.5 + 4.0, vec2(5.0), o)) * (0.35 + band);
  vec3 neb = TEAL * pow(n, 3.0) * 1.6
    + TERT * smoothstep(MAG_LO, MAG_HI, w.y) * n * MAG_GAIN
    + ACCENT * smoothstep(ORG_LO, ORG_HI, w.z) * n * ORG_GAIN;
  neb *= (0.22 + band * 1.7) * (1.0 - 0.5 * dust) * 0.2 * NEB_GAIN;
  return neb;
}
void main() {
  vec2 u = gl_FragCoord.xy / uRes;
  vec3 col;
  if (uMode == 0) {
    col = tileNeb(u);
  } else if (uMode == 1) {
    col = starTile(u, floor(uTile / 60.0 + 0.5), 0.0, 0.07, 0.28);
  } else {
    col = starTile(u, floor(uTile / 30.0 + 0.5), 11.0, 0.09, 0.5);
    if (uOct > 2) col += starTile(u, floor(uTile / 17.0 + 0.5), 23.0, 0.10, 0.45);
  }
  col = pow(1.0 - exp(-col), vec3(1.0 / 2.2));
  // Mode 0 (nebula) is opaque, black where empty, and meant to be screen-blended over the page colour. Modes 1 and 2
  // (stars) are premultiplied: alpha is the brightest channel, so the colour never exceeds it.
  outColor = vec4(col, uMode == 0 ? 1.0 : max(col.r, max(col.g, col.b)));
}
`
