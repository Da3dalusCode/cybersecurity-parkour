import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { createImpacts } from '../src/character/impacts'
import { createAndrew } from '../src/character/model'
import { createMotion } from '../src/character/motion'
import { createController } from '../src/game/controller'
import type { Box } from '../src/game/types'

const dt = 1 / 60
const ramp: Box = { x: 0, y: .5, z: 4, w: 4, h: 1, d: 8, kind: 'ramp', ramp: 'z' }

for (const style of ['standing', 'dive', 'uphill', 'landing'] as const) {
  test(style + ' roll clears the floor, turns over once and blends back into stride', t => {
    const model = createAndrew()
    const { root, bones, mesh } = model
    const motion = createMotion(root, bones)
    t.after(() => { motion.dispose(); model.dispose() })
    const dive = style === 'dive', landing = style === 'landing'
    const boxes = style === 'uphill' ? [ramp] : []
    const impacts = createImpacts(root, bones, boxes)
    const controller = createController(boxes, () => {})
    controller.reset([0, landing ? 2.25 : 0, 0], 0)
    const frame = controller.frame
    const previous = bones.hips.quaternion.clone()
    const p = new Vector3(), a = new Vector3(), b = new Vector3()
    const { position } = mesh.geometry.attributes
    let rolling = false, inverted = false, caught = false, flight = 0, turns = 0
    let previousPitch = 0
    for (let i = 0; i < 100; i++) {
      controller.step({
        x: 0, z: style === 'standing' ? 0 : 1, sprint: dive, jump: false, held: false,
        slide: landing, roll: !landing && i === 28,
      }, dt)
      root.position.copy(frame.position)
      root.rotation.y = frame.yaw
      motion.step(frame, dt)
      impacts.step(frame, dt)
      root.updateMatrixWorld(true)
      const up = p.set(0, 1, 0).applyQuaternion(bones.hips.quaternion)
      const pitch = Math.atan2(up.z, up.y)
      const delta = pitch - previousPitch
      turns += Math.atan2(Math.sin(delta), Math.cos(delta))
      previousPitch = pitch
      if (rolling || frame.action === 'roll') {
        assert.ok(previous.angleTo(bones.hips.quaternion) < .36, 'pelvis snapped at frame ' + i)
      }
      previous.copy(bones.hips.quaternion)
      if (frame.action !== 'roll') continue
      rolling = true
      assert.equal(frame.rollStyle, landing ? undefined : dive ? 'dive' : 'forward')
      inverted ||= up.y < -.75 && bones.head.getWorldPosition(a).y < bones.hips.getWorldPosition(b).y
      // Check the actual skin after joint limits, including the glasses,
      // collar, fingertips and soles outside the physics capsules.
      let bottom = Infinity
      for (let j = 0; j < position.count; j += 6) {
        mesh.applyBoneTransform(j, p.fromBufferAttribute(position, j)).applyMatrix4(mesh.matrixWorld)
        bottom = Math.min(bottom, p.y - frame.groundAt(p.x, p.z))
      }
      assert.ok(bottom > -.012, 'skin crossed the floor by ' + -bottom + ' m at frame ' + i)
      if (!dive && !boxes.length) assert.ok(bottom < .05, 'lost ground contact')
      const left = bones.leftHand.getWorldPosition(a), right = bones.rightHand.getWorldPosition(b)
      if (bottom > .20 && left.z > frame.position.z + .64 && right.z > frame.position.z + .64) {
        assert.ok(left.x - right.x > .25, 'hands crossed during the dive')
        flight++
      }
      if (Math.min(left.y, right.y) < .15 && bones.head.getWorldPosition(p).y > .32) caught = true
    }
    assert.ok(rolling && inverted && Math.abs(turns - Math.PI * 2) < .25)
    assert.equal(frame.action, dive ? 'run' : style === 'standing' ? 'idle' : 'walk')
    assert.equal(flight >= 4, dive)
    if (style === 'standing' || dive) assert.ok(caught, 'hands must catch the roll before the head')
  })
}
