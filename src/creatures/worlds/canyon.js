// Zone 2: the Canyon.
import { BU, Vox, eyes, pair, part } from '../kit.js'

function prickle() {
  const G = ['#3f9c5a', '#4cb06a']
  const body = new Vox(14, 17, 13)
  body.ball(7, 8, 6.5, 6.4, 8.4, 6, (x, y, z) => ((x + z) % 4 === 0 ? '#2f8049' : G[y & 1]), 3)
  body.dye((x, y, z) => (z > 8 && y > 3 && y < 11 && x > 1 && x < 12 ? '#e9f5c6' : undefined))
  eyes(body, 2, 6, 3, 4, '#d9562e')
  for (let x = 5; x < 9; x++) body.face(x, 5, x === 5 || x === 8 ? '#2f3a2c' : '#ffffff')
  body.face(2, 5, '#ffb07a').face(11, 5, '#ffb07a')
  for (const [x, y, z] of [[0, 11, 6], [13, 9, 6], [4, 15, 2], [10, 13, 1], [1, 5, 2], [12, 4, 3], [7, 10, 0], [3, 7, 0], [10, 5, 0]]) body.set(x, y, z, '#fff6d8')
  const flower = new Vox(9, 6, 9)
  flower.box(4, 0, 4, 4, 1, 4, '#2f8049')
  for (const [x, z] of [[4, 1], [4, 7], [1, 4], [7, 4], [2, 2], [6, 6], [2, 6], [6, 2]]) flower.box(x - 1, 2, z - 1, x + 1, 3, z + 1, (x + z) % 4 ? '#ff5f8a' : '#ff86a8')
  flower.box(3, 2, 3, 5, 4, 5, '#ffd05c')
  const arm = new Vox(5, 8, 5)
  arm.box(0, 0, 1, 3, 2, 3, G[0]).box(2, 1, 1, 4, 7, 3, G[1]).set(4, 5, 2, '#fff6d8').set(3, 7, 2, '#fff6d8').box(2, 4, 3, 2, 4, 3, '#fff6d8')
  const foot = new Vox(5, 3, 6)
  foot.box(0, 0, 0, 4, 2, 5, '#c8743a').box(0, 0, 5, 4, 0, 5, '#a35a2a')
  return {
    color: '#4cb06a', rig: 'hop', height: 2.2,
    parts: [
      part('body', body, [7, 0, 6.5], [0, 0.22, 0]),
      part('top', flower, [4.5, 0, 4.5], [0.12, 1.84, 0]),
      ...pair('arm', arm, [0, 1, 2.5], [0.7, 0.8, 0]),
      ...pair('leg', foot, [2.5, 3, 2.5], [0.34, 0.1, 0.1]),
    ],
  }
}

function sandscoot() {
  const S = ['#f0b45a', '#e8a648']
  const body = new Vox(12, 7, 18)
  body.ball(6, 3.2, 9, 5.7, 3.3, 8.8, (x, y) => (y < 2 ? '#fff0cc' : S[y & 1]), 2.8)
  body.dye((x, y, z) => (y > 3 && (z + (x > 5 ? 11 - x : x)) % 5 === 0 ? '#2fb8b0' : undefined))
  const head = new Vox(13, 9, 11)
  head.ball(6.5, 4, 5.5, 6.2, 3.9, 5.3, (x, y) => (y < 3 ? '#fff0cc' : S[y & 1]), 2.8)
  head.box(0, 5, 5, 2, 8, 8, '#e8a648').box(10, 5, 5, 12, 8, 8, '#e8a648')
  for (const x of [0, 10]) head.box(x, 5, 9, x + 2, 7, 9, '#17171f').set(x + 1, 5, 9, '#2fb8b0').set(x + 2, 7, 9, '#ffffff')
  for (let x = 2; x < 11; x++) head.face(x, 2, '#7a3f22')
  const frill = new Vox(21, 13, 2)
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * 3.14
    for (let r = 4; r < 10; r++) frill.box(Math.round(10 - Math.cos(a) * r), Math.round(1 + Math.sin(a) * r), 0, Math.min(20, Math.round(10 - Math.cos(a) * r) + 1), Math.min(12, Math.round(1 + Math.sin(a) * r) + 1), 1, r > 8 ? '#fff0cc' : i & 1 ? '#ff7a4a' : '#2fb8b0')
  }
  const leg = new Vox(6, 4, 5)
  leg.box(0, 1, 1, 4, 3, 3, S[1]).box(2, 0, 0, 5, 0, 4, '#c98a34').set(5, 0, 1, '#fff0cc').set(5, 0, 3, '#fff0cc')
  const tail = new Vox(5, 5, 19)
  for (let z = 0; z < 19; z++) {
    const r = Math.max(0, Math.round((z / 18) * 2))
    tail.box(2 - r, 2 - r, z, 2 + r, 2 + r, z, z % 5 === 0 ? '#2fb8b0' : S[z & 1])
  }
  return {
    color: '#f0b45a', rig: 'quad', height: 1.7, low: true,
    parts: [
      part('body', body, [6, 3, 9], [0, 0.62, 0]),
      part('head', head, [6.5, 3, 1], [0, 0.2, 0.86]),
      part('top', frill, [10.5, 2, 1], [0, 0.42, 0.72]),
      part('tail', tail, [2.5, 2.5, 18], [0, 0.04, -0.86]),
      ...pair('legF', leg, [0, 3.5, 2.5], [0.52, -0.14, 0.56]),
      ...pair('legB', leg, [0, 3.5, 2.5], [0.52, -0.14, -0.6]),
    ],
  }
}

