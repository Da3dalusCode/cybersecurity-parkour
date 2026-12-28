import type { Box } from './types'

// Metres. Use the same surfaces for body collisions, sole IK and traversal.
export const RADIUS = .28
export const HEIGHT = 1.80
export const LOW_HEIGHT = .84
export const STEP = .255
const CELL = 3
const REACH = 1.5
const EPS = 1e-6

export type Solid = Box & {
  x0: number; x1: number; z0: number; z1: number
  bottom: number; top: number
  canStand: boolean
}

// A top needs room for both feet, and a solid edge to pull against.
// Occupied chair colliders include their occupants. Bare chairs do not.
function supportsClimb(b: Box) {
  if (b.w < .4 || b.d < .4 || b.ramp || b.kind === 'wall' || b.kind === 'rail') return false
  if (b.kind === 'prop' && (b.label === 'boardSeat' || b.label === 'studentChair')) return false
  return !/monitor|screen|display|glass|fence|railing|guard|balustrade|pipe|coolant|staff|person|worker|microwaveWait|^sam$|plant|tree|urn|ceiling|presentation|menu/i.test(b.label ?? '')
}

export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

export function surface(b: Solid, x: number, z: number) {
  if (!b.ramp) return b.top
  const t = b.ramp.endsWith('x') ? (x - b.x0) / b.w : (z - b.z0) / b.d
  return b.bottom + b.h * clamp(b.ramp.startsWith('-') ? 1 - t : t, 0, 1)
}

export function touches(b: Solid, x: number, z: number, radius: number) {
  const dx = x - clamp(x, b.x0, b.x1)
  const dz = z - clamp(z, b.z0, b.z1)
  return dx * dx + dz * dz <= radius * radius + EPS
}

// A ray along the runner's approach, used for the near/far edges of a vault.
export function span(b: Solid, x: number, z: number, fx: number, fz: number) {
  let enter = -Infinity, exit = Infinity
  if (Math.abs(fx) < EPS) {
    if (x < b.x0 || x > b.x1) return
  } else {
    const a = (b.x0 - x) / fx, c = (b.x1 - x) / fx
    enter = Math.min(a, c)
    exit = Math.max(a, c)
  }
  if (Math.abs(fz) < EPS) {
    if (z < b.z0 || z > b.z1) return
  } else {
    const a = (b.z0 - z) / fz, c = (b.z1 - z) / fz
    enter = Math.max(enter, Math.min(a, c))
    exit = Math.min(exit, Math.max(a, c))
  }
  if (enter >= 0 && enter < exit) return { enter, exit }
}

export function makeWorld(boxes: readonly Box[]) {
  // Populate the outer margin once, so each query visits exactly one bucket.
  const cells = new Map<number, Solid[]>()
  const index = (val: number) => Math.floor(val / CELL)
  const key = (i: number, j: number) => i * 65536 + j
  const empty: Solid[] = []
  for (const b of boxes) {
    const solid: Solid = {
      ...b, x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2,
      bottom: b.y - b.h / 2, top: b.y + b.h / 2, canStand: supportsClimb(b),
    }
    for (let i = index(solid.x0 - REACH); i <= index(solid.x1 + REACH); i++) {
      for (let j = index(solid.z0 - REACH); j <= index(solid.z1 + REACH); j++) {
        const id = key(i, j)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id)!.push(solid)
      }
    }
  }
  function near(x: number, z: number) {
    return cells.get(key(index(x), index(z))) ?? empty
  }

  function ground(x: number, z: number, ceiling: number, pad = 0, slopeRise = 0) {
    let y = 0 // base floor
    for (const b of near(x, z)) {
      if (b.top <= y || b.bottom > ceiling || !touches(b, x, z, pad)) continue
      const top = surface(b, x, z)
      if (top > y && top <= ceiling + (b.ramp ? slopeRise : 0) + EPS) y = top
    }
    return y
  }

  function blocked(x: number, y: number, z: number, height: number, ignore?: Solid) {
    for (const b of near(x, z)) {
      if (b === ignore || b.bottom >= y + height || b.top <= y + EPS) continue
      if (touches(b, x, z, RADIUS - .001) && surface(b, x, z) > y + EPS) return true
    }
    return false
  }

  return { near, ground, blocked }
}
