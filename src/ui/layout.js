// Where the HUD may go. Bloxity reports the rectangles its own controls use; the HUD is placed
// around them and around the thumb controls at every screen size. Results go to CSS variables.
import { onReservedAreas } from '../bloxity.js'
import { onTouchUi, touchVisible } from '../touch.js'

let areas = []
export const layout = { compact: false, portrait: false, w: 0, h: 0 }

function place() {
  const w = window.innerWidth
  const h = window.innerHeight
  const root = document.documentElement
  const compact = touchVisible() || w < 900 || h < 560
  const portrait = h > w
  Object.assign(layout, { compact, portrait, w, h })
  document.body.classList.toggle('compact', compact)
  document.body.classList.toggle('portrait', portrait)
  document.body.classList.toggle('low', compact && !portrait && h < 400)
  document.body.classList.toggle('short', !compact && h < 860)

  const css = getComputedStyle(root)
  const safe = (k) => parseFloat(css.getPropertyValue(k)) || 0
  const st = safe('--safe-t')
  const sr = safe('--safe-r')
  const sl = safe('--safe-l')
  const gap = 8
  const colW = compact ? 58 : 118 // the right column of banners
  const right = w - sr - gap
  // The right column starts at the top unless Bloxity's toolbar reaches it.
  let colTop = st + gap
  for (const a of areas) if (a.left + a.width > right - colW && a.top < 200) colTop = Math.max(colTop, a.top + a.height + 6)

  // The banner sits beside Bloxity's controls when there is room, else below them.
  const reach = areas.filter((a) => a.top < st + (compact ? 96 : 170)).reduce((m, a) => Math.max(m, a.left + a.width), 0)
  const below = areas.reduce((m, a) => Math.max(m, a.top + a.height), 0)
  const barRight = right - (compact ? colW + gap : 190) // desktop: the health bar
  let x0 = Math.max(sl + gap, reach + gap)
  let y0 = st + gap
  if (barRight - x0 < 224) {
    x0 = sl + gap
    y0 = Math.max(y0, below + 6)
  }
  // Centred on the screen when that fits inside the free strip.
  const maxW = compact ? 400 : 470
  const width = Math.min(maxW, barRight - x0)
  const centred = w / 2 - width / 2
  const left = centred >= x0 && centred + width <= barRight ? centred : x0 + Math.max(0, (barRight - x0 - width) / 2)
  const set = (k, v) => root.style.setProperty(k, `${Math.round(v)}px`)
  set('--bar-x', left)
  set('--bar-y', y0)
  set('--bar-w', width)
  set('--col-y', colTop)
  set('--left-y', Math.max(below + 18, h < 860 ? h - 404 : h * 0.33)) // desktop: index and shop, under the chat
  set('--ui-top', compact ? below : 0)
}

export function installLayout() {
  onReservedAreas((next) => {
    areas = next
    place()
  })
  window.addEventListener('resize', place)
  onTouchUi(place)
  place()
}
export const reservedAreas = () => areas
