// Hyperspace jump overlay for the theme switch (utils/toggle-theme.ts). A radial star tunnel centred on
// the theme toggle: stars flow into it while the jump charges, a flash covers the mode flip, then they
// burst back out and thin to dots. Drawn on a transparent canvas over the page; the output is
// premultiplied alpha. Colours are the Aurora tokens (palette.md) as sRGB, since this is composited
// straight by the browser (no linear pipeline like the hero).
// The vertex shader is `quadVertex` from horizon.ts.
export const warpFragment = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;      // canvas size in px
uniform vec2 uOrigin;   // the toggle, in px, y up
uniform float uTravel;  // distance flown; its sign is the flow direction
uniform float uDir;     // -1 stars fall into the toggle, +1 they burst out
uniform float uWarp;    // 0 dots .. 1 full streaks
uniform float uCover;   // opacity of the dark void behind the stars
uniform float uFlash;   // white-out over the mode flip
out vec4 outColor;

const float TAU = 6.2831853;
const vec3 VOID = vec3(0.008, 0.027, 0.039);
const vec3 TEAL = vec3(0.0, 0.76, 0.66);
const vec3 LIGHT = vec3(0.50, 0.81, 0.77);
const vec3 ACCENT = vec3(0.95, 0.545, 0.0);
const vec3 TERT = vec3(0.95, 0.0, 0.80);

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// One layer of stars: angular cells around the toggle, up to two stars per cell. A star sits at a fixed
// angle and its head slides along the ray (slowly near the toggle, fast far out, so it reads as depth);
// the streak is a tail behind the head, as long as uWarp allows.
vec4 stars(float r, float a, float cells, float seed, float speed, float px) {
  float cellW = TAU / cells;
  float cell = floor(a / cellW);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  for (int i = 0; i < 2; i++) {
    float id = cell * 2.0 + float(i) + seed;
    if (hash(vec2(id, 1.7)) < 0.35) continue;
    float jitter = hash(vec2(id, 5.3));
    float phase = hash(vec2(id, 9.1));
    float pace = 0.6 + 0.8 * hash(vec2(id, 13.7));
    float tint = hash(vec2(id, 17.9));

    float s = fract(phase + uTravel * speed * pace);
    float head = 0.02 + s * s * 1.25;
    float len = max(uWarp * head * (0.35 + 0.5 * pace), 0.006);
    float u = (r - head) / (-uDir * len); // 0 at the head, 1 at the tail end
    if (u < 0.0 || u > 1.0) continue;

    float ac = (cell + 0.5 + (jitter - 0.5) * 0.5) * cellW;
    float arc = abs(a - ac) * r;
    float w = clamp(px * (0.6 + 2.2 * head), 1e-5, 0.2 * cellW * r + 1e-5);
    float line = smoothstep(w, 0.0, arc);
    float life = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.85, 1.0, s));
    float k = line * pow(1.0 - u, 2.0) * life;

    vec3 c = tint < 0.55 ? mix(LIGHT, vec3(1.0), 0.6)
           : tint < 0.80 ? TEAL
           : tint < 0.92 ? ACCENT
           : TERT;
    col += c * k;
    alpha += k;
  }
  return vec4(col, alpha);
}

void main() {
  float m = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - uOrigin) / m;
  float r = length(p);
  float a = atan(p.y, p.x);
  if (a < 0.0) a += TAU;
  float px = 1.0 / m;

  vec4 s = stars(r, a, 60.0, 0.0, 0.35, px)
         + stars(r, a, 110.0, 100.0, 0.6, px)
         + stars(r, a, 200.0, 200.0, 1.0, px);
  float show = smoothstep(0.0, 0.15, uWarp); // nothing pops in on the first frame
  s *= show * 1.6;

  // The light at the end of the tunnel, strongest at full warp.
  float glow = exp(-r * (3.2 - 1.8 * uWarp)) * (0.15 + 0.85 * uWarp) * show;
  vec3 glowCol = mix(TEAL, LIGHT, smoothstep(0.0, 0.6, glow));

  // A little darkening while the page is still visible, so the streaks read on the light theme too.
  float voidA = uCover + (1.0 - uCover) * 0.4 * uWarp;
  vec3 rgb = VOID * voidA + s.rgb + glowCol * glow * 0.8;
  float alpha = clamp(voidA + max(s.a, glow), 0.0, 1.0);

  // Flash that hides the mode flip: warm white, brightest around the toggle.
  float fl = uFlash * (0.55 + 0.45 * exp(-r * 1.8));
  rgb += mix(LIGHT, vec3(1.0), 0.7) * fl;
  alpha = max(alpha, fl);

  outColor = vec4(min(rgb, vec3(alpha)), alpha);
}
`
