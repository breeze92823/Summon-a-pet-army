// Shops and machines of the hub. Local space: +Z is the front. "Coming soon" ones are exteriors only.
const G = '#f0bb3c'
const NAVY = '#262b52'

const crystal = (b, x, y, z, r, h, c, tilt = 0) => b.box(x, y, z, r, h, r, c, { yaw: 0.78, rz: tilt, stud: false, glow: true })

function stall(b, w, d, h, wood, stripes, sign) {
  b.box(0, 0, 0, w, 1.3, d * 0.5, wood, { shade: 0.72 })
  b.box(0, 1.3, d * 0.06, w + 0.5, 0.25, d * 0.62, '#c98a4c')
  b.box(0, 0, -d * 0.42, w, h, 0.4, wood)
  for (const x of [-1, 1]) for (const z of [-0.42, 0.42]) b.box((x * w) / 2, 0, z * d, 0.45, h, 0.45, '#8a5733')
  const n = 8
  for (let i = 0; i < n; i++) {
    const x = -w * 0.58 + (i + 0.5) * ((w * 1.16) / n)
    b.box(x, h - 0.1, d * 0.12, (w * 1.16) / n, 0.35, d * 1.25, stripes[i & 1], { rx: 0.24, bottom: true })
    b.box(x, h - 0.95, d * 0.74, (w * 1.16) / n, 0.6, 0.18, stripes[i & 1], { stud: false, bottom: true })
  }
  if (sign) {
    b.box(0, h + 0.7, d * 0.3, w * 0.8, 1.4, 0.35, sign, { bottom: true })
    b.box(0, h + 0.9, d * 0.36, w * 0.7, 1, 0.35, '#fff3dc', { stud: false })
  }
}
const steps = (b, r, h, colors, seg = 8) => colors.forEach((c, i) => b.cyl(0, i * h, 0, r - i * 0.9, r - i * 0.9, h, c, { seg, stud: true, yaw: Math.PI / seg }))