function geodillo() {
  const R = ['#8a6a5c', '#9a7868', '#7c5d50']
  const body = new Vox(17, 14, 20)
  body.ball(8.5, 5, 10, 8.2, 8.4, 9.6, (x, y, z) => (z % 5 === 0 ? '#5f463c' : R[y % 3]), 2.6)
  body.dye((x, y) => (y < 2 ? '#e8cdb2' : undefined))
  const top = new Vox(14, 10, 17)
  const gem = (x, z, h, c) => {
    for (let y = 0; y < h; y++) {
      const r = y > h - 3 ? 0 : 1
      top.box(x - r, y, z - r, x + r, y, z + r, y > h - 3 ? '#f0d0ff' : (y & 1 ? c : '#c08af5'))
    }
  }
  gem(6, 3, 7, '#9b4dea')
  gem(3, 7, 5, '#7a3bd0')
  gem(9, 7, 9, '#a85cf0')
  gem(5, 11, 8, '#9b4dea')
  gem(10, 12, 5, '#7a3bd0')
  gem(7, 15, 4, '#a85cf0')
  const head = new Vox(11, 10, 13)
  head.ball(5.5, 5, 5, 5.2, 4.6, 5, (x, y) => (y < 4 ? '#e8cdb2' : R[y % 3]), 3)
  head.box(3, 2, 9, 7, 4, 12, '#e8cdb2').box(4, 4, 12, 6, 5, 12, '#5a3a34')
  eyes(head, 0, 5, 3, 3, '#b06cf5')
  const ear = new Vox(3, 6, 2)
  ear.box(0, 0, 0, 2, 4, 0, '#9a7868').box(1, 5, 0, 1, 5, 0, '#9a7868').box(1, 1, 1, 1, 3, 1, '#ffb9c9')
  const leg = new Vox(5, 5, 6)
  leg.box(0, 1, 0, 4, 4, 4, '#c9a48c').box(0, 0, 0, 4, 1, 5, '#e8cdb2')
  const tail = new Vox(5, 5, 9)
  for (let z = 0; z < 9; z++) {
    const r = z > 5 ? 2 : z > 2 ? 1 : 0
    tail.box(2 - r, 2 - r, z, 2 + r, 2 + r, z, z & 1 ? R[0] : '#5f463c')
  }
  tail.box(2, 2, 0, 2, 3, 1, '#c08af5')
  return {
    color: '#c08af5', rig: 'quad', height: 2.4, heavy: true, sparks: '#d9a2ff',
    parts: [
      part('body', body, [8.5, 5, 10], [0, 0.98, 0]),
      part('top', top, [7, 0, 8.5], [0, 0.86, -0.05]),
      part('head', head, [5.5, 4, 2], [0, -0.06, 1.04]),
      ...pair('ear', ear, [1.5, 0, 0.5], [0.34, 0.5, 0.02], { parent: 'head' }),
      part('tail', tail, [2.5, 2.5, 8], [0, -0.1, -1.06]),
      ...pair('legF', leg, [2.5, 5, 2.5], [0.62, -0.36, 0.68]),
      ...pair('legB', leg, [2.5, 5, 2.5], [0.62, -0.36, -0.68]),
    ],
  }
}

