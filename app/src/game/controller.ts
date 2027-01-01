import { COFFEE_SPEED } from './shift'
import { PERFECT_NEAR, PERFECT_FAR, VAULT_RANGE, RUSH_SPEED } from './rush'
import { Vector3 } from 'three'
import type { Action, Box, Controller, Input, MotionFrame, MoveEvent, Point } from './types'
import { clamp, HEIGHT, LOW_HEIGHT, makeWorld, RADIUS, span, STEP, surface, touches } from './controllerWorld.ts'
import type { Solid } from './controllerWorld.ts'

// m, m/s, s. At full speed a held jump travels just under five metres.
const WALK = 2.3
export const RUN = 6.8
const JUMP = 6.6, RISE_GRAVITY = 17.5, DROP_GRAVITY = 21
const BUFFER = .14, COYOTE = .105
const SOLE = .095
const STANCE = .205
const GRIP_HEIGHT = 1.48
const GRIP_DISTANCE = .50
const SLOPE_RISE = .05 // greatest uphill displacement within a single substep
const WALL_OFFSET = .57
const DUCK_TIME = .08
const TIMING = { slide: .76, roll: .56, stumble: .36, recover: 1.18, wallrun: .9 }
const ROLL_TIME = {forward: .61, dive: .76}
const ROLL_EXIT = .85
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
function smooth(t: number) {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

type Traverse = {
  kind: 'vault' | 'climb'
  start: Vector3
  dx: number; dz: number; endY: number; top: number
  up: number; down: number
  duration: number; elapsed: number
}
type WallRun = {
  kind: 'wallrun'
  wall: Solid; normal: Vector3; fx: number; fz: number
  duration: number; elapsed: number
}
type Timed = {
  kind: 'slide' | 'roll' | 'stumble' | 'recover'
  duration: number; elapsed: number
}
type Move = Traverse | WallRun | Timed

// The hands stay fixed in world space while the root clears the edge. Sample
// the same curve for clearance tests and for driving the skinned character.
function sampleTraversal(m: Traverse, t: number, out: Vector3) {
  const u = m.kind === 'climb' ? smooth((t - .22) / .78) : t
  const y = m.kind === 'climb' ? m.start.y + (m.top - m.start.y) * smooth(t / .72)
    : t < m.up ? m.start.y + (m.top - m.start.y) * smooth(t / m.up)
    : t > m.down ? m.top - (m.top - m.endY) * smooth((t - m.down) / (1 - m.down))
    : m.top
  return out.set(m.start.x + m.dx * u, y, m.start.z + m.dz * u)
}

type Actor = {x:number;y:number;z:number;speed:number;yaw:number}
export function createController(boxes: readonly Box[], emit: (event: MoveEvent) => void, actor?:()=>Actor): Controller {
  let world = makeWorld(boxes)
  const p = new Vector3(), v = new Vector3()
  const scratch = new Vector3()
  const frame: MotionFrame = {
    position: new Vector3(), velocity: v, yaw: Math.PI, grounded: true,
    action: 'idle', progress: 0, shout: 0,
    groundAt: (x, z, maxY = p.y + .34) => world.ground(x, z, maxY),
  }
  let move: Move | undefined
  let jumpBuffer = 0, slideBuffer = 0, coyote = 0, airborne = 0, landing = 0
  let rollBuffer = 0, rollCooldown = 0
  let hitCooldown = 0, stepDistance = 0, stairOffset = 0
  let slideHeld = false, wallSpent = false, shortJump = false
  let armed: Solid | undefined, perfect = false
  const speed = () => Math.hypot(v.x, v.z)
  const low = () => move?.kind === 'slide' || move?.kind === 'roll'
  const clearToStand = () => !world.blocked(p.x, p.y + LOW_HEIGHT, p.z, HEIGHT - LOW_HEIGHT)

  // A tap on the slide-jump prompt can arrive just before the leading edge
  // of the bench. Stay tucked until the far edge clears the runner's head.
  function lowBeamAhead() {
    const pace = speed()
    if (pace < .1) return false
    const fx = v.x / pace, fz = v.z / pace
    for (const b of world.near(p.x + fx, p.z + fz)) {
      if (b.kind !== 'low' || b.bottom >= p.y + HEIGHT || b.top <= p.y + LOW_HEIGHT) continue
      const hit = span(b, p.x, p.z, fx, fz)
      if (hit && hit.enter <= 1.8) return true
    }
    return false
  }

  function setMove(next?: Move) {
    move = next
    armed = frame.vaultDistance = undefined
    frame.rollStyle = undefined
    frame.handTarget = undefined
    frame.handSide = undefined
    frame.wallNormal = undefined
    if (next) {
      frame.action = next.kind
      frame.progress = 0
      rollBuffer = jumpBuffer = slideBuffer = coyote = stepDistance = landing = 0
    }
  }

  function reset(point: Point, yaw = Math.PI) {
    setMove()
    p.set(...point)
    v.set(0, 0, 0)
    // A high debug drop may otherwise spawn with the head in the ceiling,
    // causing a horizontal depenetration the entire width of the building.
    let ceiling = Infinity
    for (const b of world.near(p.x, p.z)) {
      if (b.bottom > p.y && touches(b, p.x, p.z, RADIUS)) ceiling = Math.min(ceiling, b.bottom)
    }
    const ground = world.ground(p.x, p.z, p.y + .01, SOLE)
    p.y = Math.max(ground, Math.min(p.y, ceiling - HEIGHT))
    frame.position.copy(p)
    frame.yaw = yaw
    frame.grounded = Math.abs(ground - p.y) < .01
    frame.action = frame.grounded ? 'idle' : 'fall'
    frame.progress = frame.shout = 0
    if (ceiling < p.y + HEIGHT && ceiling >= p.y + LOW_HEIGHT) {
      setMove({ kind: 'slide', duration: TIMING.slide, elapsed: TIMING.slide })
    }
    jumpBuffer = slideBuffer = airborne = landing = coyote = 0
    rollBuffer = rollCooldown = 0
    hitCooldown = stepDistance = stairOffset = 0
    slideHeld = wallSpent = shortJump = false
  }

  function timed(kind: Timed['kind'], strength: number) {
    setMove({ kind, duration: TIMING[kind], elapsed: 0 })
    emit({ type: kind, strength })
  }

  function startRoll(input: Input) {
    const pace = speed(), intent = Math.hypot(input.x, input.z)
    // Commit along the incoming velocity. From a standstill use the stick
    // direction, or the avatar's facing if the player just taps Roll.
    const fx = pace > 1 ? v.x / pace : intent > .1 ? input.x / intent : Math.sin(frame.yaw)
    const fz = pace > 1 ? v.z / pace : intent > .1 ? input.z / intent : Math.cos(frame.yaw)
    if (world.blocked(p.x + .48 * fx, p.y + STEP, p.z + .48 * fz, LOW_HEIGHT - STEP)) return false
    let dive = input.sprint && pace >= 4.2
    // A dive stays extended until hand contact. Fold immediately instead
    // if a low desk or divider would obstruct that part of the move.
    for (let d = .25; dive && d < pace * .34 + .75; d += .25) {
      if (world.blocked(p.x + d * fx, p.y + STEP, p.z + d * fz, HEIGHT - STEP)) dive = false
    }
    const style = dive ? 'dive' : 'forward'
    const duration = ROLL_TIME[style]
    // A push from rest covers about 1.4 m, just under walking the same
    // interval. Neither repeated rolls nor rolling while hurt grants speed.
    const launch = clamp(pace, 3.68 * (1 - (input.penalty ?? 0)), RUN * RUSH_SPEED)
    v.set(fx * launch, 0, fz * launch)
    setMove({kind:'roll', duration, elapsed:0})
    frame.rollStyle = style
    rollCooldown = duration + .25
    emit({type:'roll', rollStyle:style, strength:Math.min(1, launch / RUN)})
    return true
  }

  // External impulses (N·s) also drive the root; the hit bone's angular
  // response is handled separately by the articulated body.
  function knock(impulse: Vector3) {
    const force = impulse.length()
    if (force < .001) return
    const down = force > 23
    v.x = v.x * .27 + impulse.x / 11
    v.z = v.z * .27 + impulse.z / 11
    if (force >= 9 && (!low() || clearToStand())) {
      timed(down ? 'recover' : 'stumble', Math.min(1, force / 28))
      hitCooldown = down ? 1.2 : .75
    }
  }

  function face(x: number, z: number, dt: number) {
    if (Math.abs(x) + Math.abs(z) < .02) return
    const a = Math.atan2(x, z) - frame.yaw
    const turn = Math.atan2(Math.sin(a), Math.cos(a))
    frame.yaw += clamp(turn * ease(19, dt), -11 * dt, 11 * dt)
  }

  // Pick one surface for a fresh press. A held key may still grab a ledge,
  // but cannot pay for another vault on the far side of this desk.
  function approach(input:Input) {
    frame.vaultDistance=undefined
    const length=Math.hypot(input.x,input.z)
    const exitingRoll=move?.kind==='roll'&&frame.progress>=.65&&clearToStand()
    if(!input.sprint||length<.1||!frame.grounded||(move&&!exitingRoll))return
    const fx=input.x/length,fz=input.z/length
    if(v.x*fx+v.z*fz<=3.25)return
    let nearest=VAULT_RANGE, candidate:Solid|undefined
    for(const b of world.near(p.x+fx*1.8,p.z+fz*1.8)){
      const rise=b.top-p.y
      if(rise<.3||b.bottom>=p.y+HEIGHT||b.ramp)continue
      const hit=span(b,p.x,p.z,fx,fz)
      if(!hit||hit.enter>nearest)continue
      nearest=hit.enter
      candidate=nearest>.46&&rise<=1.17&&hit.exit-nearest<=2.05&&
        (b.kind==='desk'||b.kind==='obstacle'||b.kind==='rail')?b:undefined
    }
    // Don't advertise a vault if the runner reaches its lip before the
    // roll's foot plant. The timing grade still belongs to the actual tap.
    if(exitingRoll&&nearest<=.46+speed()*(move!.duration*ROLL_EXIT-move!.elapsed))return
    if(candidate)frame.vaultDistance=nearest
    return candidate
  }

  function startTraversal(fx: number, fz: number, sprint: boolean, grip: boolean) {
    let support: Solid | undefined
    let near = frame.grounded ? 1.24 : GRIP_DISTANCE, far = 0
    for (const b of world.near(p.x, p.z)) {
      const rise = b.top - p.y
      // A held jump can miss a case top by only a shoe at the apex.
      // Catch the upper lip before the torso collides on the descent.
      if (rise < (frame.grounded ? .30 : .04) || rise > GRIP_HEIGHT) continue
      if (!(grip && b.canStand) && !(sprint && (b.kind === 'desk' || b.kind === 'rail' || b.kind === 'obstacle'))) continue
      // Let an ordinary jump carry through the apex when it clears the lip.
      // Only catch a missed ledge or a lip too high to clear ballistically.
      if (!frame.grounded && v.y > 0 && (rise < v.y * v.y / (2 * RISE_GRAVITY) || (rise > 1 && v.y > .35))) continue
      const hit = span(b, p.x, p.z, fx, fz)
      if (!hit || hit.enter > near) continue
      near = hit.enter
      far = hit.exit
      support = b
    }
    if (!support) return false
    const depth = far - near
    const fast = sprint && v.x * fx + v.z * fz > 3.25
    const pressed=armed===support
    const climb = !pressed && grip && support.canStand && near <= (jumpBuffer > 0 ? .76 : GRIP_DISTANCE) && depth >= .39
    const vault = pressed && fast && near > .46 && depth <= 2.05 && support.top - p.y <= 1.17
      && (support.kind === 'desk' || support.kind === 'rail' || support.kind === 'obstacle')
    if (!vault && !climb) return false

    let dist = vault ? far + 1.12 : near + Math.min(depth / 2, .45)
    // Counters with upper cabinets sometimes only have room on the lip.
    if (climb && world.blocked(p.x + fx * dist, support.top, p.z + fz * dist, HEIGHT)) dist = near + .14
    let dx = fx * dist, dz = fz * dist
    if (climb) {
      // Keep the stance on the top even on diagonal and corner approaches.
      dx = clamp(p.x + dx, support.x0 + .14, support.x1 - .14) - p.x
      dz = clamp(p.z + dz, support.z0 + .14, support.z1 - .14) - p.z
    }
    const endY = world.ground(p.x + dx, p.z + dz, support.top + .01, SOLE)
    if (vault && Math.abs(endY - p.y) > .45) return false
    const arc: Traverse = {
      kind: vault ? 'vault' : 'climb', start: p.clone(), dx, dz, endY,
      top: support.top + (vault ? .03 : 0),
      up: Math.max(.08, (near - .08) / dist), down: (far + .12) / dist,
      duration: vault ? perfect ? clamp(dist / (clamp(speed(),5.65,RUN*RUSH_SPEED)*1.22), .34, .62)
        : clamp(dist / clamp(speed(), 5.65, RUN*RUSH_SPEED), .42, .76) : .64,
      elapsed: 0,
    }
    // Never tunnel through a monitor, adjoining desk, divider, ceiling, etc.
    const samples = Math.ceil(Math.max(dist, arc.top - p.y) / .075)
    for (let i = 1; i <= samples; i++) {
      sampleTraversal(arc, i / samples, scratch)
      if (world.blocked(scratch.x, scratch.y, scratch.z, HEIGHT, support)) return false
    }
    if (world.blocked(scratch.x, scratch.y, scratch.z, HEIGHT)) return false

    const palmDistance = vault ? (near + far) / 2 + .15
      : support.top - p.y < .65 ? Math.max(.48, near + .07) : Math.max(.60, near + .10)
    const x = p.x + fx * palmDistance, z = p.z + fz * palmDistance
    const lateral = vault ? .35 : .28
    const left = touches(support, x + fz * lateral, z - fx * lateral, 0)
    const side = left ? lateral : -lateral
    const padx = Math.min(.07, support.w / 2), padz = Math.min(.07, support.d / 2)
    setMove(arc)
    frame.handTarget = new Vector3(
      clamp(x + fz * side, support.x0 + padx, support.x1 - padx), support.top,
      clamp(z - fx * side, support.z0 + padz, support.z1 - padz),
    )
    frame.handSide = left ? 'left' : 'right'
    frame.grounded = false
    emit({ type: arc.kind, perfect:pressed&&perfect, point: frame.handTarget.clone(), strength: Math.min(1, speed() / RUN) })
    return true
  }

  function traverse(m: Traverse, input: Input, dt: number) {
    const t = Math.min(1, m.elapsed / m.duration)
    sampleTraversal(m, t, scratch)
    v.subVectors(scratch, p).multiplyScalar(1 / dt)
    p.copy(scratch)
    face(m.dx, m.dz, dt)
    frame.progress = t
    if (t === 1) {
      v.set(m.dx, 0, m.dz).multiplyScalar(m.kind === 'vault' ? 1 / m.duration : 0)
      setMove()
      frame.grounded = true
      wallSpent = false
      airborne = 0
      landing = .12
      emit({ type: 'land', strength: m.kind === 'vault' ? .4 : .1 })
      // A fresh tap on the downswing belongs to the next desk if it's
      // already in range at foot plant. Before the cue it can't earn gold.
      // With open ground ahead the same buffer still fires a normal jump.
      if (m.kind === 'vault' && jumpBuffer > 0) {
        armed = approach(input)
        if (armed) {
          perfect = false
          jumpBuffer = 0
          frame.vaultDistance = undefined
        }
      }
    }
  }

  function catchWall(input: Input) {
    if (wallSpent || !input.sprint || speed() < 3.15 || airborne > .4) return false
    for (const b of world.near(p.x, p.z)) {
      if (b.kind !== 'wall' || b.top < p.y + 1.45) continue
      const alongX = b.w > b.d
      const axis = alongX ? 'x' : 'z', side = alongX ? 'z' : 'x'
      const offset = p[side] - b[side]
      const dist = Math.abs(offset) - (alongX ? b.d : b.w) / 2
      if (dist < RADIUS - .01 || dist > 1.15 || Math.abs(input[axis]) < .65
        || v[axis] * input[axis] < 2.65 || Math.sign(offset) * input[side] > .4) continue
      const sign = Math.sign(v[axis])
      const half = (alongX ? b.w : b.d) / 2
      if (Math.abs(p[axis] - b[axis]) > half || (p[axis] - b[axis]) * sign > half - .9) continue
      const normal = new Vector3()
      normal[side] = Math.sign(offset)
      const fx = alongX ? sign : 0, fz = alongX ? 0 : sign
      setMove({ kind: 'wallrun', wall: b, normal, fx, fz, duration: TIMING.wallrun, elapsed: 0 })
      wallSpent = true
      frame.grounded = false
      frame.wallNormal = normal
      frame.handTarget = new Vector3()
      frame.handSide = normal.z * fx - normal.x * fz > 0 ? 'left' : 'right'
      v.y = Math.max(1.1, 4.95 - airborne * 12)
      emit({ type: 'wallrun', strength: .85 })
      return true
    }
    return false
  }

  function wallStep(m: WallRun, input: Input, dt: number) {
    const { wall: b, normal: n, fx, fz } = m
    const kick = jumpBuffer > 0 && m.elapsed > .10
    const end = Math.abs(p.x - b.x) > b.w / 2 && fx !== 0 || Math.abs(p.z - b.z) > b.d / 2 && fz !== 0
    if (kick || m.elapsed >= m.duration || end || !input.sprint || input.x * n.x + input.z * n.z > .55) {
      v.set(fx * 5.55, kick ? 4.35 : v.y, fz * 5.55).addScaledVector(n, kick ? 4.4 : .9)
      if (kick) {
        jumpBuffer = 0
        airborne = 0
        shortJump = false
        emit({ type: 'walljump', strength: 1 })
      }
      setMove()
      return
    }
    const distance = n.x ? Math.abs(p.x - b.x) - b.w / 2 : Math.abs(p.z - b.z) - b.d / 2
    const lateral = clamp((WALL_OFFSET - distance) * 21, -4.2, 4.2)
    v.set(fx * RUN, v.y - 9.6 * dt, fz * RUN).addScaledVector(n, lateral)
    face(fx, fz, dt)
  }

  function steer(input: Input, dt: number) {
    const active = Math.abs(input.x) + Math.abs(input.z) > .02
    const grounded = frame.grounded
    if (move?.kind === 'wallrun') {
      wallStep(move, input, dt)
      return
    }
    if (move?.kind === 'stumble' || move?.kind === 'recover') {
      const drag = Math.exp(-6.5 * dt)
      v.x *= drag
      v.z *= drag
      return
    }
    if (low()) {
      // A committed slide can be steered gently. If the ceiling is still
      // low when it finishes, allow crawling out instead of popping upright.
      const trapped = move!.elapsed >= move!.duration
      const drag = frame.rollStyle === 'dive' ? 1.9 : frame.rollStyle === 'forward' ? 4.65 * (1 - (input.penalty ?? 0))
        : move?.kind === 'roll' ? 7.1 : 4.5
      const pace = Math.max(0, speed() - drag * dt)
      const steer = active ? ease(trapped ? 10 : 1.8, dt) : 0
      const scale = pace / Math.max(.01, speed()) * (1 - steer)
      v.x = v.x * scale + input.x * (trapped ? WALK : pace) * steer
      v.z = v.z * scale + input.z * (trapped ? WALK : pace) * steer
      face(v.x, v.z, dt)
      return
    }

    const multiplier = input.rush && input.sprint ? RUSH_SPEED : input.boost ? COFFEE_SPEED : 1
    const max = (input.sprint ? RUN : WALK) * multiplier * (1-(input.penalty??0))
    const dx = input.x * max - v.x, dz = input.z * max - v.z
    // Keep the turning radius consistent at the faster pace.
    const cap = (grounded ? (active ? 22 : 26) : active ? 8.8 : 1.65) * multiplier**2
    const k = Math.min(1, cap * dt / Math.max(.001, Math.hypot(dx, dz)))
    v.x += dx * k
    v.z += dz * k
    if (active && grounded) face(input.x, input.z, dt)
    else if (speed() > .35) face(v.x, v.z, dt)
  }

  // Contact height and the incident direction in torso space determine
  // which part receives the impulse. Glancing contact preserves tangent speed.
  function impact(nx: number, nz: number, y: number, magnitude: number) {
    if (hitCooldown > 0 || magnitude < 3.35) return
    const localX = nz * Math.sin(frame.yaw) - nx * Math.cos(frame.yaw)
    const side = localX >= 0 ? 'left' : 'right'
    const h = y - p.y
    const bone = h > 1.5 ? 'head'
      : h > .82 && Math.abs(localX) > .44 ? side + (h > 1.10 ? 'UpperArm' : 'Forearm')
      : h > 1.16 ? 'chest' : h > 1.03 ? 'spine' : h > .86 ? 'hips'
      : side + (h > .5 ? 'Thigh' : h > .15 ? 'Shin' : 'Foot')
    const strength = Math.min(1, magnitude / 8.4)
    const impulse = new Vector3(nx, .085, nz).multiplyScalar(27 * strength)
    const point = new Vector3(p.x - nx * RADIUS, y, p.z - nz * RADIUS)
    emit({ type: 'impact', point, bone, impulse, strength })
    hitCooldown = .33
    if (magnitude > 4.2) knock(impulse)
  }

  // The prototype occupies a moving cylinder. Resolve along the contact
  // normal and keep the tangential component for a shoulder brush.
  function meetActor(other:Actor){
    const dx=p.x-other.x,dz=p.z-other.z
    const min=.69
    const distance=Math.hypot(dx,dz)
    if(distance>=min||p.y>other.y+1.78||p.y+(low()?.84:1.8)<other.y)return
    const nx=distance>1e-6?dx/distance:0,nz=distance>1e-6?dz/distance:1
    p.x+=nx*(min-distance)
    p.z+=nz*(min-distance)
    const incoming=-(nx*v.x+nz*v.z)
    const closing=incoming+other.speed*(nx*Math.sin(other.yaw)+nz*Math.cos(other.yaw))
    if(incoming>0){v.x+=nx*incoming;v.z+=nz*incoming}
    impact(nx,nz,p.y+(low()?.66:1.24),Math.min(closing,8.4))
    slideAgainstWalls(low()?LOW_HEIGHT:HEIGHT)
  }

  function slideAgainstWalls(height: number, reaching = false) {
    let nx = 0, nz = 0, y = 0, worst = 0
    for (let pass = 0; pass < 3; pass++) {
      let moved = false
      for (const b of world.near(p.x, p.z)) {
        const top = surface(b, p.x, p.z)
        if (b.bottom >= p.y + height || top <= p.y + .0001) continue
        // A rising ramp is a floor plane even if it crossed our old Y in
        // this substep. An uphill jump also has to clear the next stair lip.
        if (b.ramp && top - p.y <= SLOPE_RISE) continue
        if (top - p.y <= STEP && (frame.grounded || (v.y > 0 && b.kind === 'stair'))) continue
        let dx = p.x - clamp(p.x, b.x0, b.x1)
        let dz = p.z - clamp(p.z, b.z0, b.z1)
        const r2 = dx * dx + dz * dz
        if (r2 >= RADIUS * RADIUS) continue
        // Slice through a rounded capsule end at the edge of the obstacle.
        // Otherwise stepping off a table shoves the runner sideways by the
        // difference between body and sole radii on the first falling tick.
        const cap = Math.max(0, p.y + RADIUS - top, b.bottom - (p.y + height - RADIUS))
        const radius = cap > 0 ? Math.sqrt(RADIUS * RADIUS - cap * cap) : RADIUS
        if (r2 >= radius * radius) continue
        let distance = Math.sqrt(r2)
        if (distance < .00001) {
          // For a reset inside scenery, leave by the nearest face.
          const xEdge = Math.abs(p.x - b.x) - b.w / 2
          const zEdge = Math.abs(p.z - b.z) - b.d / 2
          distance = Math.max(xEdge, zEdge)
          dx = xEdge >= zEdge ? Math.sign(p.x - b.x) || 1 : 0
          dz = xEdge < zEdge ? Math.sign(p.z - b.z) || 1 : 0
        } else {
          dx /= distance
          dz /= distance
        }
        moved = true
        p.x += dx * (radius - distance)
        p.z += dz * (radius - distance)
        const closing = -(v.x * dx + v.z * dz)
        if (closing <= 0) continue
        v.x += dx * closing
        v.z += dz * closing
        // Grazing the leading edge during takeoff can stop the shins, but
        // does not topple the torso if the jump will clear it.
        const braced = reaching && b.canStand && top - p.y <= GRIP_HEIGHT + v.y * v.y / (2 * RISE_GRAVITY)
        if (closing > worst && !(v.y > 0 && (top < p.y + .78 || braced))) {
          worst = closing
          nx = dx
          nz = dz
          y = Math.max(b.bottom, Math.min(top, p.y + height * .77)) - .015
        }
      }
      if (!moved) break
    }
    if (worst) impact(nx, nz, y, worst)
  }

  function land(input: Input) {
    const drop = -v.y
    v.y = 0
    frame.grounded = true
    wallSpent = false
    if (move?.kind === 'wallrun') setMove()
    if (airborne > .075 && drop > 1.2) {
      landing = .15
      const strength = Math.min(1, drop / 10)
      emit({ type: 'land', strength })
      if (!move && (input.slide || rollBuffer > 0) && drop > 5.15 && speed() > 1.3) {
        const k = clamp(speed(), 4.2, RUN) / speed()
        v.x *= k
        v.z *= k
        timed('roll', strength)
      } else if (drop > 8.75 && !low()) {
        const impulse = new Vector3(-v.x * 1.5, drop * 3, -v.z * 1.5)
        emit({ type: 'impact', bone: 'hips', impulse, point: p.clone(), strength, landingSpeed:drop })
        knock(impulse)
      }
    }
    airborne = 0
  }

  function integrate(input: Input, dt: number) {
    const tuck = frame.rollStyle === 'dive' ? .34 : frame.rollStyle === 'forward' ? .12
      : move?.kind === 'slide' ? DUCK_TIME : 0
    const ducking = move && move.elapsed < tuck
    const height = ducking ? HEIGHT - (HEIGHT - LOW_HEIGHT) * smooth(move!.elapsed / tuck)
      : low() ? LOW_HEIGHT : HEIGHT
    const oldX = p.x, oldZ = p.z
    p.x += v.x * dt
    p.z += v.z * dt
    // A last-second slide gets a short dip at the lip of the worktop while
    // the torso folds. It cannot clip through it while the head is still up.
    if (ducking && world.blocked(p.x, p.y + LOW_HEIGHT, p.z, height - LOW_HEIGHT)
      && !world.blocked(p.x, p.y, p.z, LOW_HEIGHT)) {
      p.x = oldX
      p.z = oldZ
    }
    slideAgainstWalls(height, input.held)
    const maxGround = p.y + (frame.grounded ? STEP : .001)
    let ground = world.ground(p.x, p.z, maxGround, SOLE, SLOPE_RISE)
    // Let either foot catch a ledge on a drop. A centre-only support ray
    // can fall into a gap between chairs that is too narrow for the body.
    if (!frame.grounded || ground < p.y - .14) {
      ground = Math.max(ground, world.ground(p.x, p.z, maxGround, STANCE, SLOPE_RISE))
    }
    if (frame.grounded) {
      const rise = ground - p.y
      if (Math.abs(rise) <= STEP + .001) {
        if (rise > 0 && world.blocked(p.x, p.y + height, p.z, rise)) {
          p.x = oldX
          p.z = oldZ
          v.set(0, 0, 0)
          return
        }
        // Collision feet follow stair treads exactly. Ease only the visual
        // pelvis/root, leaving IK to find each tread at its true height.
        if (Math.abs(rise) > .045) stairOffset = clamp(stairOffset - rise, -.155, .155)
        p.y = ground
        v.y = 0
        return
      }
      frame.grounded = false
      // Rolling off a roof is still a fall. A tap on the ledge must not
      // immunize the runner against the landing several metres below.
      if (frame.rollStyle && clearToStand()) setMove()
      shortJump = false
    }
    airborne += dt
    if (move?.kind !== 'wallrun') {
      const released = shortJump && !input.held && airborne > .075
      const gravity = v.y < 0 ? DROP_GRAVITY : released ? 38 : RISE_GRAVITY
      v.y = Math.max(-26, v.y - gravity * dt)
    }
    if (v.y > 0) {
      for (const b of world.near(p.x, p.z)) {
        const gap = b.bottom - (p.y + height)
        if (gap < -.001 || gap > v.y * dt || !touches(b, p.x, p.z, RADIUS)) continue
        const magnitude = v.y
        p.y += gap
        v.y = 0
        if (move?.kind === 'wallrun') setMove()
        if (magnitude > 1.6 && hitCooldown <= 0) {
          emit({ type: 'impact', bone: 'head', impulse: new Vector3(0, -magnitude * 2.6, 0),
            point: new Vector3(p.x, b.bottom, p.z), strength: magnitude / 8 })
          hitCooldown = .22
        }
        break
      }
    }
    p.y += v.y * dt
    if (p.y <= ground && v.y <= 0) {
      p.y = ground
      land(input)
    }
  }

  function chooseAction(input: Input) {
    let spring=false
    if (move) {
      const progress = move.elapsed / move.duration
      if (move.kind === 'slide' || move.kind === 'roll') {
        const roll = move.kind === 'roll'
        const pushOff = roll ? progress >= ROLL_EXIT && (jumpBuffer > 0 || armed)
          : jumpBuffer > 0 && progress > .4 && !lowBeamAhead()
        if (roll && progress >= ROLL_EXIT && !clearToStand()) {
          // Finish the rotation in a crawl until the runner can stand.
          // This isn't a second stunt and does not award slide points.
          setMove({kind:'slide', duration:TIMING.slide, elapsed:TIMING.slide})
        } else if ((progress >= 1 || pushOff) && clearToStand()) {
          // Push off the planted foot while the slide still carries speed.
          // A low beam always wins over a buffered jump.
          spring=move.kind==='slide'&&progress<=1&&input.sprint&&jumpBuffer>0&&speed()>3.5
          const vault = armed
          setMove()
          armed = vault
        }
      } else if (move.kind !== 'wallrun' && progress >= 1) setMove()
    }
    if (move) return

    if (frame.grounded && rollBuffer > 0 && rollCooldown <= 0 && startRoll(input)) return

    if (frame.grounded && (input.slide || slideBuffer > 0) && speed() < 1.75 && Math.hypot(input.x, input.z) > .5) {
      // A late slide can still get under a raised worktop from a dead stop.
      const x = p.x + input.x * .34, z = p.z + input.z * .34
      if (world.blocked(x, p.y + LOW_HEIGHT, z, HEIGHT - LOW_HEIGHT)
        && !world.blocked(x, p.y, z, LOW_HEIGHT)) {
        v.set(input.x, 0, input.z).normalize().multiplyScalar(WALK)
        slideBuffer = BUFFER
      }
    }
    if (frame.grounded && slideBuffer > 0 && speed() > 1.75) {
      const k = clamp(speed() + .95, 4.2, 7.65) / speed()
      v.x *= k
      v.z *= k
      timed('slide', speed() / 7.65)
      return
    }
    if (!frame.grounded && input.held && catchWall(input)) return
    const grip = jumpBuffer > 0 || input.held
    if (armed || grip) {
      const length = Math.hypot(input.x, input.z)
      const fx = length > .1 ? input.x / length : Math.sin(frame.yaw)
      const fz = length > .1 ? input.z / length : Math.cos(frame.yaw)
      if (startTraversal(fx, fz, frame.grounded && input.sprint && length > .1, grip)) return
    }
    if (jumpBuffer > 0 && coyote > 0) {
      if (catchWall(input)) return
      jumpBuffer = coyote = landing = airborne = 0
      shortJump = true
      if(spring){
        const launch=RUN*1.25*(1-(input.penalty??0))
        const scale=Math.max(1,launch/speed())
        v.x*=scale;v.z*=scale
      }
      v.y = JUMP
      frame.grounded = false
      emit({ type: 'jump', strength: .45 + .5 * speed() / RUN })
    }
  }

  function tick(input: Input, dt: number) {
    stairOffset *= Math.exp(-21 * dt)
    hitCooldown -= dt
    landing -= dt
    coyote = frame.grounded ? COYOTE : coyote - dt
    chooseAction(input)
    jumpBuffer -= dt
    slideBuffer -= dt
    rollBuffer -= dt
    rollCooldown -= dt
    if (move) move.elapsed += dt
    if (move?.kind === 'vault' || move?.kind === 'climb') {
      traverse(move, input, dt)
    } else {
      steer(input, dt)
      integrate(input, dt)
      if(actor)meetActor(actor())
    }
    frame.position.copy(p)
    frame.position.y += stairOffset
    if (move) {
      frame.progress = Math.min(1, move.elapsed / move.duration)
      if (move.kind === 'wallrun') {
        const { fx, fz, normal: n, wall: b } = move
        frame.handTarget!.set(n.x ? b.x + n.x * b.w / 2 : p.x - fx * .2, p.y + 1.25,
          n.z ? b.z + n.z * b.d / 2 : p.z - fz * .2)
      }
      return
    }

    let action: Action
    const pace = speed()
    if (!frame.grounded) action = v.y >= 0 ? 'jump' : 'fall'
    else if (landing > 0) action = 'land'
    else action = pace > 3.35 ? 'run' : pace > .09 ? 'walk' : 'idle'
    frame.action = action
    frame.progress = !frame.grounded ? clamp(airborne / .72, 0, 1)
      : action === 'land' ? clamp(1 - landing / .15, 0, 1) : 0
    if (frame.grounded && pace > .25) {
      stepDistance += pace * dt
      const stride = .48 + Math.min(pace, RUN) * .15
      if (stepDistance >= stride) {
        stepDistance -= stride
        emit({ type: 'step', strength: Math.min(1, pace / RUN) })
      }
    } else stepDistance = 0
  }

  function step(input: Input, delta: number) {
    if (!(delta > 0)) return
    // A tap immediately after hitting the table should still climb once
    // Andrew gets his balance back. Never repeat a jump on a held key.
    const locked = move?.kind === 'stumble' ? Math.max(0, move.duration - move.elapsed) : 0
    const surface=approach(input)
    if(armed!==surface)armed=undefined
    if(input.jump&&surface){
      armed=surface
      perfect=frame.vaultDistance!>=PERFECT_NEAR&&frame.vaultDistance!<=PERFECT_FAR
      jumpBuffer=0
    } else if (input.jump) {
      jumpBuffer = BUFFER + locked
      if (move?.kind === 'slide' && frame.progress > .28) {
        jumpBuffer = Math.max(jumpBuffer, move.duration - move.elapsed + .06)
      }
      if (move?.kind === 'roll' && frame.progress >= .6) {
        jumpBuffer = Math.max(jumpBuffer, move.duration * ROLL_EXIT - move.elapsed + .05)
      }
    }
    if(armed)frame.vaultDistance=undefined
    // Accept a deliberate landing input during the last 300 ms of a vault.
    // A tap before takeoff or early in the arc must not start a later slide.
    const tail = move?.kind === 'vault' || move?.kind === 'climb' ? move.duration - move.elapsed : 0
    if (input.slide && !slideHeld) {
      slideBuffer = move?.kind === 'vault' && tail < .3 ? Math.max(.20, tail + .05) : .20 + locked
    }
    if (input.roll && move?.kind !== 'roll') {
      rollBuffer = tail < .3 ? Math.max(.22, tail + .05) : 0
    }
    slideHeld = input.slide
    // Substeps keep travel well below a body radius even on thin dividers.
    const steps = Math.max(1, Math.ceil(delta * 120 - 1e-7))
    for (let i = 0; i < steps; i++) tick(input, delta / steps)
  }

  return { frame, reset, step, knock, setObstacles(next){world=makeWorld(next)} }
}
