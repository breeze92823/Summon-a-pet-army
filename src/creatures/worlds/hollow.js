// Zone 4: the Hollow.
import { BU, Vox, column, eyes, pair, part } from '../kit.js'

// Drags a square brush through the grid: fn(t) gives [x, y, z, half width, colour] for t = 0..1.
function trace(v, n, fn) {
  for (let i = 0; i <= n; i++) {
    const [x, y, z, r, c] = fn(i / n)
    v.box(Math.round(x - r), Math.round(y - r), Math.round(z - r), Math.round(x + r), Math.round(y + r), Math.round(z + r), c)
  }
  return v
}
// Turns finished parts around their own joint for good (rad): wings held at a slant, fanned legs.
// ry and rz are mirrored for the right side.
function lean(parts, rx, ry = 0, rz = 0) {
  for (const p of [parts].flat()) {
    const m = p.side < 0 ? -1 : 1
    for (const list of [p.data.pos, p.data.nor]) for (let i = 0; i < list.length; i += 3) for (const [a, b, turn] of [[1, 2, rx], [2, 0, ry * m], [0, 1, rz * m]]) {
      const u = list[i + a]
      const v = list[i + b]
      list[i + a] = u * Math.cos(turn) - v * Math.sin(turn)
      list[i + b] = u * Math.sin(turn) + v * Math.cos(turn)
    }
  }
  return parts
}
// The outer half of both wings, each on its own inner half.
const outer = (v, pivot, at) => [1, -1].map((side) => part(side > 0 ? 'wing2L' : 'wing2R', v, pivot, [at[0] * side, at[1], at[2]], { parent: side > 0 ? 'wingL' : 'wingR', side, flip: side < 0 }))

// A thin walking mushroom; the tip of its cap curls over and carries a lantern.
function glowcap() {
  const C = ['#fff3d9', '#f7e6c4']
  const body = new Vox(11, 15, 11)
  body.each((x, y, z) => {
    const r = y < 5 ? 5.3 - y * 0.12 : 4.7 - (y - 5) * 0.14
    return Math.abs((x - 5) / r) ** 2.5 + Math.abs((z - 5) / r) ** 2.5 <= 1 ? (y < 2 ? '#d9bd92' : C[y & 1]) : undefined
  })
  eyes(body, 2, 5, 2, 4, '#ff9a2e')
  body.face(5, 4, '#7a4a3a').face(1, 4, '#ffb39a').face(9, 4, '#ffb39a').face(4, 5, '#7a4a3a').face(6, 5, '#7a4a3a')
  body.each((x, y, z) => (y === 11 && Math.hypot(x - 5, z - 5) < 5.6 ? ((x + z) & 1 ? '#ffffff' : '#f0d9b0') : undefined)) // the ring below the cap
  const cap = new Vox(21, 21, 21)
  const R = [9.6, 10.2, 10, 9.4, 8.6, 7.6, 6.6, 5.6, 4.7, 3.8, 3.1, 2.5]
  const T = ['#ffe88a', '#ffd04a', '#ffb52e', '#ff9a2e', '#ff862c', '#ff6f3a', '#f55a48', '#e84a5c', '#d93f70', '#c73a80', '#b53a8c', '#a53a96']
  R.forEach((r, y) => cap.each((x, b, z) => {
    if (b !== y) return undefined
    const d = Math.hypot(x - 10, z - 10)
    if (d > r) return undefined
    if (y === 0) return d < 4 ? undefined : Math.floor(Math.atan2(x - 10, z - 10) * 5 + 40) & 1 ? '#fff6c8' : '#ffc24a' // glowing gills
    return T[y]
  }))
  for (const [x, z, r] of [[10, 19, 2], [18, 13, 1.6], [2, 12, 1.8], [15, 4, 1.8], [5, 4, 1.4], [6, 16, 1.2], [14, 15, 1.4]]) cap.dye((a, y, c) => (y > 1 && Math.hypot(a - x, c - z) < r + 0.4 && Math.hypot(a - 10, c - 10) > R[y] - 1.6 ? '#fffbe0' : undefined))
  trace(cap, 20, (t) => [10, 11 + Math.sin(t * 2.5) * 6.5, 10 + t * 8, t < 0.4 ? 1.4 : 1 - t * 0.5, t < 0.5 ? '#a53a96' : '#8a3a9c'])
  const lamp = new Vox(5, 8, 5)
  lamp.box(2, 6, 2, 2, 7, 2, '#5a3a5c').box(1, 5, 1, 3, 5, 3, '#5a3a5c').box(0, 1, 0, 4, 4, 4, '#ffe88a').box(1, 0, 1, 3, 0, 3, '#5a3a5c').dye((x, y, z) => ((x === 0 || x === 4) && (z === 0 || z === 4) ? '#7a5078' : y > 0 && y < 5 && (x === 2 || z === 2) ? '#fffbe0' : undefined))
  const arm = new Vox(3, 9, 3)
  arm.box(1, 2, 1, 1, 8, 1, C[1]).box(0, 0, 0, 2, 2, 2, C[0])
  const leg = new Vox(4, 7, 6)
  leg.box(1, 2, 1, 2, 6, 2, C[1]).box(0, 0, 0, 3, 1, 5, '#a5523c').box(0, 2, 0, 3, 2, 3, '#c0674a')
  return {
    rig: 'hop', size: 0.77, color: '#ffb52e', sparks: '#ffe88a',
    parts: [
      part('body', body, [5.5, 0, 5.5], [0, 0.58, 0]),
      part('top', cap, [10.5, 0, 10.5], [0, 1.44, 0]),
      part('lamp', lamp, [2.5, 8, 2.5], [0, 1.42, 0.94], { parent: 'top' }),
      ...pair('arm', arm, [1, 8.5, 1.5], [0.5, 0.86, 0.05]),
      ...pair('leg', leg, [2, 6.5, 2], [0.26, 0.12, 0]),
    ],
  }
}

