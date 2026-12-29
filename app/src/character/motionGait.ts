import { Euler, Quaternion, Vector3 } from 'three'
import type { MotionFrame } from '../game/types'

export const tau = Math.PI * 2
export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
export function smooth(low: number, high: number, v: number) {
  const t = clamp((v - low) / (high - low))
  return t * t * (3 - 2 * t)
}
export const ease = (hz: number, dt: number) => 1 - Math.exp(-hz * dt)
export const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))

// The controller owns translation. Phase follows actual distance so a collision
// stops the stride. Turning in place contributes a short, separate pivot step.
export interface Stride {
  phase: number
  length: number
  moving: number
  run: number
  idle: boolean
  settleFirst: number
}

const settleTime = .153

/** One foot's support point lives in world space from heel strike to toe-off.
 * Swing samples are in the turning frame of the character. Both trajectories
 * return an ankle goal in the character frame, plus the shoe orientation. */
export class Footfall {
  readonly goal = new Vector3()
  readonly shoe = new Quaternion()
  readonly contact = new Vector3()
  private readonly settleShoe = new Quaternion()
  private readonly orientation = new Euler()
  private readonly previous = new Vector3()
  private readonly lastAnkle = new Vector3()
  private readonly release = new Vector3()
  private readonly offset = new Vector3()
  private heelYaw = 0
  private pitch = 0
  private bank = 0
  private settle = 0
  private wasIdle = true
  private valid = false
  private lastPhase = 0
  private liftStart = 0
  private swingBase = 0
  private swingPitch = 0
  private swingToe = 0
  private lastPitch = 0
  private lastYaw = 0
  private swingYaw = 0
  private ground = 0
  toe = 0
  planted = false
  descent = 0
  constructor(readonly sign: number) {}

  reset() {
    this.valid = false
    this.planted = false
    this.settle = 0
  }

  // Estimate the sole plane with independent samples along and across the shoe.
  // At a riser the vertical discontinuity is a step, never a 70-degree slope.
  private plant(frame: MotionFrame, x: number, z: number) {
    const { position, yaw, groundAt } = frame
    const c = Math.cos(yaw), s = Math.sin(yaw)
    let worldX = position.x + x * c + z * s, worldZ = position.z + z * c - x * s
    const limit = position.y + .36
    let raw = groundAt(worldX, worldZ, limit)
    // Bias a landing away from the nose of a stair. Check the whole shoe, not
    // just its centre, so the toe cannot disappear inside the next riser.
    const toeY = groundAt(worldX + .225 * s, worldZ + .225 * c, limit)
    const heelY = groundAt(worldX - .102 * s, worldZ - .102 * c, limit)
    if (toeY - raw > .105 || heelY - raw > .09) {
      const direction = toeY > heelY ? 1 : -1
      const advance = direction * .086
      let distance = advance
      const next = groundAt(worldX + advance * s, worldZ + advance * c, limit)
      if (next - raw < .075) distance = -direction * .14
      worldX += distance * s
      worldZ += distance * c
      raw = Math.max(
        groundAt(worldX + .205 * s, worldZ + .205 * c, limit),
        groundAt(worldX - .102 * s, worldZ - .102 * c, limit),
        groundAt(worldX, worldZ, limit),
      )
    }
    const y = Math.abs(raw - position.y) < .43 ? raw : position.y
    this.contact.set(worldX, y, worldZ)
    this.heelYaw = yaw
    const front = groundAt(worldX + .20 * s, worldZ + .20 * c, limit)
    const heel = groundAt(worldX - .09 * s, worldZ - .09 * c, limit)
    const left = groundAt(worldX + .06 * c, worldZ - .06 * s, limit)
    const right = groundAt(worldX - .06 * c, worldZ + .06 * s, limit)
    const grade = Math.abs(front - heel) < .116 ? (front - heel) / .29 : 0
    const cross = Math.abs(left - right) < .066 ? (left - right) / .12 : 0
    this.pitch = -Math.atan(grade)
    this.bank = Math.atan(cross)
    // At the foot of a ramp, a rigid sole bridges the kink. Lift its centre
    // onto the line between heel and tip, accounting for shoe thickness.
    if (grade || cross) {
      this.contact.y = Math.max(y, heel + grade * .09, (left + right) * .5) +
        .08 * (Math.hypot(1, grade, cross) - 1)
    }
    this.planted = true
  }

