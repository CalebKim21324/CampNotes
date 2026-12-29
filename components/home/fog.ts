/*
 * The fog of war over the homepage's scene. One small WebGL picture on top of the painting: drifting mist, thinner where
 * something has vision, and rings of light that travel outwards and thin it as they pass. It's soft all over, so it's
 * drawn at half size and stays cheap.
 */

/** Something that sees: its place in CSS pixels, how far it sees, and how clearly (0 to 1). */
export type Light = { x: number; y: number; r: number; power: number }
/** A ring on its way out: where from, how far it is, and how bright it still is. */
export type Ring = { x: number; y: number; r: number; power: number }

const LIGHTS = 7
const RINGS = 12
const SCALE = 0.5

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float scale;
uniform vec4 lights[${LIGHTS}];
uniform vec4 rings[${RINGS}];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float mist(vec2 p) {
  return noise(p) * .55 + noise(p * 2.1 + 7.3) * .29 + noise(p * 4.3 - 3.1) * .16;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  vec2 drift = vec2(time * .022, time * .006);
  float m = mist(p / 230. + drift + mist(p / 340. - drift * .7) * .9);

  float dark = 1.;
  float warm = 0.;
  for (int i = 0; i < ${LIGHTS}; i++) {
    vec4 l = lights[i];
    if (l.w <= 0.) continue;
    float d = distance(p, l.xy) + (m - .5) * 130.;
    float seen = (1. - smoothstep(l.z * .25, l.z, d)) * l.w;
    dark *= 1. - seen;
    warm = max(warm, seen * (1. - smoothstep(0., l.z * .85, d)));
  }
  float ring = 0.;
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 r = rings[i];
    if (r.w <= 0.) continue;
    float d = distance(p, r.xy) - r.z;
    float width = 5. + r.z * .035;
    // A crisp edge, and the light it leaves behind it.
    ring += (exp(-d * d / (width * width)) + .34 * exp(d / (30. + r.z * .22)) * step(d, 0.)) * r.w;
  }
  ring = min(ring, 1.3);
  dark *= 1. - min(ring, 1.) * .55;

  float edge = smoothstep(.0, .3, p.y / size.y);
  // Thicker behind the navbar and at the sides, so the middle holds the eye.
  float side = smoothstep(.3, .62, abs(p.x / size.x - .5));
  float thick = mix(.86, .4 + m * .42, edge);
  thick = mix(thick, .86, side * .7);
  float alpha = clamp(thick * dark + .06, 0., .96);
  vec3 fog = mix(vec3(.018, .032, .036), vec3(.12, .165, .17), smoothstep(.38, .82, m) * edge * (1. - side * .6));
  vec3 light = vec3(1., .955, .8) * (ring * .34 + warm * .06);
  light += (hash(gl_FragCoord.xy + fract(time)) - .5) / 200.;
  gl_FragColor = vec4(fog * alpha + light, alpha);
}`

export function createFog(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, powerPreference: "low-power" })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const uniforms = { size: at("size"), time: at("time"), scale: at("scale"), lights: at("lights"), rings: at("rings") }
  const [lightData, ringData] = [new Float32Array(LIGHTS * 4), new Float32Array(RINGS * 4)]
  const fill = (data: Float32Array, list: Light[], most: number) => {
    data.fill(0)
    // The newest ones, if there are more than fit.
    list.slice(-most).forEach((l, i) => data.set([l.x, l.y, l.r, l.power], i * 4))
  }

  return {
    resize(width: number, height: number) {
      canvas.width = Math.ceil(width * SCALE)
      canvas.height = Math.ceil(height * SCALE)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uniforms.size, width, height)
      gl.uniform1f(uniforms.scale, SCALE)
    },
    draw(time: number, lights: Light[], rings: Ring[]) {
      fill(lightData, lights, LIGHTS)
      fill(ringData, rings, RINGS)
      gl.uniform1f(uniforms.time, time)
      gl.uniform4fv(uniforms.lights, lightData)
      gl.uniform4fv(uniforms.rings, ringData)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
