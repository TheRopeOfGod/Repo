// Some embedded browsers decline pointer lock. Keep turning after the
// last mousemove at a physical screen edge, using elapsed game time.
export function mouseLook(canvas, active, move, rotate) {
  let speed = 0, lastX, lastY, pending = false, declined = false
  const locked = () => document.pointerLockElement === canvas
  function reset() {
    speed = 0
    lastX = lastY = undefined
  }
  function failed() {
    pending = false
    declined = !locked()
  }
  function capture() {
    if (!active() || locked() || pending) return
    if (!canvas.requestPointerLock) return failed()
    pending = true
    try {
      canvas.requestPointerLock()?.catch(failed)
    } catch { failed() }
  }
  document.addEventListener('pointerlockerror', failed)
  document.addEventListener('pointerlockchange', () => {
    reset()
    pending = declined = false
  })
  document.addEventListener('visibilitychange', reset)
  window.addEventListener('blur', reset)
  window.addEventListener('resize', reset)
  window.addEventListener('mouseout', e => { if (!e.relatedTarget && !locked()) reset() })
  window.addEventListener('mousemove', e => {
    if (!active() || document.hidden) return reset()
    const dx = e.movementX ?? (e.clientX - (lastX ?? e.clientX))
    const dy = e.movementY ?? (e.clientY - (lastY ?? e.clientY))
    lastX = e.clientX
    lastY = e.clientY
    const captured = locked()
    move(dx, dy, captured)
    speed = 0
    if (captured) return
    const width = Math.min(48, innerWidth * .045)
    const sign = e.clientX < innerWidth / 2 ? -1 : 1
    const distance = Math.min(e.clientX, innerWidth - 1 - e.clientX)
    if (distance < width && dx * sign >= 0) {
      const t = Math.max(0, 1 - Math.max(0, distance) / width)
      speed = sign * 2.45 * t * t * (3 - 2 * t)
    }
  })
  function tick(dt) {
    if (!active() || document.hidden || locked()) return reset()
    if (speed) rotate(speed * Math.min(dt, .1))
  }
  return {capture, reset, tick, locked, get fallback() { return declined }}
}
