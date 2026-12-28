import { Matrix4, Quaternion, Vector3, type Bone } from 'three'
import { clamp } from './motionGait'
import { enforceLimits, LINKS } from './impactsRig'

const DEG = Math.PI / 180

/** Analytical two-link IK in the actor's local frame. All limb bind axes run
 * along -Y. Project the preferred hinge onto the plane normal to the reach.
 * The second joint stays a true hinge, including at full extension. */
export class Limb {
  private readonly x = new Vector3()
  private readonly y = new Vector3()
  private readonly z = new Vector3()
  private readonly basis = new Matrix4()
  private readonly inv = new Quaternion()
  private readonly hinge = new Quaternion()
  private readonly first = new Quaternion()
  private readonly second = new Quaternion()
  private readonly last = new Quaternion()
  private readonly upperLimits
  private readonly endLimits
  private readonly a: number
  private readonly b: number
  readonly origin = new Vector3()
  readonly parent = new Quaternion()
  readonly target = new Vector3()
  readonly orientation = new Quaternion()

  constructor(
    readonly upper: Bone, readonly lower: Bone, readonly end: Bone, readonly arm: boolean,
  ) {
    this.a = lower.position.length()
    this.b = end.position.length()
    this.upperLimits = LINKS.find(link => link.name === upper.name)?.limits
    this.endLimits = LINKS.find(link => link.name === end.name)?.limits
  }

  solve(weight: number, axisYaw: number, axisLift = 0, softness = this.arm ? .045 : 0) {
    const { a, b, x, y, z, first, second, last } = this
    y.subVectors(this.origin, this.target)
    const length = y.length()
    if (length < .0001 || weight <= 0) return
    y.divideScalar(length)
    // At the arm's reach boundary a one-centimetre change would otherwise
    // cause a large, sudden change of elbow angle. Ease into extension.
    const reach = softness > 0 && length > a + b - softness
      ? a + b - softness * Math.exp((a + b - softness - length) / softness)
      : length
    const bend = (this.arm ? -1 : 1) * clamp(
      Math.acos(clamp((reach * reach - a * a - b * b) / (2 * a * b), -1, 1)),
      3 * DEG, (this.arm ? 150 : 148) * DEG,
    )
    const angle = Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend))
    x.set(Math.cos(axisYaw), axisLift, -Math.sin(axisYaw))
    z.crossVectors(x, y)
    if (z.lengthSq() < .00001) z.set(0, 0, 1)
    else z.normalize()
    x.crossVectors(y, z).normalize()
    this.basis.makeBasis(x, y, z)
    first.setFromRotationMatrix(this.basis)
    this.hinge.set(-Math.sin(angle * .5), 0, 0, Math.cos(angle * .5))
    first.multiply(this.hinge)
    second.set(Math.sin(bend * .5), 0, 0, Math.cos(bend * .5))
    first.premultiply(this.inv.copy(this.parent).invert())
    enforceLimits(first, this.upperLimits)
    last.copy(this.parent).multiply(first).multiply(second).invert().multiply(this.orientation)
    // A wrist cannot turn the palm down on its own. Distribute pronation
    // along the forearm's long axis, which leaves both endpoints invariant.
    if (this.arm) {
      const sign = last.w < 0 ? -1 : 1
      const halfTwist = clamp(.67 * Math.atan2(last.y * sign, last.w * sign), -.745, .745)
      this.hinge.set(0, Math.sin(halfTwist), 0, Math.cos(halfTwist))
      second.multiply(this.hinge)
      last.premultiply(this.hinge.invert())
    }
    enforceLimits(last, this.endLimits)
    this.upper.quaternion.slerp(first, weight)
    this.lower.quaternion.slerp(second, weight)
    this.end.quaternion.slerp(last, weight)
  }

  /** FK endpoint of the blended chain, used to draw a meaningful target when
   * an IK contact is inactive rather than leaving a marker at the last ledge. */
  endpoint(out: Vector3) {
    this.inv.copy(this.parent).multiply(this.upper.quaternion)
    out.copy(this.lower.position).applyQuaternion(this.inv).add(this.origin)
    this.inv.multiply(this.lower.quaternion)
    return out.add(this.y.copy(this.end.position).applyQuaternion(this.inv))
  }
}
