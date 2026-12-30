import { Euler, MathUtils, Quaternion, Vector3, type Bone, type Group } from 'three'
import type { MotionFrame } from '../game/types'
import { angle, clamp, ease, Footfall, smooth, tau, type Stride } from './motionGait'
import { Limb } from './motionIK'
import { makeCup } from './motionCup'
import { LINKS } from './impactsRig'

type Bones = Record<string, Bone>
type Side = 'left' | 'right'
type Clip = 'gait' | 'air' | 'vault' | 'climb' | 'slide' | 'wallrun' | 'recover' | 'roll' | 'stumble'

const sides = ['left', 'right'] as const
const axisX = new Vector3(1, 0, 0)
const axisY = new Vector3(0, 1, 0)
const axisZ = new Vector3(0, 0, 1)
const poseJoints = [
  'hips', 'spine', 'chest', 'neck', 'head',
  ...sides.flatMap(side => ['Shoulder', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Shin', 'Foot', 'Toe']
    .map(name => side + name)),
]

function clipFor(frame: MotionFrame): Clip {
  switch (frame.action) {
    case 'jump': case 'fall': return 'air'
    case 'walk': case 'run': case 'idle': case 'land': return 'gait'
    default: return frame.action
  }
}

class SideRig {
  readonly sign: number
  readonly arm: Limb
  readonly leg: Limb
  readonly step: Footfall
  readonly fingers: Bone[] = []
  readonly handGoal = new Vector3()
  readonly footGoal = new Vector3()
  readonly shoulder: Bone
  readonly toe: Bone
  readonly lid: Bone
  readonly eye: Bone
  readonly thumb: Bone
  spread = 0
  constructor(bones: Bones, readonly name: Side) {
    const get = (key: string) => bones[name + key]
    this.sign = name === 'left' ? 1 : -1
    this.arm = new Limb(get('UpperArm'), get('Forearm'), get('Hand'), true)
    this.leg = new Limb(get('Thigh'), get('Shin'), get('Foot'), false)
    this.step = new Footfall(this.sign)
    this.shoulder = get('Shoulder')
    this.toe = get('Toe')
    this.lid = get('Lid')
    this.eye = get('Eye')
    this.thumb = get('Thumb1')
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
      for (let j = 1; j <= 3; j++) {
        const bone = get(finger + j)
        if (bone) this.fingers.push(bone)
      }
    }
  }
}

/** A small pose mixer with procedural locomotion and parametric stunt clips.
 * Transition sources are saved before physics. Reusing the rebound pose as a
 * motor target would feed every hit back into the following simulation step. */
