/**
 * The jungle's monsters in 3D: the game's own models, lit here and drawn in raw WebGL2, then gone over with a brush so
 * they look painted, like Riot's own art.
 *
 * Every monster is framed in a 16:9 picture. The stills in public/monsters are that picture at the first moment, and the
 * canvas crops it just like `object-fit: cover` crops the still, so one can take over from the other without a jump.
 * Only the monsters in public/monsters/3d move on the site (scripts/make-monsters.mjs packs them).
 */

type Vec3 = [number, number, number]

export type MonsterName = "baron" | "drake" | "elder" | "red-buff" | "blue-buff" | "scuttle" | "raptors" | "hero"

export type Look = {
  /** Whose model it is, when it's not the look's own name */
  model?: MonsterName
  /** Without a sky: cut out, and gone where the mist would be, so the page shows through */
  bare?: boolean
  /** The camera: how far round and how high it stands, how far away, and what it looks at */
  yaw: number
  pitch: number
  distance: number
  target: Vec3
  /** Where that point sits in the picture, from the middle, in half widths and half heights */
  shift: [number, number]
  /** The light behind it from the left and from the right, and what shines through the dark around it */
  left: Vec3
  right: Vec3
  haze: Vec3
  /** The light in the clouds behind it, and where that is, in half heights from the middle */
  sky: Vec3
  lamp: [number, number]
  /** How far off, in camera distances, it starts to go into the air and how slowly; and the heights the mist reaches */
  fog: [number, number]
  mist: [number, number]
  /** How broad the brush is, in picture heights, and which of many skies it stands under */
  stroke: number
  seed: number
  /** The colour in its paint that gives off light, and how much */
  glow: Vec3
  shine: number
  /** Whether the ground it stands on is in the picture */
  ground?: boolean
  /** How strongly its paint reads as relief, and how fast it breathes */
  relief: number
  pace: number
  /** Joints that turn to the cursor, and how much of the turn each takes */
  turns: [string, number][]
}

const AIRY = { lamp: [0.2, 0.35], fog: [1, 0.9], mist: [-1000, -999], stroke: 0.004, pace: 1, turns: [] } satisfies Partial<Look>
const FIRE = { ...AIRY, left: [1, 0.45, 0.18], right: [1, 0.32, 0.12], haze: [0.42, 0.05, 0.06], sky: [1, 0.24, 0.05] } satisfies Partial<Look>
const DRAGON = { ...AIRY, shift: [0, 0], relief: 3, turns: [["Neck", 0.3], ["Neck1", 0.35], ["Head", 0.35]] } satisfies Partial<Look>

const OWN: Record<Exclude<MonsterName, "hero">, Look> = {
  // Far enough to the right for a title beside him
  baron: {
    ...AIRY, yaw: -0.36, pitch: -0.1, distance: 1180, target: [0, 560, 60], shift: [0.36, 0.06],
    left: [0.32, 0.5, 1], right: [0.95, 0.35, 0.9], haze: [0.2, 0.08, 0.46], sky: [0.6, 0.17, 0.68], lamp: [0.95, 0.35], mist: [60, 480], stroke: 0.0034, seed: 5,
    glow: [0.78, 0.05, 0.62], shine: 1.7, relief: 7, pace: 0.4,
    turns: [["Spine11", 0.4], ["Head1", 0.3], ["Head2", 0.3]],
  },
  drake: {
    ...DRAGON, ...FIRE, turns: [], yaw: 0.45, pitch: -0.08, distance: 480, target: [0, 235, 70],
    haze: [0.2, 0.045, 0.03], sky: [0.85, 0.2, 0.02], lamp: [0.3, 0.25], seed: 2, glow: [0.92, 0.38, 0.06], shine: 1.6,
  },
  elder: {
    ...DRAGON, pace: 0.4, yaw: -0.42, pitch: -0.06, distance: 500, target: [0, 225, 90], shift: [0.04, 0.4],
    left: [0.3, 0.75, 1], right: [0.6, 0.45, 1], haze: [0.1, 0.16, 0.42], sky: [0.34, 0.5, 0.9], lamp: [0.1, 0.3], seed: 11,
    glow: [0.4, 0.68, 0.62], shine: 1.5,
  },
  "red-buff": {
    ...FIRE, yaw: -0.4, pitch: 0, distance: 385, target: [0, 82, 10], shift: [0, 0.06], ground: true,
    haze: [0.13, 0.16, 0.05], sky: [0.95, 0.48, 0.08], lamp: [0.35, 0.4], seed: 7,
    glow: [0.95, 0.3, 0.08], shine: 1.4, relief: 5,
  },
  "blue-buff": {
    ...AIRY, yaw: 0.15, pitch: 0, distance: 490, target: [0, 146, 0], shift: [0, 0.08], ground: true,
    left: [0.25, 0.6, 1], right: [0.45, 0.6, 1], haze: [0.05, 0.16, 0.46], sky: [0.3, 0.62, 0.95], lamp: [-0.2, 0.4], seed: 3,
    glow: [0.15, 0.62, 0.77], shine: 1.6, relief: 5,
  },
  scuttle: {
    ...AIRY, yaw: -0.5, pitch: 0.16, distance: 410, target: [0, 78, 0], shift: [0, 0], ground: true,
    left: [0.3, 0.9, 0.8], right: [0.6, 0.8, 0.9], haze: [0.03, 0.26, 0.3], sky: [0.35, 0.85, 0.65], lamp: [0.3, 0.4], seed: 13,
    glow: [0.65, 0.75, 0.1], shine: 1, relief: 4,
  },
  raptors: {
    ...FIRE, yaw: 0.7, pitch: 0.02, distance: 275, target: [0, 56, 10], shift: [-0.04, 0.14], ground: true,
    haze: [0.26, 0.07, 0.05], sky: [0.92, 0.32, 0.04], lamp: [-0.3, 0.4], seed: 9,
    glow: [0.93, 0.36, 0.05], shine: 1.4, relief: 4,
  },
}