function emberkit() {
  const E = ['#f2642c', '#ff7638', '#e4541f']
  const F = ['#ffd23c', '#ff9a2a', '#ff5a24']
  const body = new Vox(9, 9, 14)
  body.ball(4.5, 4.4, 7, 4.2, 4, 6.8, (x, y) => (y < 3 ? '#fff0d8' : E[y % 3]), 2.8)
  body.ball(4.5, 4.4, 11, 4.4, 4.4, 2.9, (x, y) => (y < 6 ? '#fff0d8' : '#ff7638'), 2.4)
  const head = new Vox(13, 11, 12)
  head.ball(6.5, 5, 5, 6.2, 4.8, 4.8, (x, y) => (y < 4 ? '#fff0d8' : E[y % 3]), 2.8)
  head.box(4, 2, 9, 8, 4, 10, '#fff0d8').box(5, 3, 11, 7, 4, 11, '#2b1a18')
  eyes(head, 1, 5, 3, 3, '#ffc13c')
  head.face(6, 8, F[0]).face(6, 9, F[0]).face(5, 8, F[1]).face(7, 8, F[1])
  const ear = new Vox(5, 9, 3)
  for (let y = 0; y < 9; y++) ear.box(y >> 2, y, 0, 4 - (y >> 2), y, 1, y > 6 ? '#3a2220' : E[y % 3])
  ear.box(1, 1, 2, 3, 3, 2, '#ffd9b0').box(2, 4, 2, 2, 5, 2, '#ffd9b0')
  const leg = new Vox(3, 7, 3)
  leg.box(0, 3, 0, 2, 6, 2, E[0]).box(0, 0, 0, 2, 2, 2, '#3a2220')
  const tail = new Vox(9, 15, 9)
  for (let y = 0; y < 15; y++) {
    const r = y < 3 ? 1 : y < 10 ? 3.6 - Math.abs(y - 6) * 0.25 : (15 - y) * 0.6
    tail.ball(4.5, y + 0.5, 4.5, r + 0.4, 0.6, r + 0.4, y < 3 ? E[0] : F[y > 10 ? 0 : y > 6 ? 1 : 2])
  }
  tail.box(2, 11, 4, 2, 13, 4, F[0]).box(6, 10, 5, 6, 12, 5, F[0])
  return {
    color: '#ff9a2a', rig: 'quad', height: 2, sparks: '#ffb13c',
    parts: [
      part('body', body, [4.5, 4, 7], [0, 1.02, 0]),
      part('head', head, [6.5, 3, 3], [0, 0.36, 0.58]),
      ...pair('ear', ear, [2.5, 0, 1], [0.44, 0.7, 0.08], { parent: 'head' }),
      part('tail', tail, [4.5, 0.5, 4.5], [0, 0.18, -0.66]),
      ...pair('legF', leg, [1.5, 6.6, 1.5], [0.28, -0.28, 0.44]),
      ...pair('legB', leg, [1.5, 6.6, 1.5], [0.28, -0.28, -0.46]),
    ],
  }
}

