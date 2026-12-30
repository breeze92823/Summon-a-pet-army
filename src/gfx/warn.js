// The red warnings under a boss fight: discs, rings, lines and cones, all in one draw call. Every
// shape is a flat square; the shader cuts it out, fills it as the strike comes closer and draws its rim.
import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three'

const MAX = 32
const KIND = { disc: 0, ring: 1, line: 2, cone: 3 }

export function createWarnings(scene) {
  const plane = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
  const geo = new InstancedBufferGeometry()
  geo.index = plane.index
  geo.setAttribute('position', plane.attributes.position)
  const attr = (name, size) => {
    const a = new InstancedBufferAttribute(new Float32Array(MAX * size), size)
    a.setUsage(DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const place = attr('aPlace', 4) // x z yaw kind
  const size = attr('aSize', 4) // half width, half length, inner share or arc, progress
  geo.instanceCount = 0
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { color: { value: new Color('#ff2d1f') }, hot: { value: new Color('#ffd23a') } },
    vertexShader: /* glsl */ `
      attribute vec4 aPlace; attribute vec4 aSize;
      varying vec2 vP; varying vec4 vS; varying float vKind;
      void main() {
        vP = position.xz; vS = aSize; vKind = aPlace.w;
        vec2 q = position.xz * aSize.xy;
        // Lines grow forward from their start.
        if (vKind > 1.5 && vKind < 2.5) q.y += aSize.y;
        float c = cos(aPlace.z), s = sin(aPlace.z);
        vec3 w = vec3(aPlace.x + q.x * c + q.y * s, 0.32, aPlace.y - q.x * s + q.y * c);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color; uniform vec3 hot;
      varying vec2 vP; varying vec4 vS; varying float vKind;
      void main() {
        float edge; float fill;           // metres inside the shape; how far the strike has filled it
        float r = length(vP) * vS.x;
        if (vKind < 0.5) { edge = vS.x - r; fill = r / vS.x; }
        else if (vKind < 1.5) { edge = min(vS.x - r, r - vS.z); fill = (r - vS.z) / (vS.x - vS.z); }
        else if (vKind < 2.5) { edge = min(vS.x * (1.0 - abs(vP.x)), vS.y * (1.0 - abs(vP.y))); fill = vP.y * 0.5 + 0.5; }
        else {
          float a = abs(atan(vP.x, vP.y));
          edge = min(vS.x - r, (vS.z - a) * r); fill = r / vS.x;
        }
        if (edge < 0.0) discard;
        float on = step(fill, vS.w);
        float rim = 1.0 - smoothstep(0.22, 0.34, edge);
        float a = max(mix(0.24, 0.48, on), rim * 0.95);
        gl_FragColor = vec4(mix(color, hot, rim * vS.w * 0.55), a);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  mesh.visible = false
  scene.add(mesh)
  let n = 0
  return {
    begin: () => (n = 0),
    // s: a shape of shared/world.js SHAPES; k = 0..1 toward the strike.
    add(s, k) {
      if (n >= MAX) return
      const line = s.t === 'line'
      place.setXYZW(n, s.x, s.z, s.yaw ?? 0, KIND[s.t])
      size.setXYZW(n, line ? s.w / 2 : s.r, line ? s.len / 2 : s.r, s.t === 'ring' ? s.r0 : s.arc ?? 0, k)
      n++
    },
    end() {
      geo.instanceCount = n
      mesh.visible = n > 0
      if (n) place.needsUpdate = size.needsUpdate = true
    },
  }
}