export function createMotion(root: Group, bones: Bones) {
  const { hips, spine, chest, neck, head } = bones
  const limbs = sides.map(side => new SideRig(bones, side))
  const { cup, setTea, dispose } = makeCup(bones.rightHand)
  const targets: Record<string, Vector3> = {}
  for (const limb of limbs) {
    targets[limb.name + 'Hand'] = limb.handGoal
    targets[limb.name + 'Foot'] = limb.footGoal
  }
  const channels = poseJoints.map(name => ({
    bone: bones[name], last: new Quaternion(), start: new Quaternion(),
  }))
  const lastHips = new Vector3(), startHips = new Vector3()
  const stride: Stride = { phase: .135, length: 1.4, moving: 0, run: 0, idle: true, settleFirst: -1 }
  const lastRoot = new Vector3()
  const q = new Quaternion(), inverse = new Quaternion()
  const rotation = new Euler()
  const point = new Vector3(), chestOrigin = new Vector3()
  const chestRotation = new Quaternion()
  const hipRest = limbs[0].leg.lower.position.length() + limbs[0].leg.end.position.length() + .08
  let clip: Clip = 'gait', ready = false, transition = 0, elapsed = 0
  let slideRecovery = false
  let lastYaw = 0, turn = 0, speed = 0, previousSpeed = 0, acceleration = 0
  let landing = 0, landingVelocity = 0, height = 0, lastVertical = 0
  let lead = 1, hands = 0, wallPhase = 0, shout = 0
  let wallSide = 0, wallExit = 0
  let holding = false, carry = 0
  let fingerCurl = .19

  function reset() {
    ready = false
    elapsed = transition = turn = speed = previousSpeed = acceleration = 0
    landing = landingVelocity = lastVertical = hands = wallPhase = wallSide = wallExit = shout = 0
    stride.phase = .135
    stride.run = stride.moving = 0
    stride.idle = true
    lead = 1
    carry = 0
    fingerCurl = .19
    for (const rig of limbs) {
      rig.step.reset()
      rig.spread = 0
    }
  }

  const pose = (bone: Bone, x: number, y = 0, z = 0) => bone.rotation.set(x, y, z, 'ZXY')

  function sample(frame: MotionFrame, dt: number) {
    const next = clipFor(frame)
    if (ready && lastRoot.distanceToSquared(frame.position) > 1.9) reset()
    const fromSlide = ready && clip === 'slide' && next === 'gait'
    if (next !== clip || !ready) {
      slideRecovery = fromSlide
      transition = ready ? 0 : 1
      if (ready) {
        for (const ch of channels) ch.start.copy(ch.last)
        startHips.copy(lastHips)
      }
      if (next === 'air') {
        lead = Math.cos(stride.phase * tau) >= 0 ? 1 : -1
      }
      if (next === 'gait') {
        if (ready && clip === 'air') landingVelocity += clamp(-lastVertical * .47, .6, 6)
        for (const rig of limbs) rig.step.reset()
        // A roll comes up off the left toe with the right knee already
        // through. Finish that step before starting another heel strike.
        stride.phase = fromSlide ? 0 : ready && clip === 'roll' ? .46 - .13 * stride.run : lead > 0 ? .07 : .57
      }
      if (next === 'wallrun') wallPhase = 0
      clip = next
    }
    elapsed += dt
    const duration = clip === 'gait' ? (slideRecovery ? .155 : .14) :
      clip === 'recover' ? .26 : clip === 'slide' ? .092 : .115
    transition += dt / duration
    const yawRate = ready ? angle(frame.yaw - lastYaw) / dt : 0
    const delta = ready ? Math.hypot(frame.position.x - lastRoot.x, frame.position.z - lastRoot.z) : 0
    const actual = ready ? delta / dt : Math.hypot(frame.velocity.x, frame.velocity.z)
    turn += (clamp(yawRate, -6, 6) - turn) * ease(12, dt)
    speed += (Math.min(actual, 9) - speed) * ease(19, dt)
    acceleration += (clamp((speed - previousSpeed) / dt, -22, 22) - acceleration) * ease(15, dt)
    previousSpeed = speed
    lastRoot.copy(frame.position)
    lastVertical = frame.velocity.y
    lastYaw = frame.yaw
    wallPhase = (wallPhase + dt * 1.82) % 1
    if (clip === 'wallrun') {
      wallSide = frame.handSide === 'right' ? -1 : 1
      wallExit = .245
    } else {
      wallExit = Math.max(0, wallExit - dt)
    }
    if (clip === 'gait') {
      const stepSpeed = Math.max(speed, Math.abs(turn) * .17)
      const wasIdle = stride.idle
      stride.idle = (stepSpeed < .12 || frame.action === 'idle') && actual < .1 && Math.abs(yawRate) < .15
      // Finish the free foot's step before lifting the supporting foot to
      // return to neutral. Otherwise both soles can leave the ground at once.
      if (stride.idle && !wasIdle) stride.settleFirst = limbs[0].step.planted ? -1 : 1
      const rate = .9 + .21 * Math.min(2.4, stepSpeed) + .107 * clamp(stepSpeed - 2.4, 0, 4.6)
      stride.length = clamp(stepSpeed / rate, .63, 3.75)
      if (!stride.idle) {
        const travel = Math.max(delta, Math.abs(yawRate) * .17 * dt)
        stride.phase = (stride.phase + Math.min(.16, travel / stride.length)) % 1
      }
      stride.moving += (smooth(.03, 1.18, stepSpeed) - stride.moving) * ease(16, dt)
      stride.run += (smooth(2.65, 5.6, speed) - stride.run) * ease(16, dt)
      for (const rig of limbs) {
        rig.step.step(frame, stride, dt, fromSlide && rig.sign > 0 ? rig.footGoal : undefined)
      }
    }
    // Damped compression, with a finite velocity at contact and a small
    // rebound. Short substeps keep the spring stable on low frame rates.
    for (let remain = dt; remain > 0; remain -= .008) {
      const h = Math.min(remain, .008)
      landingVelocity -= (landing * 235 + landingVelocity * 19) * h
      landing += landingVelocity * h
    }
    shout += (clamp(frame.shout) - shout) * ease(23, dt)
  }

  function gait(frame: MotionFrame, dt: number) {
    const { phase, run, moving } = stride
    const cycle = tau * phase
    const breath = Math.sin(2.85 * elapsed)
    const rest = 1 - moving
    // Both soles stay flat at rest. Shift weight slowly between the hips
    // and counterbalance through the rib cage without anticipating a sprint.
    const shift = Math.sin(elapsed * 1.53) + .19 * Math.sin(elapsed * 2.74)
    const weight = Math.cos(cycle - 1.34 + .66 * run)
    const swing = Math.cos(cycle + .09) * moving
    const inertia = clamp(acceleration * (.0015 + .0045 * run), -.105, .115)
    const bank = -turn * (.009 + .024 * run)
    const limp=(frame.limp??0)*(.36+.64*moving)
    const dip=limp*(.5+.5*Math.cos(cycle-3.64))
    const pitch = .013 + .021 * moving + .244 * run + inertia + .55 * landing
    hips.position.x = (.026 - .013 * run) * weight * moving + rest * (.007 + .021 * shift) + limp*.044
    hips.position.z = rest * (-.013 + .005 * breath) - .20 * landing
    pose(hips, .012 + pitch * .16 + .02 * run,
      -(.076 + .049 * run) * swing - .028 * rest,
      bank * .27 + (.036 + .014 * run) * weight * moving + .019 * rest * shift)
    let maxHeight = hipRest
    for (const rig of limbs) {
      if (!rig.step.planted) continue
      point.copy(rig.leg.upper.position).applyQuaternion(hips.quaternion)
      const goal = rig.step.goal
      const dx = goal.x - point.x - hips.position.x
      const dz = goal.z - point.z - hips.position.z
      const reach = Math.sqrt(Math.max(.26, .856 ** 2 - dx * dx - dz * dz))
      maxHeight = Math.min(maxHeight, goal.y + reach - point.y)
    }
    const bounce = (.016 + .011 * run) * moving * Math.cos(2 * cycle - 2.34 + 2.64 * run)
    const compression = .010 + .054 * moving + .093 * run + .0025 * rest * breath + dip*.086
    const descent = Math.max(limbs[0].step.descent, limbs[1].step.descent)
    const y = Math.min(maxHeight, hipRest - compression + bounce - landing - descent)
    const wanted = frame.position.y + y
    if (!ready || transition <= dt / .14 + .00001) height = wanted
    // Damp the world-space pelvis before solving the legs to smooth the
    // controller's discrete stair ascent without unpinning the supporting foot.
    height += clamp((wanted - height) * ease(31, dt), -3.3 * dt, 2.42 * dt)
    hips.position.y = clamp(Math.min(height - frame.position.y, maxHeight), .55, .995)
    height = frame.position.y + hips.position.y
    pose(spine, pitch * .52 + .009 * breath, (.094 + .046 * run) * swing + turn * .023 + .019 * rest,
      bank * .55 - .032 * rest * shift - .16*dip)
    pose(chest, pitch * .32 - .015 * breath, (.069 + .104 * run) * swing + turn * .026 + .016 * rest,
      bank * .38 - (.052 + .015 * run) * weight * moving - .009 * rest * shift)
    // A brief look at the adjacent desk while waiting. Turn the eyes and
    // head back into the line of travel as soon as a step starts.
    const glance = rest * (.29 + .23 * Math.cos(elapsed * 1.31 - 1.24))
    pose(neck, -pitch * .45, -(.043 + .046 * run) * swing + turn * .021 - glance*.37, -bank * .35)
    pose(head, -pitch * .30 - shout * .11 + .022 * Math.sin(2 * cycle) * moving,
      -(.038 + .03 * run) * swing + turn * .021 - glance*.63,
      -.3 * bank + .019 * Math.sin(1.12 * elapsed))
    for (const rig of limbs) {
      const { arm, leg, sign: s, step } = rig
      const pump = Math.cos(cycle - .16) * s * moving
      const armLift = .055 + .027 * moving + .147 * run
      pose(rig.shoulder, 0, s * (.052 + .051 * run) * pump,
        s * (-.041 + .064 * moving + breath * .012 + .041 * Math.abs(pump)))
      pose(arm.upper, armLift + (.208 + .498 * run) * pump + s * (.027 + .012 * shift) * rest,
        s * (-.08 - .185 * run) * (1 - pump),
        s * (.124 - .026 * moving + .158 * run) - bank * .22)
      pose(arm.lower, -.158 - .102 * moving - .974 * run + (.066 + .224 * run) * pump)
      pose(arm.end, .042 * Math.cos(cycle - .54) * s * moving, s * .113, -s * .048)
      leg.origin.copy(leg.upper.position).applyQuaternion(hips.quaternion).add(hips.position)
      leg.parent.copy(hips.quaternion)
      leg.target.copy(step.goal)
      leg.orientation.copy(step.shoe)
      leg.solve(1, s * .084 + turn * .031, 0, step.planted ? 0 : .032)
      pose(rig.toe, step.toe)
    }
    hands = .21 + .469 * run + .076 * moving
  }

  function airborne(frame: MotionFrame) {
    const rise = smooth(-3.8, 4, frame.velocity.y)
    const apex = Math.sin(Math.PI * rise)
    const drop = smooth(3, 10, -frame.velocity.y)
    // Throw the leading knee and counter-rotate the shoulders. Both arms
    // open as the body floats over the apex, then reach for balance on landing.
    const reach = smooth(-3.9, -.2, frame.velocity.y)
    const spread = (.35 + .65 * apex) * (1 - drop)
    hips.position.set(0, .84 - .052 * apex, 0)
    pose(hips, .105 + .161 * reach + .152 * apex, (-.146 + .32 * apex) * lead, .058 * lead)
    pose(spine, .132 * reach + .056 * apex - .1 * drop, (.127 - .19 * apex) * lead, -.079 * lead)
    pose(chest, .049 * rise - .041, (.138 - .13 * apex) * lead)
    pose(neck, -.174 * reach - .089 * apex, -.071 * lead)
    pose(head, .19 * drop - .118 * reach - .101 * apex - shout * .1, -.07 * lead)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      const front = lead === s
      // Keep the wall-side elbow tucked until the departing root has
      // cleared enough space for the balancing arm to swing out again.
      const tuck = s === wallSide ? smooth(0, .205, wallExit) : 0
      pose(rig.shoulder, 0, .051 * lead, s * (.085 + .06 * apex))
      pose(arm.upper, (front ? .57 : -.65) * (1 - .68 * spread) + .16 * spread - .071 * drop,
        -.052 * s, s * (.59 + .81 * spread + .4 * drop) * (1 - .86 * tuck))
      pose(arm.lower, -.24 - .29 * (1 - spread) * rise - .55 * tuck)
      pose(arm.end, -.039, .083 * s, -.172 * s)
      // Open the knee before flexing the hip. Applying this roll after a
      // >90° flexion would cross the centreline and hide the leading leg.
      leg.upper.rotation.set(front ? -.66 - .82 * rise - .826 * apex : .03 + .31 * rise - .46 * drop,
        s * (.16 + (front ? .13 : -.21) * apex), s * (.075 + (front ? .105 : .213) * apex), 'YXZ')
      pose(leg.lower, front ? .66 + .65 * rise + .54 * apex : .43 + .71 * rise + .075 * apex)
      pose(leg.end, front ? .02 - .07 * rise : -.24 - .24 * rise)
    }
    hands = .092
  }

  function vault(frame: MotionFrame) {
    const { lerp } = MathUtils
    const side = frame.handSide === 'right' ? -1 : 1, t = frame.progress
    const across = Math.sin(Math.PI * t)
    const press = smooth(0, .35, t) * (1 - smooth(.63, 1, t))
    const sweep = smooth(.05, .31, t) * (1 - smooth(.69, .94, t))
    const peak = smooth(.204, .416, t) * (1 - smooth(.58, .784, t))
    const roll = .54 * across + .64 * press
    // Extend the supporting elbow at the peak and fold the shoes clear of
    // desktop clutter. Open the knees only once the feet cross the far edge.
    const push = smooth(.409, .50, t) * (1 - smooth(.556, .653, t))
    hips.position.set(-side * .138 * press, .835 - .354 * press + .077 * push, -.041 * press)
    pose(hips, .156, .28 * side * (t - .5), -side * roll)
    pose(spine, .095, .12 * side, .07 * side * press)
    pose(chest, .071, -.13 * side, .092 * side * press)
    pose(neck, -.087, -.071 * side, .322 * side * across)
    pose(head, -.074 - .072 * shout + .126 * press, -.033 * side, .346 * side * across)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      const support = s === side
      pose(rig.shoulder, 0, support ? -.22 * s : .047 * s, support ? -.07 * s : .12 * s)
      if (support) {
        pose(arm.upper, -.75 + 1.25 * t, .05 * s, .67 * s)
        pose(arm.lower, -.39)
        pose(arm.end, -.57, 0, .31 * s)
      } else {
        // Pump a closed fist close to the ribs, unless a cup grip supersedes it.
        pose(arm.upper, lerp(.28 - .56 * t, -.216, press), s * lerp(-.31, .624, press),
          s * lerp(.73, .165, press))
        pose(arm.lower, lerp(-.58, -1.951, press))
        pose(arm.end, .12 - .294 * press, s * (.14 + .148 * press), s * (-.18 + .168 * press))
      }
      // Tuck during the approach, then drive the high knee outward and let
      // the low leg sweep past it. Separate hip rotation from knee flexion
      // so the shoes remain staggered through the supporting hand plant.
      const kick = (support ? .56 - t : t - .56) * lerp(1, .5, peak)
      const tuck = -.54 - (support ? .763 : .927) * sweep
      const bend = .56 + 1.243 * sweep + (support ? .238 : .082)
      pose(leg.upper, lerp(tuck, support ? -1.256 : -1.4, peak) + kick,
        lerp(.175 * s, (support ? .059 : -.435) * side, peak),
        lerp(-.08 * side + .073 * s, (support ? -.015 : -.17) * side, peak))
      leg.upper.quaternion.premultiply(q.setFromAxisAngle(axisY, side * (support ? -.068 : -.356) * peak))
      pose(leg.lower, lerp(bend, support ? 1.14 : 1.317, peak))
      pose(leg.end, lerp(-.12, .07, peak) + .16 * kick, s * (support ? lerp(.146, -.12, peak) : .146))
    }
    hands = .14 + .926 * press
  }

  function climb(frame: MotionFrame) {
    const t = frame.progress
    const pull = smooth(.04, .54, t) * (1 - smooth(.615, 1, t))
    const step = smooth(.34, .67, t) * (1 - smooth(.72, 1, t))
    const clearance = smooth(.39, .565, t) * (1 - smooth(.642, .78, t))
    hips.position.set(0, .838 - .411 * Math.sin(Math.PI * t) + .046 * clearance, -.03)
    pose(hips, .174 + .081 * pull, -.117 * step)
    pose(spine, .28 + .32 * pull, .097 * step)
    pose(chest, .21 + .341 * pull)
    pose(neck, -.217 - .247 * pull)
    pose(head, -.233 - .17 * pull - .109 * shout)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      pose(rig.shoulder, 0, -.217 * s, -.052 * s)
      pose(arm.upper, -1.49 + 1.83 * t, 0, .34 * s)
      pose(arm.lower, -.547)
      pose(arm.end, .44)
      const tuck = s > 0 ? step : .4 * pull
      pose(leg.upper, -.48 - 1.28 * tuck, .26 * s * step, .23 * s * step)
      pose(leg.lower, .85 + .913 * tuck)
      pose(leg.end, -.32)
    }
    hands = .09
  }

  function wallrun(frame: MotionFrame) {
    const side = frame.handSide === 'right' ? -1 : 1
    const wall = frame.handTarget
      ? Math.abs(point.copy(frame.handTarget).sub(frame.position).applyAxisAngle(axisY, -frame.yaw).x) : .57
    hips.position.set(.048 * side, .811 + .04 * Math.cos(2 * tau * wallPhase), 0)
    pose(hips, .143, -.09 * side, .21 * side)
    pose(spine, .073, -.09 * side, -.12 * side)
    pose(chest, -.052, .1 * side, -.174 * side)
    pose(neck, -.11, .047 * side)
    pose(head, -.079 * shout, .08 * side, .13 * side)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      const swing = Math.cos(tau * wallPhase) * s * side
      pose(rig.shoulder, 0, .28 * side, .093 * s)
      pose(arm.upper, s === side ? .47 : .17 * swing, .16 * s, s * (s === side ? .215 : 1.33))
      pose(arm.lower, s === side ? -1.31 : -.33)
      pose(arm.end, .12, -.35 * s)
      if (s === side) {
        const push = smooth(.04, .168, wallPhase) * (1 - smooth(.336, .481, wallPhase))
        const sweep = .345 * Math.cos(tau * wallPhase - .305 * Math.sin(2 * tau * wallPhase))
        leg.origin.copy(leg.upper.position).applyQuaternion(hips.quaternion).add(hips.position)
        leg.parent.copy(hips.quaternion)
        const edge = wall - .096 * (1 - push)
        leg.target.set(s * (edge - .094), .315 - .074 * Math.sin(tau * wallPhase), sweep)
        leg.orientation.setFromEuler(rotation.set(.15, 0, s * 1.48, 'ZXY'))
        // A constrained ankle cannot always lie flush. Use the actual
        // projected sole to keep the toe out of the wall during toe-off.
        for (let i = 0; i < 3; i++) {
          leg.solve(1, -.39 * s, .61 * s)
          q.copy(leg.parent).multiply(leg.upper.quaternion).multiply(leg.lower.quaternion)
            .multiply(leg.end.quaternion)
          const heel = s * point.set(0, -.08, -.088).applyQuaternion(q).x
          const tip = s * point.set(0, -.08, .194).applyQuaternion(q).x
          const corner = .04 * Math.abs(point.copy(axisX).applyQuaternion(q).x)
          const error = edge - Math.max(heel, tip) - corner - leg.target.x * s
          if (Math.abs(error) < .002 || i === 2) break
          leg.target.x += s * error
        }
      } else {
        pose(leg.upper, -.622 - .666 * swing, -.14 * side, -.082 * side)
        pose(leg.lower, 1.173 + .32 * swing)
        pose(leg.end, -.335)
      }
    }
    hands = .15
  }

  function slide() {
    hips.position.set(-.027, .165, -.041)
    pose(hips, -.635, .09, -.076)
    pose(spine, -.32, -.17, -.039)
    pose(chest, -.21, -.15)
    pose(neck, .498, .11)
    pose(head, .335 - .078 * shout, .14)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      const brace = s < 0
      pose(rig.shoulder, 0, -.14 * s, -.04 * s)
      pose(arm.upper, brace ? .66 : -.21, -.117 * s, s * (brace ? .25 : .84))
      pose(arm.lower, brace ? -.272 : -.69)
      pose(arm.end, brace ? .81 : .15, 0, .413 * s)
      pose(leg.upper, brace ? -.88 : -1.50, .15 * s, .11 * s)
      pose(leg.lower, brace ? .14 : 1.54)
      pose(leg.end, brace ? .44 : .53)
    }
    hands = .071
  }

  function landingRoll(t: number) {
    const tuck = smooth(0, .24, t) * (1 - smooth(.76, 1, t))
    const theta = tau * smooth(.026, .974, t)
    hips.position.set(.042 * tuck, .602 - (.09 + .155 * Math.cos(theta)) * tuck, -.146 * Math.sin(theta))
    pose(hips, theta + .56 - .37 * tuck, -.183 * tuck, .21 * tuck)
    pose(spine, .228 + .314 * tuck, .14 * tuck)
    pose(chest, .27 + .25 * tuck, .11 * tuck)
    pose(neck, .238 + .184 * tuck)
    pose(head, .20 * tuck)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      pose(rig.shoulder, 0, -.32 * s, .152 * s)
      pose(arm.upper, -.99 - .46 * tuck, -.36 * s, .20 * s)
      pose(arm.lower, -.57 - 1.48 * tuck)
      pose(arm.end, -.27)
      pose(leg.upper, -1.55 - .561 * tuck, .076 * s, .12 * s)
      pose(leg.lower, 1.91 + .591 * tuck)
      pose(leg.end, -.5)
    }
    hands = .52
  }

  function forwardRoll(t: number, dive: boolean) {
    // Both versions spend about half a second rolling over the shoulder.
    // The sprint adds a long reach before the hands take the runner's weight.
    const u = dive ? (t - .235) / .765 : t
    const push = dive ? smooth(.04, .26, t) : 0
    const fly = push * (1 - smooth(.24, .48, t))
    const reach = dive ? smooth(.058, .24, t) * (1 - smooth(.23, .425, t)) : 0
    const plant = smooth(.04, .22, u) * (1 - smooth(.33, .42, u))
    const tuck = smooth(.13, .40, u) * (1 - smooth(.69, .95, u))
    const fold = smooth(.20, .35, u)
    const cross = smooth(.19, .35, u) * (1 - smooth(.48, .75, u))
    const step = smooth(.78, 1, u)
    const pitch = .30 + tau * smooth(.02, .96, u) - .16 * step
    const curl = .50 + .43 * tuck - .30 * step
    const trail = push * (1 - smooth(.37, .54, t))
    const strideOut = smooth(1.2, 5.1, speed)
    const settle = (1 - strideOut) * smooth(.735, .965, u)
    // Lift the chin to sight the landing, turn away from the right shoulder,
    // and round the back before the feet travel overhead.
    hips.position.set(-.052 * cross, .70 + .31 * push - .23 * smooth(.24, .43, t),
      -.105 * Math.sin(pitch) - .067 * fly)
    const launch = .30 + .86 * push + .73 * smooth(.225, .536, t)
    pose(hips, dive ? MathUtils.lerp(launch, pitch, smooth(.45, .49, t)) : pitch,
      -.17 * tuck, .48 * cross)
    pose(spine, MathUtils.lerp(.54 * curl + .15, .083, fly), .095 * tuck)
    pose(chest, MathUtils.lerp(.46 * curl + .117, .062, fly), .10 * tuck)
    pose(neck, .57 * tuck - .31 * fly - .12 * step, .27 * cross)
    pose(head, .41 * tuck - .26 * fly - .14 * step, .19 * cross)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      pose(rig.shoulder, 0, s * (.07 - .12 * tuck), s * (.055 - .08 * reach))
      const armPitch = -.95 - 1.18 * plant + .57 * fold * (plant - tuck) + (1.05 - .55 * s) * step
      pose(arm.upper, MathUtils.lerp(armPitch, -2.85, reach),
        .09 * s * tuck, s * (.16 - .30 * plant - .19 * reach + .06 * tuck))
      // Turn the forearm before extending the wrist to land palm first.
      const bend = -.48 - 1.53 * fold * tuck - .44 * plant * fold + .29 * reach - (.47 + .21 * s) * step
      arm.lower.rotation.set(bend, -1.42 * s * plant, 0, 'XYZ')
      pose(arm.end, -.12 * plant, 0, s * (.06 + 1.06 * plant))
      // Shorten the supporting leg's backswing if the roll loses momentum.
      // At walking pace the heel lands under the hips instead of kicking back.
      const kick = s * (.10 + .14 * trail + .31 * step) - (s > 0 ? .53 * settle : 0)
      pose(leg.upper, MathUtils.lerp(-1.28 - .81 * tuck + .39 * step, -.06, trail) + kick,
        .146 * s, .09 * s)
      pose(leg.lower, MathUtils.lerp(1.74 + .66 * tuck - .41 * step, .31 + .15 * s, trail))
      pose(leg.end, -.39 - .24 * step + (s > 0 ? .19 * settle : 0))
    }
    hands = .052 + .42 * tuck + .28 * step
  }

  function recover(frame: MotionFrame) {
    const stumble = frame.action === 'stumble'
    const t = frame.progress
    const down = stumble ? 0 : 1 - smooth(.65, .99, t)
    const fling = stumble ? Math.sin(Math.PI * t) : 1 - smooth(.23, .58, t)
    hips.position.set(.032 * down, .896 - .381 * down - .041 * fling, -.06 * down)
    pose(hips, .522 * down - .157 * fling, -.15 * down, -.114 * down)
    pose(spine, .446 * down + .174 * fling, .06 * down)
    pose(chest, .271 * down + .27 * fling, .095 * down)
    pose(neck, -.338 * down)
    pose(head, -.076 * down - .12 * fling)
    for (const rig of limbs) {
      const { arm, leg, sign: s } = rig
      const back = s < 0
      pose(rig.shoulder, 0, -.13 * s * down, .23 * s * fling)
      pose(arm.upper, .12 - 1.11 * down - .376 * fling, -.082 * s, s * (.21 + .584 * fling))
      pose(arm.lower, -.176 - .46 * fling - (back ? .02 : .29) * down)
      pose(arm.end, .34 * down)
      pose(leg.upper, -.3 - (back ? .24 : 1.879) * down + .27 * s * fling,
        s * .224 * down, s * (.063 + .16 * down))
      pose(leg.lower, .54 + (back ? 1.16 : 1.093) * down + .33 * fling)
      pose(leg.end, -.24 + (back ? -.255 : .14) * down)
    }
    hands = .104
  }

  function blend() {
    const mix = smooth(0, 1, transition)
    if (mix < 1) hips.position.lerp(startHips, 1 - mix)
    for (const ch of channels) {
      if (mix < 1) ch.bone.quaternion.slerp(ch.start, 1 - mix)
    }
    return mix
  }

  // Forward-kinematics frames for IK are kept relative to the actor rather
  // than transforming every node of the render scene on every solve.
  function updateOrigins() {
    chestRotation.copy(hips.quaternion)
    chestOrigin.copy(spine.position).applyQuaternion(chestRotation).add(hips.position)
    chestRotation.multiply(spine.quaternion)
    chestOrigin.add(point.copy(chest.position).applyQuaternion(chestRotation))
    chestRotation.multiply(chest.quaternion)
    for (const { arm, leg, shoulder } of limbs) {
      arm.parent.copy(chestRotation).multiply(shoulder.quaternion)
      arm.origin.copy(shoulder.position).applyQuaternion(chestRotation).add(chestOrigin)
      arm.origin.add(point.copy(arm.upper.position).applyQuaternion(arm.parent))
      leg.parent.copy(hips.quaternion)
      leg.origin.copy(leg.upper.position).applyQuaternion(leg.parent).add(hips.position)
    }
  }

  // During a shoulder roll the support migrates from boots to forearms, across
  // the back, and finally to the heels. Project the same capsules as the hit
  // solver, since a fixed-height pelvis would either float or pass through the
  // floor as the character turns over.
  function supportRoll(frame: MotionFrame) {
    root.updateWorldMatrix(true, true)
    // A hand or shoe can reach the next tread while the centre is still
    // easing up the last one. Never pull the body down across a drop.
    const base = root.matrixWorld.elements[13]
    const clearance = (p: Vector3) => {
      const floor = frame.groundAt(p.x, p.z, base + .33)
      return p.y - Math.max(base, floor)
    }
    let bottom = Infinity
    for (const link of LINKS) {
      const m = bones[link.name].matrixWorld
      const low = Math.min(clearance(point.copy(link.a).applyMatrix4(m)), clearance(point.copy(link.b).applyMatrix4(m)))
      // The outer sweater and heel corners extend past the collision cores.
      const cloth = link.name === 'chest' || link.name === 'head' ? .024 :
        link.name === 'spine' ? .025 : link.name.endsWith('Hand') ? .008 : 0
      bottom = Math.min(bottom, low - link.radius - cloth)
      // The back of the collar, shoulder seam and waistband protrude
      // beyond the capsules, especially with the right shoulder tucked.
      const side = Math.abs(m.elements[1])
      if (link.name === 'chest') {
        bottom = Math.min(bottom, clearance(point.set(0, .312, -.076).applyMatrix4(m)) - .026 * side,
          clearance(point.set(0, .063, -.155).applyMatrix4(m)),
          clearance(point.set(0, .137, -.129).applyMatrix4(m)) - .113 * side)
      } else if (link.name === 'neck') {
        bottom = Math.min(bottom, clearance(point.set(0, .093, -.101).applyMatrix4(m)) - .044 * side)
      } else if (link.name === 'spine') {
        bottom = Math.min(bottom, clearance(point.set(0, .032, -.161).applyMatrix4(m)) - .106 * side)
      } else if (link.name === 'hips') {
        bottom = Math.min(bottom, clearance(point.set(0, .119, -.144).applyMatrix4(m)) - .082 * side,
          clearance(point.set(0, .047, -.143).applyMatrix4(m)) - .072 * side)
      } else if (link.name.endsWith('Foot')) {
        const edge = .041 * side
        bottom = Math.min(bottom, clearance(point.set(0, -.08, -.082).applyMatrix4(m)) - edge,
          clearance(point.set(0, -.08, .12).applyMatrix4(m)) - edge)
      } else if (link.name.endsWith('Toe')) {
        bottom = Math.min(bottom, clearance(point.set(0, -.035, .065).applyMatrix4(m)) - .034 * side)
      }
    }
    const flight = frame.rollStyle === 'dive' ? smooth(.06, .16, frame.progress) *
      (1 - smooth(.38, .46, frame.progress)) : 0
    hips.position.y -= bottom * (bottom > 0 ? 1 - flight : 1)
  }

  function footContacts(rig: SideRig, frame: MotionFrame, mix: number) {
    const { sign: s, leg, toe } = rig
    const t = frame.progress
    const ankle = leg.endpoint(leg.target)
    const startX = ankle.x, startY = ankle.y, startZ = ankle.z
    const current = leg.orientation.copy(leg.parent).multiply(leg.upper.quaternion)
      .multiply(leg.lower.quaternion).multiply(leg.end.quaternion)
    let weight = 0
    if (slideRecovery && s > 0) {
      // The bent left leg bears the weight as the hips rise. Re-solve
      // after blending so the change in pelvis height cannot drag the shoe.
      ankle.copy(rig.step.goal)
      q.copy(current).slerp(rig.step.shoe, smooth(0, .4, transition))
      weight = 1
    } else if (clip === 'slide') {
      const straight = s < 0
      ankle.set(.129 * s, straight ? .117 : .087, straight ? .794 : .493)
      q.setFromEuler(rotation.set(straight ? -.58 : -.053, .124 * s, 0, 'YXZ'))
      weight = mix
    } else if (clip === 'recover' || clip === 'stumble') {
      const down = clip === 'stumble' ? .2 : smooth(0, .24, t) * (1 - smooth(.66, .98, t))
      const pitch = s < 0 ? 1.16 * down : 0
      const toeBend = -.762 * down
      pose(toe, s < 0 ? toeBend : 0)
      const heelLift = .13 * Math.sin(pitch) + .045 * Math.cos(pitch) +
        .07 * Math.sin(pitch + toeBend) + .035 * Math.cos(pitch + toeBend)
      ankle.set(s * (.111 + .045 * down), Math.max(.082, heelLift), (s < 0 ? -.433 : .274) * down)
      q.setFromEuler(rotation.set(pitch, .16 * down * s, 0, 'YXZ'))
      weight = mix
    } else if (clip === 'climb' && frame.handTarget) {
      // Leading knee rises *before* it crosses the lip. The trailing shoe
      // clears the ledge on a separate arc, after the elbow press.
      const front = rig.name === frame.handSide
      const ledge = frame.handTarget.y - frame.position.y
      const lift = smooth(front ? .17 : .32, front ? .517 : .67, t)
      const bringIn = smooth(front ? .375 : .606, front ? .62 : .875, t)
      const close = smooth(.74, 1, t)
      const kneeLift = front ? 0 : .133 * smooth(.433, .586, t) * (1 - smooth(.707, .843, t))
      const clearance = (front ? .135 : .119) * Math.sin(lift * Math.PI) + kneeLift
      const z = -.211 - .081 * Math.sin(lift * Math.PI) - .32 * kneeLift + (front ? .438 : .228) * bringIn
      const spot = Math.max(-.195, ledge - .68) * (1 - lift) + Math.min(.135, ledge) * lift
      ankle.set(s * (.116 + (front ? .074 : .053) * Math.sin(t * Math.PI)),
        .102 + spot + clearance, z * (1 - close))
      const pitch = .297 * (1 - lift)
      q.setFromEuler(rotation.set(pitch, .114 * s, 0, 'YXZ'))
      weight = mix
    }
    if (weight > 0) {
      ankle.x = startX + (ankle.x - startX) * weight
      ankle.y = startY + (ankle.y - startY) * weight
      ankle.z = startZ + (ankle.z - startZ) * weight
      current.slerp(q, weight)
    }
    // Blending rotations across a large change of height (for example a
    // sprint into a slide) can send an otherwise legal shoe below the floor.
    // Re-project both the heel and the two articulated parts of the sole.
    // An ankle hanging back over a drop can hit the ledge even after its
    // centre of mass clears. Pull that trailing heel underneath the body.
    if (clip === 'air' && frame.velocity.y < 0 && ankle.z < -.095) {
      const rear = point.copy(ankle)
      rear.z -= .147
      rear.applyQuaternion(root.quaternion).add(frame.position)
      const drop = frame.groundAt(rear.x, rear.z, frame.position.y + .72) - frame.position.y
      if (drop > .015) {
        const gather = smooth(.015, .25, drop)
        ankle.z += (-.095 - ankle.z) * gather
        ankle.y += .087 * gather * smooth(-.095, -.343, startZ)
        weight = 1
      }
    } else if (clip === 'air' && frame.velocity.y < 0 && ankle.z > .058) {
      // During a drop into a narrow landing, draw the lead toe back if it
      // would cross the next raised platform before the capsule stops.
      const front = point.copy(ankle)
      front.z += .26
      front.applyQuaternion(root.quaternion).add(frame.position)
      const lip = frame.groundAt(front.x, front.z, frame.position.y + .91) - frame.position.y
      if (lip > .012) {
        const gather = smooth(.012, .139, lip)
        ankle.z += (.058 - ankle.z) * gather
        weight = 1
      }
    }
    const probe = point.copy(ankle).applyQuaternion(root.quaternion).add(frame.position)
    let y = frame.groundAt(probe.x, probe.z, frame.position.y + .218) - frame.position.y
    if (!Number.isFinite(y)) y = -5
    const heel = point.set(0, -.08, -.087).applyQuaternion(current).y
    const ball = point.set(0, -.045, .13).applyQuaternion(current).y
    const tip = ball + point.set(0, -.035, .07).applyQuaternion(toe.quaternion).applyQuaternion(current).y
    // Pick up the extended heel as the right leg folds underneath him.
    const lift = slideRecovery && s < 0 ? .066 * Math.sin(Math.PI * transition) : 0
    const minimum = y - Math.min(heel, tip, ball - .035) + .003 + lift
    if (minimum > ankle.y) {
      ankle.y = minimum
      weight = 1
    }
    if (weight > 0) leg.solve(1, s * .159)
  }

  function reach(rig: SideRig, frame: MotionFrame, mix: number) {
    const { arm, sign: s } = rig
    const { handTarget: contact, progress: t } = frame
    if (clip === 'slide' && s < 0) {
      arm.target.set(-.359, Math.max(.051, arm.origin.y - .33), arm.origin.z + .018)
      arm.orientation.setFromAxisAngle(axisZ, -Math.PI / 2).multiply(q.setFromAxisAngle(axisX, -1.39))
      arm.solve(mix, .59)
      return mix
    }
    if (!contact || (clip !== 'climb' && rig.name !== (frame.handSide ?? 'left'))) return 0
    arm.target.copy(contact).sub(frame.position).applyQuaternion(inverse)
    let weight = 0
    if (clip === 'vault' || clip === 'climb') {
      if (clip === 'climb' && rig.name !== (frame.handSide ?? 'left')) arm.target.x += .42 * s
      // The target is the palm. Stop the wrist just before it and rotate the
      // hand so fingers point down the desk and the palmar surface faces down.
      // Push away before the wrist would have to bend past its hard limit.
      const release = clip === 'climb' ? .151 * smooth(.386, .664, t) : .168 * smooth(.502, .655, t)
      const approach = clip === 'climb' ? 1 - smooth(.064, .19, t) : 0
      arm.target.y += (clip === 'vault' ? .025 : .03) + release + .098 * approach
      arm.target.z -= .064 + .126 * approach
      arm.orientation.setFromAxisAngle(axisZ, s * Math.PI / 2).multiply(q.setFromAxisAngle(axisX, -1.42))
      if (clip === 'vault') arm.orientation.premultiply(q.setFromAxisAngle(axisY, -.247 * s))
      weight = clip === 'climb' ? smooth(0, .139, t) * (1 - smooth(.59, .77, t)) :
        smooth(.06, .31, t) * (1 - smooth(.58, .854, t))
      if (clip === 'climb') mix = smooth(0, .096, t)
      arm.solve(weight * mix, -.47 * s, 0, clip === 'vault' ? .016 : .045)
    } else if (clip === 'wallrun') {
      const approach = 1 - smooth(.077, .173, t)
      const pull = smooth(.76, .925, t)
      arm.target.x -= s * (.027 + .28 * approach + .245 * pull)
      arm.target.y += .05
      arm.orientation.setFromAxisAngle(axisZ, s * Math.PI)
      weight = 1 - smooth(.89, 1, t)
      arm.solve(weight * mix, 1.04 * s, 1.21 * s)
    }
    return weight * mix
  }

  function grip(arm: Limb, frame: MotionFrame, dt: number) {
    const busy = clip === 'climb' || clip === 'roll' || clip === 'recover' ||
      (clip === 'wallrun' || clip === 'vault') && frame.handSide === 'right'
    const required = holding && !busy
    carry += ((required ? 1 : 0) - carry) * (ready ? ease(24, dt) : 1)
    cup.visible = required && carry > .2
    if (!required || carry < .002) return 0
    const vault = clip === 'vault' ? Math.sin(frame.progress * Math.PI) : 0
    const swing = .029 * stride.moving * Math.cos(stride.phase * tau)
    arm.target.set(-.052 - .29 * vault, -.172 + swing + .152 * vault, .289 + swing)
    arm.target.add(arm.origin)
    arm.orientation.setFromAxisAngle(axisX, -Math.PI / 2)
    arm.solve(carry, .31)
    // Keep the lid level at the centre of his hand, with a tiny counter-lean
    // when cornering. A later physical hit moves the whole grip together.
    cup.quaternion.copy(arm.parent).multiply(arm.upper.quaternion)
      .multiply(arm.lower.quaternion).multiply(arm.end.quaternion).invert()
      .multiply(q.setFromAxisAngle(axisZ, turn * .018))
    return carry
  }

  function finish(frame: MotionFrame, mix: number, dt: number) {
    if (clip === 'roll') supportRoll(frame)
    updateOrigins()
    inverse.copy(root.quaternion).invert()
    const blink = smooth(.075, .012, Math.abs((elapsed + 1.56) % 3.75 - 2.52))
    const syllable = .68 + .32 * Math.sin(26 * elapsed)
    if (bones.jaw) pose(bones.jaw, shout * (.203 + .112 * syllable) + .014 * stride.run)
    fingerCurl += (hands - fingerCurl) * ease(19, dt)
    for (const rig of limbs) {
      const { arm, leg, sign: s, thumb } = rig
      if (clip !== 'roll' && clip !== 'wallrun' && (clip !== 'gait' || mix < 1)) {
        footContacts(rig, frame, mix)
      }
      const held = s < 0 ? grip(arm, frame, dt) : 0
      const brace = held || reach(rig, frame, mix)
      const curl = fingerCurl * (1 - brace) + .964 * held
      rig.spread += ((held ? 0 : brace) - rig.spread) * ease(44, dt)
      const spread = rig.spread
      if (rig.lid) rig.lid.scale.y = 1 - .96 * blink
      if (rig.eye) pose(rig.eye, -.022 * Math.sin(1.18 * elapsed), .043 * turn)
      if (thumb) pose(thumb, .17 + curl * .27 - .31 * spread, s * (-.15 + .42 * spread),
        s * (-.29 * curl + .23 * spread))
      for (let i = 0; i < rig.fingers.length; i++) {
        const joint = i % 3
        const amount = curl * (joint === 0 ? .84 : joint === 1 ? 1.08 : .73)
        const fan = joint === 0 ? (i / 3 - 1.5) * .156 : 0
        pose(rig.fingers[i], .013 * (i - 5) * (1 - curl) * (1 - spread) + fan * spread, 0, -s * amount)
      }
      arm.endpoint(rig.handGoal)
      if (brace > 0) rig.handGoal.lerp(arm.target, brace)
      leg.endpoint(rig.footGoal)
      if (clip === 'gait' || (clip === 'wallrun' && rig.name === frame.handSide)) {
        rig.footGoal.lerp(leg.target, mix)
      }
      rig.handGoal.applyQuaternion(root.quaternion).add(frame.position)
      rig.footGoal.applyQuaternion(root.quaternion).add(frame.position)
    }
    for (const ch of channels) ch.last.copy(ch.bone.quaternion)
    lastHips.copy(hips.position)
    ready = true
  }

  function step(frame: MotionFrame, dt: number) {
    dt = clamp(dt, .0001, .08)
    sample(frame, dt)
    for (const rig of limbs) pose(rig.toe, 0)
    switch (clip) {
      case 'gait': gait(frame, dt); break
      case 'air': airborne(frame); break
      case 'wallrun': wallrun(frame); break
      case 'slide': slide(); break
      case 'vault': vault(frame); break
      case 'climb': climb(frame); break
      case 'roll':
        if (frame.rollStyle) forwardRoll(frame.progress, frame.rollStyle === 'dive')
        else landingRoll(frame.progress)
        break
      case 'recover': case 'stumble': recover(frame); break
    }
    finish(frame, blend(), dt)
  }

  const setCup = (held: boolean) => { holding = held }
  return { step, reset, targets, setCup, setTea, cup, dispose }
}