  step(frame: MotionFrame, stride: Stride, dt: number, anchor?: Vector3) {
    const { position, yaw, groundAt } = frame
    const { length, moving, run, idle } = stride
    const c = Math.cos(yaw), s = Math.sin(yaw), side = this.sign
    const phase = (stride.phase + (side > 0 ? 0 : .5)) % 1
    const width = side * (.129 - .041 * moving + .011 * run)
    const stagger = side > 0 ? .051 : -.049
    // Offsets are distances, not fractions of a fixed-rate translated clip.
    // Walking has double support. Sprinting has a flight phase between contacts.
    // Cut the right foot's support phase short when Andrew is limping.
    const stance = Math.min(.57, (.84 - .062 * run) / length) * (side<0?1-.32*(frame.limp??0):1)
    const reach = stance * length
    const lead = reach * (.44 - .065 * run)
    const trail = reach - lead
    const offset = this.offset
    const rel = offset.copy(this.contact).sub(position)
    const localX = rel.x * c - rel.z * s, localZ = rel.x * s + rel.z * c
    const twist = angle(this.heelYaw - yaw)
    const crossed = this.valid && phase < this.lastPhase - .45
    // Release the trailing foot earlier on ascent. Otherwise a long flat
    // stride on short treads leaves the body suspended over a straight knee.
    const limit = side * localX < -.025 || Math.abs(localX) > .42 ||
      localZ < -.54 - clamp(rel.y, -.24, 0) * 1.18 || localZ > .56 ||
      Math.abs(twist) > .65 || Math.abs(rel.y) > .39

    if (!this.valid) {
      if (anchor && !idle) {
        // Seed the new stance from the preceding clip's world-space ankle,
        // then use the ordinary sole and terrain probes at that exact spot.
        offset.copy(anchor).sub(position)
        this.plant(frame, offset.x * c - offset.z * s, offset.x * s + offset.z * c)
      } else this.plant(frame, width, idle ? stagger : clamp(lead - length * phase, -trail, lead))
      this.planted = idle || phase < stance
      this.liftStart = stance
      this.swingBase = this.contact.y
      this.swingPitch = .32 + .25 * run
      this.swingToe = -this.swingPitch
      this.swingYaw = yaw
      this.release.copy(this.contact)
      this.previous.set(width, .08, 0)
    } else if (!idle) {
      this.settle = 0
      if (crossed) {
        // Subtract the distance already travelled this frame past heel strike.
        this.plant(frame, width, lead - phase * length)
      } else if (this.planted && (phase >= stance || limit)) {
        this.planted = false
        this.liftStart = phase
        this.swingBase = this.contact.y
        this.swingPitch = this.lastPitch
        this.swingToe = this.toe
        this.swingYaw = this.lastYaw
        this.release.copy(this.lastAnkle)
        // Convert last frame's ankle into this frame's root coordinates.
        // At 6.8 m/s, accidentally carrying its local position through the
        // release would move the toe eleven centimetres in a single frame.
        offset.copy(this.lastAnkle).sub(position)
        this.previous.set(offset.x * c - offset.z * s, offset.y, offset.x * s + offset.z * c)
      }
    } else if (!this.wasIdle || (this.planted && limit)) {
      this.settleShoe.copy(this.shoe)
      this.swingToe = this.toe
      this.settle = side === stride.settleFirst ? settleTime : 2 * settleTime
      this.previous.copy(this.goal)
      this.plant(frame, width, stagger)
    }

    let pitch = 0, bank = 0, footYaw = side * (.052 + (side < 0 ? .088 : .06) * (1 - moving))
    let hold = 0
    this.toe = this.descent = 0
    if (this.planted) {
      offset.copy(this.contact).sub(position)
      const ratio = idle ? .5 : phase / stance
      const raiseHeel = smooth(.57, 1, ratio) * (.32 + .25 * run) * moving
      const raiseToe = (1 - smooth(0, .23, ratio)) * (.16 - .12 * run) * moving
      const roll = raiseHeel - raiseToe
      // Rock over the heel, then pivot about the ball of the foot. The toe
      // bends oppositely so it stays on the ground during push-off.
      const pivot = roll > 0 ? .13 : -.085, down = roll > 0 ? .045 : .08
      const forward = down * Math.sin(roll) + pivot * (1 - Math.cos(roll))
      const lift = down * (Math.cos(roll) - 1) + pivot * Math.sin(roll)
      pitch = this.pitch + roll
      bank = this.bank
      footYaw += clamp(angle(this.heelYaw - yaw), -.48, .48)
      const along = forward * Math.cos(this.pitch) + lift * Math.sin(this.pitch)
      const up = lift * Math.cos(this.pitch) - forward * Math.sin(this.pitch)
      this.goal.set(offset.x * c - offset.z * s + along * Math.sin(footYaw),
        offset.y + .08 + up, offset.x * s + offset.z * c + along * Math.cos(footYaw))
      this.toe = -raiseHeel
      if (this.settle > 0) {
        this.settle = Math.max(0, this.settle - dt)
        const t = clamp(1 - this.settle / settleTime)
        // A rotated toe can skid even when its ankle stays put. Keep the
        // whole shoe in its final stance orientation until this foot lifts.
        hold = 1 - smooth(0, 1, t)
        this.goal.lerp(this.previous, hold)
        this.toe = this.swingToe * hold
        this.goal.y += .033 * Math.sin(Math.PI * t)
      }
      this.ground = this.contact.y
    } else {
      const t = clamp((phase - this.liftStart) / Math.max(.01, 1 - this.liftStart))
      const arc = Math.sin(Math.PI * t)
      const z = -trail + reach * smooth(0, 1, t) - (.071 + .116 * run) * Math.sin(tau * t)
      const x = width + side * (.013 + .035 * run) * arc
      // Keep the toe fixed for the first moments of the lift, even when the
      // root has stepped up while the trailing ankle is still on the lower tread.
      const pivot = smooth(.16, .42, Math.abs(angle(this.swingYaw - yaw))) * (1 - run)
      const swing = smooth(.04 * pivot, .185 - .065 * run + .037 * pivot, t)
      offset.copy(this.release).sub(position)
      const pivotX = offset.x * c - offset.z * s, pivotZ = offset.x * s + offset.z * c
      const trailZ = this.previous.z - t * length * (1 - this.liftStart) * (1 - .71 * run)
      const localZ = z * swing + (trailZ + (pivotZ - trailZ) * pivot) * (1 - swing)
      const localX = x * swing + (this.previous.x + (pivotX - this.previous.x) * pivot) * (1 - swing)
      const wx = position.x + localX * c + localZ * s, wz = position.z + localZ * c - localX * s
      const h = groundAt(wx, wz, position.y + .36)
      const ahead = groundAt(wx + .208 * s, wz + .208 * c, position.y + .36)
      const heelY = groundAt(wx - .109 * s, wz - .109 * c, position.y + .36)
      const surface = Math.max(h, ahead, heelY)
      // A drop too high to step down is a fall. Carry the foot over its
      // edge until the controller releases the root into the air clip.
      const terrain = surface < position.y - .43 ? position.y : surface
      // Forecast the next heel strike from remaining stride distance. On a
      // step down the supporting knee must bend before the leading foot
      // takes weight, otherwise the pelvis drops a whole riser in one tick.
      if (t > .39) {
        const ahead = lead + (1 - phase) * length
        const x = position.x + width * c + ahead * s, z = position.z + ahead * c - width * s
        const next = Math.max(groundAt(x, z, position.y + .36),
          groundAt(x + .205 * s, z + .205 * c, position.y + .36),
          groundAt(x - .103 * s, z - .103 * c, position.y + .36))
        const drop = position.y - next
        if (drop > .056 && drop < .36) this.descent = drop * smooth(.39, .92, t)
      }
      // Sample a short approach to the next tread. A single long ray would
      // make a knee snap the instant the leading toe crossed a step.
      const near = groundAt(wx + .29 * s, wz + .29 * c, position.y + .36)
      const mid = groundAt(wx + .37 * s, wz + .37 * c, position.y + .36)
      const far = groundAt(wx + .46 * s, wz + .46 * c, position.y + .36)
      const predicted = Math.max(terrain, .18 * terrain + .82 * near,
        .47 * terrain + .53 * mid, .77 * terrain + .23 * far)
      const rise = this.swingBase + (predicted - this.swingBase) * smooth(0, .22, t)
      const prediction = rise + (terrain - rise) * smooth(.74, .99, t)
      const plane = clamp(Math.max(terrain, prediction), position.y - .28, position.y + .36)
      // Follow rises early and postpone lowering until the foot clears the tread.
      const alpha = plane > this.ground ? ease(28, dt) : ease(18, dt)
      if (Number.isFinite(plane)) this.ground += (plane - this.ground) * alpha
      if (terrain < this.ground && Number.isFinite(terrain)) {
        this.ground += (terrain - this.ground) * smooth(.84, 1, t)
      }
      const floorY = Math.max(this.ground, this.swingBase - smooth(.36, .97, t) * .4)
      const heel = this.swingPitch * (1 - smooth(0, .54, t))
      const clearance = (.063 + .252 * run) * arc + (.027 + .135 * run) * Math.sin(tau * t) * arc
      this.goal.set(localX, floorY - position.y + .08 + clearance + .12 * Math.sin(heel), localZ)
      // A forced release on a turn starts at the previous ankle instead of
      // crossing the stance leg or popping to the standard trail position.
      this.goal.y += (this.previous.y - this.goal.y) * (1 - smooth(0, .215, t))
      pitch = heel + (.283 + .857 * run) * arc * (1 - smooth(.21, .71, t))
        - (.16 - .12 * run) * smooth(.75, 1, t)
      this.toe = this.swingToe * (1 - smooth(0, .54, t)) * (1 - smooth(.10, .35, t))
      // Let the heel clear before redirecting the shoe into a turn.
      footYaw += angle(this.swingYaw - yaw - footYaw) * (1 - smooth(0, .346, t))
      bank = this.bank * (1 - smooth(0, .346, t))
      const toeDrop = .13 * Math.sin(pitch) + .045 * Math.cos(pitch) +
        .07 * Math.sin(pitch + this.toe) + .035 * Math.cos(pitch + this.toe)
      const heelDrop = .08 * Math.cos(pitch) - .086 * Math.sin(pitch)
      if (Number.isFinite(terrain)) {
        const clearToe = (.05 + run * .051) * Math.sin(Math.PI * t)
        this.goal.y = Math.max(this.goal.y, Math.max(terrain, prediction) - position.y + Math.max(toeDrop, heelDrop) + clearToe)
      }
    }
    this.shoe.setFromEuler(this.orientation.set(pitch, footYaw, bank, 'YXZ'))
    if (hold) this.shoe.slerp(this.settleShoe, hold)
    this.lastAnkle.set(this.goal.x * c + this.goal.z * s, this.goal.y, this.goal.z * c - this.goal.x * s).add(position)
    this.lastPitch = pitch
    this.lastYaw = footYaw + yaw
    this.lastPhase = phase
    this.wasIdle = idle
    this.valid = true
  }
}