// A snail whose shell became a cottage: moss roof, chimney, and somebody left the lights on.
function mossnail() {
  const S = ['#e6cdf2', '#dabfea']
  const M = ['#5fae3e', '#74c44c', '#4d9634']
  const body = new Vox(15, 9, 32)
  body.ball(7.5, 2, 16, 6.6, 5.4, 15.6, (x, y) => S[y & 1], 2.6)
  body.each((x, y, z) => (y === 0 && Math.abs((x - 7) / 7.4) ** 2.4 + Math.abs((z - 15.5) / 15.8) ** 2.4 < 1 ? (Math.floor((x + z) / 2) & 1 ? '#b78fd6' : '#c9a5e2') : undefined))
  body.dye((x, y, z) => (y > 1 && (x * 5 + y * 3 + z * 7) % 17 === 0 ? '#c9a5e2' : undefined))
  body.ball(7.5, 5, 26, 4.4, 4, 4.4, (x, y) => S[y & 1], 2.4)
  const head = new Vox(12, 11, 11)
  head.ball(6, 5, 5, 5.7, 4.9, 4.9, (x, y) => S[y & 1], 2.5)
  for (let x = 4; x < 8; x++) head.face(x, 3, '#7a4a86')
  head.face(3, 4, '#7a4a86').face(8, 4, '#7a4a86').face(1, 4, '#ff9fc4').face(2, 4, '#ff9fc4').face(9, 4, '#ff9fc4').face(10, 4, '#ff9fc4')
  head.box(2, 0, 7, 3, 1, 9, S[0]).box(8, 0, 7, 9, 1, 9, S[0]).box(4, 9, 5, 7, 10, 6, M[1]).set(5, 10, 7, '#ff8fc0')
  const stalk = new Vox(6, 13, 6)
  stalk.box(2, 0, 2, 3, 7, 3, S[1]).ball(3, 9.6, 3, 2.9, 3, 2.9, '#ffffff', 2.8).box(1, 8, 5, 4, 11, 5, '#17171f').box(2, 8, 5, 3, 8, 5, '#7fd04a').set(3, 11, 5, '#ffffff').box(0, 12, 1, 5, 12, 4, S[1])
  const house = new Vox(19, 29, 23)
  // A coiled shell for walls: the spiral runs into a round lit window.
  house.each((x, y, z) => {
    const d = Math.hypot(y - 9.4, z - 11)
    if (x < 3 || x > 15 || d > 10.4 || y < 1) return undefined
    const a = Math.atan2(y - 9.4, z - 11) / 6.283
    return (d / 4.4 - a + 8) % 1 < 0.24 ? '#a8704a' : (d / 4.4 - a + 8) % 1 < 0.4 ? '#f7dcae' : '#e8bd84'
  })
  for (const x of [2, 16]) {
    house.each((a, y, z) => {
      const d = Math.hypot(y - 9.4, z - 11)
      return a === x && d < 4.4 ? (d > 3.2 ? '#7a4a34' : y === 9 || z === 11 ? '#a8704a' : '#ffe27a') : undefined
    })
    for (const z of [4, 18]) house.box(x, 8, z - 1, x, 11, z + 1, '#7a4a34').box(x, 9, z, x, 10, z, '#ffe27a')
  }
  house.box(6, 1, 0, 12, 9, 1, '#7a4a34').box(7, 1, 0, 11, 8, 0, '#a5523c').set(10, 5, 0, '#ffe27a').box(5, 0, 0, 13, 0, 2, '#c9b8a8') // the front door is at the back
  house.box(5, 10, 21, 13, 13, 21, '#7a4a34').box(6, 11, 21, 8, 12, 22, '#ffe27a').box(10, 11, 21, 12, 12, 22, '#ffe27a').box(5, 9, 21, 13, 9, 22, '#a8704a')
  for (const [x, c] of [[6, '#ff8fc0'], [8, '#ffffff'], [10, '#ffd84a'], [12, '#ff8fc0']]) house.set(x, 10, 22, c)
  // The roof, thick with moss.
  for (let i = 0; i < 10; i++) house.box(i, 15 + i, 1 + (i >> 2), 18 - i, 16 + i, 21 - (i >> 2), M[i % 3])
  house.dye((x, y, z) => (y > 14 && (x * 7 + y * 5 + z * 11) % 19 === 0 ? '#a4e06a' : y > 14 && (x * 5 + y * 3 + z * 13) % 71 === 0 ? '#ffd1e6' : undefined))
  for (let z = 2; z < 21; z += 3) house.box(0, 13 + (z % 2), z, 0, 14, z + 1, M[z % 3]).box(18, 13 + ((z + 1) % 2), z, 18, 14, z + 1, M[z % 3]) // hanging moss
  house.box(12, 20, 5, 15, 26, 8, '#b59a94').box(11, 26, 4, 16, 27, 9, '#8f7672').box(13, 28, 6, 14, 28, 7, '#4a3a44').box(12, 22, 8, 13, 22, 8, '#d9c2ba')
  return {
    rig: 'slug', size: 0.8, color: '#74c44c', sparks: '#ffe27a',
    parts: [
      part('body', body, [7.5, 0, 16], [0, 0, 0.1]),
      part('top', house, [9.5, 1, 11], [0, 0.6, -0.5]),
      part('head', head, [6, 2, 3], [0, 0.72, 1.24]),
      ...pair('ear', stalk, [3, 0, 3], [0.38, 0.72, 0.26], { parent: 'head' }),
    ],
  }
}

