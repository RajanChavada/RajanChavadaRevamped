import { MathUtils } from "three"

export const home = { yaw: .763, pitch: .53, factor: 1, x: 0, y: 0 }
const { clamp } = MathUtils

type Point = { clientX: number; clientY: number }

type Options = {
  canvas: HTMLCanvasElement
  frame: HTMLElement
  signal: AbortSignal
  enabled: () => boolean
  change: (smooth: boolean) => void
  tap: (e: PointerEvent) => void
  hover: (e?: PointerEvent) => void
}

export function roomControls({ canvas, frame, signal, enabled, change, tap, hover }: Options) {
  const surface = canvas.parentElement!
  const orbit = { ...home }
  const fingers = new Map<number, PointerEvent>()
  let moved = false
  let previous: Point
  let distance = 0

  // Offsets are fractions of the room width so a resize keeps the same subject in view.
  function position(x: number, y: number, smooth: boolean) {
    const extra = orbit.factor - 1
    orbit.x = clamp(x, -.46 * extra, .46 * extra)
    orbit.y = clamp(y, -.4 * extra, .4 * extra)
    change(smooth)
  }

  function zoom(by: number, point?: Point, smooth = true) {
    if (!enabled()) return
    const box = frame.getBoundingClientRect()
    const x = point ? (point.clientX - box.left) / box.width - .5 : 0
    const y = point ? (point.clientY - box.top - box.height / 2) / box.width : 0
    const factor = orbit.factor * by < 1.005 ? 1 : Math.min(orbit.factor * by, 3.5)
    const ratio = factor / orbit.factor
    orbit.factor = factor
    // Keep the object under the cursor or between the fingertips stationary.
    position(x + (orbit.x - x) * ratio, y + (orbit.y - y) * ratio, smooth)
  }

  function reset() {
    Object.assign(orbit, home)
    change(true)
  }

  surface.addEventListener("wheel", event => {
    if (!enabled()) return
    event.preventDefault()
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 240 : 1)
    zoom(Math.exp(-pixels * (event.ctrlKey ? .012 : .002)), event, !event.ctrlKey)
  }, { passive: false, signal })

  // Safari on macOS sends trackpad pinches as gestures instead of wheel events.
  let gestureScale = 1
  for (const type of ["gesturestart", "gesturechange"]) {
    surface.addEventListener(type, event => {
      if (!enabled()) return
      event.preventDefault()
      if (fingers.size > 1) return
      const gesture = event as MouseEvent & { scale: number }
      if (type === "gesturechange") zoom(gesture.scale / gestureScale, gesture, false)
      gestureScale = gesture.scale
    }, { passive: false, signal })
  }

  window.addEventListener("keydown", event => {
    if (!enabled() || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === "+" || event.key === "=") zoom(1.35)
    else if (event.key === "-") zoom(1 / 1.35)
    else if (event.key === "0" || (event.key === "Escape" && orbit.factor > 1)) reset()
    else return
    event.preventDefault()
  }, { signal })

  const span = (a: Point, b: Point) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  surface.addEventListener("pointerdown", e => {
    if (!enabled() || e.button !== 0 || fingers.size >= 2) return
    const target = e.target as HTMLElement
    if (target !== canvas && !target.matches("[data-pin], [data-agent]")) return
    target.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    moved = fingers.size > 1
    if (moved) {
      const [a, b] = fingers.values()
      distance = span(a, b)
    } else previous = e
  }, { signal })

  surface.addEventListener("pointermove", e => {
    if (!enabled()) return
    if (!fingers.has(e.pointerId)) {
      if (e.target === canvas && e.pointerType !== "touch") hover(e)
      return
    }
    if (!moved && span(previous, e) < 5) return
    if (!moved) hover()
    moved = true
    fingers.set(e.pointerId, e)
    if (fingers.size === 2) {
      const [a, b] = fingers.values()
      const next = span(a, b)
      if (distance && next) zoom(next / distance, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }, false)
      distance = next
    } else {
      const width = frame.getBoundingClientRect().width
      const dx = (e.clientX - previous.clientX) / width, dy = (e.clientY - previous.clientY) / width
      canvas.style.cursor = "grabbing"
      if (orbit.factor > 1 && !e.shiftKey) position(orbit.x + dx, orbit.y + dy, false)
      else {
        orbit.yaw = clamp(orbit.yaw - dx * 2.59, .225, 1.34)
        orbit.pitch = clamp(orbit.pitch + dy * 2.07, .32, .89)
        change(false)
      }
    }
    previous = e
  }, { signal })

  function release(e: PointerEvent) {
    if (!fingers.delete(e.pointerId)) return
    if (fingers.size) previous = [...fingers.values()][0]
    else canvas.style.cursor = "grab"
    if (!moved && e.type === "pointerup" && e.target === canvas && enabled()) tap(e)
  }
  surface.addEventListener("pointerup", release, { signal })
  surface.addEventListener("lostpointercapture", release, { signal })
  surface.addEventListener("pointercancel", release, { signal })
  surface.addEventListener("click", e => {
    if (moved && e.detail && (e.target as HTMLElement).matches("[data-pin], [data-agent]")) {
      e.stopPropagation()
      e.preventDefault()
    }
  }, { capture: true, signal })
  canvas.addEventListener("pointerleave", () => hover(), { signal })

  return { orbit, zoom, reset }
}
