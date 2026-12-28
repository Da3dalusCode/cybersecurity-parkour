import assert from 'node:assert/strict'
import test from 'node:test'
import { LineSegments, Quaternion, Vector3 } from 'three'
import { createAndrew } from '../src/character/model'
import { createMotion } from '../src/character/motion'
import { createImpacts } from '../src/character/impacts'
import { enforceLimits, jointAngles, LINKS } from '../src/character/impactsRig'
import { createDebug } from '../src/character/debug'
import { createController } from '../src/game/controller'
import type { Box } from '../src/game/types'

const idle = { x: 0, z: 0, sprint: false, jump: false, held: false, slide: false }

function fixture(boxes: Box[] = []) {
  const avatar = createAndrew()
  const { root, bones } = avatar
  const motion = createMotion(root, bones)
  const impacts = createImpacts(root, bones, boxes)
  const controller = createController(boxes, event => {
    if (event.type === 'impact') impacts.hit(event.bone!, event.impulse!, event.point)
  })
  const frame = controller.frame
  function tick(dt = 1/60, input = idle) {
    controller.step(input, dt)
    root.position.copy(frame.position)
    root.rotation.y = frame.yaw
    motion.step(frame, dt)
    impacts.step(frame, dt)
    root.updateMatrixWorld(true)
  }
  function reset(y = 0, yaw = 0) {
    controller.reset([0, y, 0], yaw)
    motion.reset()
    impacts.reset()
    tick()
  }
  return {
    root, bones, motion, impacts, controller, frame, reset, tick,
    dispose() { motion.dispose(); avatar.dispose() },
  }
}

test('local swing and twist limits constrain both signs and do not flip at a bent elbow', () => {
  const v = new Vector3()
  for (const joint of LINKS) {
    if (!joint.limits) continue
    const { lo, hi } = joint.limits
    for (let i = 0; i < 64; i++) {
      const axis = new Vector3(Math.cos(i), Math.sin(i*.7), Math.sin(i)).normalize()
      const q = new Quaternion().setFromAxisAngle(axis, i*.4)
      enforceLimits(q, joint.limits)
      jointAngles(q, v)
      assert.ok(v.distanceTo(v.clone().clamp(lo, hi)) < 1e-6, joint.name)
      const again = q.clone()
      enforceLimits(again, joint.limits)
      assert.ok(again.angleTo(q) < 1e-6, joint.name)
    }
  }
  const limit = LINKS.find(j => j.name === 'leftForearm')!.limits
  const elbow = new Quaternion().setFromAxisAngle(new Vector3(1,0,0), -2.35)
  assert.equal(enforceLimits(elbow, limit), false)
  assert.ok(Math.abs(jointAngles(elbow, v).x+2.35) < 1e-6)
})

test('world-space impact selects the struck forearm and scales with direction and strength', () => {
  const f = fixture(), reference = fixture()
  function strike(power: number, yaw: number) {
    f.reset(0, yaw)
    reference.reset(0, yaw)
    const part = LINKS.find(j => j.name === 'leftForearm')!
    const point = part.a.clone().lerp(part.b, .5).applyMatrix4(f.bones.leftForearm.matrixWorld)
    // Strike normal to the forearm even if the starting stance is bent.
    const orientation = f.bones.leftForearm.getWorldQuaternion(new Quaternion())
    const impulse = new Vector3(0, 0, power).applyQuaternion(orientation)
    assert.equal(f.impacts.hitAt(point, impulse), 'leftForearm')
    for (let i = 0; i < 4; i++) { f.tick(); reference.tick() }
    const left = reference.bones.leftForearm.quaternion.clone().invert()
    const angle = jointAngles(left.multiply(f.bones.leftForearm.quaternion), new Vector3())
    assert.ok(reference.bones.rightForearm.quaternion.angleTo(f.bones.rightForearm.quaternion) < .02)
    for (let i = 0; i < 60; i++) { f.tick(); reference.tick() }
    assert.ok(reference.bones.leftForearm.quaternion.angleTo(f.bones.leftForearm.quaternion) < .01)
    return angle.x
  }
  const gentle = strike(4, 0)
  const hard = strike(8, 0)
  assert.ok(gentle < -.05 && hard < gentle*1.7)
  assert.ok(strike(-8, 0) > .12)
  assert.ok(Math.abs(strike(8, Math.PI/2) - hard) < .001)
  f.dispose()
  reference.dispose()
})