// A round ball of dusk, half of it ears; its wings were mended by someone patient.
function duskbat() {
  const F = ['#b28cd8', '#bd98e0', '#a680cc']
  const D = '#4a2f6b'
  const body = new Vox(17, 16, 15)
  body.ball(8.5, 7.8, 7.5, 8, 7.5, 7, (x, y) => F[y % 3], 2.3)
  body.dye((x, y, z) => (z > 8 && ((x - 8) / 5.4) ** 2 + ((y - 3) / 3.6) ** 2 < 1 ? '#f0dcff' : undefined))
  eyes(body, 2, 6, 4, 5, '#ffb52e')
  body.box(7, 6, 14, 9, 7, 15, '#ff8fb0')
  for (let x = 5; x < 12; x++) body.face(x, 4, D)
  body.face(6, 3, '#ffffff').face(10, 3, '#ffffff').face(6, 4, '#ffffff').face(10, 4, '#ffffff')
  for (const [x, y] of [[7, 14], [8, 15], [9, 14]]) body.box(x, y, 9, x, y, 10, '#d8b8f4') // a tuft
  const ear = new Vox(10, 17, 4)
  for (let y = 0; y < 17; y++) {
    const r = Math.min(4.6, 2.6 + y * 0.35, (17 - y) * 0.55)
    const c = 4.4 + y * 0.12
    ear.box(Math.round(c - r), y, 0, Math.min(9, Math.round(c + r)), y, 1, F[y % 3])
    if (r > 1.6) ear.box(Math.round(c - r) + 1, y, 2, Math.min(9, Math.round(c + r)) - 1, y, 2, y % 4 === 3 ? '#e87aa8' : '#ff9fc0')
  }
  ear.box(1, 7, 2, 1, 9, 2, null) // a nick
  const wing = new Vox(13, 3, 17)
  const web = (v, x, z0, z1, patch) => v.box(x, 0, z0, x, 0, z1, patch ?? (x % 6 === 5 ? D : '#d4527e'))
  for (let x = 0; x < 13; x++) web(wing, x, Math.round(3 - Math.sin(((x % 6) / 6) * 3.14) * -2.2 - (x > 6 ? 1 : 0)), 14)
  wing.box(0, 0, 14, 12, 2, 16, F[0]).box(5, 0, 2, 5, 1, 14, D).box(11, 0, 2, 11, 1, 14, D)
  // The patches: checked cloth with pale stitches.
  const sew = (v, x0, z0, x1, z1, a, c) => v.each((x, y, z, on) => (on && x >= x0 && x <= x1 && z >= z0 && z <= z1 && y < 2 ? (x === x0 || x === x1 || z === z0 || z === z1 ? ((x + z) & 1 ? '#fff0d0' : a) : (x + z) & 1 ? a : c) : undefined))
  sew(wing, 6, 6, 10, 11, '#4fd8c8', '#2fb0a8')
  const tip = new Vox(14, 2, 16)
  for (let x = 0; x < 14; x++) web(tip, x, Math.min(14, Math.round(1 + x * 0.7 + Math.sin(((x % 6) / 6) * 3.14) * 2.2)), 14 - Math.floor(x * 0.15))
  tip.box(0, 0, 13, 12, 1, 14, F[0]).box(5, 0, 3, 5, 1, 13, D).box(13, 0, 9, 13, 1, 12, '#fff0d0')
  sew(tip, 1, 5, 4, 9, '#ffb52e', '#f2903a')
  const foot = new Vox(4, 4, 4)
  foot.box(1, 1, 0, 2, 3, 1, D).box(0, 0, 0, 0, 0, 3, D).box(3, 0, 0, 3, 0, 3, D)
  return {
    rig: 'fly', hover: 0.9, size: 0.86, color: '#d4527e', sparks: '#f0dcff',
    parts: [
      part('body', body, [8.5, 7, 7.5], [0, 0.9, 0]),
      ...lean(pair('ear', ear, [4, 0, 1], [0.5, 0.66, 0.06]), -0.1, 0, -0.3),
      ...lean(pair('wing', wing, [0, 1, 14], [0.74, 0.34, -0.2]), 0.95),
      ...lean(outer(tip, [0, 1, 13.5], [1.44, 0, 0]), 0.95),
      ...pair('leg', foot, [2, 4, 1.5], [0.3, -0.74, 0.1]),
    ],
  }
}

