// Small DOM helpers for the interface.
export function h(tag, className = '', html = '') {
  const e = document.createElement(tag)
  if (className) e.className = className
  if (html) e.innerHTML = html
  return e
}
// A pressable button with sound. `fn` runs on click, so a drag off the button cancels it.
export function button(className, html, fn, label) {
  const b = h('button', className, html)
  b.type = 'button'
  if (label) b.setAttribute('aria-label', label)
  b.addEventListener('click', (e) => {
    e.stopPropagation()
    if (b.disabled) return
    fn(b, e)
    b.blur()
  })
  return b
}
export const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text
}
// Restarts a CSS animation class.
export function replay(el, cls) {
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
