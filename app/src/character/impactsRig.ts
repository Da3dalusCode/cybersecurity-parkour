import { MathUtils, Quaternion, Vector3 } from 'three'

// Andrew's bind pose is in metres, arms down, facing +Z. Position, dimensions and
// mass are independent of the render mesh. Inertia includes the distal links a
// joint has to turn, approximated as a scalar about its pivot (kg m²).
type Triple = [number, number, number]
type Limits = { lo: Vector3; hi: Vector3; elliptical: boolean }
export interface Link {
  name: string
  a: Vector3
  b: Vector3
  radius: number
  mass: number
  inertia: number
  limits?: Limits
}

export const LINKS: Link[] = []

function link(name: string, a: Triple, b: Triple, radius: number, mass: number,
  inertia: number, min?: Triple, max?: Triple) {
  const radians = (v: Triple) => new Vector3(...v).multiplyScalar(MathUtils.DEG2RAD)
  LINKS.push({
    name, a: new Vector3(...a), b: new Vector3(...b), radius, mass, inertia,
    limits: min && max ? {
      lo: radians(min), hi: radians(max), elliptical: name.endsWith('Thigh'),
    } : undefined,
  })
}

// The pelvis is free to rotate, including through a full shoulder roll.
link('hips', [-.071,.012,0], [.071,.012,0], .105, 12, 13)
link('spine', [-.055,.08,0], [.055,.08,0], .104, 10, 3.8, [-25,-38,-24], [43,38,24])
link('chest', [-.075,.082,0], [.075,.082,0], .111, 15, .96, [-30,-42,-30], [42,42,30])
link('neck', [0,.013,0], [0,.077,0], .066, 1, .23, [-38,-52,-24], [38,52,24])
link('head', [0,.065,.026], [0,.15,.017], .11, 4.9, .105, [-35,-58,-26], [35,58,26])

for (const side of ['left', 'right']) {
  const s = side === 'left' ? 1 : -1
  link(side+'Shoulder', [.036*s,0,0], [.134*s,0,0], .062, .7, .83, [-32,-32,-30], [32,32,30])
  link(side+'UpperArm', [0,-.025,0], [0,-.266,0], .061, 2.2, .465,
    [-176,-105,s > 0 ? -48 : -176], [80,105,s > 0 ? 176 : 48])
  link(side+'Forearm', [0,-.014,0], [0,-.224,0], .051, 1.22, .086, [-154,-90,-8], [2,90,8])
  link(side+'Hand', [0,-.019,0], [0,-.138,0], .04, .47, .011, [-75,-60,-70], [75,60,70])
  link(side+'Thigh', [0,-.032,0], [0,-.382,0], .084, 8.45, 2.63,
    [-136,-65,s > 0 ? -30 : -76], [52,65,s > 0 ? 76 : 30])
  link(side+'Shin', [0,-.006,0], [0,-.387,0], .062, 3.5, .46, [-2,-12,-6], [152,12,6])
  link(side+'Foot', [0,-.021,-.031], [0,-.021,.138], .059, 1.08, .12, [-48,-32,-32], [62,32,32])
  link(side+'Toe', [-.027,-.002,.029], [.027,-.002,.029], .033, .12, .018, [-52,-4,-6], [20,4,6])
}

// Decompose local q = swing * twist about Y. In this frame an elbow or knee
// can bend deeply without developing a spurious half-turn at 90 degrees.
// See https://www.theorangeduck.com/page/joint-limits
export function jointAngles(q: Quaternion, out: Vector3) {
  const sign = q.w < 0 ? -1 : 1
  const n = Math.hypot(q.y, q.w)
  const y = n > 1e-7 ? sign * q.y / n : 0
  const w = n > 1e-7 ? sign * q.w / n : 1
  const x = sign * (q.x * w + q.z * y)
  const z = sign * (q.z * w - q.x * y)
  const s = Math.hypot(x, z)
  const k = s > 1e-7 ? 2 * Math.atan2(s, n) / s : 2
  return out.set(x*k, 2 * Math.atan2(y,w), z*k)
}

const angles = new Vector3()
export function enforceLimits(q: Quaternion, limits?: Limits, velocity?: Vector3) {
  if (!limits) return false
  const { lo, hi } = limits
  const v = jointAngles(q, angles)
  let x = MathUtils.clamp(v.x, lo.x, hi.x)
  const y = MathUtils.clamp(v.y, lo.y, hi.y)
  let z = MathUtils.clamp(v.z, lo.z, hi.z)
  // Full abduction plus full flexion at the hip would let a loaded leg fold
  // through the rib cage. Project onto the asymmetric swing cone instead.
  if (limits.elliptical) {
    // Flexion carries the planted leg's weight. Constrain its lateral reach
    // first, so a side force cannot abruptly straighten an already bent hip.
    const flexion = x/(x < 0 ? lo.x : hi.x)
    const available = Math.sqrt(Math.max(0, 1-flexion*flexion))
    z = MathUtils.clamp(z, lo.z*available, hi.z*available)
  } else {
    const ratio = Math.hypot(x,z)/(176*MathUtils.DEG2RAD)
    if (ratio > 1) {
      x /= ratio
      z /= ratio
    }
  }
  if (x === v.x && y === v.y && z === v.z) return false
  // Remove only velocity pointing farther out of the constrained range.
  if (velocity) {
    if ((v.x - x) * velocity.x > 0) velocity.x = 0
    if ((v.y - y) * velocity.y > 0) velocity.y = 0
    if ((v.z - z) * velocity.z > 0) velocity.z = 0
  }
  const s = Math.hypot(x,z)
  const k = s > 1e-7 ? Math.sin(s/2)/s : .5
  const c = Math.cos(s/2)
  const st = Math.sin(y/2), ct = Math.cos(y/2)
  q.set(k * (x*ct - z*st), c*st, k * (z*ct + x*st), c*ct)
  return true
}