// A frog as wide as a pond, with a water lily for a crown and a lamp for a belly.
function croakle() {
  const T = ['#2f9c8c', '#38ab99', '#288a7e']
  const G = ['#e8ff8a', '#d4f76a', '#f6ffc0']
  const body = new Vox(25, 17, 20)
  body.ball(12.5, 6.4, 10, 12, 6.4, 9.4, (x, y) => T[y % 3], 2.5).ball(12.5, 9, 11, 10.4, 4.4, 8, (x, y) => T[y % 3], 2.5)
  body.dye((x, y, z) => {
    const d = ((x - 12) / 7.4) ** 2 + ((y - 2.6) / 4) ** 2
    return z > 10 && d < 1 ? G[d < 0.3 ? 2 : d < 0.65 ? 0 : 1] : undefined
  })
  body.dye((x, y, z) => (y > 7 && z < 13 && (Math.hypot(x - 5, z - 7) < 2 || Math.hypot(x - 18, z - 5) < 2.2 || Math.hypot(x - 12, z - 3) < 1.6) ? '#7fe0b0' : undefined))
  for (let x = 3; x < 22; x++) body.face(x, 8 + (x < 5 || x > 19 ? 1 : 0), '#17504a') // a mouth from ear to ear
  body.face(10, 10, '#17504a').face(14, 10, '#17504a')
  for (const x of [2, 17]) { // eyes like domes
    body.ball(x + 3, 13, 14, 3.1, 3.6, 3.2, (a, y) => T[y % 3], 2.6)
    body.box(x + 1, 11, 17, x + 4, 14, 17, '#ffd84a').box(x + 1, 12, 17, x + 4, 13, 17, '#17171f').set(x + 3, 14, 17, '#ffffff').box(x, 15, 14, x + 5, 15, 17, T[2])
  }
  const lily = new Vox(17, 11, 17)
  lily.each((x, y, z) => (y === 0 && Math.hypot(x - 8, z - 8) < 8.3 && !(z > 8 && Math.abs(x - 8) < (z - 8) * 0.3) ? ((x === 8 || z === 8 || x === z || x + z === 16) ? '#8fe06a' : '#5fbf4c') : undefined))
  for (const [n, r, h, c] of [[8, 4.8, 3, '#ff9fd0'], [6, 3, 5, '#ffc4e4'], [5, 1.4, 7, '#ffffff']]) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r
    trace(lily, 8, (t) => [8 + Math.sin(a) * r * (0.5 + t * 0.7), 1 + t * h, 8 + Math.cos(a) * r * (0.5 + t * 0.7), t < 0.75 ? 1 : 0, t > 0.7 ? '#ffffff' : c])
  }
  lily.box(7, 3, 7, 9, 8, 9, '#ffd84a').set(8, 9, 8, '#fff6b0')
  const leg = new Vox(9, 10, 17)
  leg.ball(4.5, 5.6, 6, 4.3, 4.3, 5.8, (x, y) => T[(y + 1) % 3], 2.5).box(2, 0, 4, 6, 1, 13, T[2]).box(0, 0, 13, 1, 0, 16, '#7fe0b0').box(4, 0, 13, 5, 0, 16, '#7fe0b0').box(7, 0, 13, 8, 0, 16, '#7fe0b0').box(1, 0, 11, 7, 0, 13, T[1])
  leg.dye((x, y, z) => (y > 5 && Math.hypot(y - 7, z - 6) < 1.6 ? '#7fe0b0' : undefined))
  const arm = new Vox(6, 9, 7)
  arm.box(1, 2, 1, 4, 8, 4, T[0]).box(0, 0, 1, 5, 1, 4, T[2]).box(0, 0, 5, 0, 0, 6, '#7fe0b0').box(2, 0, 5, 3, 0, 6, '#7fe0b0').box(5, 0, 5, 5, 0, 6, '#7fe0b0')
  return {
    rig: 'hop', size: 0.86, color: '#d4f76a', sparks: '#e8ff8a',
    parts: [
      part('body', body, [12.5, 0, 10], [0, 0.24, 0]),
      part('top', lily, [8.5, 0, 8.5], [0, 1.5, -0.3]),
      ...pair('arm', arm, [1, 8, 2.5], [0.86, 0.7, 0.86]),
      ...pair('leg', leg, [4.5, 5, 6], [1.28, 0.34, -0.3]),
    ],
  }
}

