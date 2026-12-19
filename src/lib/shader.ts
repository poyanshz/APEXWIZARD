/**
 * The corridor, ray-cast behind the DOM. Same camera, same units:
 * CSS px/vh, y down in DOM but the shader works y-up, z toward the viewer.
 * Ray: dir = normalize(screenXY·(50vh), −P), rotated by Ry(−yaw)·Rx(−pitch).
 */
export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uCamZ;      // walk distance, vh
uniform float uYaw;       // rad
uniform float uPitch;     // rad
uniform float uHalfW;     // tunnel half-width, vh
uniform float uBloom;     // 0..100
uniform float uDrift;     // 0..100
uniform float uSpark;     // pointer speed 0..1, Noctiluca room
uniform float uFlat;      // 1.0 = flow-mode flat field
uniform vec3 uStops[8];   // 4 stops per room, packed 4×3, linear sRGB
uniform vec3 uInk;

out vec4 outColor;

const float P = 96.05;          // perspective length, vh
const float STRIDE = 2.6 * P;   // room spacing, vh
const float CEIL = 40.0;        // ceiling height above centre (y-up), vh
const float FLOOR = 33.0;       // floor depth below centre, vh
const float ENDZ = (7.0 * 2.6 + 2.4) * P; // end wall distance, vh

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(19.7, 7.3); a *= 0.5; }
  return v;
}

// domain-warped four-stop gradient — poured silk
vec3 silk(vec2 uv, float t, vec3 s0, vec3 s1, vec3 s2, vec3 s3, float drift) {
  vec2 q = vec2(fbm(uv * 1.4 + t * 0.05 * drift), fbm(uv * 1.4 - t * 0.04 * drift));
  vec2 r = vec2(fbm(uv * 1.9 + q * 1.7 + vec2(1.7, 9.2) + t * 0.03 * drift),
                fbm(uv * 1.9 + q * 1.7 + vec2(8.3, 2.8)));
  float f = fbm(uv * 1.6 + r * 1.6);
  vec3 c = mix(s0, s1, smoothstep(0.0, 0.45, f));
  c = mix(c, s2, smoothstep(0.35, 0.7, f));
  c = mix(c, s3, smoothstep(0.62, 0.95, f));
  return c;
}

void roomShade(int room, vec2 uv, float t, float yUp, float side, out vec3 col) {
  float drift = 0.4 + uDrift * 0.012;
  if (uFlat > 0.5) {
    int i = int(floor((uCamZ) / STRIDE + 0.5));
    i = int(clamp(float(i), 0.0, 7.0));
    col = mix(uStops[i * 4 + 1], uStops[i * 4 + 2], 0.5 + 0.5 * sin(t * 0.2));
    col = mix(col, uStops[i * 4 + 3], 0.25 + 0.25 * fbm(uv * 2.0));
    return;
  }
  vec3 s0 = uStops[room * 4 + 0];
  vec3 s1 = uStops[room * 4 + 1];
  vec3 s2 = uStops[room * 4 + 2];
  vec3 s3 = uStops[room * 4 + 3];
  col = silk(uv, t, s0, s1, s2, s3, drift);

  if (room == 1) { // Blue Hour: sky ramp, warm horizon band low on the wall
    float v = clamp((yUp + FLOOR) / (CEIL + FLOOR), 0.0, 1.0);
    col = mix(col, s1, smoothstep(0.55, 1.0, v) * 0.7);
    float horizon = exp(-pow((yUp + FLOOR * 0.45) / 6.0, 2.0));
    col = mix(col, s3 * 1.15, horizon * (0.5 + 0.2 * fbm(vec2(uv.x * 3.0, t * 0.1))));
  } else if (room == 2) { // Aurora: hanging curtains, green low, violet top, vertical rays
    float curtain = sin(uv.x * 6.0 + fbm(uv * 2.0 + t * 0.08) * 5.0 + t * 0.15);
    col = mix(col, s2, smoothstep(0.2, 0.95, curtain) * smoothstep(-FLOOR, CEIL * 0.6, yUp));
    float top = smoothstep(CEIL * 0.35, CEIL, yUp);
    col = mix(col, vec3(0.23, 0.16, 0.44), top * 0.65);
    float ray = pow(abs(sin(uv.x * 14.0 + fbm(uv * 3.0) * 3.0)), 8.0);
    col += s3 * ray * 0.35;
  } else if (room == 3) { // Noctiluca: dark water, a swell line, pointer-lit sparks
    col *= 0.55;
    float swell = exp(-pow((yUp + FLOOR * 0.3 - sin(uv.x * 2.0 + t * 0.3) * 4.0) / 3.0, 2.0));
    col += s2 * swell * 0.6;
    vec2 sp = uv * 24.0 + vec2(t * 0.2, 0.0);
    float spark = step(0.995 - uSpark * 0.02, hash(floor(sp) + floor(t * 6.0)));
    float distFade = exp(-length(uPointer - uv * 0.5) * 0.6);
    col += s3 * spark * (0.25 + 1.75 * uSpark) * (0.35 + 0.65 * distFade);
  } else if (room == 4) { // Alpenglow: light held at the top of the wall
    float top = smoothstep(0.0, CEIL, yUp);
    col = mix(col * 0.7, s3 * 1.1, pow(top, 1.6));
    col = mix(col, s2, 0.3 * fbm(uv * 2.2 + t * 0.02));
  } else if (room == 5) { // Score Room: the visitor's palette (stops driven by dials)
    col = silk(uv * 1.2, t, s0, s1, s2, s3, drift) * (0.85 + uBloom * 0.004);
  } else if (room == 6) { // Visit: a dim cone
    float cone = exp(-pow(uv.x / (0.5 + 0.3 * sin(t * 0.1)), 2.0));
    float v = smoothstep(FLOOR, CEIL * 0.2, yUp);
    col = mix(col * 0.4, s2, cone * v * 0.8);
  } else if (room == 7) { // Exit: near-ink
    col *= 0.4;
  } else { // Foyer
    col *= 0.8;
  }
}

