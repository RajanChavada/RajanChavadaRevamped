import { BoxGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, Vector3, type Object3D } from "three"
import type { Place } from "./places"

const { lerp, smoothstep } = MathUtils

// Blender exports in room coordinates. Attach each moving part at its physical hinge.
export function furniture(root: Group, shadow: Object3D) {
  function pivot(x: number, y: number, z: number, ...names: string[]) {
    const joint = new Group()
    joint.position.set(x, y, z)
    root.add(joint)
    for (const name of names) joint.attach(root.getObjectByName(name)!)
    return joint
  }
  const pan = pivot(2.267, 1.301, -2.172, "Pan")
  const egg = pivot(2.267, 1.394, -2.172, "Egg")
  const plate = pivot(1.43, .997, .63, "Plate")
  plate.visible = false
  const head = pivot(1.316, 1.135, .391, "Head")
  const eyes = pivot(1.401, 1.244, .569, "Eyes")
  head.attach(eyes)
  const normalEyes = eyes.children[0]
  const angryEyes = new Group()
  angryEyes.name = "Eyes"
  angryEyes.rotation.y = .412
  angryEyes.visible = false
  const led = new MeshBasicMaterial({ color: 0xff5236 })
  const bar = new BoxGeometry(.146, .051, .024)
  for (const side of [-1, 1]) {
    const eye = new Mesh(bar, led)
    eye.position.x = side * .099
    eye.rotation.z = side * .47
    angryEyes.add(eye)
  }
  eyes.add(angryEyes)
  const arm = pivot(1.527, 1.008, .333, "Wave")
  const shoulder = new Vector3(Math.sin(.412), 0, Math.cos(.412))
  const lid = pivot(-2.732, 1.082, .884, "Lid")
  const hinge = new Vector3(Math.cos(1.102), 0, -Math.sin(1.102))
  const desk = pivot(-2.5, 0, .35, "Desk", "Lamp", "Laptop", "Monitor")
  desk.attach(lid)
  const floor = pivot(0, 0, 0, "Floor")
  const walls = pivot(0, 0, 0, "Shell", "Sky")
  const badge = pivot(-.96, .1, 2, "Badge")
  const book = pivot(.65, .81, 1.62, "Book")
  const fridge = pivot(-2.51, 0, -2.1, "Fridge", "Postcard")
  const card = fridge.getObjectByName("Postcard")!
  const pieces: [Group, number][] = [
    [pivot(.59, 0, 1.12, "Rug"), .17], [desk, .31], [fridge, .34],
    [pivot(1, 0, -2.2, "Kitchen"), .39], [pivot(-1.47, 0, 0, "Chair"), .46],
    [pivot(-2.92, 0, 2.6, "Plant"), .49], [pan, .59], [egg, .61], [badge, .20],
  ]
  function assemble(t: number) {
    const base = smoothstep(t, .03, .38)
    shadow.position.set(lerp(1.24, .075, base), lerp(.01, -.4, base), lerp(.92, .01, base))
    shadow.scale.set(lerp(.44, 1, base), lerp(.33, 1, base), 1)
    floor.scale.setScalar(base)
    floor.visible = base > 0
    walls.scale.y = smoothstep(t, .23, .64)
    walls.visible = walls.scale.y > 0
    for (const [item, delay] of pieces) {
      const s = smoothstep(t, delay, delay + .31)
      item.visible = s > 0
      item.scale.setScalar(s + .1 * s * Math.sin(s * 2 * Math.PI + Math.PI))
    }
    lid.setRotationFromAxisAngle(hinge, 1.76 * (1 - smoothstep(t, .61, 1)))
  }

  function setUpset(upset: boolean) {
    normalEyes.visible = !upset
    angryEyes.visible = upset
  }

  function gesture(t: number, wave: boolean) {
    const amount = Math.sin(Math.PI * t)
    if (angryEyes.visible) {
      head.rotation.y = -.48 * Math.sin(t * Math.PI * 6) * amount
      head.rotation.x = .37 * amount
      return
    }
    head.rotation.y = (wave ? .22 : .58) * amount
    head.rotation.x = (wave ? .12 : .32) * Math.sin(t * Math.PI * 4) * amount
    const raised = smoothstep(t, 0, .23) * (1 - smoothstep(t, .77, 1))
    arm.scale.y = 1 + .66 * raised
    arm.setRotationFromAxisAngle(shoulder, raised * (2.22 + .41 * Math.sin(6 * Math.PI * t)))
  }

  const rests = [book.position.y, badge.position.y, card.position.z, pan.position.y]
  const items: Place[] = ["writing", "work", "about", "kitchen", "projects"]
  const lifts = items.map(() => 0)
  function lift(active: string | undefined, delta: number) {
    let moving = false
    items.forEach((id, index) => {
      const to = active === id ? 1 : 0
      const next = MathUtils.damp(lifts[index], to, 18, delta)
      if (Math.abs(next - to) < .003) lifts[index] = to
      else {
        moving = true
        lifts[index] = next
      }
    })
    book.position.y = rests[0] + lifts[0] * .12
    badge.position.y = rests[1] + lifts[1] * .16
    card.position.z = rests[2] + lifts[2] * .12
    pan.position.y = rests[3] + lifts[3] * .045
    lid.setRotationFromAxisAngle(hinge, -.14 * lifts[4])
    return moving
  }

  return { pan, egg, plate, head, eyes, assemble, gesture, setUpset, lift, dispose: () => led.dispose() }
}
