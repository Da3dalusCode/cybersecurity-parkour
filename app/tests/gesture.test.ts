import assert from 'node:assert/strict'
import test from 'node:test'
import { Quaternion, Vector3 } from 'three'
import { applyGesture } from '../src/character/gesture'
import { createImpacts } from '../src/character/impacts'
import { enforceLimits, LINKS } from '../src/character/impactsRig'
import { createAndrew } from '../src/character/model'
import { createMotion } from '../src/character/motion'
import { createController } from '../src/game/controller'

test('the camera gesture raises only the left index and releases back to the live idle pose', t => {
  const avatar = createAndrew()
  const { root, bones } = avatar
  const motion = createMotion(root, bones)
  const impacts = createImpacts(root, bones, [])
  const controller = createController([], () => {})
  t.after(() => { motion.dispose(); avatar.dispose() })
  controller.reset([2, 0, -4], 1.27)
  const idle = { x: 0, z: 0, sprint: false, jump: false, held: false, slide: false }
  const links = LINKS.filter(j => j.name.startsWith('left') && /Arm|Forearm|Hand/.test(j.name))
  const last = links.map(() => new Quaternion())
  const direction = (name: string, x: number, y: number, z: number) =>
    new Vector3(x, y, z).transformDirection(bones[name].matrixWorld)
  let low = Infinity, high = -Infinity
  for (let i = 0; i <= 134; i++) {
    const time = Math.min(2.22, i / 60)
    controller.step(idle, 1 / 60)
    const { frame } = controller
    root.position.copy(frame.position)
    root.rotation.y = frame.yaw
    motion.step(frame, 1 / 60)
    impacts.step(frame, 1 / 60)
    const rest = Object.values(bones).map(b => b.quaternion.clone())
    applyGesture(avatar, time)
    root.updateMatrixWorld(true)
    if (time === 0 || time === 2.22) {
      Object.values(bones).forEach((bone, j) => assert.ok(bone.quaternion.angleTo(rest[j]) < 1e-6))
    }
    for (const [j, link] of links.entries()) {
      const q = bones[link.name].quaternion
      const safe = q.clone()
      enforceLimits(safe, link.limits)
      assert.ok(safe.angleTo(q) < 1e-6, link.name + ' exceeded its limits at ' + time)
      if (i) assert.ok(last[j].angleTo(q) < .32, link.name + ' snapped at ' + time)
      last[j].copy(q)
    }
    if (time < .22 || time > 1.93) continue
    const forward = new Vector3(0, 0, 1).applyQuaternion(root.quaternion)
    const wrist = root.worldToLocal(bones.leftHand.getWorldPosition(new Vector3()))
    assert.ok(wrist.x > .19 && wrist.x < .34 && wrist.y > 1.39 && wrist.y < 1.51)
    assert.ok(direction('head', 0, 0, 1).dot(forward) > .97)
    assert.ok(direction('leftHand', -1, 0, 0).dot(forward) > .99)
    assert.ok(direction('leftIndex3', 0, -1, 0).y > .995)
    for (const finger of ['Middle', 'Ring', 'Pinky']) {
      assert.ok(direction('left' + finger + '3', 0, -1, 0).y < -.85)
    }
    low = Math.min(low, wrist.y)
    high = Math.max(high, wrist.y)
  }
  assert.ok(high - low > .03)
})