export const LOOKS: Record<MonsterName, Look> = {
  ...OWN,
  // Baron on the bare page, for the top of the homepage
  hero: { ...OWN.baron, model: "baron", bare: true, yaw: -0.3, distance: 1240, shift: [0, 0.1], mist: [150, 470] },
}

/* ---------- What's in a .mesh ---------- */

type Head = { size: number; corners: number; indices: number; rate: number; frames: number; joints: [string, number][]; used: number[] }

export type Model = Head & { inverse: Float32Array; moves: Float32Array; points: Uint8Array; turns: Int16Array; index: Uint16Array; skin: ImageBitmap }

export async function loadMonster(name: string, from = "/monsters/3d", signal?: AbortSignal): Promise<Model> {
  const get = async (file: string) => {
    const response = await fetch(`${from}/${name}${file}`, { signal })
    if (!response.ok || !response.body) throw new Error(`No ${name}${file}`)
    return response
  }
  const [file, skin] = await Promise.all([
    get(".mesh").then((r) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
    get("-skin.webp").then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: "none" })),
  ])
  let at = 4 + new Uint32Array(file, 0, 1)[0]
  const head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, at - 4)))
  const poses = head.frames * head.joints.length
  const take = <T>(make: (from: number) => T, bytes: number) => {
    const part = make(at)
    at += bytes
    return part
  }
  return {
    ...head,
    skin,
    inverse: take((o) => new Float32Array(file, o, head.used.length * 16), head.used.length * 64),
    moves: take((o) => new Float32Array(file, o, poses * 3), poses * 12),
    points: take((o) => new Uint8Array(file, o, head.corners * 24), head.corners * 24),
    turns: take((o) => new Int16Array(file, o, poses * 4), poses * 8),
    index: take((o) => new Uint16Array(file, o, head.indices), head.indices * 2),
  }
}

/* ---------- Shaders ---------- */

/** A corner of the model, moved by up to four joints */
const BODY = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 place;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec2 picture;
layout(location = 3) in vec4 weights;
layout(location = 4) in uvec4 bones;
uniform sampler2D joints;
uniform mat4 camera, lens, sun;
uniform float size;
out vec3 at, facing;
out vec2 uv;
out vec4 shade;
out float open, high;
mat4 joint(uint i) {
  int k = int(i) * 3;
  return transpose(mat4(texelFetch(joints, ivec2(k, 0), 0), texelFetch(joints, ivec2(k + 1, 0), 0), texelFetch(joints, ivec2(k + 2, 0), 0), vec4(0, 0, 0, 1)));
}
void main() {
  mat4 m = joint(bones.x) * weights.x + joint(bones.y) * weights.y + joint(bones.z) * weights.z + joint(bones.w) * weights.w;
  vec4 p = m * vec4(place.xyz * size, 1);
  p /= p.w;
  vec4 seen = camera * p;
  at = seen.xyz;
  facing = mat3(camera) * mat3(m) * normal;
  uv = picture;
  open = place.w * .5 + .5;
  high = p.y;
  shade = sun * p;
  gl_Position = lens * seen;
}`

/** The same corner from where the light stands, for the shadow it throws on itself */
const SHADOW = "#version 300 es\nprecision mediump float;\nvoid main() {}"

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 5; i++) { sum += noise(p) * part; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; part *= .5; }
  return sum;
}`