export const BUILD = {
  // An hourglass shrine under golden arches
  upgrades(b) {
    steps(b, 8, 0.45, ['#8f9ab8', '#a7b1cc', '#c3cbe0'])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283
      const x = Math.sin(a) * 4.9
      const z = Math.cos(a) * 4.9
      b.box(x, 1.3, z, 0.8, 4.6, 0.8, '#dfe5f3', { yaw: a })
      b.box(x, 5.7, z, 1.1, 0.4, 1.1, G, { yaw: a, stud: false })
      for (let k = 0; k < 5; k++) {
        const t = (k + 0.5) / 5
        const r = 4.9 * Math.cos(t * 1.4)
        b.box(Math.sin(a) * r, 6 + Math.sin(t * 1.57) * 2.4, Math.cos(a) * r, 0.7, 0.75, 1.1, k & 1 ? G : '#ffd97a', { yaw: a, rx: t * 1.1, stud: false })
      }
    }
    b.cyl(0, 1.3, 0, 1.6, 1.4, 0.4, G, { seg: 8 })
    b.cyl(0, 1.7, 0, 1.2, 0.2, 1.5, '#ffe9a0', { seg: 8, glow: true })
    b.cyl(0, 3.2, 0, 0.2, 1.2, 1.5, '#fff6d0', { seg: 8, glow: true })
    b.cyl(0, 4.7, 0, 1.4, 1.6, 0.4, G, { seg: 8 })
    for (const [i, c] of [[0, '#ff6b5f'], [1, '#6fb4ff'], [2, '#ffd84a'], [3, '#8bf07c']]) {
      const a = 0.9 - i * 0.6
      b.box(Math.sin(a) * 6.3, 0.9, Math.cos(a) * 6.3, 1.1, 1.2, 1.1, '#6b7698', { yaw: a })
      crystal(b, Math.sin(a) * 6.3, 2.3, Math.cos(a) * 6.3, 0.55, 0.9, c, 0.2)
    }
  },
  shop(b) {
    stall(b, 8, 5, 4.6, '#a56d3f', ['#f2a93b', '#fff3dc'], '#d8942a')
    for (const [x, c] of [[-3, '#ff6b5f'], [-1.6, '#6fb4ff'], [-0.2, '#8bf07c'], [1.2, '#c77bff']]) {
      b.cyl(x, 1.55, 1, 0.42, 0.42, 0.55, c, { seg: 8, glow: true })
      b.cyl(x, 2.1, 1, 0.16, 0.16, 0.3, '#fff3dc', { seg: 6 })
    }
    for (let i = 0; i < 6; i++) b.cyl(2.7 + (i % 2) * 0.35, 1.55 + i * 0.13, 1, 0.45, 0.45, 0.12, G, { seg: 10 })
    b.box(-5.2, 0, 1.6, 1.6, 1.4, 1.4, '#8a5733')
    b.box(-5.2, 1.4, 1.6, 1.3, 0.4, 1.1, G)
    b.box(5.3, 0, 1.2, 1.5, 1.5, 1.5, '#a56d3f', { yaw: 0.3 })
  },
  growthPod(b) {
    steps(b, 8.6, 0.55, ['#7b4a2c', '#5cb03e', '#6cc850'])
    for (let i = 0; i < 5; i++) b.box(0, i * 0.34, 8.6 - i * 0.62, 3, 0.36, 0.8, '#8d98a8')
    b.cyl(0, 1.6, 0, 3.6, 4.2, 0.9, '#2d4a33', { seg: 10, top: G })
    b.cyl(0, 2.4, 0, 2.6, 2.6, 0.5, '#9dff6a', { seg: 10, glow: true })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283
      for (let k = 0; k < 5; k++) {
        const r = 3.7 + Math.sin((k / 4) * 3.1) * 1.1 - k * 0.25
        b.box(Math.sin(a) * r, 2.4 + k * 1.35, Math.cos(a) * r, 2.5 - k * 0.42, 1.5, 0.5, k & 1 ? '#4fbf55' : '#62d060', { yaw: a, rx: (k - 1.6) * -0.2 })
      }
      b.box(Math.sin(a + 0.52) * 3.7, 2.6, Math.cos(a + 0.52) * 3.7, 0.4, 3.6, 0.4, G, { yaw: a, stud: false })
    }
    crystal(b, 0, 3.4, 0, 1.6, 2.2, '#c6ff8a', 0.15)
    b.cyl(0, 8.6, 0, 1.5, 0.9, 0.6, '#2d4a33', { seg: 8 })
    crystal(b, 0, 9, 0, 0.9, 1, '#dcff9a', 0.4)
    for (const [x, z] of [[5.6, 4.4], [-5.8, 4], [6, -3.8]]) b.box(x, 1.1, z, 1.5, 1.3, 1.5, '#4fae45', { yaw: 0.4 })
  },
  mutation(b) {
    steps(b, 8, 0.5, [NAVY, '#343a6b', '#3f467f'])
    for (let i = 0; i < 9; i++) {
      const a = -0.8 + i * 0.2
      crystal(b, Math.sin(a) * 7.5, 0.15, Math.cos(a) * 7.5, 0.4, 0.4, ['#ffd84a', '#ff8a3c', '#ff5f8a', '#c77bff', '#6fb4ff', '#6fe0ff', '#8bf07c', '#ffd84a', '#ff6b5f'][i])
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283
      b.box(Math.sin(a) * 4.6, 1.5, Math.cos(a) * 4.6, 0.8, 5, 0.8, NAVY, { yaw: a })
      b.box(Math.sin(a) * 4.75, 2.4, Math.cos(a) * 4.75, 0.25, 3, 0.7, i & 1 ? '#b44dff' : G, { yaw: a, stud: false, glow: !!(i & 1) })
      for (let k = 0; k < 4; k++) {
        const r = 4.7 - k * 1.15
        b.box(Math.sin(a) * r, 6.4 + k * 0.72, Math.cos(a) * r, 3.7 - k * 0.8, 0.8, 1.4, k & 1 ? G : NAVY, { yaw: a, rx: 0.35 })
      }
    }
    b.cyl(0, 6.3, 0, 5.2, 5.2, 0.4, G, { seg: 8, yaw: 0.39 })
    b.cyl(0, 9.1, 0, 1.4, 0.7, 1, '#c44dff', { seg: 8, glow: true })
    b.cyl(0, 1.5, 0, 1.6, 1.3, 0.6, G, { seg: 8 })
    crystal(b, 0, 3, 0, 1.4, 1.8, '#d08aff', 0.3)
  },
  souls(b) {
    // A travelling show wagon
    b.box(0, 1.2, -0.4, 11, 0.6, 5.6, '#4a2a6e')
    b.box(0, 1.8, -2.4, 11, 5, 0.6, '#5f2f86')
    b.box(0, 1.8, -1.9, 9.6, 4.4, 0.4, '#a82a5a', { stud: false })
    for (const s of [-1, 1]) {
      b.box(s * 5.3, 1.8, -0.2, 0.7, 5, 5, NAVY)
      for (let i = 0; i < 3; i++) b.box(s * (4.5 - i * 0.35), 5.7 - i * 1.4, 1.6, 0.8, 1.6, 0.4, i & 1 ? '#d9437a' : '#a82a5a', { stud: false })
      b.cyl(0, 0, 0, 0.01, 0.01, 0.01, G, { seg: 3 })
      for (let k = 0; k < 8; k++) b.box(s * 4.4 + Math.sin(k * 0.785) * 1.05, 1.05 + Math.cos(k * 0.785) * 1.05 - 0.3, 2.7, 0.55, 0.5, 0.35, G, { rz: -k * 0.785, stud: false })
      b.box(s * 4.4, 0.8, 2.7, 0.5, 0.5, 0.45, '#8a5733', { stud: false })
    }
    for (let i = 0; i < 9; i++) b.box(-4.8 + i * 1.2, 6.8 + Math.sin((i / 8) * 3.14) * 1, -0.2, 1.22, 0.5, 6.4, i & 1 ? '#2fb8c8' : '#7d44a8', { bottom: true })
    b.box(0, 7, 3, 7, 1.5, 0.4, NAVY, { bottom: true })
    b.box(0, 7.2, 3.1, 6.4, 1.1, 0.4, G, { stud: false })
    for (let i = 0; i < 4; i++) {
      b.cyl(-3.6 + i * 2.4, 1.8, 0.9, 0.75, 0.6, 0.9, G, { seg: 8, top: '#5f2f86' })
      crystal(b, -3.6 + i * 2.4, 3, 0.9, 0.7, 0.9, ['#6fe0ff', '#c77bff', '#8bf07c', '#ff8fc0'][i], 0.2)
    }
    crystal(b, 0, 9, 0, 0.7, 1.6, '#7ce8ff', 0)
  },
  tips(b) {
    // A giant open book with an owl beside it
    b.cyl(0, 0, 0, 6.4, 6.2, 0.5, '#5f2f86', { seg: 20, top: '#7d44a8' })
    b.ring(0, 0.52, 0, 5.6, 6, G, { seg: 20 })
    for (const s of [-1, 1]) {
      b.box(s * 2.3, 1.6, 0.4, 4.4, 5, 0.6, '#fff8e6', { yaw: -s * 0.24, rx: -0.42, stud: false, bottom: true })
      b.box(s * 2.35, 1.5, 0.05, 4.8, 5.3, 0.35, '#c33a5a', { yaw: -s * 0.24, rx: -0.42, bottom: true })
      for (let i = 0; i < 6; i++) b.box(s * 2.3, 2.7 + i * 0.56, 1.5 - i * 0.24, 2.9 - (i % 3) * 0.5, 0.16, 0.12, i ? '#8a6a4a' : '#c33a5a', { yaw: -s * 0.24, rx: -0.42, stud: false })
    }
    for (let i = 0; i < 7; i++) b.box(-4 + i * 1.3, 0.5, -3, 0.9, 5.6 + (i % 3) * 0.7, 1.4, ['#e23b36', '#2fb8c8', '#f0bb3c', '#7d44a8'][i % 4])
    // Owl
    b.box(5, 0.5, 2, 1.9, 2.2, 1.7, '#8a5733')
    b.box(5, 2.6, 2.1, 2.1, 1.6, 1.8, '#a56d3f')
    b.box(5, 0.8, 2.95, 1.3, 1.6, 0.2, '#e9d2a4', { stud: false })
    for (const s of [-1, 1]) {
      b.box(5 + s * 0.5, 3.1, 3.05, 0.75, 0.75, 0.15, '#ffd84a', { stud: false })
      b.box(5 + s * 0.5, 3.28, 3.15, 0.34, 0.38, 0.12, '#17171f', { stud: false })
      b.box(5 + s * 0.8, 4.1, 2.1, 0.45, 0.6, 0.5, '#6b3f25', { stud: false })
    }
    b.box(5, 2.95, 3.15, 0.3, 0.35, 0.3, '#f29a2e', { stud: false })
    b.box(5, 4.2, 2.1, 2.2, 0.2, 2.2, NAVY, { stud: false })
  },
  board(b) {
    for (const s of [-1, 1]) {
      b.box(s * 4.9, 0, 0, 0.8, 11.4, 0.9, '#6b3f25')
      b.box(s * 4.9, 0, 1.3, 0.6, 1, 2.6, '#7b4a2c')
    }
    b.box(0, 1.5, 0, 9.4, 9.4, 0.9, '#7b4a2c', { bottom: true })
    b.box(0, 10.8, 0, 11.4, 0.9, 1.4, '#8d5a30', { bottom: true })
    b.box(0, 11.6, 0, 1.6, 1.6, 0.6, G, { stud: false, yaw: 0 })
  },
  snowflake(b) {
    stall(b, 7.4, 4.8, 4.6, '#6b3f25', ['#e23b36', '#ffffff'], '#26407a')
    for (let i = 0; i < 7; i++) b.box(-3.4 + i * 1.15, 4.9 + (i % 2) * 0.12, 3, 0.95, 0.4, 0.6, '#ffffff', { stud: false })
    for (let i = 0; i < 3; i++) b.box(0, 7.4, 1.6, 0.35, 2.6, 0.3, '#9fe4ff', { rz: i * 1.047, stud: false, glow: true })
    b.box(-4.9, 0, 1.6, 1.7, 1.5, 1.6, '#ffffff')
    b.box(-4.9, 1.4, 1.6, 1.2, 1.1, 1.2, '#ffffff')
    b.box(-4.9, 2.4, 1.6, 1.4, 0.2, 1.4, NAVY, { stud: false })
    b.box(-4.9, 1.8, 2.25, 0.2, 0.2, 0.5, '#f29a2e', { stud: false })
    for (const [x, c] of [[-2, '#6fb4ff'], [0, '#ff6b5f'], [2, '#8bf07c']]) b.box(x, 1.55, 1, 0.9, 0.9, 0.9, c)
  },
  advent(b) {
    b.box(0, 0, 0, 7.4, 1, 3, '#ffffff')
    b.box(0, 0.8, 0, 6.6, 7.6, 0.9, '#c3322e')
    b.box(0, 1.2, 0.3, 5.8, 5.4, 0.7, '#fff8ee', { stud: false })
    b.box(0, 6.8, 0.3, 5.8, 1.2, 0.7, '#e23b36', { stud: false })
    for (let i = 0; i < 12; i++) b.box(-2.1 + (i % 4) * 1.4, 1.6 + Math.floor(i / 4) * 1.6, 0.72, 1.1, 1.2, 0.12, ['#4fae45', '#e23b36', '#f0bb3c'][i % 3], { stud: false })
    for (let i = 0; i < 6; i++) b.box(-3 + i * 1.2, 8.3 + (i % 2) * 0.1, 0, 1.05, 0.5, 1.3, '#ffffff', { stud: false })
  },
  banners(b) {
    stall(b, 7, 4.6, 4.4, '#8a5733', ['#e23b36', '#fff3dc'], '#c3322e')
    for (let i = 0; i < 4; i++) {
      b.box(-2.6 + i * 1.7, 1.9, 0.9, 0.12, 2, 0.12, '#6b3f25', { stud: false })
      b.box(-2.2 + i * 1.7, 2.9, 0.9, 0.9, 0.95, 0.1, ['#4a9be8', '#8bf07c', '#c77bff', '#ffd84a'][i], { stud: false, bottom: true })
    }
  },
  event(b) {
    b.cyl(0, 0, 0, 5, 4.8, 0.35, '#8fb8d8', { seg: 20, top: '#c9ecff' })
    b.ring(0, 0.37, 0, 3.2, 3.6, '#7ce8ff', { seg: 24, glow: true })
    for (let i = 0; i < 9; i++) {
      const a = -1.75 + (i / 8) * 3.5
      b.box(Math.sin(a) * 2.9, 2.6 + Math.cos(a) * 2.9, 0, 1, 1.2, 1, i & 1 ? '#a9d8f5' : '#e2f6ff', { rz: -a, bottom: true })
    }
    b.box(0, 0.5, -0.1, 3.6, 4.2, 0.2, '#6fc8f0', { stud: false, glow: true })
    for (const [x, h] of [[-4, 2.2], [4, 2.6], [-3.4, 1.4], [3.5, 1.5]]) crystal(b, x, 0.2, 1.2, 0.7, h, '#bfeeff', x * 0.05)
  },
}