function dunetyrant() {
  const D = ['#c8743a', '#d9874a', '#b5642e']
  const K = '#5a2c22'
  const o = { unit: BU }
  const body = new Vox(16, 8, 20)
  body.ball(8, 3.8, 10, 7.8, 3.9, 9.8, (x, y, z) => (z % 4 === 0 ? K : D[y % 3]), 2.8)
  for (const [x, z] of [[5, 5], [10, 5], [5, 9], [10, 9], [5, 13], [10, 13]]) body.box(x, 7, z, x + 1, 7, z + 1, '#ffb53a')
  const head = new Vox(12, 8, 9)
  head.ball(6, 3.8, 4, 5.8, 3.7, 4.2, (x, y) => D[(y + 1) % 3], 3)
  for (const x of [1, 2, 9, 10]) head.face(x, 5, '#fff2b0').face(x, 4, '#ff5a2a')
  head.face(4, 6, '#ff5a2a').face(7, 6, '#ff5a2a')
  head.box(3, 0, 7, 4, 2, 8, '#fff0d0').box(7, 0, 7, 8, 2, 8, '#fff0d0')
  const claw = new Vox(10, 8, 18)
  claw.box(3, 2, 0, 5, 4, 7, K).ball(5, 3.8, 10, 4.6, 3.6, 4.2, (x, y) => D[y % 3], 3)
  claw.box(1, 2, 12, 3, 5, 17, D[1]).box(6, 2, 12, 8, 5, 16, D[2]).box(3, 3, 16, 4, 4, 17, '#fff0d0').box(5, 3, 15, 6, 4, 16, '#fff0d0')
  const seg = new Vox(8, 8, 8)
  seg.ball(4, 4, 4, 3.7, 3.7, 3.7, (x, y) => D[y % 3], 3).box(3, 7, 3, 4, 7, 4, '#ffb53a')
  const sting = new Vox(8, 13, 8)
  sting.ball(4, 4, 4, 3.8, 3.8, 3.8, (x, y) => (y > 5 ? '#ffb53a' : D[y % 3]), 2.8)
  for (let y = 7; y < 13; y++) sting.box(3, y, 2 + (y > 9 ? y - 9 : 0), 4, y, 3 + (y > 9 ? y - 9 : 0), y > 9 ? '#fff0d0' : K)
  const leg = new Vox(11, 11, 4)
  for (let i = 0; i < 6; i++) leg.box(i, 6 + (i >> 1), 1, i + 1, 7 + (i >> 1), 2, D[1])
  leg.box(6, 0, 1, 7, 9, 2, K).box(7, 0, 1, 8, 2, 2, '#fff0d0')
  return {
    color: '#c8743a', rig: 'scorpion', height: 7.6, sparks: '#ffcf5a',
    parts: [
      part('body', body, [8, 3, 10], [0, 2.7, 0], o),
      part('head', head, [6, 3, 1], [0, 0.1, 2.7], o),
      ...pair('arm', claw, [4, 3.5, 1], [2.3, 0, 2.2], o),
      part('tail', seg, [4, 1, 4], [0, 0.4, -2.7], o),
      part('tail2', seg, [4, 1, 4], [0, 2.2, -0.3], { ...o, parent: 'tail' }),
      part('tail3', sting, [4, 1, 4], [0, 2.2, 0.2], { ...o, parent: 'tail2' }),
      ...pair('legF', leg, [0, 7, 2], [1.9, -0.1, 1.4], o),
      ...pair('legM', leg, [0, 7, 2], [2.1, -0.1, 0], o),
      ...pair('legB', leg, [0, 7, 2], [1.9, -0.1, -1.4], o),
    ],
  }
}

// A long-legged desert strider with a saddle rug and a hump like a dune.
function dunestrider() {
  const S = ['#e0b070', '#d6a35f']
  const body = new Vox(12, 14, 20)
  body.ball(6, 5, 10, 5.6, 4.8, 9.6, (x, y) => (y < 2 ? '#f6dfb4' : S[y & 1]), 2.7).ball(6, 9, 9, 4, 4.8, 5, (x, y) => S[y & 1], 2.4)
  body.dye((x, y, z) => (z > 5 && z < 13 && y > 2 ? (z === 6 || z === 12 ? '#ffd35a' : (x + z) % 3 ? '#c23b4a' : '#2fa8b8') : undefined))
  for (let z = 5; z < 14; z += 2) body.set(0, 2, z, '#ffd35a').set(11, 2, z, '#ffd35a')
  const neck = new Vox(5, 16, 9)
  for (let y = 0; y < 16; y++) neck.box(0, y, Math.min(4, y >> 2), 4, y, 4 + Math.min(4, y >> 2), S[y & 1])
  neck.dye((x, y) => (y === 3 || y === 4 ? '#c23b4a' : undefined)).box(2, 1, 4, 2, 2, 6, '#ffd35a')
  const head = new Vox(9, 9, 14)
  head.ball(4.5, 5, 4.5, 4.4, 3.9, 4.4, (x, y) => S[y & 1], 2.8).box(1, 1, 7, 7, 4, 12, '#f6dfb4').box(2, 4, 13, 2, 4, 13, '#6b4326').box(6, 4, 13, 6, 4, 13, '#6b4326')
  for (let x = 2; x < 7; x++) head.set(x, 2, 13, '#a5714c').set(x, 1, 12, '#f6dfb4')
  for (const x of [0, 7]) head.box(x, 5, 6, x + 1, 7, 8, '#17171f').box(x, 5, 8, x + 1, 5, 8, '#3fb0a0').set(x + 1, 7, 8, '#ffffff').box(x, 8, 5, x + 1, 8, 8, '#8a6034')
  const ear = new Vox(3, 4, 2)
  ear.box(0, 0, 0, 2, 2, 1, S[1]).box(1, 3, 0, 1, 3, 1, S[1]).box(1, 0, 1, 1, 1, 1, '#ffc9a8')
  const leg = new Vox(4, 17, 4)
  leg.box(0, 10, 0, 3, 16, 3, S[1]).box(1, 2, 1, 2, 10, 2, S[0]).box(0, 7, 0, 3, 9, 3, '#c98f4c').box(0, 0, 0, 3, 1, 3, '#8a6034')
  const tail = new Vox(3, 9, 3)
  tail.box(1, 3, 1, 1, 8, 1, S[1]).box(0, 0, 0, 2, 3, 2, '#8a6034')
  return {
    rig: 'quad', size: 0.74, color: '#e0b070',
    parts: [
      part('body', body, [6, 4, 10], [0, 2.2, 0]),
      part('neck', neck, [2.5, 1, 2], [0, 0.1, 0.95]),
      part('head', head, [4.5, 3, 3], [0, 1.72, 1.5]),
      ...pair('ear', ear, [1.5, 0, 1], [0.42, 0.62, 0], { parent: 'head' }),
      part('tail', tail, [1.5, 8, 1.5], [0, 0.3, -1.12]),
      ...pair('legF', leg, [2, 16.4, 2], [0.42, -0.24, 0.72]),
      ...pair('legB', leg, [2, 16.4, 2], [0.42, -0.24, -0.72]),
    ],
  }
}