const SKIN = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D skin;
uniform sampler2DShadow shadow;
uniform vec3 key, left, right, haze, sky, glow;
uniform vec2 fog, mist;
uniform float shine, relief, time, bare;
in vec3 at, facing;
in vec2 uv;
in vec4 shade;
in float open, high;
out vec4 color;
float grey(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
float lit(vec3 n) {
  vec3 p = shade.xyz / shade.w * .5 + .5;
  p.z -= .0035 + .006 * (1. - max(dot(n, key), 0.));
  float sum = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(shadow, vec3(p.xy + vec2(x, y) * 1.4 / 1024., p.z));
  return sum / 9.;
}
void main() {
  vec3 n = normalize(facing), v = normalize(-at);
  vec3 paint = texture(skin, uv, -.6).rgb;
  // Its paint already has light and dark in it: read those as height
  float h = grey(texture(skin, uv).rgb);
  vec2 slope = vec2(grey(texture(skin, uv + dFdx(uv)).rgb), grey(texture(skin, uv + dFdy(uv)).rgb)) - h;
  vec3 dx = dFdx(at), dy = dFdy(at), a = cross(dy, n), b = cross(n, dx);
  float d = dot(dx, a);
  n = normalize(abs(d) * n - relief * sign(d) * (slope.x * a + slope.y * b));

  vec3 base = paint * paint * (paint * .305 + .682) + paint * .0125;
  base = max(mix(vec3(grey(base)), base, 1.16), 0.);
  // White would burn out in this light
  base /= 1. + .5 * grey(base);
  float brightest = max(paint.r, max(paint.g, paint.b));
  float hot = smoothstep(.93, .985, dot(normalize(paint + 1e-4), normalize(glow))) * smoothstep(.42, .8, brightest);

  // Light in planes, as a painter lays it: full, turning, and shade with the colour of the air in it
  float facingLight = dot(n, key), through = lit(normalize(facing));
  float sun = (smoothstep(-.02, .34, facingLight) * .62 + smoothstep(.4, .95, facingLight) * .38) * through;
  float turning = smoothstep(-.12, .12, facingLight) * smoothstep(.42, .1, facingLight) * through;
  float air = .4 + .6 * open * open;
  vec3 light = vec3(1., .95, .87) * sun * 2.7;
  light += (haze * 1.1 + sky * .34 + .05) * (n.y * .35 + .75) * air;
  light += sky * max(-n.y * .6 + .15, 0.) * .4 * air;
  vec3 c = base * light;
  c += base * mix(base, right, .35) * turning * .9;

  float mirror = max(dot(n, normalize(key + v)), 0.);
  c += vec3(1., .96, .9) * smoothstep(.2, .75, pow(mirror, 22.) * (.3 + 1.2 * h)) * .17 * sun * open;

  // The light behind it, wide and soft, wraps its outline
  float edge = pow(1. - max(dot(n, v), 0.), 2.4);
  c += right * pow(max(dot(n, normalize(vec3(.85, .35, -.6))), 0.), 1.3) * (edge * 1.5 + .1) * 1.7 * open;
  c += left * pow(max(dot(n, normalize(vec3(-.9, .2, -.6))), 0.), 1.3) * (edge * 1.4 + .06) * 1.3 * open;
  float fire = hot * (.9 + .16 * sin(time * 1.6 + high * .006));
  c += paint * paint * fire * shine;

  // What's far away, and what's low, goes into the air
  float gone = 1. - exp(-max(-at.z - fog.x, 0.) / fog.y);
  gone = max(gone * .8, smoothstep(mist.y, mist.x, high) * mix(.92, 1., bare)) * (1. - hot * .6);
  c = mix(c, haze * .16 + sky * .075, gone);

  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1. - .5 * fire * (1. - gone));
  if (bare > 0.) color = vec4(color.rgb, 1) * (1. - gone);
}`

/** The colours of the air behind it: a light in the clouds, far ridges, and a ground that fades into mist */
const AIR = `#version 300 es
precision highp float;
uniform vec3 haze, sky;
uniform vec2 lamp;
uniform float horizon, seed;
in vec2 p;
out vec4 color;
${NOISE}
void main() {
  vec2 q = p * vec2(16. / 9., 1.), s = q + seed;
  vec2 bend = vec2(cloud(s * 1.1), cloud(s * 1.1 + 31.));
  float puffs = cloud(s * vec2(.9, 1.5) + bend * 1.7);
  float far = length((q - lamp) * vec2(.72, 1.));
  float beam = exp(-far * far * 1.5), wide = exp(-far * far * .42);
  vec3 c = haze * .022 + haze * wide * (.05 + .34 * smoothstep(.34, .72, puffs));
  c += sky * beam * (.1 + .5 * smoothstep(.3, .75, puffs)) + sky * wide * .02;
  for (float i = 0.; i < 2.; i++) {
    float top = horizon + .52 - i * .3 + (cloud(vec2(q.x * (1.1 + i) + seed * 3. + i * 9., i)) - .5) * (.95 - i * .3);
    float ridge = smoothstep(.05, -.05, q.y - top);
    c = mix(c, haze * (.05 - i * .012) + sky * beam * (.05 - i * .02), ridge * (.55 + i * .15));
  }
  float down = horizon - q.y;
  vec3 floor = haze * (.05 + .1 * puffs) * exp(-max(down, 0.) * 1.8) * (.35 + .65 * wide) + sky * .02 * wide;
  c = mix(c, floor, smoothstep(-.04, .16, down));
  // Mist where the ground ends
  c += (haze * .16 + sky * .1) * wide * exp(-down * down * 13.) * (.4 + .9 * bend.x);
  color = vec4(sqrt(c), 1);
}`

/** The same air, laid down in strokes of a brush: broad ones first, then finer ones */
const STROKES = `#version 300 es
precision highp float;
uniform sampler2D under;
uniform float horizon, seed;
in vec2 p;
out vec4 color;
${NOISE}
void main() {
  vec2 q = p * vec2(16. / 9., 1.);
  vec3 c = texture(under, p * .5 + .5).rgb;
  float size = .34;
  for (int layer = 0; layer < 4; layer++) {
    vec2 g = q / size, cell = floor(g);
    vec4 sum = vec4(0);
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec2 id = cell + vec2(x, y);
      float r = hash(id + seed + float(layer) * 17.), r2 = hash(id * 1.7 + 3.1 + seed);
      vec2 mid = (id + vec2(r, r2)) * size;
      float angle = (noise(mid * 1.6 + seed) - .5) * 5. + (r - .5) * .8;
      angle *= smoothstep(-.15, .3, mid.y - horizon) * .9 + .1;
      vec2 away = (q - mid) / size, d = vec2(dot(away, vec2(cos(angle), sin(angle))), dot(away, vec2(-sin(angle), cos(angle))));
      float hairs = noise(vec2(d.x * 1.2 + r * 90., d.y * 17. + r2 * 50.));
      float ink = smoothstep(1., .72, length(d * vec2(.66, 1.75)) + (hairs - .5) * .4);
      vec3 tint = texture(under, mid * vec2(9. / 16., 1.) * .5 + .5).rgb * (1. + (r2 - .5) * .26 + (hairs - .5) * .12);
      sum += vec4(tint, 1) * ink * exp(r * 9.);
    }
    c = mix(c, sum.rgb / max(sum.a, 1e-4), min(sum.a, 1.) * (layer == 0 ? 1. : .72));
    size *= .55;
  }
  color = vec4(c, 1);
}`

/** That backdrop, and its shadow on the ground */
const AROUND = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D air;
uniform sampler2DShadow shadow;
uniform vec3 haze, sky, up, key;
uniform vec2 middle, lens, sway;
uniform mat4 sun;
uniform float ground, time, seed;
in vec2 p;
out vec4 color;
${NOISE}
void main() {
  vec3 c = texture(air, (p * .94 + sway) * .5 + .5).rgb;
  c *= c;
  vec3 ray = vec3((p - middle) / lens, -1.);
  float down = dot(ray, up);
  if (ground < 0. && down < 0.) {
    vec3 at = ray * ground / down;
    vec4 s = sun * vec4(at, 1.);
    vec3 m = s.xyz * .5 + .5;
    float sum = 0.;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) sum += texture(shadow, vec3(m.xy + vec2(x, y) * 4. / 1024., m.z - .004));
    float near = exp(-dot(s.xy, s.xy) * 2.6);
    c *= 1. - near * (1. - sum / 25.) * .8;
    c += (haze * .1 + sky * .05) * dot(up, key) * near * sum / 25.;
  }
  // Sparks that drift up through the air, a few near and more far off
  float spark = 0.;
  for (float i = 0.; i < 3.; i++) {
    vec2 g = (p * vec2(16. / 9., 1.) + vec2(i * 3.7 + seed + sin(time * .3 + p.y * 2. + i) * .03, -time * (.05 - i * .011))) * (2.6 + i * 1.7), id = floor(g);
    vec2 at = fract(g) - .3 - .4 * vec2(hash(id), hash(id + 9.1));
    float big = .025 + .04 * hash(id + 4.7);
    spark += smoothstep(big, big * .2, length(at * vec2(1.25, .8))) * step(.74, hash(id + 2.3)) * (1. - i * .22);
  }
  c += sky * spark * .8 * exp(-dot(p - middle, p - middle) * .8);
  color = vec4(pow(c, vec3(1. / 2.2)), 1. - .35 * spark);
}`

