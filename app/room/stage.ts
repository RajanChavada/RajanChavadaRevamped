import {
  DoubleSide, MathUtils, Mesh, OrthographicCamera, PlaneGeometry, Raycaster,
  Scene, ShaderMaterial, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { home, roomControls } from "./controls"
import { eggMaterial } from "./egg"
import { furniture } from "./furniture"
import { destinations, places, type Place } from "./places"

type Hit = Place | "window" | "agent"
export type Reaction = "hungry" | "happy" | "upset"
type Options = {
  canvas: HTMLCanvasElement
  frame: HTMLElement
  select: (place: Place | "window") => void
  onGreet: (reaction: Reaction) => void
  welcome: HTMLElement | null
  onZoom: (percent: number, canReset: boolean) => void
  signal: AbortSignal
}

const hits: Record<string, Hit> = {
  Laptop: "projects", Lid: "projects", Desk: "projects", Chair: "projects",
  Monitor: "typing",
  Book: "writing", Badge: "work", Fridge: "about", Postcard: "about",
  Kitchen: "kitchen", Pan: "kitchen", Egg: "kitchen", Mug: "kitchen",
  Sky: "window", Lamp: "window", Head: "agent", Buddy: "agent", Eyes: "agent", Wave: "agent", Plate: "agent",
}
const { clamp, lerp } = MathUtils

function texture(url: string) {
  return new TextureLoader().loadAsync(url).then(map => {
    map.flipY = false
    map.anisotropy = 4
    return map
  })
}

const vertexShader = `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export async function createStage({ canvas, frame, welcome, select, onGreet, onZoom, signal }: Options) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true })
  if (!context) throw new Error("WebGL unavailable")
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const [model, day, empty] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/images/room/studio.glb"),
    texture("/images/room/day.webp"),
    welcome && !motion.matches ? texture("/images/room/empty.webp").catch(() => undefined) : undefined,
  ])
  if (signal.aborted) {
    day.dispose()
    empty?.dispose()
    return
  }

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 60)
  let preview = !!welcome?.closest("[data-welcome=true]")
  const atlas = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { day: { value: day }, night: { value: day }, blend: { value: 0 } },
    vertexShader,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D day, night;
      uniform float blend;
      void main() {
        gl_FragColor = mix(texture2D(day, coord), texture2D(night, coord), blend);
      }
    `,
  })
  // The fully furnished texture has deep shadows behind the cabinets.
  const base = preview && empty ? new ShaderMaterial({
    side: DoubleSide, vertexShader, fragmentShader: atlas.fragmentShader,
    uniforms: { day: { value: empty }, night: { value: day }, blend: { value: 0 } },
  }) : undefined
  const walls: Mesh[] = []
  model.scene.traverse(node => {
    if (!(node instanceof Mesh)) return
    if (base && (node.parent?.name === "Floor" || node.parent?.name === "Shell")) {
      node.material = base
      walls.push(node)
    } else node.material = atlas
  })
  scene.add(model.scene)

  const shadow = new Mesh(new PlaneGeometry(13, 11), new ShaderMaterial({
    transparent: true, depthWrite: false, vertexShader,
    uniforms: { ground: { value: preview ? 0 : 1 } },
    fragmentShader: `
      varying vec2 coord;
      uniform float ground;
      void main() {
        vec2 d = abs((coord - .5) * vec2(13.,11.)) - vec2(3.24,2.64);
        float r = length(max(d,0.));
        float room = .21 * exp(-r*r*5.) + .10 * exp(-r*r*1.35);
        float sofa = .27 * exp(-pow(length(coord - .5)*3.55, 3.));
        gl_FragColor = vec4(.33,.19,.06,mix(sofa,room,ground));
      }
    `,
  }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(.075, -.4, .01)
  scene.add(shadow)

  const { pan, egg, plate, head, eyes, assemble, gesture, setUpset, lift, dispose } = furniture(model.scene, shadow)
  const { heat, material: eggSurface } = eggMaterial(egg, atlas)
  const inPan = egg.position.clone()
  const onPlate = new Vector3(1.43, 1.017, .63)
  function buildRoom(t: number) {
    assemble(t)
    shadow.material.uniforms.ground.value = MathUtils.smoothstep(t, .03, .38)
    if (base) {
      base.uniforms.blend.value = MathUtils.smoothstep(t, .63, .91)
      if (t === 1) {
        for (const mesh of walls) mesh.material = atlas
        base.dispose()
        empty?.dispose()
      }
    }
  }
  if (preview) buildRoom(0)

  let width = 0, height = 0, scale = 1, center = 0
  let place: Place | null = null
  let raf = 0
  let flip: { start: number; from: number; to: number; landed: () => void } | undefined
  let nod = preview ? performance.now() : 0
  let blink = 0
  let hovered: Hit | undefined
  let liftTime = 0
  let lightTarget = 0
  let lightStart = 0, lightFrom = 0
  let nightMap: ReturnType<typeof texture> | undefined
  const start = new Vector3(0, 1.57, 0)
  const points = destinations.map(id => ({
    id, at: new Vector3(...places[id].point),
    button: frame.querySelector<HTMLElement>(`[data-pin="${id}"]`)!,
    label: frame.querySelector<HTMLElement>(`[data-link="${id}"]`)!,
  }))
  const projected = new Vector3()
  const { orbit, zoom, reset } = roomControls({
    canvas, frame, signal,
    enabled: () => !preview && !place && !flight && canvas.parentElement?.dataset.visiting !== "true",
    change(smooth) {
      const shifted = orbit.x !== home.x || orbit.y !== home.y
      const rotated = orbit.yaw !== home.yaw || orbit.pitch !== home.pitch
      onZoom(Math.round(orbit.factor * 100), shifted || rotated || orbit.factor !== home.factor)
      highlight()
      if (smooth && !motion.matches) glide = { from: current, start: performance.now() }
      else {
        glide = undefined
        current = view(null)
      }
      schedule()
    },
    tap(e) {
      const item = pick(e)
      if (item === "agent") greet()
      else if (item) select(item)
    },
    hover(e) {
      const item = e && pick(e)
      canvas.style.cursor = item ? "pointer" : "grab"
      highlight(item)
    },
  })

  function view(id: Place | null) {
    if (preview && welcome) {
      const box = welcome.getBoundingClientRect()
      const bounds = canvas.getBoundingClientRect()
      return {
        at: new Vector3(1.239, .724, .99), yaw: .586, pitch: .412, zoom: box.width / 4.82,
        x: box.left - bounds.left + box.width / 2, y: box.top - bounds.top + box.height / 2,
      }
    }
    const x = width / 2
    if (!id) {
      const { yaw, pitch, factor } = orbit
      const fit = Math.min(1, .78 / (.386 * Math.cos(pitch) + .9 * Math.sin(pitch)))
      return { at: start, yaw, pitch, zoom: scale * fit * factor, x: x + orbit.x * 10.37 * scale, y: center + orbit.y * 10.37 * scale }
    }
    const at = new Vector3(...places[id].point)
    const y = height / 2
    switch (id) {
      case "about":
        return { at, x, yaw: .15, pitch: .14, zoom: Math.min(width / 1.05, height / .9), y }
      case "projects":
        return { at, x, yaw: 1.102, pitch: .193, zoom: Math.min(width * .86, height * 1.2, 1040) / 1.142, y }
      case "typing":
        return { at, x, yaw: 1.255, pitch: .145, zoom: Math.min(width * .86, height * 1.28, 1040) / 1.179, y }
      case "work":
        return { at, x, yaw: .556, pitch: 1.414, zoom: Math.min(width / 1.42, height / 1.26), y }
      case "writing":
        return { at, x, yaw: .371, pitch: 1.432, zoom: Math.min(width / 1.56, height / 1.07), y }
      case "kitchen": {
        const noteAbove = width < 520 || (width <= 860 && height >= 550)
        return {
          at, yaw: .287, pitch: .704, zoom: Math.min(width / 1.72, height / 2.07),
          x: !noteAbove && width <= 860 ? x - 114 : x,
          y: height * (noteAbove ? .63 : .54),
        }
      }
    }
  }

  let current = view(null)
  type Transition = { from: typeof current; start: number }
  let glide: Transition | undefined
  let flight: Transition & { kind: "enter" | "visit" | "serve"; finish?: () => void } | undefined

  function draw() {
    const { yaw, pitch, at, zoom, x, y } = current
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(14).add(at)
    camera.lookAt(at)
    camera.left = -x / zoom
    camera.right = (width - x) / zoom
    camera.top = y / zoom
    camera.bottom = (y - height) / zoom
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (place || preview || flight) return
    projected.copy(head.position).project(camera)
    frame.style.setProperty("--agent-x", `calc(50% + ${projected.x * width * .5}px)`)
    frame.style.setProperty("--agent-y", `calc(50% + ${(1 - projected.y) * height * .5 - center}px)`)
    for (const { button, at: point } of points) {
      projected.copy(point).project(camera)
      button.style.left = `calc(50% + ${projected.x * width * .5}px)`
      button.style.top = `calc(50% + ${(1 - projected.y) * height * .5 - center}px)`
    }
  }

  function resize() {
    const box = frame.getBoundingClientRect()
    const bounds = canvas.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (!width || !height) return
    renderer.setSize(width, height, false)
    scale = box.width / 10.37
    center = box.top - bounds.top + box.height / 2
    if (!flight) current = view(place)
    draw()
  }

  function schedule() {
    if (!raf && !signal.aborted) raf = requestAnimationFrame(animate)
  }

  function animate(time: number) {
    raf = 0
    const transition = flight ?? glide
    if (transition) {
      const duration = flight ? (flight.kind === "enter" ? 1390 : flight.kind === "serve" ? 1280 : 820) : 270
      const t = motion.matches ? 1 : clamp((time - transition.start) / duration, 0, 1)
      const f = flight ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3
      const { from } = transition
      const to = view(place)
      current = {
        at: new Vector3().lerpVectors(from.at, to.at, f),
        yaw: lerp(from.yaw, to.yaw, f), pitch: lerp(from.pitch, to.pitch, f),
        zoom: from.zoom * (to.zoom / from.zoom) ** f, x: lerp(from.x, to.x, f), y: lerp(from.y, to.y, f),
      }
      if (flight?.kind === "enter") buildRoom(t)
      if (flight?.kind === "serve") {
        const arc = clamp((t - .38) / .62, 0, 1)
        egg.position.lerpVectors(inPan, onPlate, arc)
        egg.position.y += 3.8 * arc * (1 - arc)
        egg.scale.setScalar(1 - .35 * arc)
        plate.scale.setScalar(clamp(arc * 2, .01, 1))
      }
      if (t === 1) {
        const finish = flight?.finish
        glide = undefined
        flight = undefined
        frame.removeAttribute("data-moving")
        finish?.()
      }
    }
    if (flip) {
      const t = motion.matches ? 1 : clamp((time - flip.start) / 920, 0, 1)
      const air = clamp((t - .11) / .75, 0, 1)
      const lift = 4 * air * (1 - air)
      const flick = Math.sin(t * 4 * Math.PI) * (1 - t)
      pan.rotation.z = -.17 * flick
      pan.position.y = 1.301 + .086 * Math.abs(flick)
      egg.position.y = inPan.y + .66 * lift + .086 * Math.abs(flick)
      egg.position.z = inPan.z + .10 * lift
      egg.rotation.z = Math.PI * 2 * air
      heat.value = lerp(flip.from, flip.to, MathUtils.smoothstep(t, .55, .86))
      if (t === 1) {
        flip.landed()
        flip = undefined
      }
    }
    if (nod) {
      const t = motion.matches ? 1 : clamp((time - nod) / (preview ? 1810 : 970), 0, 1)
      gesture(t, preview)
      if (t === 1) nod = 0
    }
    if (blink) {
      const t = motion.matches ? 1 : clamp((time - blink) / 190, 0, 1)
      eyes.scale.y = 1 - .96 * Math.sin(Math.PI * t)
      if (t === 1) blink = 0
    }
    if (liftTime) {
      const moving = lift(hovered, motion.matches ? 1 : (time - liftTime) / 1000)
      liftTime = moving ? time : 0
    }
    if (lightStart) {
      const t = motion.matches ? 1 : clamp((time - lightStart) / 680, 0, 1)
      atlas.uniforms.blend.value = lerp(lightFrom, lightTarget, t)
      if (t === 1) lightStart = 0
    }
    draw()
    if (flight || glide || flip || nod || blink || liftTime || lightStart) schedule()
  }

  function go(to: Place | null, finish?: () => void, kind: NonNullable<typeof flight>["kind"] = "visit") {
    if (flight?.kind === "enter") buildRoom(1)
    glide = undefined
    highlight()
    if (plate.visible) {
      if (to === "kitchen") {
        plate.visible = false
        heat.value = 0
        setUpset(false)
      }
      egg.position.copy(plate.visible ? onPlate : inPan)
      egg.scale.setScalar(plate.visible ? .65 : 1)
      plate.scale.setScalar(1)
    }
    if (kind === "serve") plate.visible = true
    place = to
    frame.setAttribute("data-moving", "")
    flight = { from: current, start: performance.now(), kind, finish }
    schedule()
  }
  function greet() {
    nod = performance.now()
    const upset = plate.visible && heat.value === 1
    setUpset(upset)
    onGreet(upset ? "upset" : plate.visible ? "happy" : "hungry")
    schedule()
  }
  const ray = new Raycaster()
  const pointer = new Vector2()
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((e.clientX - rect.left) / width * 2 - 1, 1 - (e.clientY - rect.top) / height * 2)
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObject(model.scene)[0]?.object
    if (!hit) return
    const name = hit.parent?.name || hit.name
    return name === "Egg" && plate.visible ? "agent" : hits[name]
  }

  function highlight(item?: Hit) {
    if (item === hovered || preview || (item && (place || flight))) return
    hovered = item
    if (!motion.matches) {
      liftTime = performance.now()
      schedule()
    }
    for (const { id, button, label } of points) {
      button.toggleAttribute("data-lit", id === item)
      label.toggleAttribute("data-lit", id === item)
    }
  }
  for (const { id, button, label } of points) {
    label.addEventListener("focus", () => { if (label.matches(":focus-visible")) highlight(id) }, { signal })
    label.addEventListener("blur", () => highlight(), { signal })
    for (const target of [button, label]) {
      target.addEventListener("pointerenter", () => highlight(id), { signal })
      target.addEventListener("pointerleave", () => highlight(), { signal })
    }
  }
  const blinkTimer = window.setInterval(() => {
    if (document.hidden || motion.matches || place || flight) return
    blink = performance.now()
    if (preview) nod = blink
    schedule()
  }, 4700)

  const observer = new ResizeObserver(resize)
  observer.observe(frame)
  observer.observe(canvas)
  if (preview && welcome) observer.observe(welcome)
  resize()
  if (preview) schedule()
  signal.addEventListener("abort", () => {
    clearInterval(blinkTimer)
    cancelAnimationFrame(raf)
    highlight()
    frame.removeAttribute("data-moving")
    for (const { button } of points) button.removeAttribute("style")
    observer.disconnect()
    scene.traverse(node => { if (node instanceof Mesh) node.geometry.dispose() })
    shadow.material.dispose()
    eggSurface.dispose()
    dispose()
    base?.dispose()
    empty?.dispose()
    atlas.dispose()
    day.dispose()
    nightMap?.then(map => map.dispose(), () => {})
    renderer.dispose()
  }, { once: true })

  return {
    go,
    greet,
    reset,
    zoom,
    arrive() {
      if (!preview) return
      preview = false
      if (welcome) observer.unobserve(welcome)
      go(null, undefined, "enter")
    },
    flip(to: number, landed: () => void) {
      if (flip) return
      flip = { start: performance.now(), from: heat.value, to, landed }
      schedule()
    },
    serve() { reset(); go(null, greet, "serve") },
    async lights(night: boolean) {
      if (night) {
        nightMap ??= texture("/images/room/night.webp").catch(error => {
          nightMap = undefined
          throw error
        })
        atlas.uniforms.night.value = await nightMap
      }
      lightTarget = night ? 1 : 0
      lightFrom = atlas.uniforms.blend.value
      lightStart = performance.now()
      schedule()
    },
  }
}

export type Stage = NonNullable<Awaited<ReturnType<typeof createStage>>>
