// Pooled effects, each kind drawn in ONE draw call: particles, rising numbers and world labels.
import { AddEquation, CanvasTexture, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three'
import { SOFT } from '../textures.js'
import { rgb } from './voxel.js'

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export const fontReady = document.fonts?.load ? Promise.all([document.fonts.load('700 64px Fredoka'), document.fonts.load('600 64px Fredoka')]).catch(() => null) : Promise.resolve()

function quads(count, attributes) {
  const g = new InstancedBufferGeometry()
  const plane = new PlaneGeometry(1, 1)
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  for (const [name, size] of Object.entries(attributes)) {
    const a = new InstancedBufferAttribute(new Float32Array(count * size), size)
    a.setUsage(DynamicDrawUsage)
    g.setAttribute(name, a)
  }
  g.instanceCount = 0
  return g
}
const blending = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }

// --- Particles ------------------------------------------------------------------------
export const SPRITE = { dot: 0, disc: 1, spark: 2, brick: 3, ring: 4, coin: 5, sword: 6, puff: 7, leaf: 8, flake: 9, star: 10, streak: 11 }

function spriteSheet() {
  const s = 64
  const c = makeCanvas(s * 4, s * 4)
  const g = c.getContext('2d', SOFT)
  const cell = (i, draw) => {
    g.save()
    g.translate((i % 4) * s + s / 2, Math.floor(i / 4) * s + s / 2)
    g.beginPath()
    g.rect(-s / 2 + 1, -s / 2 + 1, s - 2, s - 2)
    g.clip()
    draw()
    g.restore()
  }
  const radial = (r, stops) => {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [t, a] of stops) q.addColorStop(t, `rgba(255,255,255,${a})`)
    g.fillStyle = q
    g.fillRect(-32, -32, 64, 64)
  }
  const star = (n, r0, r1) => {
    g.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * 6.283 - 1.571
      const r = i & 1 ? r0 : r1
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.closePath()
    g.fillStyle = '#fff'
    g.fill()
  }
  cell(0, () => radial(30, [[0, 1], [0.35, 0.6], [1, 0]]))
  cell(1, () => radial(26, [[0, 1], [0.86, 1], [1, 0]]))
  cell(2, () => {
    radial(16, [[0, 0.9], [1, 0]])
    star(4, 5, 30)
  })
  cell(3, () => {
    g.fillStyle = '#fff'
    g.fillRect(-20, -20, 40, 40)
    g.fillStyle = 'rgba(0,0,0,0.22)'
    g.fillRect(-20, 12, 40, 8)
    g.fillRect(12, -20, 8, 40)
  })
  cell(4, () => radial(30, [[0, 0], [0.62, 0], [0.8, 1], [0.92, 0.6], [1, 0]]))
  cell(5, () => {
    g.fillStyle = '#8a5200'
    g.beginPath()
    g.arc(0, 0, 28, 0, 7)
    g.fill()
    g.fillStyle = '#ffc928'
    g.beginPath()
    g.arc(0, 0, 23, 0, 7)
    g.fill()
    g.fillStyle = '#fff0a0'
    g.font = '700 34px Fredoka, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('$', 0, 2)
  })
  cell(6, () => {
    g.rotate(0.785)
    g.lineWidth = 5
    g.strokeStyle = '#3a2a22'
    const blade = () => {
      g.beginPath()
      g.moveTo(-5, 12)
      g.lineTo(-5, -20)
      g.lineTo(0, -29)
      g.lineTo(5, -20)
      g.lineTo(5, 12)
      g.closePath()
    }
    blade()
    g.stroke()
    g.fillStyle = '#dfe6ee'
    g.fill()
    g.strokeRect(-12, 11, 24, 5)
    g.fillStyle = '#f29a2e'
    g.fillRect(-12, 11, 24, 5)
    g.strokeRect(-3, 16, 6, 11)
    g.fillRect(-3, 16, 6, 11)
  })
  cell(7, () => {
    for (const [x, y, r] of [[-9, 3, 16], [9, 5, 15], [0, -8, 17]]) {
      g.save()
      g.translate(x, y)
      radial(r, [[0, 0.9], [0.6, 0.6], [1, 0]])
      g.restore()
    }
  })
  cell(8, () => {
    g.fillStyle = '#fff'
    g.beginPath()
    g.ellipse(0, 0, 24, 11, 0.6, 0, 7)
    g.fill()
  })
  cell(9, () => {
    g.strokeStyle = '#fff'
    g.lineWidth = 5
    for (let i = 0; i < 3; i++) {
      g.rotate(1.047)
      g.beginPath()
      g.moveTo(-22, 0)
      g.lineTo(22, 0)
      g.stroke()
    }
  })
  cell(10, () => star(5, 12, 28))
  cell(11, () => {
    const q = g.createLinearGradient(0, -30, 0, 30)
    q.addColorStop(0, 'rgba(255,255,255,0)')
    q.addColorStop(0.5, 'rgba(255,255,255,1)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(-4, -30, 8, 60)
  })
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

const MAX = 800
const F = 18 // floats per particle: pos3 vel3 age life s0 s1 rgb3 add frame gravity drag spin
export function createParticles(scene) {
  const data = new Float32Array(MAX * F)
  let count = 0
  let density = 1
  const geo = quads(MAX, { aPos: 4, aCol: 4, aMisc: 3 })
  const mat = new ShaderMaterial({
    ...blending,
    uniforms: { map: { value: spriteSheet() } },
    vertexShader: /* glsl */ `
      attribute vec4 aPos; attribute vec4 aCol; attribute vec3 aMisc;
      varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      void main() {
        vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
        float c = cos(aMisc.y), s = sin(aMisc.y);
        mv.xy += mat2(c, s, -s, c) * position.xy * aPos.w;
        gl_Position = projectionMatrix * mv;
        float f = aMisc.x;
        vUv = vec2((mod(f, 4.0) + position.x + 0.5) / 4.0, 1.0 - (floor(f / 4.0) + 0.5 - position.y) / 4.0);
        vCol = aCol; vAdd = aMisc.z;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * vCol.a;
        if (a < 0.01) discard;
        gl_FragColor = vec4(t.rgb * vCol.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd));
      }`,
  })
  const mesh = new Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  scene.add(mesh)

  function spawn(x, y, z, vx, vy, vz, life, s0, s1, color, frame, add = 0, gravity = 0, drag = 0, spin = 0) {
    if (count >= MAX) return
    const i = count++ * F
    const c = rgb(color)
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = vx
    data[i + 4] = vy
    data[i + 5] = vz
    data[i + 6] = 0
    data[i + 7] = life
    data[i + 8] = s0
    data[i + 9] = s1
    data[i + 10] = c[0]
    data[i + 11] = c[1]
    data[i + 12] = c[2]
    data[i + 13] = add
    data[i + 14] = frame
    data[i + 15] = gravity
    data[i + 16] = drag
    data[i + 17] = spin
  }
  const R = (a) => (Math.random() * 2 - 1) * a
  const n = (k) => Math.max(1, Math.round(k * density))

  return {
    mesh,
    spawn,
    setDensity: (v) => (density = v),
    get count() {
      return count
    },
    // --- Recipes ---
    hit(x, y, z, color, power = 1) {
      spawn(x, y, z, 0, 0, 0, 0.16, 1.4 * power, 2.6 * power, '#ffffff', SPRITE.spark, 0.7, 0, 0, 5)
      spawn(x, y, z, 0, 0, 0, 0.24, 0.6, 3.2 * power, '#fff2b0', SPRITE.ring, 0.5)
      for (let i = n(7 * power); i--; ) spawn(x, y, z, R(6), 2 + Math.random() * 5, R(6), 0.45 + Math.random() * 0.25, 0.26 + Math.random() * 0.2, 0.05, i & 1 ? color : '#ffffff', SPRITE.brick, 0, -18, 0.5, R(12))
      for (let i = n(4 * power); i--; ) spawn(x, y, z, R(9), R(6) + 2, R(9), 0.25, 0.5, 0.05, '#ffe27a', SPRITE.spark, 0.6, 0, 3, R(4))
    },
    dust(x, y, z, k = 6, color = '#efe6cf') {
      for (let i = n(k); i--; ) spawn(x + R(0.4), y + 0.15, z + R(0.4), R(2.4), 0.5 + Math.random(), R(2.4), 0.5 + Math.random() * 0.3, 0.5, 1.3, color, SPRITE.puff, 0, 0, 3, R(1))
    },
    ringDust(x, y, z, r, color = '#f2e4c4') {
      const k = n(16)
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 6.283
        spawn(x + Math.sin(a) * r, y + 0.2, z + Math.cos(a) * r, Math.sin(a) * 5, 0.6, Math.cos(a) * 5, 0.45, 0.6, 1.4, color, SPRITE.puff, 0, 0, 3)
      }
    },
    sparkleUp(x, y, z, r, color = '#fdffd0') {
      spawn(x + R(r), y + Math.random() * r, z + R(r), R(0.3), 1.2 + Math.random() * 1.6, R(0.3), 0.9 + Math.random() * 0.6, 0.12, 0.42, color, Math.random() < 0.5 ? SPRITE.spark : SPRITE.dot, 0.8, 0, 0.4, R(3))
    },
    gather(x, y, z, color) {
      const a = Math.random() * 6.283
      const r = 2.4 + Math.random() * 1.4
      const dy = R(1.6)
      spawn(x + Math.sin(a) * r, y + dy, z + Math.cos(a) * r, -Math.sin(a) * r * 2.2, -dy * 2.2, -Math.cos(a) * r * 2.2, 0.42, 0.1, 0.5, color, SPRITE.spark, 0.8, 0, 0, 6)
    },
    burst(x, y, z, colors, k = 26, speed = 9) {
      spawn(x, y, z, 0, 0, 0, 0.4, 3, 9, '#ffffff', SPRITE.dot, 0.6)
      spawn(x, y, z, 0, 0, 0, 0.45, 1, 9, '#ffffff', SPRITE.ring, 0.7)
      for (let i = n(k); i--; ) spawn(x, y, z, R(speed), 2 + Math.random() * speed, R(speed), 0.7 + Math.random() * 0.5, 0.3 + Math.random() * 0.35, 0.05, colors[i % colors.length], i % 3 ? SPRITE.brick : SPRITE.star, 0, -15, 0.8, R(10))
    },
    coins(x, y, z, k = 3) {
      for (let i = n(k); i--; ) spawn(x + R(0.3), y, z + R(0.3), R(2.2), 5 + Math.random() * 2.5, R(2.2), 0.75, 0.55, 0.4, '#ffffff', SPRITE.coin, 0, -15, 0, R(5))
    },
    swords(x, y, z, k = 1) {
      for (let i = k; i--; ) spawn(x + R(0.8), y, z + R(0.8), R(2.6), 6 + Math.random() * 2, R(2.6), 0.7, 0.75, 0.95, '#ffffff', SPRITE.sword, 0, -9, 0.6, R(4))
    },
    update(dt) {
      const aPos = geo.attributes.aPos.array
      const aCol = geo.attributes.aCol.array
      const aMisc = geo.attributes.aMisc.array
      for (let k = 0; k < count; ) {
        const i = k * F
        const age = (data[i + 6] += dt)
        const life = data[i + 7]
        if (age >= life) {
          // The last one takes the free place.
          count--
          data.copyWithin(i, count * F, count * F + F)
          continue
        }
        const drag = Math.exp(-data[i + 16] * dt)
        data[i + 4] += data[i + 15] * dt
        data[i + 3] *= drag
        data[i + 4] *= drag
        data[i + 5] *= drag
        data[i] += data[i + 3] * dt
        data[i + 1] += data[i + 4] * dt
        data[i + 2] += data[i + 5] * dt
        const t = age / life
        const p = k * 4
        aPos[p] = data[i]
        aPos[p + 1] = data[i + 1]
        aPos[p + 2] = data[i + 2]
        aPos[p + 3] = data[i + 8] + (data[i + 9] - data[i + 8]) * (1 - (1 - t) * (1 - t))
        aCol[p] = data[i + 10]
        aCol[p + 1] = data[i + 11]
        aCol[p + 2] = data[i + 12]
        aCol[p + 3] = Math.min(1, t * 12) * (t < 0.6 ? 1 : (1 - t) / 0.4)
        const m = k * 3
        aMisc[m] = data[i + 14]
        aMisc[m + 1] = data[i + 17] * age
        aMisc[m + 2] = data[i + 13]
        k++
      }
      geo.instanceCount = count
      mesh.visible = count > 0
      for (const name of ['aPos', 'aCol', 'aMisc']) {
        const a = geo.attributes[name]
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * a.itemSize)
        a.needsUpdate = count > 0
      }
    },
  }
}