/** Everything once more, as brushwork: each spot takes the calmest patch beside it, along the shapes, so edges stay and noise goes */
const BRUSH = `#version 300 es
precision highp float;
uniform sampler2D scene;
uniform vec2 dot1, box;
uniform float stroke, bare;
in vec2 p;
out vec4 color;
${NOISE}
float grey(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec2 uv = p * .5 + .5, e = dot1 * stroke;
  float level = log2(max(stroke, 1.));
  vec2 slope = vec2(
    grey(textureLod(scene, uv + vec2(e.x, 0), level).rgb) - grey(textureLod(scene, uv - vec2(e.x, 0), level).rgb),
    grey(textureLod(scene, uv + vec2(0, e.y), level).rgb) - grey(textureLod(scene, uv - vec2(0, e.y), level).rgb));
  float steep = length(slope), wild = noise(uv * box / stroke * .09) * 6.28;
  vec2 along = normalize(mix(vec2(cos(wild), sin(wild)), vec2(-slope.y, slope.x) / max(steep, 1e-4), smoothstep(.01, .06, steep)) + 1e-4);
  mat2 turn = mat2(along * 1.5, vec2(-along.y, along.x) * .75);
  vec4 total = vec4(0), here[25];
  float weights = 0.;
  for (int i = 0; i < 25; i++) here[i] = textureLod(scene, uv + turn * vec2(i % 5 - 2, i / 5 - 2) * .5 * e, max(level - 1.2, 0.));
  for (int k = 0; k < 4; k++) {
    vec4 mean = vec4(0), square = vec4(0);
    int from = (k % 2) * 2 + (k / 2) * 10;
    for (int i = 0; i < 9; i++) { vec4 c = here[from + i % 3 + (i / 3) * 5]; mean += c; square += c * c; }
    mean /= 9.;
    float rough = dot(square / 9. - mean * mean, vec4(1, 1, 1, bare));
    float w = 1. / (1e-5 + rough * rough * 400.);
    total += mean * w;
    weights += w;
  }
  vec3 c = total.rgb / weights;
  // What gives off light also lights the air around it
  vec3 halo = vec3(0);
  for (float i = 0.; i < 3.; i++) { vec4 s = textureLod(scene, uv, log2(box.y / 90.) + i); halo += s.rgb * s.rgb * (1. - s.a); }
  c = 1. - (1. - c) * (1. - min(halo * 1.1, .8) * (1. - bare));
  // Deeper darks, and the tooth of the canvas
  c = mix(c, c * c * (3. - 2. * c), .3);
  float tooth = noise(uv * box / box.y * 420.) - .5;
  c *= 1. + tooth * .05;
  c += (hash(gl_FragCoord.xy * .37) - .5) / 255.;
  color = vec4(c, mix(1., total.a / weights, bare));
}`
const SHEET = `#version 300 es
out vec2 p;
void main() { p = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1); gl_Position = vec4(p, 1, 1); }`

