import { Vector3 } from 'three'
import { clamp, makeWorld, touches, type Solid } from '../game/controllerWorld'
import type { Box } from '../game/types'

/** Local contact queries for limbs that reach outside the controller capsule
 * during an impact. The controller already owns ramps and the support floor.
 * Reuse its broad phase and metre-space solids. */
export function createImpactWorld(boxes: readonly Box[]) {
  const world = makeWorld(boxes)
  const nearby: Solid[] = []
  const root = new Vector3(), difference = new Vector3(), midpoint = new Vector3()
  const result = { point: new Vector3(), normal: new Vector3(), depth: 0 }

  function begin(position: Vector3) {
    root.copy(position)
    nearby.length = 0
    for (const box of world.near(root.x, root.z)) {
      if (box.ramp || box.top <= root.y + .01 || box.bottom > root.y + 1.95) continue
      if (touches(box, root.x, root.z, 1.45)) nearby.push(box)
    }
    return nearby.length > 0
  }

  function sample(p: Vector3, radius: number, b: Solid) {
    // The arm swing can span both faces of a thin wall in one pose. Use
    // the half-space on the runner's side, clipped to the wall's extent.
    if (b.kind === 'wall' && p.y > b.bottom && p.y < b.top) {
      const alongX = b.w > b.d
      const across = alongX ? p.x : p.z
      const toward = alongX ? root.z-b.z : root.x-b.x
      const half = (alongX ? b.d : b.w)/2
      if (Math.abs(toward) > half && across >= (alongX ? b.x0 : b.z0)
        && across <= (alongX ? b.x1 : b.z1)) {
        const side = Math.sign(toward)
        const depth = half+radius-side*(alongX ? p.z-b.z : p.x-b.x)
        if (depth > result.depth) {
          result.depth = depth
          result.normal.set(alongX ? 0 : side, 0, alongX ? side : 0)
          result.point.copy(p)
        }
        return
      }
    }
    difference.set(
      p.x - clamp(p.x, b.x0, b.x1),
      p.y - clamp(p.y, b.bottom, b.top),
      p.z - clamp(p.z, b.z0, b.z1),
    )
    const d2 = difference.lengthSq()
    if (d2 >= radius*radius) return
    let distance = Math.sqrt(d2)
    if (distance > 1e-6) {
      difference.divideScalar(distance)
    } else {
      // If a centre has crossed the face, separate toward the side the
      // controller occupies, never through the back of a thin wall.
      const dx = root.x < b.x0 ? p.x - b.x0 : root.x > b.x1 ? b.x1 - p.x : Infinity
      const dz = root.z < b.z0 ? p.z - b.z0 : root.z > b.z1 ? b.z1 - p.z : Infinity
      const dy = p.y < b.y && b.bottom > root.y ? p.y - b.bottom : b.top - p.y
      distance = -Math.min(dx, dy, dz)
      if (-distance === dx) difference.set(root.x < b.x0 ? -1 : 1, 0, 0)
      else if (-distance === dz) difference.set(0, 0, root.z < b.z0 ? -1 : 1)
      else difference.set(0, p.y < b.y && b.bottom > root.y ? -1 : 1, 0)
    }
    if (radius-distance <= result.depth) return
    result.point.copy(p)
    result.normal.copy(difference)
    result.depth = radius-distance
  }

  function contact(a: Vector3, b: Vector3, radius: number, wallsOnly = false) {
    if (!nearby.length) return
    result.depth = 0
    midpoint.addVectors(a, b).multiplyScalar(.5)
    for (const box of nearby) {
      if (wallsOnly && box.kind !== 'wall') continue
      sample(a, radius, box)
      sample(midpoint, radius, box)
      sample(b, radius, box)
    }
    if (result.depth > 0) return result
  }

  return { begin, contact }
}
