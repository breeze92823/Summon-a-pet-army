// Touch controls, shown on coarse-pointer devices (and whenever a finger touches the screen; a
// mouse click hides them again, so hybrid devices get whichever they are using):
//   left zone   - floating joystick (appears under the thumb) -> move, analog
//   right zone  - drag -> look, short tap -> punch / drum, two-finger pinch -> zoom
//   buttons     - a large PUNCH (hold to keep punching) and a smaller JUMP
import './touch.css'
import { COARSE_POINTER, TOUCH } from './config.js'
import { inputState, press, setTouchMove, unpress } from './input.js'
import { ICONS } from './ui/icons.js'

function el(tag, className, html = '') {
  const e = document.createElement(tag)
  e.className = className
  e.innerHTML = html
  return e
}
const isFinger = (e) => e.pointerType === 'touch' || e.pointerType === 'pen'

// Keeps a finger's moves on its zone even when it slides off. Throws if the pointer is already
// gone; the zone still works without capture.
function capture(zone, id) {
  try {
    zone.setPointerCapture(id)
  } catch {
    // Ignore.
  }
}

let visible = false
const listeners = new Set()
export const touchVisible = () => visible
export const onTouchUi = (fn) => listeners.add(fn)
function setVisible(on) {
  if (on === visible) return
  visible = on
  document.body.classList.toggle('touch-ui', on)
  if (!on) setTouchMove(0, 0)
  for (const fn of listeners) fn(on)
}

function installJoystick(zone) {
  const base = el('div', 'joy-base')
  const knob = el('div', 'joy-knob')
  base.appendChild(knob)
  zone.appendChild(base)
  let id = null
  let cx = 0
  let cy = 0
  let radius = 1
  const release = (e) => {
    if (e && e.pointerId !== id) return
    id = null
    base.classList.remove('active')
    base.style.left = base.style.top = '' // back to its resting spot
    knob.style.transform = ''
    setTouchMove(0, 0)
  }
  zone.addEventListener('pointerdown', (e) => {
    if (id !== null || !isFinger(e)) return
    e.preventDefault()
    id = e.pointerId
    capture(zone, id)
    const zr = zone.getBoundingClientRect()
    radius = base.offsetWidth / 2
    cx = e.clientX
    cy = e.clientY
    base.style.left = `${cx - zr.left}px`
    base.style.top = `${cy - zr.top}px`
    base.classList.add('active')
  })
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > radius) {
      dx *= radius / len
      dy *= radius / len
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`
    const mag = Math.min(len / radius, 1)
    const live = mag < TOUCH.deadZone ? 0 : (mag - TOUCH.deadZone) / (1 - TOUCH.deadZone)
    const k = len > 0 ? live / Math.min(len, radius) : 0
    setTouchMove(dx * k, -dy * k)
  })
  zone.addEventListener('pointerup', release)
  zone.addEventListener('pointercancel', release)
  window.addEventListener('blur', () => release())
}

function installLook(zone) {
  const fingers = new Map() // pointerId -> { x, y, travel, at }
  let pinch = 0 // finger spread last move, 0 = not pinching
  const spread = () => {
    const [a, b] = fingers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const lift = (e) => {
    const f = fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    pinch = fingers.size >= 2 ? spread() : 0
    if (f && e.type === 'pointerup' && f.travel < TOUCH.tapTravel && performance.now() - f.at < TOUCH.tapTime) {
      press()
      unpress()
    }
  }
  zone.addEventListener('pointerdown', (e) => {
    if (!isFinger(e)) return
    e.preventDefault()
    capture(zone, e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0, at: performance.now() })
    if (fingers.size >= 2) pinch = spread()
  })
  zone.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x
    const dy = e.clientY - f.y
    f.x = e.clientX
    f.y = e.clientY
    f.travel += Math.abs(dx) + Math.abs(dy)
    if (fingers.size === 1) {
      inputState.look.dx += dx * TOUCH.lookScale
      inputState.look.dy += dy * TOUCH.lookScale
    } else {
      const now = spread()
      inputState.zoom -= (now - pinch) / TOUCH.pinchPixelsPerNotch
      pinch = now
    }
  })
  zone.addEventListener('pointerup', lift)
  zone.addEventListener('pointercancel', lift)
}

export function installTouch() {
  const root = el('div', 'touch-root')
  const left = el('div', 'touch-zone touch-left')
  const right = el('div', 'touch-zone touch-right')
  installJoystick(left)
  installLook(right)

  const cluster = el('div', 'touch-cluster')
  const punch = el('button', 'touch-btn punch', ICONS.fist)
  punch.setAttribute('aria-label', 'Punch')
  const jump = el('button', 'touch-btn jump', ICONS.jump)
  jump.setAttribute('aria-label', 'Jump')
  punch.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    capture(punch, e.pointerId)
    punch.classList.add('on')
    press()
  })
  const off = () => {
    punch.classList.remove('on')
    unpress()
  }
  punch.addEventListener('pointerup', off)
  punch.addEventListener('pointercancel', off)
  jump.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    inputState.jump = true
  })
  cluster.append(jump, punch)
  root.append(left, right, cluster)
  document.body.appendChild(root)

  setVisible(COARSE_POINTER)
  // Whatever the player last used decides which controls are on screen.
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (isFinger(e)) setVisible(true)
      else if (e.pointerType === 'mouse' && !COARSE_POINTER) setVisible(false)
    },
    { capture: true },
  )
  let cool = 1
  return {
    setAction: (icon) => (punch.innerHTML = ICONS[icon]),
    // 0..1: how far the button is from working again, drawn as a filling circle.
    setReady(k) {
      k = Math.round(k * 40) / 40
      if (k === cool) return
      cool = k
      punch.classList.toggle('wait', k < 1)
      punch.style.setProperty('--ready', k)
    },
  }
}