// --- Rising numbers -----------------------------------------------------------------------
const GLYPHS = '0123456789+-$.,!KMBTQaix '
export function createNumbers(scene) {
  const H = 80
  const c = makeCanvas(1024, 256)
  const g = c.getContext('2d', SOFT)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  const box = {} // glyph -> [u0, v0, u1, v1, width / height]
  function paint() {
    g.clearRect(0, 0, 1024, 256)
    g.font = `700 ${H * 0.8}px Fredoka, "Arial Black", sans-serif`
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    let x = 8
    let y = 0
    for (const ch of GLYPHS) {
      const w = Math.ceil(g.measureText(ch).width)
      if (x + w + 22 > 1024) {
        x = 8
        y += H + 4
      }
      g.lineWidth = 17
      g.strokeStyle = '#22140f'
      g.strokeText(ch, x + 9, y + H / 2 + 4)
      const f = g.createLinearGradient(0, y + 14, 0, y + H - 8)
      f.addColorStop(0, '#ffffff')
      f.addColorStop(0.5, '#ffffff')
      f.addColorStop(1, '#cfc4bb')
      g.fillStyle = f
      g.fillText(ch, x + 9, y + H / 2 + 4)
      box[ch] = [x / 1024, 1 - (y + H) / 256, (x + w + 18) / 1024, 1 - y / 256, (w + 18) / H, w / H]
      x += w + 22
    }
    tex.needsUpdate = true
  }
  paint()
  fontReady.then(paint)

  const LIMIT = 44
  const pool = Array.from({ length: LIMIT }, () => ({ on: false, text: '', x: 0, y: 0, z: 0, vx: 0, age: 0, life: 1, size: 1, col: [1, 1, 1], pop: 1 }))
  let at = 0
  const geo = quads(LIMIT * 9, { aPos: 4, aUv: 4, aOff: 4, aCol: 3 })
  const mat = new ShaderMaterial({
    ...blending,
    depthTest: false,
    uniforms: { map: { value: tex } },
    vertexShader: /* glsl */ `
      attribute vec4 aPos; attribute vec4 aUv; attribute vec4 aOff; attribute vec3 aCol;
      varying vec2 vUv; varying vec3 vCol; varying float vA;
      void main() {
        vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
        // Partly constant on screen, so far-away numbers stay readable.
        float k = 0.55 + -mv.z * 0.035;
        mv.xy += (aOff.xy + position.xy * aOff.zw) * k;
        gl_Position = projectionMatrix * mv;
        vUv = mix(aUv.xy, aUv.zw, position.xy + 0.5); vCol = aCol; vA = aPos.w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying vec3 vCol; varying float vA;
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * vA;
        gl_FragColor = vec4(t.rgb * vCol, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
  })
  const mesh = new Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  scene.add(mesh)

  return {
    mesh,
    show(text, x, y, z, color = '#ffffff', size = 1, life = 0.9) {
      const n = pool[at]
      at = (at + 1) % LIMIT
      n.on = true
      n.text = text
      n.x = x + (Math.random() - 0.5) * 0.7
      n.y = y
      n.z = z + (Math.random() - 0.5) * 0.7
      n.vx = (Math.random() - 0.5) * 1.6
      n.age = 0
      n.life = life
      n.size = size
      n.col = rgb(color)
    },
    update(dt) {
      let k = 0
      const { aPos, aUv, aOff, aCol } = geo.attributes
      for (const n of pool) {
        if (!n.on) continue
        n.age += dt
        const t = n.age / n.life
        if (t >= 1) {
          n.on = false
          continue
        }
        const rise = 2.4 * (1 - (1 - t) * (1 - t))
        const pop = t < 0.12 ? 0.4 + (t / 0.12) * 0.9 : t < 0.22 ? 1.3 - ((t - 0.12) / 0.1) * 0.3 : 1
        const size = n.size * pop
        let w = 0
        for (let i = 0; i < n.text.length; i++) w += (box[n.text[i]] ?? box[' '])[5]
        let x = (-w / 2) * size
        for (let i = 0; i < n.text.length && k < LIMIT * 9; i++) {
          const b = box[n.text[i]] ?? box[' ']
          aPos.setXYZW(k, n.x + n.vx * t, n.y + rise, n.z, t < 0.7 ? 1 : (1 - t) / 0.3)
          aUv.setXYZW(k, b[0], b[1], b[2], b[3])
          aOff.setXYZW(k, x + (b[5] / 2) * size, 0, b[4] * size, size)
          aCol.setXYZ(k, n.col[0], n.col[1], n.col[2])
          x += b[5] * size
          k++
        }
      }
      geo.instanceCount = k
      mesh.visible = k > 0
      if (k) aPos.needsUpdate = aUv.needsUpdate = aOff.needsUpdate = aCol.needsUpdate = true
    },
  }
}

// --- World labels ("ZONE 1 MEADOW", "NAME'S CAMP") ---------------------------------------------
// One texture with a cell per label; a changed text repaints its cell only.
const CW = 336
const CH = 128
export function createLabels(scene, capacity = 48) {
  const cols = 6
  const rows = Math.ceil(capacity / cols)
  const c = makeCanvas(cols * CW, rows * CH)
  const g = c.getContext('2d', SOFT)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  const geo = quads(capacity, { aPos: 4, aUv: 4, aFade: 2 })
  const mat = new ShaderMaterial({
    ...blending,
    uniforms: { map: { value: tex } },
    vertexShader: /* glsl */ `
      attribute vec4 aPos; attribute vec4 aUv; attribute vec2 aFade; varying vec2 vUv; varying float vA;
      void main() {
        vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
        float d = -mv.z;
        vA = (1.0 - smoothstep(aFade.y * 0.75, aFade.y, d)) * smoothstep(1.5, 4.0, d);
        float k = aPos.w * (0.8 + d * 0.014);
        mv.xy += position.xy * vec2(${(CW / CH).toFixed(3)}, 1.0) * k;
        mv.z += 1.0;
        gl_Position = projectionMatrix * mv;
        vUv = mix(aUv.xy, aUv.zw, position.xy + 0.5);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying float vA;
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(t.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
  })
  const mesh = new Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  mesh.userData.ownMaterial = true
  mesh.material.map = tex // freed by disposeGroup
  scene.add(mesh)
  const list = []

  function outlined(text, x, y, size, color, width, max = CW - 16) {
    g.font = `700 ${size}px Fredoka, "Arial Black", sans-serif`
    const w = g.measureText(text).width
    if (w > max) g.font = `700 ${Math.floor((size * max) / w)}px Fredoka, "Arial Black", sans-serif`
    g.lineWidth = width
    g.lineJoin = 'round'
    g.strokeStyle = '#1c1430'
    g.strokeText(text, x, y)
    g.fillStyle = color
    g.fillText(text, x, y)
  }
  function draw(i) {
    const l = list[i]
    const x = (i % cols) * CW
    const y = Math.floor(i / cols) * CH
    g.save()
    g.clearRect(x, y, CW, CH)
    g.beginPath()
    g.rect(x + 1, y + 1, CW - 2, CH - 2)
    g.clip()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const cx = x + CW / 2
    if (l.lock) {
      g.font = '700 21px Fredoka, sans-serif'
      const w = Math.min(CW - 8, g.measureText(l.lock).width + 26)
      g.fillStyle = l.lockColor ?? '#a92a2f'
      g.beginPath()
      g.roundRect(cx - w / 2, y + 3, w, 32, 16)
      g.fill()
      g.fillStyle = '#ffffff'
      g.fillText(l.lock, cx, y + 20, CW - 30)
    }
    if (l.sub) outlined(l.sub, cx, y + 50, 25, l.subColor ?? '#ffe27a', 7)
    if (l.text) outlined(l.text, cx, y + 92, l.sub || l.lock ? 48 : 52, l.color ?? '#ffffff', 11)
    g.restore()
    tex.needsUpdate = true
  }
  fontReady.then(() => list.forEach((_, i) => draw(i)))

  return {
    mesh,
    // { text, sub, lock, color, subColor, x, y, z, size (m tall), far (m) }
    add(l) {
      if (list.length >= capacity) return -1
      const i = list.push(l) - 1
      const u = (i % cols) / cols
      const v = 1 - (Math.floor(i / cols) + 1) / rows
      geo.attributes.aPos.setXYZW(i, l.x, l.y, l.z, l.size ?? 2)
      geo.attributes.aUv.setXYZW(i, u, v, u + 1 / cols, v + 1 / rows)
      geo.attributes.aFade.setXY(i, 0, l.far ?? 90)
      for (const k of ['aPos', 'aUv', 'aFade']) geo.attributes[k].needsUpdate = true
      geo.instanceCount = list.length
      draw(i)
      return i
    },
    set(i, change) {
      const l = list[i]
      if (!l || Object.keys(change).every((k) => l[k] === change[k])) return
      Object.assign(l, change)
      draw(i)
    },
  }
}
