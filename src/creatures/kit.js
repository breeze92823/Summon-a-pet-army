// What every world's creature file uses: voxel parts on joints, mirrored pairs and faces. A model
// is { rig, parts, ... }; each part hangs on a joint (`at`, metres, in its parent's space) and is
// moved by the rig's animations (rigs.js, which lists the part names each rig knows). Creatures
// face +Z and stand on y = 0.
import { Vox, meshVox } from '../gfx/voxel.js'
export { Vox }

export const U = 0.115 // m per voxel for normal creatures
export const BU = 0.32 // and for bosses: the same building blocks at a larger brick size

export const part = (name, v, pivot, at, opt = {}) => ({ name, at, parent: opt.parent ?? 'body', data: meshVox(v, { unit: opt.unit ?? U, pivot, flip: opt.flip, shade: opt.shade }), side: opt.side ?? 0 })
// The same part on both sides: at[0] is mirrored and the right one is a mirror image.
export const pair = (name, v, pivot, at, opt = {}) => [
  part(`${name}L`, v, pivot, at, { ...opt, side: 1 }),
  part(`${name}R`, v, pivot, [-at[0], at[1], at[2]], { ...opt, side: -1, flip: true }),
]
// Big friendly eyes: dark block, coloured lower part, white glint. Mirrored.
export function eyes(v, x, y, w, h, color, dark = '#17171f') {
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < h; j++) {
      const c = j === 0 && i > 0 && i < w - 1 + (w < 3 ? 1 : 0) ? color : dark
      v.face(x + i, y + j, c)
      v.face(v.w - 1 - x - i, y + j, c)
    }
  }
  v.face(x + w - 1, y + h - 1, '#ffffff')
  v.face(v.w - 1 - x, y + h - 1, '#ffffff')
}

// A tapering row of blocks along +Y (default), e.g. a horn, tail or tentacle. r(i) = half width.
export function column(w, h, d, r, color) {
  const v = new Vox(w, h, d)
  for (let y = 0; y < h; y++) {
    const k = r(y)
    v.box(Math.round((w - 1) / 2 - k), y, Math.round((d - 1) / 2 - k), Math.round((w - 1) / 2 + k), y, Math.round((d - 1) / 2 + k), typeof color === 'function' ? color(y) : color[y % color.length])
  }
  return v
}