test('knockdown and drop keep rigid lengths, make floor contact and blend back to standing', () => {
  const f = fixture()
  const point = new Vector3()
  // The neck pivot moves down into the crouched ready stance. Measure the
  // centre of the head collider throughout the fall and return to idle.
  const head = LINKS.find(p => p.name === 'head')!
  const center = head.a.clone().lerp(head.b, .5)
  const headHeight = () => point.copy(center).applyMatrix4(f.bones.head.matrixWorld).y
  const lengths = LINKS.map(j => f.bones[j.name].position.length())
  for (const fps of [30, 60, 120]) {
    for (const impulse of [new Vector3(-13,3,-28), new Vector3(0,0,32), null]) {
      f.reset(impulse ? 0 : 2.25)
      if (impulse) {
        f.impacts.hit('chest', impulse)
        f.controller.knock(impulse)
      }
      let minHeadY = Infinity
      const prev = LINKS.map(j => f.bones[j.name].quaternion.clone())
      for (let tick = 0; tick < fps*2.4; tick++) {
        const wasDown = f.frame.action === 'recover'
        f.tick(1/fps)
        const down = f.frame.action === 'recover'
        if (down) {
          minHeadY = Math.min(minHeadY, headHeight())
        }
        LINKS.forEach(({name, a, b, radius}, i) => {
          const bone = f.bones[name]
          if (i) assert.ok(Math.abs(bone.position.length()-lengths[i]) < 1e-6, name)
          if (down) for (const end of [a,b]) {
            const clearance = point.copy(end).applyMatrix4(bone.matrixWorld).y - radius
            assert.ok(clearance >= -.0011, name+' penetrated floor by '+(-clearance))
          }
          if (wasDown && !down) {
            assert.ok(bone.quaternion.angleTo(prev[i]) < .15, name+' snapped on exit')
          }
          prev[i].copy(bone.quaternion)
        })
      }
      assert.ok(minHeadY < .38, 'expected the upper body to fall')
      assert.equal(f.frame.action, 'idle')
      assert.ok(headHeight() > 1.45)
    }
  }
  f.dispose()
})

test('physics inspector follows the transformed rig, including targets and temporary force arrow', () => {
  const f = fixture()
  f.reset(0, Math.PI/2)
  const debug = createDebug(f.root, f.bones)
  f.impacts.hit('head', new Vector3(6, 0, 0))
  f.tick()
  debug.update(f.motion.targets)
  for (const name of ['Skeleton','Pivots','Collision capsules','Joint limits','IK targets','Impulse']) {
    const layer = debug.group.getObjectByName(name) as LineSegments
    const count = layer.geometry.drawRange.count
    const positions = layer.geometry.getAttribute('position')
    assert.ok(count > 0 && count <= positions.count, name)
    for (let i = 0; i < count; i++) {
      assert.ok(Number.isFinite(new Vector3().fromBufferAttribute(positions, i).length()), name)
    }
  }
  f.impacts.reset()
  debug.update(f.motion.targets)
  assert.equal((debug.group.getObjectByName('Impulse') as LineSegments).geometry.drawRange.count, 0)
  debug.dispose()
  f.dispose()
})

test('an adjacent wall catches the upper body independently of the standing controller', () => {
  const f = fixture([{ x: 0, y: 1.5, z: -.41, w: 4, h: 3, d: .18, kind: 'wall' }])
  f.reset()
  const impulse = new Vector3(0,0,-32)
  f.impacts.hit('chest', impulse)
  f.controller.knock(impulse)
  const point = new Vector3()
  let closest = Infinity, height = Infinity
  for (let t = 0; t < 110; t++) {
    f.tick()
    height = Math.min(height, point.setFromMatrixPosition(f.bones.head.matrixWorld).y)
    for (const {name, a, b, radius} of LINKS) {
      for (const end of [a,b]) {
        const gap = point.copy(end).applyMatrix4(f.bones[name].matrixWorld).z + .32 - radius
        closest = Math.min(closest, gap)
      }
    }
  }
  assert.ok(closest > -.005 && closest < .004, 'expected contact at the front face of the wall')
  assert.ok(height > .42 && height < 1, 'wall should arrest the fall partway down')
  assert.equal(f.frame.action, 'idle')
  f.dispose()
})

test('a forward knockdown at mid-stride releases the leading leg instead of folding over it', () => {
  const f = fixture()
  const run = { ...idle, z: 1, sprint: true }
  for (const x of [0, 1]) {
    f.reset()
    for (let i=0; i<3; i++) f.tick()
    for (let i=0; i<29; i++) f.tick(1/60, run)
    const impulse = new Vector3(x, 0, 1).setLength(32)
    f.impacts.hit('chest', impulse)
    f.controller.knock(impulse)
    const previous = f.bones.leftThigh.quaternion.clone()
    for (let i=0; i<80; i++) {
      f.tick()
      const q = f.bones.leftThigh.quaternion
      assert.ok(q.angleTo(previous) < .45, 'sudden hip rotation during forward fall')
      if (f.frame.action === 'recover' && f.frame.progress > .29 && f.frame.progress < .58) {
        assert.ok(Math.abs(jointAngles(q, new Vector3()).x) < 2.1, 'leg trapped below torso')
      }
      previous.copy(q)
    }
    assert.equal(f.frame.action, 'idle')
  }
  f.dispose()
})
