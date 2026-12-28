import { Bone, Euler, Group, MathUtils, Quaternion, Vector3 } from 'three'
import type { Box, MotionFrame } from '../game/types'
import { enforceLimits, jointAngles, LINKS, type Link } from './impactsRig'
import { createImpactWorld } from './impactsWorld'
import { Limb } from './motionIK'

const UP = new Vector3(0, 1, 0)
const IDENTITY = new Quaternion()
const MASS = LINKS.reduce((sum, part) => sum + part.mass, 0)
const { smoothstep, clamp } = MathUtils

interface Body {
  bone: Bone
  part: Link
  parent?: Body
  q: Quaternion             // simulated rotation in parent space
  velocity: Vector3        // radians/s, parent space
  pose: Quaternion         // animation motor target
  entry: Quaternion
  relaxed: Quaternion
  orientation: Quaternion  // current body transform in world space
  origin: Vector3
  a: Vector3
  b: Vector3
  torque: Vector3
  lever: Vector3
  floor: number
}

// Used by the debug overlay. World space, so the impulse stays over the point
// of contact even after Andrew has moved on.
export const recentHit = new WeakMap<Group, {
  point: Vector3; impulse: Vector3; bone: string; ttl: number
}>()

/** Motorized ragdoll in reduced coordinates. Bones are the rigid links and
 * their parent offsets are fixed, so no joint can separate under impulse.
 * The controller owns travel. The pelvis has a compliant anchor and each
 * joint has an angular motor with an implicit spring/damper update.
 * See Tan et al., https://www.jie-tan.net/project/spd.html
 */