// Legendary: a sphinx-like lion, its mane a sun, with short stone wings.
function sunmane() {
  const G = ['#f0b83c', '#e6a92c']
  const B = '#2458b8'
  const body = new Vox(13, 11, 21)
  body.ball(6.5, 5.2, 10.5, 6, 5, 10.2, (x, y) => (y < 3 ? '#ffe3a0' : G[y & 1]), 3)
  body.dye((x, y, z) => (z > 14 && y > 6 ? (z & 1 ? B : '#ffd35a') : undefined))
  const mane = new Vox(25, 25, 4)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283
    const len = i & 1 ? 12 : 9.6
    for (let r = 5; r < len; r += 0.5) mane.box(Math.round(12 + Math.sin(a) * r), Math.round(12 + Math.cos(a) * r), 1, Math.round(12 + Math.sin(a) * r) + (r < 9 ? 1 : 0), Math.round(12 + Math.cos(a) * r), 2, r > 9 ? '#ffe27a' : i & 1 ? '#ff9a2a' : '#f07a1c')
  }
  mane.ball(12.5, 12.5, 2, 8, 8, 2.2, (x, y) => ((x + y) & 1 ? '#f58a22' : '#ff9a2a'))
  const head = new Vox(13, 13, 12)
  head.ball(6.5, 6, 5, 6, 5.6, 4.9, (x, y) => (y < 5 ? '#ffe3a0' : G[y & 1]), 3)
  head.box(4, 3, 9, 8, 6, 10, '#fff1cf').box(5, 6, 10, 7, 6, 11, '#8a3a20').box(5, 0, 8, 7, 3, 9, B).box(5, 1, 9, 7, 1, 10, '#ffd35a')
  eyes(head, 1, 6, 3, 3, '#38c0e8', '#3a2010')
  head.box(5, 10, 8, 7, 12, 9, B).set(6, 12, 10, '#ffd35a').box(2, 10, 8, 4, 10, 9, '#ffd35a').box(8, 10, 8, 10, 10, 9, '#ffd35a')
  const wing = new Vox(3, 13, 14)
  for (let i = 0; i < 5; i++) wing.box(1, 10 - i * 2, 1 + i, 1, 12 - i * 2, 13 - i, ['#fff1cf', '#ffd35a', B, '#fff1cf', '#ffd35a'][i])
  wing.box(0, 9, 9, 2, 12, 13, '#ffe3a0')
  const leg = new Vox(5, 9, 6)
  leg.box(0, 2, 0, 4, 8, 4, G[1]).box(0, 0, 0, 4, 2, 5, '#ffe3a0').box(0, 5, 0, 4, 6, 4, B).box(1, 0, 5, 1, 0, 5, '#8a5a22').box(3, 0, 5, 3, 0, 5, '#8a5a22')
  const tail = new Vox(5, 14, 5)
  tail.box(2, 0, 2, 2, 10, 2, G[0]).ball(2.5, 11.5, 2.5, 2.4, 2.6, 2.4, '#f07a1c')
  return {
    rig: 'quad', heavy: true, color: '#ffb52e', sparks: '#ffe27a',
    parts: [
      part('body', body, [6.5, 5, 10.5], [0, 1.52, 0]),
      part('mane', mane, [12.5, 11, 2], [0, 0.55, 1.12]),
      part('head', head, [6.5, 5, 2], [0, 0.55, 1.22]),
      ...pair('wing', wing, [1, 10, 12], [0.72, 0.5, 0.35]),
      part('tail', tail, [2.5, 0.5, 2.5], [0, 0.25, -1.14]),
      ...pair('legF', leg, [2.5, 9, 2.5], [0.46, -0.48, 0.76]),
      ...pair('legB', leg, [2.5, 9, 2.5], [0.46, -0.48, -0.78]),
    ],
  }
}