void main() {
  vec2 sc = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y; // y-up, half-height = 1
  vec3 dir = normalize(vec3(sc * 50.0, -P));          // fov 55° in vh units

  float cy = cos(-uYaw), sy = sin(-uYaw);
  dir.xz = mat2(cy, -sy, sy, cy) * dir.xz;
  float cp = cos(-uPitch), sp = sin(-uPitch);
  dir.yz = mat2(cp, -sp, sp, cp) * dir.yz;

  float t = 0.0;
  float wall = 0.0;   // -1 left, +1 right, 0 not a side wall yet
  int hit = 0;        // 0 none, 1 wall, 2 floor, 3 ceiling
  float tBest = 1e9;

  float dz = -dir.z;  // forward speed
  if (dz > 1e-5) {
    // side walls at x = ±uHalfW
    for (int s = 0; s < 2; s++) {
      float wx = (s == 0) ? -uHalfW : uHalfW;
      float tw = (wx - 0.0) / dir.x;
      if (tw > 0.0 && tw < tBest) {
        float y = dir.y * tw;
        float z = dir.z * tw;
        if (y > -FLOOR && y < CEIL && -z > 0.0 && -z < ENDZ) {
          tBest = tw; wall = (s == 0) ? -1.0 : 1.0; hit = 1;
        }
      }
    }
    // floor y = −FLOOR, ceiling y = +CEIL
    float tf = (-FLOOR - 0.0) / dir.y;
    if (tf > 0.0 && tf < tBest && abs(dir.x * tf) < uHalfW && -dir.z * tf < ENDZ) { tBest = tf; hit = 2; }
    float tc = (CEIL - 0.0) / dir.y;
    if (tc > 0.0 && tc < tBest && abs(dir.x * tc) < uHalfW && -dir.z * tc < ENDZ) { tBest = tc; hit = 3; }
  }

  vec3 col = uInk;
  if (hit > 0) {
    float z = dir.z * tBest;         // negative forward
    float y = dir.y * tBest;
    float along = (-z + uCamZ);      // absolute corridor distance, vh
    int room = int(clamp(floor(along / STRIDE + 0.5), 0.0, 7.0));
    float u = along / P;             // corridor coordinate in P
    float yUp = y;                   // shader space is y-up already
    if (hit == 1) {
      float vSide = (dir.x > 0.0) ? 1.0 : -1.0;
      vec2 uv = vec2(u * 0.55, y / 40.0);
      roomShade(room, uv, uTime, yUp, vSide, col);
      // darker toward the room seams keeps doorways legible
      float seam = abs(fract(along / STRIDE + 0.5) - 0.5) * 2.0;
      col *= mix(0.75, 1.0, smoothstep(0.85, 1.0, seam));
    } else if (hit == 2) {
      // dark floor reflecting the walls toward its edges
      vec3 wallCol;
      vec2 uv = vec2(u * 0.55, 0.4);
      roomShade(room, uv, uTime, 10.0, 1.0, wallCol);
      float edge = smoothstep(0.0, uHalfW, abs(dir.x * tBest));
      col = mix(uInk * 1.4, wallCol * 0.35, edge * 0.8);
      float swell = 0.04 * fbm(vec2(u * 2.0, y * 0.5) + uTime * 0.05);
      col += swell * wallCol;
    } else {
      // dark ceiling with one cove light down the centre
      float cove = exp(-pow(dir.x * tBest / (uHalfW * 0.12), 2.0));
      vec3 coveCol = uStops[room * 4 + 2];
      col = mix(uInk * 1.2, coveCol * 0.5, cove * 0.5);
    }

    // exponential fog to ink — keeps the centre dark so text sits on dark
    float fog = 1.0 - exp(-tBest * 0.0011);
    col = mix(col, uInk, clamp(fog, 0.0, 1.0));
  }

  // vignette
  float vig = 1.0 - 0.45 * pow(length(sc * 0.72), 2.5);
  col *= clamp(vig, 0.0, 1.0);

  // ±0.5/255 dither
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * (1.0 / 255.0);

  outColor = vec4(max(col, 0.0), 1.0);
}
`;