export function createImpacts(root: Group, bones: Record<string, Bone>, boxes: readonly Box[] = []) {
  const world = createImpactWorld(boxes)
  const byBone = new Map<Bone, Body>()
  const bodies: Body[] = LINKS.map(part => {
    const bone = bones[part.name]
    const body: Body = {
      part, bone, parent: byBone.get(bone.parent as Bone),
      q: new Quaternion(), velocity: new Vector3(),
      pose: new Quaternion(), entry: new Quaternion(), relaxed: new Quaternion(),
      orientation: new Quaternion(), origin: new Vector3(),
      a: new Vector3(), b: new Vector3(), torque: new Vector3(), lever: new Vector3(),
      floor: -Infinity,
    }
    byBone.set(bone, body)
    return body
  })
  const pelvis = bodies[0]
  const anchor = new Vector3(), base = new Quaternion(), inverseBase = new Quaternion()
  const hip = new Vector3(), translation = new Vector3(), goal = new Vector3(), rootNormal = new Vector3()
  const turn = new Quaternion(), delta = new Quaternion(), inverse = new Quaternion()
  const lever = new Vector3(), temp = new Vector3(), force = new Vector3()
  const contact = new Vector3(), normal = new Vector3(), axis = new Vector3()
  const hitDirection = new Vector3(), fallingAxis = new Vector3()
  const angles = new Euler()
  let awake = false, energy = 0, down = false

  function reset() {
    awake = down = false
    energy = 0
    recentHit.delete(root)
    translation.set(0, 0, 0)
    hitDirection.set(0, 0, 0)
    for (const body of bodies) body.velocity.set(0, 0, 0)
  }

  function wake() {
    if (awake) return
    awake = true
    hip.copy(bones.hips.position)
    goal.copy(hip)
    for (const body of bodies) {
      body.q.copy(body.bone.quaternion)
      body.pose.copy(body.q)
    }
  }

  // Resolve a point impulse against the joint and its supporting chain.
  // J_angular = (point - pivot) × J_linear. Components parallel to a hinge
  // that cannot rotate that link flow to its parent.
  function hit(bone: string, impulse: Vector3, point?: Vector3) {
    const length = impulse.length()
    if (!Number.isFinite(length) || length < .001) return
    const body = byBone.get(bones[bone]) ?? pelvis
    root.updateWorldMatrix(true, true)
    wake()
    const marker = new Vector3().addVectors(body.part.a, body.part.b)
      .multiplyScalar(.5).applyMatrix4(body.bone.matrixWorld)
    if (point) marker.copy(point)
    recentHit.set(root, {point: marker, impulse: impulse.clone(), bone: body.part.name, ttl: .65})
    force.copy(impulse).clampLength(0, 72)
    hitDirection.copy(force).setY(0)
    energy = Math.max(energy, clamp(length/14, .67, 1))
    translation.addScaledVector(force.applyQuaternion(root.getWorldQuaternion(inverse).invert()), 1/MASS)
    force.copy(impulse).clampLength(0, 72)
    for (let j: Body | undefined = body; j; j = j.parent) {
      // The pelvis reaction also transfers the strike to the support plane.
      temp.setFromMatrixPosition(j === pelvis ? root.matrixWorld : j.bone.matrixWorld)
      j.bone.parent!.getWorldQuaternion(inverse).invert()
      lever.subVectors(marker, temp).cross(force).applyQuaternion(inverse)
      // A partial effective mass on each ancestor avoids counting the same
      // impact at full strength several times on the way to the pelvis.
      const gain = (j === body ? .92 : .52) / j.part.inertia
      j.velocity.add(lever.multiplyScalar(gain).clampLength(0, j === body ? 20 : 12))
    }
  }

  function hitAt(point: Vector3, impulse: Vector3) {
    root.updateWorldMatrix(true, true)
    let best = Infinity, name = 'hips'
    for (const j of bodies) {
      j.a.copy(j.part.a).applyMatrix4(j.bone.matrixWorld)
      j.b.copy(j.part.b).applyMatrix4(j.bone.matrixWorld)
      const d = closest(j, point, temp).distanceTo(point) - j.part.radius
      if (d < best) { best = d; name = j.part.name }
    }
    hit(name, impulse, point)
    return name
  }

  function closest(j: Body, p: Vector3, out: Vector3) {
    axis.subVectors(j.b, j.a)
    const t = clamp(out.subVectors(p, j.a).dot(axis) / Math.max(1e-8, axis.lengthSq()), 0, 1)
    return out.copy(j.a).addScaledVector(axis, t)
  }

  // Weakened pose motors brace with the arms and yield at the knees. Which
  // way Andrew falls is determined by the horizontal impulse in world space.
  function release() {
    wake()
    fallingAxis.copy(hitDirection).applyQuaternion(inverseBase).setY(0)
    // A vertical drop is arrested heel-first. Tip onto the outside hip so
    // the extended landing leg never folds underneath a prone torso.
    if (fallingAxis.lengthSq() < .01) fallingAxis.set(.26, 0, -1)
    fallingAxis.normalize()
    if (fallingAxis.z > .25) {
      // A foot already far ahead at the instant of impact blocks a straight
      // forward rotation. Keep the original impulse but let the motor turn
      // the fall over the free hip rather than driving the legs into a split.
      root.updateWorldMatrix(true, true)
      const reach = (foot: Bone) => temp.setFromMatrixPosition(foot.matrixWorld)
        .sub(anchor).applyQuaternion(inverseBase).z
      const left = reach(bones.leftFoot), right = reach(bones.rightFoot)
      const block = smoothstep(Math.max(left, right), .18, .36)
      const side = Math.abs(fallingAxis.x) > .2 ? Math.sign(fallingAxis.x) : left > right ? -1 : 1
      fallingAxis.x += side * block
      fallingAxis.z *= 1 - .78 * block
    }
    fallingAxis.normalize().crossVectors(UP, fallingAxis)
    pelvis.velocity.addScaledVector(fallingAxis, 2.7)
    const forward = fallingAxis.x
    for (const j of bodies) {
      const name = j.part.name, s = name.startsWith('left') ? 1 : -1
      j.entry.copy(j.q)
      angles.set(0,0,0)
      if (j === pelvis) { j.relaxed.setFromAxisAngle(fallingAxis, 1.53); continue }
      if (name === 'neck') angles.x = -.16 * forward
      if (name === 'head') angles.x = -.18 * forward
      if (name.endsWith('UpperArm')) angles.set(-.36-.63*forward,0,s*.68)
      if (name.endsWith('Forearm')) angles.x = -.48
      if (name.endsWith('Thigh')) angles.set(-.18,0,s*.16)
      if (name.endsWith('Shin')) {
        // A knee that is fully straight on contact has no moment arm. Flex
        // on impact before the next contact solve, especially on a front fall.
        j.velocity.x += 4 + 3*forward
        angles.x = .68 + .24*forward
      }
      j.relaxed.setFromEuler(angles)
    }
  }

  function transforms() {
    for (const j of bodies) {
      j.orientation.multiplyQuaternions(j.parent?.orientation ?? base, j.q)
      if (j.parent) j.origin.copy(j.bone.position).applyQuaternion(j.parent.orientation).add(j.parent.origin)
      else j.origin.copy(hip).applyQuaternion(base).add(anchor)
      j.a.copy(j.part.a).applyQuaternion(j.orientation).add(j.origin)
      j.b.copy(j.part.b).applyQuaternion(j.orientation).add(j.origin)
      j.torque.set(0, 0, 0)
    }
  }

  function gravity(weight: number) {
    for (const j of bodies) {
      temp.addVectors(j.a, j.b).multiplyScalar(.5)
      for (let p: Body | undefined = j; p; p = p.parent) {
        lever.subVectors(temp, p.origin).cross(UP)
        p.torque.addScaledVector(lever, -9.81 * weight * j.part.mass)
      }
    }
  }

  // Velocity-level unilateral contacts. A shared normal impulse through the
  // Jacobian gives a different result at a toe, shoulder, elbow or hip.
  function resolve(body: Body, p: Vector3, n: Vector3, depth: number, h: number, stop?: Body) {
    let speed = 0, mobility = 0
    if (!stop) {
      rootNormal.copy(n).applyQuaternion(inverseBase)
      speed = translation.dot(rootNormal)
      mobility = 1/MASS
    }
    for (let j: Body | undefined = body; j && j !== stop; j = j.parent) {
      j.lever.subVectors(p, j.origin).cross(n)
        .applyQuaternion(inverse.copy(j.parent?.orientation ?? base).invert())
      if (j.part.name.endsWith('Shin') || j.part.name.endsWith('Forearm')) {
        j.lever.y = j.lever.z = 0
      }
      if (j.part.limits) {
        // Prevent a contact from pushing harder into a locked hinge.
        const { lo, hi } = j.part.limits
        jointAngles(j.q, lever)
        if ((lever.x < lo.x+.005 && j.lever.x < 0) || (lever.x > hi.x-.005 && j.lever.x > 0)) j.lever.x = 0
        if ((lever.y < lo.y+.005 && j.lever.y < 0) || (lever.y > hi.y-.005 && j.lever.y > 0)) j.lever.y = 0
        if ((lever.z < lo.z+.005 && j.lever.z < 0) || (lever.z > hi.z-.005 && j.lever.z > 0)) j.lever.z = 0
      }
      speed += j.lever.dot(j.velocity)
      mobility += j.lever.lengthSq()/j.part.inertia
    }
    // Position projection after integration (including changes to the IK
    // target). Re-evaluate the deepest contact after every correction.
    // Adapted from Müller et al. https://doi.org/10.1111/cgf.14105
    if (h === 0) {
      const d = depth / Math.max(mobility, 1e-8)
      if (!stop) hip.addScaledVector(rootNormal, Math.min(.06, d/MASS))
      for (let j: Body | undefined = body; j && j !== stop; j = j.parent) {
        const mag = j.lever.length()
        if (mag < 1e-6) continue
        turn.setFromAxisAngle(axis.copy(j.lever).divideScalar(mag), Math.min(.09, d * mag / j.part.inertia))
        j.q.premultiply(turn).normalize()
        enforceLimits(j.q, j.part.limits, j.velocity)
      }
      return
    }
    // Speculate one step ahead if the body is approaching the floor. Without
    // this a fast hand can travel several centimetres into the floor in 8 ms.
    const correction = Math.min(1.9, (depth < 0 ? depth : .57*depth)/h) - speed
    if (correction <= 0) return
    const impulse = Math.min(correction/(mobility + .002), 115)
    if (!stop) translation.addScaledVector(rootNormal, impulse/MASS)
    for (let j: Body | undefined = body; j && j !== stop; j = j.parent) {
      j.velocity.addScaledVector(j.lever, impulse/j.part.inertia)
    }
  }

  const trunk = bodies.slice(0, 5)
  const arms = bodies.filter(j => /Hand|Forearm/.test(j.part.name))
  const sleeves = bodies.filter(j => /Hand|Forearm|UpperArm/.test(j.part.name))
  const legs = ['left', 'right'].map(side => {
    const link = (name: string) => byBone.get(bones[side + name])!
    const thigh = link('Thigh'), foot = link('Foot')
    return {
      thigh, foot, toe: link('Toe'), yaw: side === 'left' ? .084 : -.084,
      ik: new Limb(thigh.bone, link('Shin').bone, foot.bone, false),
    }
  })
  const chest = byBone.get(bones.chest)!
  // In the ready stance a trailing arm or shoe can extend beyond the
  // controller after the ragdoll settles. Yield at the shoulder and elbow,
  // then shorten any stride that would plant a heel through a wall.
  function clearLimbs(frame: MotionFrame) {
    if (!boxes.length || (frame.action !== 'idle' && frame.action !== 'walk' && frame.action !== 'run')) return
    if (!world.begin(root.getWorldPosition(anchor))) return
    inverseBase.copy(root.getWorldQuaternion(base)).invert()
    hip.copy(bones.hips.position)
    for (const j of bodies) j.q.copy(j.bone.quaternion)
    for (let pass=0; pass<12; pass++) {
      transforms()
      let corrected = false
      for (const j of sleeves) {
        const touch = world.contact(j.a, j.b, j.part.radius)
        if (!touch || touch.depth < .001) continue
        resolve(j, touch.point, touch.normal, touch.depth, 0, chest)
        corrected = true
      }
      if (!corrected) break
    }
    for (const j of bodies) j.bone.quaternion.copy(j.q)
    for (const { thigh, foot, toe, yaw, ik } of legs) {
      let depth = .001
      for (const j of [foot,toe]) {
        const touch = world.contact(j.a, j.b, j.part.radius, true)
        if (!touch || touch.depth <= depth || Math.abs(touch.normal.y) > .1) continue
        depth = touch.depth
        normal.copy(touch.normal)
      }
      if (depth <= .001) continue
      ik.origin.subVectors(thigh.origin, anchor).applyQuaternion(inverseBase)
      ik.parent.copy(pelvis.q)
      ik.target.subVectors(foot.origin, anchor).addScaledVector(normal, depth).applyQuaternion(inverseBase)
      ik.orientation.copy(inverseBase).multiply(foot.orientation)
      ik.solve(1, yaw)
    }
  }
  function projectContacts() {
    for (let pass = 0; pass < 6; pass++) {
      transforms()
      let deepest = .001, body: Body | undefined
      for (const j of bodies) {
        const end = j.a.y < j.b.y ? j.a : j.b
        const d = j.floor + j.part.radius - end.y
        if (d > deepest) {
          deepest = d
          body = j
          contact.copy(end)
          normal.copy(UP)
        }
        const touch = world.contact(j.a, j.b, j.part.radius)
        if (touch && touch.depth > deepest) {
          deepest = touch.depth
          body = j
          contact.copy(touch.point)
          normal.copy(touch.normal)
        }
      }
      if (!body) return
      if (pass === 5) hip.addScaledVector(normal.applyQuaternion(inverseBase), Math.min(.1, deepest))
      else resolve(body, contact, normal, deepest, 0)
    }
  }
  function contacts(h: number) {
    for (const j of bodies) {
      const end = j.a.y < j.b.y ? j.a : j.b
      const depth = j.floor + j.part.radius - end.y
      if (depth > -.1) resolve(j, end, UP, depth, h)
      const touch = world.contact(j.a, j.b, j.part.radius)
      if (touch) resolve(j, touch.point, touch.normal, touch.depth, h)
    }
    // Keep wrists and forearms out of the face and trunk. These contact
    // impulses stop at the common chest joint, independent of floor support.
    for (const arm of arms) for (const body of trunk) {
      closest(body, arm.b, temp)
      closest(arm, temp, contact)
      closest(body, contact, temp)
      normal.subVectors(contact, temp)
      const d = normal.length(), depth = arm.part.radius + body.part.radius - d
      if (depth > 0 && d > .001) resolve(arm, contact, normal.divideScalar(d), depth, h, chest)
    }
  }

  function integrate(h: number, slack: number, recovering: boolean) {
    transforms()
    if (slack > 0) gravity(slack)
    // Velocity form of a backward-Euler spring. For a gain k = w² the
    // denominator includes both the damping and position at the next step.
    const w = 39 - 31*slack, k = w*w
    translation.addScaledVector(temp.subVectors(goal, hip), k*h)
    translation.y -= 9.81*slack*h
    translation.divideScalar(1 + 1.8*w*h + k*h*h)
    for (const j of bodies) {
      const frequency = j === pelvis ? 28-15*slack : /Foot|Toe/.test(j.part.name)
        ? 42-30*slack : 23-13*slack-6*energy
      const gain = frequency * frequency
      delta.copy(j.pose).multiply(inverse.copy(j.q).invert())
      const s = Math.hypot(delta.x, delta.y, delta.z)
      const scale = s > 1e-6 ? 2*Math.atan2(s, Math.abs(delta.w))/s : 2
      axis.set(delta.x, delta.y, delta.z).multiplyScalar(delta.w < 0 ? -scale : scale)
      j.velocity.addScaledVector(axis, gain*h)
      if (slack > 0) {
        j.torque.applyQuaternion(inverse.copy(j.parent?.orientation ?? base).invert())
        j.velocity.addScaledVector(j.torque, h / j.part.inertia)
      }
      j.velocity.divideScalar(1 + (1.46-.24*slack)*frequency*h + gain*h*h)
    }
    contacts(h)
    hip.addScaledVector(translation, h)
    for (const j of bodies) {
      j.velocity.clampLength(0, recovering ? 16 : 23)
      const speed = j.velocity.length()
      if (speed > .000001) {
        turn.setFromAxisAngle(axis.copy(j.velocity).divideScalar(speed), speed*h)
        j.q.premultiply(turn).normalize()
        enforceLimits(j.q, j.part.limits, j.velocity)
      }
    }
  }

  /** Call immediately after the animation/IK pass, which has written fresh
   * local bone transforms. On ordinary strides the motors track exactly so
   * the physics layer cannot introduce lag in a planted foot. */
  function step(frame: MotionFrame, dt: number) {
    const marker = recentHit.get(root)
    if (marker && (marker.ttl -= dt) <= 0) recentHit.delete(root)
    const recovering = frame.action === 'recover'
    if (!recovering && !awake) {
      for (const j of bodies) enforceLimits(j.bone.quaternion, j.part.limits)
      clearLimbs(frame)
      return
    }
    root.getWorldPosition(anchor)
    inverseBase.copy(root.getWorldQuaternion(base)).invert()
    world.begin(anchor)
    if (recovering && !down) release()
    down = recovering
    const p = frame.progress
    const slack = recovering ? smoothstep(p, 0, .24) * (1-smoothstep(p,.46,.82)) : 0
    const tracking = recovering ? smoothstep(p, .77, .99) : 1
    if (!recovering) hip.add(temp.subVectors(bones.hips.position, goal))
    goal.copy(bones.hips.position)
    goal.y += (.16-goal.y) * slack
    // Preserve motion input at full strength for ordinary impacts. During a
    // knockdown the motor has to accelerate the mass of each limb instead.
    for (const j of bodies) {
      const target = j.bone.quaternion
      enforceLimits(target, j.part.limits)
      delta.copy(target).multiply(inverse.copy(j.pose).invert())
      if (tracking > 0) j.q.premultiply(delta.slerp(IDENTITY, 1-tracking))
      j.pose.copy(recovering && p < .24 ? j.entry : target)
      if (slack > 0) j.pose.slerp(j.relaxed, slack)
    }
    transforms()
    for (const j of bodies) {
      const end = j.a.y < j.b.y ? j.a : j.b
      j.floor = end.y - j.part.radius < anchor.y + .35
        ? frame.groundAt(end.x, end.z, anchor.y + .22)
        : -Infinity
    }
    const span = clamp(dt, 0, .1)
    const steps = Math.max(1, Math.ceil(span*120))
    if (span > 0) for (let i = 0; i < steps; i++) integrate(span/steps, slack, recovering)
    energy = Math.max(0, energy-span*1.65)
    if (!recovering && energy === 0) {
      reset()
      clearLimbs(frame)
      return
    }
    // Fade out the remaining motor error across several steps. This prevents
    // a contact-loaded ankle from popping when animation regains control.
    const settle = recovering ? smoothstep(p, .78, .995) : 1-smoothstep(energy, 0, .26)
    for (const j of bodies) {
      j.q.slerp(j.pose, settle)
      enforceLimits(j.q, j.part.limits)
    }
    hip.lerp(goal, settle)
    projectContacts()
    for (const j of bodies) j.bone.quaternion.copy(j.q)
    bones.hips.position.copy(hip)
  }

  return { step, hit, hitAt, reset }
}
