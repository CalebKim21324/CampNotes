// Draws the ward in components/title/ward.tsx: the default ward from the game, as flat vector shapes.
// The gem, the collar, the post and the foot are a small 3D model, turned and lit here once, so the page only gets the
// finished shapes. The wings are traced from pictures of the ward. Run: node scripts/make-ward.mjs
import { writeFileSync } from "node:fs"

// Units are those of the homepage's title: 100 to the font size, the ward standing on (0, 0) and y pointing down.
const PITCH = (13 * Math.PI) / 180 // seen from slightly above
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)]
const n = (v) => +v.toFixed(2)
/** A point at height z, r from the middle, turned by a (0 faces the viewer). */
const at = (r, a, z) => [r * Math.sin(a), -z * COS + r * Math.cos(a) * SIN]
const line = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("")
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")
const ramp = (stops, t) => {
  const k = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1)
  return mix(stops[Math.floor(k)], stops[Math.floor(k) + 1], k % 1)
}

/* The gem: eight sides, a flat top, widest near the bottom. */
const GEM = [
  { r: 9.8, z: 131 },
  { r: 14.6, z: 126 },
  { r: 24.6, z: 103.5 },
  { r: 9.4, z: 90.5 },
]
const SIDES = 8
const TURN = 0.24
const GREENS = ["#0a6b34", "#0f9a3c", "#1fc94a", "#5cf067", "#b8ffa0"]
const LIGHT = [-0.46, 0.62, 0.64] // from the top left, towards the viewer
const facets = []
const edges = []
for (let i = 0; i < SIDES; i++) {
  const [a, b] = [TURN + ((i - 0.5) * 2 * Math.PI) / SIDES, TURN + ((i + 0.5) * 2 * Math.PI) / SIDES]
  const mid = (a + b) / 2
  for (const [up, down] of [[GEM[0], GEM[1]], [GEM[1], GEM[2]], [GEM[2], GEM[3]]]) {
    const slope = Math.atan2(down.r - up.r, up.z - down.z)
    const normal = [Math.sin(mid) * Math.cos(slope), Math.sin(slope), Math.cos(mid) * Math.cos(slope)]
    if (normal[2] * COS + normal[1] * SIN <= 0) continue // on the far side
    const lit = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2])
    const crown = up !== GEM[2]
    facets.push({ d: line([at(up.r, a, up.z), at(up.r, b, up.z), at(down.r, b, down.z), at(down.r, a, down.z)]) + "Z", fill: ramp(GREENS, crown ? 0.14 + lit * (up === GEM[0] ? 0.86 : 0.74) : 0.2 + lit * 0.85) })
    for (const angle of [a, b]) {
      const [p, q] = [at(up.r, angle, up.z), at(down.r, angle, down.z)]
      if (Math.cos(angle) > -0.12) edges.push(line([p, q]))
    }
    edges.push(line([at(down.r, a, down.z), at(down.r, b, down.z)]))
  }
}
const ring = (r, z, from = 0, to = 2 * Math.PI, sides = SIDES, turn = TURN) => Array.from({ length: sides + 1 }, (_, i) => at(r, turn + from + ((i - 0.5) * (to - from)) / sides, z))
const table = line(ring(GEM[0].r, GEM[0].z).slice(0, -1)) + "Z"
const silhouette = facets.map((f) => f.d).join("") + table

/* Round parts: a band between two rings, front half only. */
const arc = (r, z, back) => {
  const pts = Array.from({ length: 25 }, (_, i) => at(r, -Math.PI / 2 + (i * Math.PI) / 24, z))
  return back ? pts.reverse() : pts
}
const band = (r1, z1, r2, z2) => line([...arc(r1, z1), ...arc(r2, z2, true)]) + "Z"
const disc = (r, z) => line(Array.from({ length: 48 }, (_, i) => at(r, (i * 2 * Math.PI) / 48, z))) + "Z"
const collar = { lip: disc(13.2, 91.5), upper: band(13.2, 91.5, 14.6, 87.5), lower: band(14.6, 87.5, 10.6, 81.5), rim: line(arc(14.6, 87.5)) }
const foot = { upper: band(13.9, 4.6, 15.4, 2.6), lower: band(15.4, 2.6, 15.2, 0), rim: line(arc(15.4, 2.6)), top: disc(13.9, 4.6) }