// Legendary: a velvet spider that stole the crescent moon and wears it on its back.
function silkshade() {
  const V = ['#742f6b', '#803876', '#672860']
  const P = '#ff6fc8'
  const Y = ['#fff3b8', '#ffe88a', '#fffbe0']
  const body = new Vox(13, 10, 13)
  body.ball(6.5, 4.6, 6.5, 6.1, 4.4, 6.2, (x, y) => V[(y >> 1) % 3], 2.5)
  const belly = new Vox(19, 17, 21)
  belly.ball(9.5, 8.4, 10, 9, 8, 9.8, (x, y) => V[y > 8 ? 1 : 0], 3)
  // An hourglass on her back.
  belly.dye((x, y, z) => {
    const m = Math.abs(x - 9)
    if (y > 9 && z < 14 && m <= Math.abs(z - 7) * 0.7) return m === Math.floor(Math.abs(z - 7) * 0.7) ? '#ffb8e8' : P
    return undefined
  })
  belly.box(8, 5, 0, 10, 7, 0, '#ffb8e8')
  const head = new Vox(13, 11, 10)
  head.ball(6.5, 5.4, 4.6, 6, 5, 4.6, V[1], 2.5)
  eyes(head, 2, 4, 4, 4, P)
  for (const x of [1, 11]) head.face(x, 8, '#17171f').face(x, 7, '#17171f')
  for (const x of [4, 8]) head.face(x, 9, '#17171f')
  head.face(4, 10, '#ffb8e8').face(8, 10, '#ffb8e8').box(5, 1, 8, 5, 1, 9, '#ffffff').box(7, 1, 8, 7, 1, 9, '#ffffff')
  const feeler = new Vox(4, 7, 7)
  feeler.box(1, 4, 0, 2, 6, 4, V[1]).box(1, 1, 4, 2, 5, 5, V[0]).box(1, 0, 5, 2, 1, 6, P)
  const moon = new Vox(25, 25, 4)
  moon.each((x, y, z) => {
    const d = Math.hypot(x - 12, y - 12)
    const bite = Math.hypot(x - 12, y - 16.4)
    if (d > 11.8 || bite < 8.8 || ((z === 0 || z === 3) && (d > 11 || bite < 9.7))) return undefined
    return Math.hypot(x - 7, y - 5) < 1.6 || Math.hypot(x - 15, y - 3) < 1.4 || Math.hypot(x - 20, y - 9) < 1.2 ? '#e8c45a' : Y[y > 13 ? 2 : 0]
  })
  const leg = new Vox(18, 18, 3)
  trace(leg, 6, (t) => [0.5 + t * 7, 8.5 + t * 7, 1.5, 0.5, V[2]])
  trace(leg, 6, (t) => [8.5 + Math.sin(t * 1.5) * 7, 15.5 - t * 13, 1.5, 0.5, t > 0.86 ? P : t > 0.4 && t < 0.6 ? '#f0a6dc' : V[1]])
  leg.box(16, 0, 1, 16, 2, 1, P).box(7, 14, 0, 9, 16, 2, '#f0a6dc')
  const legs = (name, z, turn) => lean(pair(name, leg, [0, 8, 1.5], [0.5, 0, z]), 0, turn)
  return {
    rig: 'bug', size: 0.74, color: '#ffe88a', sparks: '#ffb8e8',
    parts: [
      part('body', body, [6.5, 4, 6.5], [0, 0.94, 0.3]),
      part('belly', belly, [9.5, 6, 19], [0, 0.3, -0.36]),
      part('top', moon, [12.5, 2, 2], [0, 1.3, -1.3]),
      part('head', head, [6.5, 4, 2], [0, 0.12, 0.72]),
      ...pair('arm', feeler, [2, 5.5, 1], [0.44, -0.12, 1.2]),
      ...legs('legF', 0.42, -0.85),
      ...legs('legM', 0.16, -0.28),
      ...legs('legX', -0.12, 0.28),
      ...legs('legB', -0.36, 0.85),
    ],
  }
}

