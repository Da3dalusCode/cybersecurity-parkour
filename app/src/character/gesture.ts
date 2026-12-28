import { Euler, Quaternion, Vector3 } from 'three'
import { enforceLimits, LINKS } from './impactsRig'
import type { Andrew } from './model'
import { smooth } from './motionGait'
import { Limb } from './motionIK'

const arms = new WeakMap<Andrew, Limb>()
const local = new Quaternion(), rotation = new Quaternion()
const angles = new Euler(), origin = new Vector3()
const fingers = ['Middle', 'Ring', 'Pinky']
const elbow = LINKS.find(link => link.name === 'leftForearm')!.limits

/** Add a short, camera-facing interruption over the current locomotion pose.
 * The jaw, eyelids, legs and contact weights still belong to the base rig. */
export function applyGesture(avatar: Andrew, t: number) {
  const weight = smooth(0, .21, t) * (1 - smooth(1.94, 2.22, t))
  if (!weight) return
  const { root, bones: b } = avatar
  const pose = (joint: string, x: number, y = 0, z = 0) => {
    rotation.setFromEuler(angles.set(x, y, z, 'ZXY'))
    b[joint].quaternion.slerp(rotation, weight)
  }
  const pop = smooth(.075, .205, t) * (1 - smooth(.205, .335, t))
  const beat = Math.sin(14 * (t - .32))
  pose('spine', .025, .039, .016)
  pose('chest', .012 + .018 * beat, -.115, .018)
  pose('neck', .02, .061, -.028)
  pose('head', .055 - .063 * pop + .028 * beat, .042, .096 + .021 * beat)
  pose('leftEye', 0, -.018)
  pose('rightEye', 0, .018)
  pose('leftShoulder', 0, -.098, .098 + .054 * pop)

  let arm = arms.get(avatar)
  if (!arm) {
    arm = new Limb(b.leftUpperArm, b.leftForearm, b.leftHand, true)
    arms.set(avatar, arm)
  }
  root.getWorldQuaternion(local).invert()
  root.getWorldPosition(origin)
  b.leftShoulder.getWorldQuaternion(arm.parent).premultiply(local)
  b.leftUpperArm.getWorldPosition(arm.origin).sub(origin).applyQuaternion(local)
  arm.target.set(.264 + .012 * beat, 1.439 + .043 * pop + .019 * beat, .341 + .018 * beat)
  // Bind space has fingertips along -Y and the left palm along -X. Map
  // those directions to +Y and +Z so the index reads above a front-facing palm.
  arm.orientation.set(-Math.SQRT1_2, 0, Math.SQRT1_2, 0)
  arm.solve(weight, -.125, .55)
  // The gesture runs after the physics pass. Keep the elbow inside its
  // lateral limit as the forearm turns palm-out during the crossfade.
  if (weight < 1) enforceLimits(arm.lower.quaternion, elbow)

  pose('leftIndex1', -.023, 0, -.035)
  pose('leftIndex2', 0, 0, -.019)
  pose('leftIndex3', 0, 0, .015)
  for (const name of fingers) {
    pose('left' + name + '1', 0, 0, -1.17)
    pose('left' + name + '2', 0, 0, -1.49)
    pose('left' + name + '3', 0, 0, -.73)
  }
  pose('leftThumb1', .12, -.12, -.4)
}