// Mythic: a jewelled flying scarab that carries its own small sun.
function scarabex() {
  const N = ['#1f6f8f', '#2a86a6', '#195c78']
  const Y = '#ffc93c'
  const body = new Vox(15, 9, 17)
  body.ball(7.5, 4, 8.5, 7, 4, 8.2, (x, y) => (y < 3 ? '#12405a' : N[y % 3]), 2.8)
  body.dye((x, y, z) => (z === 4 || z === 12 ? Y : undefined))
  const shell = new Vox(8, 6, 15)
  shell.ball(1, 0.5, 7.5, 6.6, 5, 7.2, (x, y, z) => ((x + z) % 5 === 0 ? '#5fe0e8' : z % 4 === 0 ? '#c2368a' : '#a02a78'), 2.4)
  shell.dye((x, y) => (x === 0 ? Y : undefined))
  const head = new Vox(13, 9, 9)
  head.ball(6.5, 4, 3.5, 5.8, 3.8, 3.8, (x, y) => N[y % 3], 2.8)
  eyes(head, 1, 3, 3, 3, '#ffd84a')
  head.box(4, 1, 6, 8, 1, 7, Y).box(6, 6, 4, 6, 8, 6, Y).box(5, 8, 6, 7, 8, 7, Y).box(4, 7, 8, 8, 7, 8, Y)
  const claw = new Vox(4, 4, 10)
  claw.box(0, 0, 0, 2, 2, 5, N[2]).box(1, 0, 6, 3, 2, 8, Y).set(3, 1, 9, Y).set(1, 1, 9, Y)
  const leg = new Vox(9, 7, 2)
  for (let i = 0; i < 5; i++) leg.box(i, 5 - (i >> 1), 0, i + 1, 6 - (i >> 1), 1, N[0])
  leg.box(5, 0, 0, 6, 4, 1, Y).box(6, 0, 0, 7, 0, 1, Y)
  const wing = new Vox(17, 1, 9)
  for (let x = 0; x < 17; x++) wing.box(x, 0, Math.floor(x / 5), x, 0, 8 - Math.floor(Math.max(0, x - 9) / 2), x % 4 === 0 ? '#ffffff' : '#bff4ff')
  const sun = new Vox(11, 11, 11)
  sun.ball(5.5, 5.5, 5.5, 5.3, 5.3, 5.3, (x, y) => ((x + y) & 1 ? '#ffe27a' : '#ffd04a'))
  sun.dye((x, y, z) => ((x * 3 + y * 5 + z * 7) % 13 === 0 ? '#ff9a2a' : undefined))
  return {
    rig: 'bug', hover: 0.7, color: '#ffc93c', sparks: '#ffe27a',
    parts: [
      part('body', body, [7.5, 3, 8.5], [0, 0.75, 0]),
      ...pair('shell', shell, [0, 0, 7.5], [0.02, 0.42, -0.1]),
      part('head', head, [6.5, 3, 1], [0, 0.1, 0.96]),
      ...pair('arm', claw, [1, 1, 1], [0.6, -0.15, 0.8]),
      ...pair('wing', wing, [0, 0, 6], [0.4, 0.86, -0.2]),
      ...pair('legF', leg, [0, 5, 1], [0.62, -0.12, 0.45]),
      ...pair('legM', leg, [0, 5, 1], [0.7, -0.12, -0.05]),
      ...pair('legB', leg, [0, 5, 1], [0.62, -0.12, -0.55]),
      part('top', sun, [5.5, 5.5, 5.5], [0, 1.5, -0.35]),
    ],
  }
}

export default { prickle, sandscoot, geodillo, dunestrider, emberkit, dunetyrant, sunmane, scarabex }