// Mythic: a great pale moth whose wings look back at you.
function wispmoth() {
  const W = ['#fdf6ff', '#efe2fb']
  const E = ['#17171f', '#ffe88a', '#ff9a4a', '#3fe0d0', '#fdf6ff']
  const body = new Vox(11, 11, 19)
  body.ball(5.5, 5, 13.5, 5.2, 4.9, 5, (x, y, z) => W[(x + y + z) % 5 ? 0 : 1], 2.4) // the ruff
  body.ball(5.5, 4.4, 6, 3.6, 3.6, 6, (x, y, z) => (z % 3 === 0 ? '#c9a5f0' : W[y & 1]), 2.4)
  body.dye((x, y, z) => (z < 2 ? '#3fe0d0' : undefined))
  const head = new Vox(13, 10, 10)
  head.ball(6.5, 5, 4.6, 5.8, 4.7, 4.5, (x, y) => W[y & 1], 2.5)
  eyes(head, 0, 3, 4, 5, '#3fe0d0', '#2a1f4a')
  head.face(6, 3, '#c9a5f0').face(3, 9, W[0])
  const plume = new Vox(11, 15, 3)
  for (let i = 0; i < 14; i++) {
    const x = Math.round(1 + Math.sin(i * 0.12) * 6)
    plume.box(x, i, 1, x, i, 1, '#8a6ac0')
    if (i > 3 && i & 1) plume.box(Math.max(0, x - 2), i + 1, 1, x + 2, i + 1, 1, i > 9 ? '#8ff5e8' : '#c9a5f0')
  }
  // Paints a wing from a shape test; the spot is a great staring eye.
  const wings = (w, d, inside, [sx, sz, sr]) => {
    const v = new Vox(w, 2, d)
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      if (!inside(x, z)) continue
      const s = Math.hypot(x - sx, z - sz) / sr
      const edge = !inside(x + 1, z) || !inside(x, z - 1) || !inside(x + 1, z - 1)
      const inner = !inside(x + 2, z) || !inside(x, z - 2) || !inside(x + 2, z - 2)
      v.set(x, 0, z, s < 0.3 ? E[0] : s < 0.56 ? E[1] : s < 0.76 ? E[2] : s < 1 ? E[3] : edge ? '#8a5ad0' : inner ? '#ffb0dc' : (x + (z >> 1)) % 7 === 0 ? '#e0ccf6' : W[0])
      if (s < 0.56) v.set(x, 1, z, s < 0.3 ? E[0] : E[1])
    }
    return v.set(Math.round(sx) - 1, 1, Math.round(sz) + 1, '#ffffff')
  }
  const fore = wings(24, 19, (x, z) => x >= 0 && z < 19 && z >= 0 && z > 9 - x * 0.42 && z < 13 + x * 0.32 && x < 19 + z * 0.24, [14.5, 11, 5])
  fore.box(0, 0, 10, 10, 1, 12, '#c9a5f0')
  const hind = wings(17, 23, (x, z) => x >= 0 && z >= 0 && z < 23 && (Math.hypot(x - 7, z - 14) < 8.6 || (x > 6 && x < 11 && z < 9 && z > 1 && Math.abs(x - 8.4) < 1 + z * 0.12) || Math.hypot(x - 8.4, z - 2) < 2), [8, 14, 4.4])
  const leg = new Vox(3, 6, 3)
  leg.box(1, 1, 1, 1, 5, 1, '#c9a5f0').box(0, 0, 0, 2, 1, 2, W[0])
  return {
    rig: 'fly', hover: 0.95, size: 0.74, color: '#3fe0d0', sparks: '#ffe88a',
    parts: [
      part('body', body, [5.5, 5, 13], [0, 1.2, 0]),
      part('head', head, [6.5, 4, 2], [0, 0.18, 0.5]),
      ...lean(pair('horn', plume, [1, 0, 1.5], [0.24, 0.52, 0.2], { parent: 'head' }), 0.2),
      ...lean(pair('wing', fore, [0, 0, 11], [0.34, 0.3, 0.1]), 1.05, 0, 0.12),
      ...lean(pair('fin', hind, [0, 0, 19], [0.26, 0.02, -0.12]), -1.15, -0.2),
      ...pair('leg', leg, [1.5, 6, 1.5], [0.24, -0.44, 0.1]),
    ],
  }
}