/* ---------- Matrices, by column ---------- */

type Matrix = Float32Array | number[]

function times(a: Matrix, b: Matrix, out: Float32Array = new Float32Array(16), ao = 0, bo = 0, oo = 0) {
  for (let c = 0; c < 4; c++) {
    const [x, y, z, w] = [b[bo + c * 4], b[bo + c * 4 + 1], b[bo + c * 4 + 2], b[bo + c * 4 + 3]]
    for (let r = 0; r < 4; r++) out[oo + c * 4 + r] = a[ao + r] * x + a[ao + 4 + r] * y + a[ao + 8 + r] * z + a[ao + 12 + r] * w
  }
  return out
}

const move = ([x, y, z]: Vec3) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]

/** Turned by `yaw`, then tipped by `pitch` */
function around(yaw: number, pitch: number) {
  const [c, s, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  return [c, s * f, -s * e, 0, 0, e, f, 0, s, -c * f, c * e, 0, 0, 0, 0, 1]
}

/** The game counts its x the other way round */
const MIRROR = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

/* ---------- The scene ---------- */

/** Where a 16:9 picture lies when it covers this box, as `object-fit: cover` would place it */
export function cover(width: number, height: number, [x, y]: [number, number]) {
  const w = Math.max(width, (height * 16) / 9)
  const h = (w * 9) / 16
  return { x: (width - w) * x, y: (height - h) * (1 - y), w, h }
}

const FOV = (30 * Math.PI) / 180

export type Scene = NonNullable<Awaited<ReturnType<typeof monsterScene>>>

/** Sets the scene up, or gives nothing where there's no WebGL2. The shaders compile aside, so the page doesn't wait. */
export async function monsterScene(canvas: HTMLCanvasElement, model: Model, look: Look) {
  const gl = canvas.getContext("webgl2", { alpha: !!look.bare, antialias: false, powerPreference: "low-power" })
  if (!gl) return

  const aside = gl.getExtension("KHR_parallel_shader_compile")
  const program = (vertex: string, fragment: string) => {
    const p = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(p, shader)
    }
    gl.linkProgram(p)
    return p
  }
  const [body, cast, dark, air, strokes, brush] = await Promise.all(
    [program(BODY, SKIN), program(BODY, SHADOW), program(SHEET, AROUND), program(SHEET, AIR), program(SHEET, STROKES), program(SHEET, BRUSH)].map(async (p) => {
      while (aside && !gl.isContextLost() && !gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 16))
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "The monster's shaders didn't link")
      const places = new Map<string, WebGLUniformLocation | null>()
      return {
        use: () => gl.useProgram(p),
        at(name: string) {
          if (!places.has(name)) places.set(name, gl.getUniformLocation(p, name))
          return places.get(name)!
        },
      }
    }),
  )

  const sheet = gl.createVertexArray()
  const shape = gl.createVertexArray()
  gl.bindVertexArray(shape)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, model.points, gl.STATIC_DRAW)
  for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(0, 4, gl.SHORT, true, 24, 0)
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 8)
  gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 24, 12)
  gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 16)
  gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 24, 20)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.index, gl.STATIC_DRAW)

  const texture = (unit: number, filter: number) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR)
    return t
  }
  texture(0, gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, model.skin)
  gl.generateMipmap(gl.TEXTURE_2D)
  model.skin.close()
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic")
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8)
  texture(1, gl.NEAREST)
  const shadow = texture(2, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1024, 1024, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  const room = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, room)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0)

  /* The backdrop is painted once, small and then in strokes, and is a picture from then on */
  gl.bindVertexArray(sheet)
  const horizon = look.ground ? look.shift[1] + Math.tan(look.pitch) / Math.tan(FOV / 2) : -0.75
  const paint = async (by: typeof air, unit: number, width: number, height: number, parts: number) => {
    const picture = texture(unit, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, width, height, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    const frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0)
    by.use()
    gl.uniform3fv(by.at("haze"), look.haze)
    gl.uniform3fv(by.at("sky"), look.sky)
    gl.uniform2fv(by.at("lamp"), look.lamp)
    gl.uniform1f(by.at("horizon"), horizon)
    gl.uniform1f(by.at("seed"), look.seed)
    gl.uniform1i(by.at("under"), 4)
    gl.viewport(0, 0, width, height)
    // A strip at a time, so the page can scroll meanwhile
    gl.enable(gl.SCISSOR_TEST)
    for (let i = 0; i < parts; i++) {
      if (i) await new Promise((done) => setTimeout(done, 16))
      gl.scissor(0, (height / parts) * i, width, height / parts)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.disable(gl.SCISSOR_TEST)
    gl.deleteFramebuffer(frame)
    return picture
  }
  if (!look.bare) {
    const under = await paint(air, 4, 320, 180, 1)
    await paint(strokes, 3, 1280, 720, 8)
    gl.deleteTexture(under)
  }

  /* The picture before the brush goes over it, with smooth edges */
  const canvasRoom = gl.createFramebuffer()
  const wetRoom = gl.createFramebuffer()
  const wet = texture(4, gl.LINEAR_MIPMAP_LINEAR)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  const [colors, depths] = [gl.createRenderbuffer(), gl.createRenderbuffer()]
  let [wide, tall] = [0, 0]
  const fit = (width: number, height: number) => {
    if (width === wide && height === tall) return
    ;[wide, tall] = [width, height]
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, wet)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, wetRoom)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wet, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, canvasRoom)
    for (const [buffer, kind, place] of [[colors, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depths, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, kind, width, height)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, buffer)
    }
  }

  /* The pose, worked out in place so a frame leaves nothing behind to clean up */
  const count = model.joints.length
  const world = new Float32Array(count * 16)
  const own = new Float32Array(16)
  const rows = new Float32Array(model.used.length * 12)
  const bent = new Float32Array(16)
  const turned = new Map(look.turns.map(([name, share]) => [model.joints.findIndex((j) => j[0] === name), share]))

  function pose(time: number, yaw: number, pitch: number) {
    const place = (time * model.rate * look.pace) % (model.frames - 1)
    const frame = Math.floor(place)
    const t = place - frame
    for (let j = 0; j < count; j++) {
      const [a, b] = [frame * count + j, (frame + 1) * count + j]
      const { turns: q, moves: m } = model
      const same = q[a * 4] * q[b * 4] + q[a * 4 + 1] * q[b * 4 + 1] + q[a * 4 + 2] * q[b * 4 + 2] + q[a * 4 + 3] * q[b * 4 + 3] < 0 ? -t : t
      let [x, y, z, w] = [q[a * 4] * (1 - t) + q[b * 4] * same, q[a * 4 + 1] * (1 - t) + q[b * 4 + 1] * same, q[a * 4 + 2] * (1 - t) + q[b * 4 + 2] * same, q[a * 4 + 3] * (1 - t) + q[b * 4 + 3] * same]
      const length = Math.hypot(x, y, z, w)
      x /= length
      y /= length
      z /= length
      w /= length
      own[0] = 1 - 2 * (y * y + z * z)
      own[1] = 2 * (x * y + z * w)
      own[2] = 2 * (x * z - y * w)
      own[4] = 2 * (x * y - z * w)
      own[5] = 1 - 2 * (x * x + z * z)
      own[6] = 2 * (y * z + x * w)
      own[8] = 2 * (x * z + y * w)
      own[9] = 2 * (y * z - x * w)
      own[10] = 1 - 2 * (x * x + y * y)
      for (let k = 0; k < 3; k++) own[12 + k] = m[a * 3 + k] * (1 - t) + m[b * 3 + k] * t
      own[15] = 1
      const parent = model.joints[j][1]
      const o = j * 16
      if (parent < 0) world.set(own, o)
      else times(world, own, world, parent * 16, 0, o)
      const share = turned.get(j)
      if (share) {
        const [px, py, pz] = [world[o + 12], world[o + 13], world[o + 14]]
        world[o + 12] = world[o + 13] = world[o + 14] = 0
        world.set(times(around(yaw * share, pitch * share), world, bent, 0, o), o)
        world[o + 12] = px
        world[o + 13] = py
        world[o + 14] = pz
      }
    }
    model.used.forEach((j, i) => {
      times(world, model.inverse, bent, j * 16, i * 16)
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[i * 12 + r * 4 + c] = bent[c * 4 + r]
    })
  }

  const KEY: Vec3 = [-0.5, 0.72, 0.4817]
  const reach = model.size * 1.15
  // Only the side that faces out is drawn. The mirror turns that round.
  gl.cullFace(gl.FRONT)

  return {
    /** One picture of it. `turn` is how far it looks to each side and up or down, from -1 to 1. */
    draw(time: number, turn: [number, number], position: [number, number]) {
      const { width, height } = canvas
      pose(time, turn[0] * -0.75, turn[1] * 0.4)

      const camera = times(move([0, 0, -look.distance]), times(times(around(look.yaw - turn[0] * 0.1, look.pitch + turn[1] * 0.05), MIRROR), move(look.target.map((v) => -v) as Vec3)))
      const f = 1 / Math.tan(FOV / 2)
      const [near, far] = [look.distance * 0.2, look.distance * 3]
      const lens = [(f * 9) / 16, 0, 0, 0, 0, f, 0, 0, -look.shift[0], -look.shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]
      // The light hangs from the camera, up and to the left, and looks at what the camera looks at
      const fromCamera = times(
        [1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -0.5 / reach, 0, 0, 0, 0, 1],
        times(around(Math.atan2(-KEY[0], KEY[2]), Math.asin(KEY[1])), move([0, 0, look.distance])),
      )
      const sun = times(fromCamera, camera)

      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, rows.length / 4, 1, 0, gl.RGBA, gl.FLOAT, rows)
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.CULL_FACE)
      gl.bindVertexArray(shape)

      cast.use()
      gl.bindFramebuffer(gl.FRAMEBUFFER, room)
      gl.viewport(0, 0, 1024, 1024)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(cast.at("joints"), 1)
      gl.uniform1f(cast.at("size"), model.size)
      gl.uniformMatrix4fv(cast.at("camera"), false, sun)
      gl.uniformMatrix4fv(cast.at("lens"), false, move([0, 0, 0]))
      gl.drawElements(gl.TRIANGLES, model.indices, gl.UNSIGNED_SHORT, 0)

      fit(width, height)
      gl.bindFramebuffer(gl.FRAMEBUFFER, canvasRoom)
      const box = cover(width, height, position)
      gl.viewport(box.x, box.y, box.w, box.h)
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      dark.use()
      gl.uniform3fv(dark.at("haze"), look.haze)
      gl.uniform3fv(dark.at("sky"), look.sky)
      gl.uniform1i(dark.at("air"), 3)
      gl.uniform1f(dark.at("time"), time)
      gl.uniform1f(dark.at("seed"), look.seed)
      // The backdrop is far away, so it moves less than the monster does
      gl.uniform2f(dark.at("sway"), turn[0] * 0.02, turn[1] * -0.02)
      gl.uniform2fv(dark.at("middle"), look.shift)
      gl.uniform1i(dark.at("shadow"), 2)
      gl.uniform2f(dark.at("lens"), (f * 9) / 16, f)
      gl.uniformMatrix4fv(dark.at("sun"), false, fromCamera)
      gl.uniform3fv(dark.at("key"), KEY)
      gl.uniform3f(dark.at("up"), camera[4], camera[5], camera[6])
      // How far the ground is, along its own up
      gl.uniform1f(dark.at("ground"), look.ground ? camera[4] * camera[12] + camera[5] * camera[13] + camera[6] * camera[14] : 0)
      gl.bindVertexArray(sheet)
      if (!look.bare) gl.drawArrays(gl.TRIANGLES, 0, 3)

      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.CULL_FACE)
      gl.bindVertexArray(shape)
      body.use()
      gl.uniform1i(body.at("skin"), 0)
      gl.uniform1i(body.at("joints"), 1)
      gl.uniform1i(body.at("shadow"), 2)
      gl.uniform1f(body.at("size"), model.size)
      gl.uniformMatrix4fv(body.at("camera"), false, camera)
      gl.uniformMatrix4fv(body.at("lens"), false, lens)
      gl.uniformMatrix4fv(body.at("sun"), false, sun)
      gl.uniform3fv(body.at("key"), KEY)
      for (const name of ["left", "right", "haze", "sky", "glow"] as const) gl.uniform3fv(body.at(name), look[name])
      for (const name of ["shine", "relief"] as const) gl.uniform1f(body.at(name), look[name])
      gl.uniform2f(body.at("fog"), look.distance * look.fog[0], look.distance * look.fog[1])
      gl.uniform2fv(body.at("mist"), look.mist)
      gl.uniform1f(body.at("time"), time)
      gl.uniform1f(body.at("bare"), look.bare ? 1 : 0)
      gl.drawElements(gl.TRIANGLES, model.indices, gl.UNSIGNED_SHORT, 0)

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, canvasRoom)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, wetRoom)
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.activeTexture(gl.TEXTURE4)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.viewport(0, 0, width, height)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      brush.use()
      gl.uniform1i(brush.at("scene"), 4)
      gl.uniform1f(brush.at("bare"), look.bare ? 1 : 0)
      gl.uniform2f(brush.at("dot1"), 1 / width, 1 / height)
      gl.uniform2f(brush.at("box"), box.w, box.h)
      gl.uniform1f(brush.at("stroke"), Math.max(1, box.h * look.stroke))
      gl.bindVertexArray(sheet)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}
