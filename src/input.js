// Keyboard and mouse. WASD / arrows move, the wheel zooms, a click or F punches (held = keeps
// punching). A click on the world captures the mouse, which then turns the camera; Esc frees it.
// Where capture is refused, dragging turns the camera. Anything clickable that appears frees the
// cursor (holdCursor). Touch controls (touch.js) feed the same inputState.
export const inputState = {
  move: { x: 0, z: 0 }, // x = strafe (+ right), z = forward (+ forward)
  look: { dx: 0, dy: 0 }, // raw pixels since the camera last read them
  zoom: 0, // wheel notches since the camera last read them (+ = away)
  jump: false, // edge: cleared by player.js
  action: false, // PUNCH (or the drum) is held
  tapped: 0, // presses since the game last read them
  lastTap: 0, // performance.now() of the latest press
}

const NOTCH_PER_DELTA = [1 / 100, 1 / 3, 1] // per WheelEvent.deltaMode
const held = new Set()
const keyActions = new Map() // code -> fn
const touch = { x: 0, z: 0 }
let dragging = false
let canvas = null
const holders = new Set() // what needs the cursor right now
let regain = false // the capture was taken for one of them, so give it back afterwards
let unlockedAt = -Infinity

const isLocked = () => !!canvas && document.pointerLockElement === canvas
// The browser may refuse (embed without pointer lock, just after Esc); dragging still works then.
function lock() {
  if (!canvas?.requestPointerLock || isLocked()) return
  try {
    canvas.requestPointerLock()?.catch?.(() => {})
  } catch {
    // Same: drag to look.
  }
}
function unlockForUi() {
  if (!isLocked()) return
  regain = true
  document.exitPointerLock()
}
export function holdCursor(who, on) {
  if (on) {
    holders.add(who)
    unlockForUi()
  } else if (holders.delete(who)) {
    // Deferred: one window replacing another closes and reopens in the same tick.
    setTimeout(() => {
      if (holders.size || !regain) return
      regain = false
      lock()
    })
  }
}

// Registers a one-shot key (fires on keydown, never on auto-repeat). Never P: that is Bloxity's.
export function onKey(code, fn) {
  keyActions.set(code, fn)
}

export function press() {
  inputState.action = true
  inputState.tapped++
  inputState.lastTap = performance.now()
}
export function unpress() {
  inputState.action = false
}

function recomputeMove() {
  let x = 0
  let z = 0
  if (held.has('KeyW') || held.has('ArrowUp')) z += 1
  if (held.has('KeyS') || held.has('ArrowDown')) z -= 1
  if (held.has('KeyD') || held.has('ArrowRight')) x += 1
  if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1
  inputState.move.x = Math.max(-1, Math.min(1, x + touch.x))
  inputState.move.z = Math.max(-1, Math.min(1, z + touch.z))
}

// Joystick vector, each axis -1..1 (analog: a half tilt walks at half speed).
export function setTouchMove(x, z) {
  touch.x = x
  touch.z = z
  recomputeMove()
}

function releaseAll() {
  held.clear()
  dragging = false
  regain = false
  inputState.jump = false
  unpress()
  recomputeMove()
}

export function install(showMenu, canvasEl) {
  canvas = canvasEl
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat || e.ctrlKey || e.metaKey) return
    if (e.code === 'Escape') {
      regain = false
      // While the mouse is captured, Esc only frees it (the browser does that itself). The Bloxity
      // menu opens on an Esc pressed with the cursor already free.
      if (!isLocked() && performance.now() - unlockedAt > 200) showMenu()
      return
    }
    held.add(e.code)
    if (e.code === 'Space') inputState.jump = true
    if (e.code === 'KeyF') press()
    keyActions.get(e.code)?.()
    recomputeMove()
  })
  window.addEventListener('keyup', (e) => {
    held.delete(e.code)
    if (e.code === 'KeyF') unpress()
    recomputeMove()
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return
    dragging = true
    if (!isLocked()) {
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        // The drag still works while the cursor stays on the page.
      }
      if (e.button === 0) lock()
    }
    if (e.button === 0) press()
  })
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') return
    if (e.button === 0) unpress()
    if (!e.buttons) dragging = false
  })
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !(dragging || isLocked())) return
    inputState.look.dx += e.movementX || 0
    inputState.look.dy += e.movementY || 0
  })
  document.addEventListener('pointerlockchange', () => {
    if (isLocked()) {
      if (holders.has('window')) unlockForUi() // a window opened while the capture was landing
      return
    }
    unlockedAt = performance.now()
    dragging = false
    unpress()
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      inputState.zoom += e.deltaY * (NOTCH_PER_DELTA[e.deltaMode] ?? NOTCH_PER_DELTA[0])
    },
    { passive: false },
  )
  window.addEventListener('contextmenu', (e) => e.preventDefault())
  window.addEventListener('blur', releaseAll)
  document.addEventListener('visibilitychange', () => document.hidden && releaseAll())
}