// Secret: one great eye that grew where no eye should be.
function holloweye() {
  const R = ['#634460', '#71506d', '#543851']
  const T = '#8a5ad0'
  // The nest of roots: a cup behind the eye and a thorny ring around it.
  const body = new Vox(31, 31, 14)
  body.each((x, y, z) => {
    const d = Math.hypot(x - 15, y - 15)
    return z < 6 && d < 5 + (z >> 1) * 2.4 ? R[2 - (z >> 1)] : undefined
  })
  for (let k = 0; k < 3; k++) trace(body, 90, (t) => { // three strands, plaited
    const a = t * 6.283
    const w = Math.sin(a * 5 + k * 2.09)
    return [15 + Math.sin(a) * (10 + w * 1.4), 15 + Math.cos(a) * (10 + w * 1.4), 7 + Math.cos(a * 5 + k * 2.09) * 2, 1, k === 1 && Math.floor(t * 45) % 9 === 0 ? T : R[k]]
  })
  for (let i = 0; i < 9; i++) { // thorns, none of them below
    const a = -2.1 + (i / 8) * 4.2
    trace(body, 8, (t) => [15 + Math.sin(a) * (11 + t * (i & 1 ? 2.5 : 4)), 15 + Math.cos(a) * (11 + t * (i & 1 ? 2.5 : 4)), 7 + t * 3, t < 0.4 ? 1 : 0, t > 0.6 ? '#c98aff' : R[1]])
  }
  const ball = new Vox(17, 17, 17)
  ball.ball(8.5, 8.5, 8.5, 8.4, 8.4, 8.4, '#fff6ea', 2.15)
  ball.dye((x, y, z) => { // the iris, a slit pupil and thin veins
    const d = Math.hypot(x - 8, y - 8)
    if (z < 9) return z < 5 ? '#d98ab8' : undefined
    if (d < 5.6) return Math.abs(x - 8) < 1.6 - Math.abs(y - 8) * 0.32 ? '#17101f' : d > 4.6 ? '#4a1f86' : d > 3 ? '#a83af0' : d > 1.8 ? '#ff6fc8' : '#ffd84a'
    return Math.floor(Math.atan2(y - 8, x - 8) * 4 + 30) % 5 === 0 && d > 6.4 ? '#ff8fa8' : undefined
  })
  ball.face(5, 11, '#ffffff').face(6, 11, '#ffffff').face(5, 10, '#ffffff').face(6, 10, '#ffffff')
  const lid = new Vox(19, 9, 19)
  lid.each((x, y, z) => {
    const d = Math.hypot(x - 9, y + 0.5, z - 9)
    return d < 9.4 && y > 1 + (Math.max(0, z - 8) >> 1) * 0.6 ? (z > 15 ? R[0] : R[1]) : undefined
  })
  const tentacles = [[-0.98, -0.52, 0], [0.98, -0.52, 0], [-0.62, -0.96, 0.05], [0.62, -0.96, 0.05], [-0.22, -1.14, -0.1], [0.24, -1.14, 0.1]].map((at, i) => {
    const h = [11, 11, 14, 13, 17, 16][i]
    const v = new Vox(7, h, 7)
    trace(v, h * 2, (t) => [3 + Math.sin(t * 5 + i) * 1.4 * t, h - 1 - t * (h - 1), 3 + Math.cos(t * 5 + i) * 1.4 * t, t < 0.35 ? 1 : t < 0.75 ? 0.5 : 0, t > 0.8 ? '#ff6fc8' : Math.floor(t * 9) % 3 === 2 ? T : R[i % 3]])
    return part(`t${i}`, v, [3.5, h - 0.5, 3.5], at)
  })
  const gem = column(5, 7, 5, (y) => 2 - Math.abs(y - 3) * 0.6, ['#ff6fc8', '#c98aff', '#ffb8e8'])
  return {
    rig: 'float', hover: 0.5, size: 0.72, color: '#c98aff', sparks: '#ff6fc8',
    parts: [
      part('body', body, [15.5, 15.5, 7], [0, 2.3, 0]),
      part('head', ball, [8.5, 8.5, 8.5], [0, 0, 0.32]),
      part('lid', lid, [9.5, -0.5, 9.5], [0, 0, 0.32]),
      ...tentacles,
      ...[[2.1, 0.5, 0], [-1.05, 0, 1.82], [-1.05, -0.4, -1.82]].map((at, i) => part(`orb${i}`, gem, [2.5, 3.5, 2.5], at)),
    ],
  }
}