/* The post: wood twisted like a rope, thinner in the middle. Its grooves are helices. */
const TOP = 82
const STRANDS = 5
const TWIST = 0.062 // radians for each unit of height
const smooth = (t) => t * t * (3 - 2 * t)
const radius = (z) => 8.1 + 2.6 * smooth(Math.max(0, (z - 50) / (TOP - 50))) + 5.2 * smooth(Math.max(0, (40 - z) / 40)) ** 1.15
/** 0 in a groove, 1 on the back of a strand. */
const swell = (a, z) => Math.abs(Math.sin(((a - TWIST * z) * STRANDS) / 2)) ** 0.55
const skin = (a, z) => radius(z) * (0.94 + 0.07 * swell(a, z))
const steps = Array.from({ length: 67 }, (_, i) => 3 + (i * (TOP - 3)) / 66)
const post = line([...steps.map((z) => at(skin(-Math.PI / 2, z), -Math.PI / 2, z)).reverse(), ...arc(radius(3), 3), ...steps.map((z) => at(skin(Math.PI / 2, z), Math.PI / 2, z))]) + "Z"
const grooves = []
const ridges = []
const FRONT = Math.PI / 2
for (let k = -STRANDS; k < STRANDS * 3; k++)
  for (const [list, shift] of [[grooves, 0], [ridges, 0.2]]) {
    const path = Array.from({ length: 80 }, (_, i) => 3 + (i * (TOP - 3)) / 79)
      .map((z) => [TWIST * z + (k * 2 * Math.PI) / STRANDS - Math.PI * 2 + shift, z])
      .filter(([a]) => a > -FRONT * (shift ? 0.8 : 1) && a < FRONT * (shift ? 0.62 : 1))
      .map(([a, z]) => at(radius(z) * 0.985, a, z))
    if (path.length > 3) list.push(line(path.filter((_, i) => i % 3 === 0 || i === path.length - 1)))
  }

/* The right wing, traced in the picture's pixels: the post's middle is x 534, the lowest point y 563, the tip y 268. */
const w = ([x, y]) => [((x - 534) / 332) * 76, -(59 + ((563 - y) / 295) * 46)]
const wing = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => w([+x, +y]).map(n).join(" "))
const wings = {
  shape: wing("M560 452C594 446 620 424 651 376L680 375C757 367 827 330 866 268C872 304 866 350 849 389L841 391C836 420 820 454 798 488L788 486C768 508 746 524 722 535L713 531C693 545 671 557 648 565C639 550 628 538 612 531C596 523 578 521 560 524Z"),
  bevel: wing("M560 452C594 446 620 424 651 376L680 375C757 367 827 330 866 268C867 286 867 300 863 312C822 352 762 379 704 390L661 399C636 446 602 471 560 480Z"),
  notch: wing("M651 376L661 399"),
  inner: wing("M863 312C822 352 762 379 704 390L661 399C636 446 602 471 560 480"),
  feathers: [
    wing("M712 392C703 400 698 409 703 418C742 404 796 400 850 390"),
    wing("M636 442C640 452 634 462 622 468C680 452 742 462 800 488"),
    wing("M598 482C640 482 684 500 724 534"),
  ],
  curls: [wing("M702 418C693 421 686 416 688 409"), wing("M621 468C611 470 606 464 609 458")],
}

const shapes = { gem: { facets, edges: [...new Set(edges)].join(""), table, silhouette }, collar, foot, post: { shape: post, grooves: grooves.join(""), ridges: ridges.join("") }, wing: { ...wings, feathers: wings.feathers.join(""), curls: wings.curls.join("") } }
writeFileSync(new URL("../components/title/ward.json", import.meta.url), JSON.stringify(shapes, null, 1) + "\n")
console.log("ward.json", JSON.stringify(shapes).length, "bytes,", facets.length, "facets")
