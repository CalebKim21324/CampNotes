/**
 * The jungle's monsters in 3D: the game's own models, lit here and drawn in raw WebGL2.
 *
 * Every monster is framed in a 16:9 picture. The stills in public/monsters are that picture at the first moment, and the
 * canvas crops it just like `object-fit: cover` crops the still, so one can take over from the other without a jump.
 * Only the monsters in public/monsters/3d move on the site (scripts/make-monsters.mjs packs them).
 */

type Vec3 = [number, number, number]

export type MonsterName = "baron" | "drake" | "elder" | "red-buff" | "blue-buff" | "scuttle" | "raptors"

export type Look = {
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

const FIRE = { left: [1, 0.45, 0.18], right: [1, 0.32, 0.12], haze: [0.4, 0.09, 0.03] } satisfies Partial<Look>
const DRAGON = {
  yaw: -0.3, pitch: 0.03, distance: 410, target: [0, 66, 110], shift: [0, 0.18], ground: true,
  relief: 3, pace: 0.6, turns: [["Neck", 0.3], ["Neck1", 0.35], ["Head", 0.35]],
} satisfies Partial<Look>

export const LOOKS: Record<MonsterName, Look> = {
  // Far enough to the right for a title beside him
  baron: {
    yaw: -0.42, pitch: 0.02, distance: 1380, target: [0, 560, 90], shift: [0.32, 0],
    left: [0.32, 0.5, 1], right: [0.75, 0.3, 1], haze: [0.2, 0.09, 0.42],
    glow: [0.78, 0.05, 0.62], shine: 1.5, relief: 7, pace: 1,
    turns: [["Spine11", 0.4], ["Head1", 0.3], ["Head2", 0.3]],
  },
  drake: { ...DRAGON, ...FIRE, yaw: 0.45, pitch: 0.08, glow: [0.92, 0.38, 0.06], shine: 1.6 },
  elder: { ...DRAGON, left: [0.3, 0.75, 1], right: [0.45, 0.4, 1], haze: [0.04, 0.24, 0.34], glow: [0.4, 0.68, 0.62], shine: 1.4 },
  "red-buff": {
    ...FIRE, yaw: -0.25, pitch: 0.05, distance: 370, target: [0, 78, 10], shift: [0, 0.04], ground: true,
    glow: [0.95, 0.3, 0.08], shine: 1.3, relief: 5, pace: 1, turns: [],
  },
  "blue-buff": {
    yaw: -0.3, pitch: 0.06, distance: 520, target: [0, 134, 0], shift: [0, 0], ground: true,
    left: [0.25, 0.6, 1], right: [0.35, 0.5, 1], haze: [0.03, 0.16, 0.44],
    glow: [0.15, 0.62, 0.77], shine: 1.5, relief: 5, pace: 1, turns: [],
  },
  scuttle: {
    yaw: -0.35, pitch: 0.1, distance: 440, target: [0, 64, 0], shift: [0, 0], ground: true,
    left: [0.3, 0.9, 0.8], right: [0.5, 0.6, 1], haze: [0.03, 0.26, 0.24],
    glow: [0.65, 0.75, 0.1], shine: 1, relief: 4, pace: 1, turns: [],
  },
  raptors: {
    ...FIRE, yaw: -0.55, pitch: 0.1, distance: 290, target: [0, 52, 15], shift: [0, 0], ground: true,
    glow: [0.93, 0.36, 0.05], shine: 1.4, relief: 4, pace: 1, turns: [],
  },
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
out float open;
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
  shade = sun * p;
  gl_Position = lens * seen;
}`

/** The same corner from where the light stands, for the shadow it throws on itself */
const SHADOW = "#version 300 es\nprecision mediump float;\nvoid main() {}"

const SKIN = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D skin;
uniform sampler2DShadow shadow;
uniform vec3 key, left, right, haze, glow;
uniform float shine, relief, time;
in vec3 at, facing;
in vec2 uv;
in vec4 shade;
in float open;
out vec4 color;
float grey(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
float lit(vec3 n) {
  vec3 p = shade.xyz / shade.w * .5 + .5;
  p.z -= .0035 + .006 * (1. - max(dot(n, key), 0.));
  float sum = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) sum += texture(shadow, vec3(p.xy + vec2(x, y) * 1.4 / 1024., p.z));
  return sum / 9. * .9 + .1;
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
  base = max(mix(vec3(grey(base)), base, 1.1), 0.);
  float brightest = max(paint.r, max(paint.g, paint.b));
  float hot = smoothstep(.93, .985, dot(normalize(paint + 1e-4), normalize(glow))) * smoothstep(.42, .8, brightest);

  float sun = max(dot(n, key), 0.) * lit(normalize(facing));
  float air = open * open;
  vec3 light = vec3(1., .96, .9) * sun * 3.3;
  light += mix(vec3(.05, .06, .09), vec3(.2, .24, .36), n.y * .5 + .5) * 1.5 * air;
  light += haze * max(.35 - n.y * .65, 0.) * 1.3 * air;
  vec3 c = base * light;

  float mirror = max(dot(n, normalize(key + v)), 0.);
  float gloss = pow(mirror, 48.) * .6 + pow(mirror, 10.) * .1;
  c += vec3(1., .97, .92) * gloss * sun * (.25 + 1.7 * h) * open;

  float edge = pow(1. - max(dot(n, v), 0.), 3.);
  c += right * pow(max(dot(n, normalize(vec3(.85, .3, -.7))), 0.), 1.5) * (edge * 1.5 + .1) * 1.9 * open;
  c += left * pow(max(dot(n, normalize(vec3(-.9, .15, -.65))), 0.), 1.5) * (edge * 1.4 + .06) * 1.5 * open;
  c += paint * paint * hot * shine * (.9 + .16 * sin(time * 1.6 + at.y * .006));

  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
}`

/** The dark it stands in, and the ground its shadow falls on */
const AROUND = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow shadow;
uniform vec3 haze, up, key;
uniform vec2 middle, lens;
uniform mat4 sun;
uniform float ground;
in vec2 p;
out vec4 color;
void main() {
  vec2 q = (p - middle) * vec2(1., .72);
  vec3 c = vec3(.0019, .0029, .0027) + haze * (.07 * exp(-dot(q, q) * 3.4) + .024 * exp(-dot(q, q) * .8));
  vec3 ray = vec3((p - middle) / lens, -1.);
  float down = dot(ray, up);
  if (ground < 0. && down < 0.) {
    vec3 at = ray * ground / down;
    vec4 s = sun * vec4(at, 1.);
    vec3 m = s.xyz * .5 + .5;
    float sum = 0.;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) sum += texture(shadow, vec3(m.xy + vec2(x, y) * 3. / 1024., m.z - .004));
    float near = exp(-dot(s.xy, s.xy) * 3.6);
    c += (vec3(.026, .028, .03) + haze * .14) * dot(up, key) * near * (sum / 25. * .92 + .08);
  }
  c = pow(c, vec3(1. / 2.2));
  // A grain too fine to see, so the fade has no steps
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  color = vec4(c, 1);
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
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" })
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
  const [body, cast, dark] = await Promise.all(
    [program(BODY, SKIN), program(BODY, SHADOW), program(SHEET, AROUND)].map(async (p) => {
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

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      const box = cover(width, height, position)
      gl.viewport(box.x, box.y, box.w, box.h)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      dark.use()
      gl.uniform3fv(dark.at("haze"), look.haze)
      gl.uniform2fv(dark.at("middle"), look.shift)
      gl.uniform1i(dark.at("shadow"), 2)
      gl.uniform2f(dark.at("lens"), (f * 9) / 16, f)
      gl.uniformMatrix4fv(dark.at("sun"), false, fromCamera)
      gl.uniform3fv(dark.at("key"), KEY)
      gl.uniform3f(dark.at("up"), camera[4], camera[5], camera[6])
      // How far the ground is, along its own up
      gl.uniform1f(dark.at("ground"), look.ground ? camera[4] * camera[12] + camera[5] * camera[13] + camera[6] * camera[14] : 0)
      gl.bindVertexArray(sheet)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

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
      for (const name of ["left", "right", "haze", "glow"] as const) gl.uniform3fv(body.at(name), look[name])
      for (const name of ["shine", "relief"] as const) gl.uniform1f(body.at(name), look[name])
      gl.uniform1f(body.at("time"), time)
      gl.drawElements(gl.TRIANGLES, model.indices, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}