// The boss: queen of all mushrooms, rooted in a skirt that walks.
function sporemother() {
  const K = ['#8059a0', '#8c64ae', '#6d4a8c']
  const S = ['#f2dcf5', '#e6c8ec']
  const C = ['#c03ad8', '#a82ec2', '#d452e8']
  const G = '#8ff5e0'
  const o = { unit: BU }
  const body = new Vox(27, 25, 25)
  // The skirt: roots side by side, each ending at its own height.
  body.each((x, y, z) => {
    if (y > 13) return undefined
    const dx = x - 13
    const dz = z - 12
    const a = Math.floor(((Math.atan2(dx, dz) + 3.142) / 6.284) * 14)
    const d = Math.hypot(dx, dz)
    const r = 12.4 - (y >> 1) * 1.24 - (a & 1 ? 0.9 : 0)
    if (d > r || y < (a * 7) % 5) return undefined
    return a % 6 === 0 && y === 5 ? G : K[a & 1 ? 2 : 1]
  })
  body.ball(13.5, 16, 12.5, 5.4, 6.6, 4.8, (x, y) => S[y > 16 ? 0 : 1], 2.8)
  body.dye((x, y, z) => (y > 11 && y < 14 && z > 7 ? '#ffb8f0' : undefined))
  // A ruff of gills around the shoulders.
  body.each((x, y, z) => {
    const d = Math.hypot(x - 13, (z - 12) * 1.15)
    return y > 19 && y < 23 && d < 5.6 + (y - 19) * 1.5 && d > (y - 20) * 2.4 ? (Math.floor(Math.atan2(x - 13, z - 12) * 2 + 40) & 1 ? '#ffb8f0' : '#d07ae0') : undefined
  })
  const head = new Vox(13, 12, 12)
  head.ball(6.5, 6, 6, 6, 6.4, 5.4, (x, y) => S[(y >> 1) & 1], 2.4)
  for (const x of [2, 8]) head.box(x, 5, 9, x + 2, 7, 11, '#2a143c').box(x, 5, 11, x + 2, 6, 11, G).set(x + 1, 5, 11, '#ffffff')
  head.set(1, 8, 9, '#8a3aa0').box(2, 8, 10, 3, 8, 11, '#8a3aa0').box(4, 7, 11, 4, 7, 11, '#8a3aa0').box(8, 7, 11, 8, 7, 11, '#8a3aa0').box(9, 8, 10, 10, 8, 11, '#8a3aa0') // cross brows
  head.box(4, 2, 10, 8, 3, 11, '#5a1f56').box(4, 3, 11, 4, 3, 11, '#ffffff').box(8, 3, 11, 8, 3, 11, '#ffffff')
  const cap = new Vox(37, 17, 37)
  cap.each((x, y, z) => {
    const d = Math.hypot(x - 18, z - 18)
    const r = y === 0 ? 16.6 : 18.4 * Math.sqrt(Math.max(0, 1 - (((y - 1) & ~1) / 10.4) ** 2))
    if (d >= r) return undefined
    if (y === 0) return Math.floor(Math.atan2(x - 18, z - 18) * 3.2 + 60) & 1 ? '#ffd1f5' : '#e88ae0'
    return y === 1 ? '#ffb8f0' : C[(y >> 1) % 3]
  })
  for (const [x, z, r] of [[18, 33, 3], [30, 27, 2.6], [5, 25, 3], [33, 15, 2.4], [4, 12, 2.4], [24, 6, 3], [12, 7, 2.6], [23, 22, 2.8]]) cap.dye((a, y, c) => (y > 2 && Math.hypot(a - x, c - z) < r + 0.3 ? '#fff0c4' : undefined))
  for (let i = 0; i < 7; i++) { // her crown: seven young mushrooms
    const a = (i / 7) * 6.283
    const x = Math.round(18 + Math.sin(a) * 5)
    const z = Math.round(18 + Math.cos(a) * 5)
    cap.box(x, 10, z, x, 12, z, S[0]).box(x - 1, 13, z - 1, x + 1, 13, z + 1, G).set(x, 14, z, '#e8fffa')
  }
  const arm = new Vox(11, 27, 11)
  trace(arm, 17, (t) => [5 + Math.sin(t * 3.1) * 1.6, 23 - t * 17, 5, 2 - Math.sin(t * 3.1) * 0.7, Math.floor(t * 14) % 4 === 3 ? K[2] : K[0]])
  arm.ball(5.5, 22.4, 5.5, 4.4, 4, 4.4, (x, y) => K[0], 2.7).box(2, 25, 3, 3, 25, 4, S[0]).box(1, 26, 2, 4, 26, 5, '#ffb8f0').box(7, 24, 6, 7, 25, 6, S[0]).box(6, 26, 5, 8, 26, 7, G)
  arm.box(2, 5, 2, 8, 8, 8, K[1])
  for (const [x, z] of [[1, 8], [4, 9], [7, 9], [9, 6], [2, 2]]) trace(arm, 5, (t) => [x + (x - 5) * t * 0.2, 6 - t * 6, z + Math.sin(t * 3) * 1, t < 0.5 ? 1 : 0.4, t > 0.75 ? G : K[0]])
  const leg = new Vox(10, 10, 12)
  for (const [x, z, u] of [[2, 2, -0.4], [6, 2, 0.5], [2, 6, -0.4], [6, 7, 0.4]]) trace(leg, 14, (t) => [x + u * t * 3, 9 - t * 8, z + t * t * 4 * (z > 3 ? 1 : -0.4), 1.4 - t * 0.5, K[(x + z) % 3]])
  return {
    rig: 'golem', size: 0.88, color: '#d452e8', sparks: '#8ff5e0',
    parts: [
      part('body', body, [13.5, 7, 12.5], [0, 2.75, 0], o),
      part('head', head, [6.5, 1, 5], [0, 4.5, 0.5], o),
      part('top', cap, [18.5, 0, 18.5], [0, 2.6, -0.1], { ...o, parent: 'head' }),
      ...pair('arm', arm, [5.5, 22.5, 5.5], [2.75, 3.95, 0.4], o),
      ...pair('leg', leg, [5, 9, 5], [1.35, 0.1, 0], o),
    ],
  }
}

export default { glowcap, mossnail, duskbat, croakle, silkshade, sporemother, wispmoth, holloweye }
