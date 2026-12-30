// Sky, sun, sky light and fog of the current zone, blended between day and night (SKIES).
//  - one gradient sky dome with painted clouds, a sun / moon disc and stars, in a single draw
//  - a hemisphere fill + one shadow-casting sun whose shadow box follows the player
import { BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { LIGHT, SKIES } from './config.js'
import { SOFT, fbm, mulberry32, toTexture } from './textures.js'

const SKY_RADIUS = 500

// R = cloud cover, G = stars; tiles in both directions.
function skyTexture() {
  const n = 512
  const big = fbm(n, 4, 6, 77)
  const thin = fbm(n, 9, 5, 131)
  const c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d', SOFT)
  const img = g.createImageData(n, n)
  for (let i = 0; i < n * n; i++) {
    const v = big[i] * 0.72 + thin[i] * 0.28
    const cover = Math.min(1, Math.max(0, (v - 0.5) * 5.2))
    img.data[i * 4] = cover * 255
    img.data[i * 4 + 3] = 255
  }
  const rand = mulberry32(5)
  for (let k = 0; k < 420; k++) {
    const i = Math.floor(rand() * n) * n + Math.floor(rand() * n)
    img.data[i * 4 + 1] = 110 + rand() * 145
  }
  g.putImageData(img, 0, 0)
  return toTexture(c, { anisotropy: 4 })
}

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`
const fragmentShader = /* glsl */ `
  uniform vec3 top; uniform vec3 bottom; uniform vec3 cloud; uniform vec3 sunDir; uniform vec3 sunColor;
  uniform float cloudAmount; uniform float stars; uniform float drift;
  uniform sampler2D map;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = mix(bottom, top, smoothstep(-0.02, 0.5, d.y));
    float s = max(dot(d, sunDir), 0.0);
    col += sunColor * (smoothstep(0.9994, 0.9998, s) * 0.9 + pow(s, 60.0) * 0.18);
    if (d.y > 0.0) {
      vec2 uv = d.xz / (d.y + 0.22);
      vec2 tex = texture2D(map, uv * 0.33 + vec2(drift, drift * 0.4)).rg;
      float fade = smoothstep(0.02, 0.2, d.y);
      col += tex.g * texture2D(map, uv * 0.9).g * stars * fade * 1.6;
      col = mix(col, cloud, tex.r * cloudAmount * fade * 0.92);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`

function direction(elevation, azimuth, out) {
  const el = (elevation * Math.PI) / 180
  const az = (azimuth * Math.PI) / 180
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
}

export function createLighting(scene, renderer, preset) {
  let D = SKIES.meadow.day
  let N = SKIES.meadow.night
  const mat = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader, fragmentShader,
    uniforms: {
      top: { value: new Color() }, bottom: { value: new Color() }, cloud: { value: new Color() },
      sunDir: { value: new Vector3(0, 1, 0) }, sunColor: { value: new Color() },
      cloudAmount: { value: 1 }, stars: { value: 0 }, drift: { value: 0 }, map: { value: skyTexture() },
    },
  })
  const sky = new Mesh(new SphereGeometry(SKY_RADIUS, 32, 20), mat)
  sky.renderOrder = -2
  sky.frustumCulled = false
  scene.fog = new Fog('#ffffff', 50, 400)
  const hemi = new HemisphereLight()
  const sun = new DirectionalLight()
  const r = LIGHT.shadowRange
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 170 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  scene.add(sky, hemi, sun, sun.target)

  let night = 0
  let target = 0
  let applied = -1
  const a = new Vector3()
  const b = new Vector3()
  const dir = new Vector3()
  const c = new Color()
  const mix = (key, out) => out.set(D[key]).lerp(c.set(N[key]), night)
  const lerp = (k) => D[k] + (N[k] - D[k]) * night

  function apply() {
    applied = night
    const u = mat.uniforms
    mix('zenith', u.top.value)
    mix('horizon', u.bottom.value)
    mix('cloud', u.cloud.value)
    mix('sunColor', u.sunColor.value)
    u.cloudAmount.value = lerp('cloudAmount')
    u.stars.value = lerp('stars')
    mix('horizon', scene.fog.color)
    scene.fog.near = lerp('fogNear')
    scene.fog.far = lerp('fogFar')
    mix('sunColor', sun.color)
    mix('hemiSky', hemi.color)
    mix('hemiGround', hemi.groundColor)
    sun.intensity = lerp('sunIntensity')
    hemi.intensity = lerp('hemiIntensity')
    renderer.toneMappingExposure = lerp('exposure')
    direction(D.sunElevation, D.sunAzimuth, a)
    direction(N.sunElevation, N.sunAzimuth, b)
    dir.lerpVectors(a, b, night).normalize()
    u.sunDir.value.copy(dir)
  }

  function setShadows(next) {
    sun.castShadow = next.shadows
    if (sun.shadow.mapSize.x !== next.shadowMap) {
      sun.shadow.mapSize.set(next.shadowMap, next.shadowMap)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
  }
  setShadows(preset)
  apply()

  return {
    setShadows,
    get night() {
      return night
    },
    setZone(id) {
      const s = SKIES[id] ?? SKIES.meadow
      D = s.day
      N = s.night
      apply()
    },
    setNight(on, now = false) {
      target = on ? 1 : 0
      if (now) night = target
    },
    // Every frame with the player's position, so the shadow box and the sky follow them.
    update(dt, focus) {
      if (night !== target) {
        const step = dt / SKIES.transition
        night = target > night ? Math.min(target, night + step) : Math.max(target, night - step)
      }
      if (applied !== night) apply()
      mat.uniforms.drift.value += dt * 0.0009
      sky.position.set(focus.x, 0, focus.z)
      // Snapped to whole shadow texels' worth of metres, so shadows do not shimmer while walking.
      const fx = Math.round(focus.x * 2) / 2
      const fz = Math.round(focus.z * 2) / 2
      sun.position.set(fx + dir.x * 80, dir.y * 80, fz + dir.z * 80)
      sun.target.position.set(fx, 0, fz)
      sun.target.updateMatrixWorld()
    },
  }
}
