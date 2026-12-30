import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { Quaternion, Vector3 } from 'three'
import { createAndrew } from '../src/character/model'
import { createMotion } from '../src/character/motion'
import { createController } from '../src/game/controller'
import type { Box, Input, Point } from '../src/game/types'
import { BOXES } from '../src/content/layout'

const dt = 1 / 60
const sides = ['left', 'right']
const idle: Input = { x: 0, z: 0, jump: false, held: false, sprint: false, slide: false }

// Measure the pre-impact motor targets separately. Active falls and impulse
// response have their own tests in impacts.test.ts.
function fixture(t: TestContext, boxes: readonly Box[] = []) {
  const model = createAndrew()
  const { root, bones } = model
  const motion = createMotion(root, bones)
  const controller = createController(boxes, () => {})
  const frame = controller.frame
  t.after(() => { motion.dispose(); model.dispose() })
  function tick(input?: Input) {
    if (input) controller.step(input, dt)
    root.position.copy(frame.position)
    root.rotation.y = frame.yaw
    motion.step(frame, dt)
    root.updateMatrixWorld(true)
  }
  function reset(point: Point, yaw = 0) {
    controller.reset(point, yaw)
    motion.reset()
    tick()
  }
  function toe(side: string) {
    return new Vector3(0, -.034, .061).applyMatrix4(bones[side + 'Toe'].matrixWorld)
  }
  return { model, bones, motion, controller, frame, tick, reset, toe }
}

test('upright idle shifts weight without drifting and only sprint drives the elbows high', t => {
  const { bones, reset, tick, toe, frame } = fixture(t)
  reset([0, 0, 0])
  const lead = toe('left'), rear = toe('right')
  assert.ok(Math.abs(lead.z - rear.z) < .13)
  let min = Infinity, max = -Infinity
  for (let i = 0; i < 160; i++) {
    tick(idle)
    min = Math.min(min, bones.hips.position.x)
    max = Math.max(max, bones.hips.position.x)
    assert.ok(toe('left').distanceTo(lead) < .001 && toe('right').distanceTo(rear) < .001)
    assert.ok(bones.hips.position.y > .92)
    for (const side of sides) {
      const wrist = bones[side + 'Hand'].getWorldPosition(new Vector3())
      assert.ok(bones[side + 'Shin'].rotation.x < .4)
      assert.ok(Math.abs(bones[side + 'UpperArm'].rotation.x) < .11)
      assert.ok(wrist.y < .89 && Math.abs(wrist.z) < .1)
    }
  }
  assert.ok(max - min > .024)
  for (const mode of ['walk', 'run', 'turn']) {
    reset([0, 0, 0])
    const last = sides.map(toe)
    const pinned = [0, 0]
    let bend = 0, lean = 0
    for (let i = 1; i <= 150; i++) {
      const a = mode === 'turn' ? 2.55 * i * dt : 0
      tick({ ...idle, x: Math.sin(a), z: Math.cos(a), sprint: mode === 'run' })
      lean = Math.max(lean, bones.hips.rotation.x + bones.spine.rotation.x + bones.chest.rotation.x)
      for (const [j, side] of sides.entries()) {
        bend = Math.max(bend, Math.abs(bones[side + 'Forearm'].rotation.x))
        const p = toe(side)
        assert.ok(p.y > -.01, mode + ' ' + side + ' below floor')
        if (Math.abs(p.y) < .009 && Math.abs(last[j].y) < .009) {
          const distance = p.distanceTo(last[j])
          assert.ok(distance < .017, mode + ' ' + side + ' toe slid ' + distance + ' m at frame ' + i)
          if (distance < .002) pinned[j]++
        }
        last[j].copy(p)
      }
    }
    assert.ok(pinned.every(n => n > 8), mode + ' should support both feet')
    if (mode === 'run') assert.ok(bend > 1.1 && lean > .22)
    else assert.ok(bend < .4 && lean < .11)
    assert.equal(frame.action, mode === 'run' ? 'run' : 'walk')
    for (let i = 0; i < 60; i++) {
      tick(idle)
      for (const [j, side] of sides.entries()) {
        const p = toe(side)
        if (Math.abs(p.y) < .009 && Math.abs(last[j].y) < .009) {
          assert.ok(p.distanceTo(last[j]) < .017, mode + ' skidded while stopping')
        }
        last[j].copy(p)
      }
    }
    assert.equal(frame.action, 'idle')
    for (const side of sides) {
      assert.ok(bones[side + 'Hand'].getWorldPosition(new Vector3()).y < .89)
      assert.ok(Math.abs(toe(side).y) < .006)
    }
  }
})

test('slide recovery plants the bent leg and lifts the extended heel before stopping or sprinting', t => {
  const { bones, reset, tick, toe, frame } = fixture(t, BOXES)
  const heel = (side: string) => new Vector3(0, -.079, -.083).applyMatrix4(bones[side + 'Foot'].matrixWorld)
  for (const stop of [true, false]) {
    reset([9, .21333, 12.5], -Math.PI / 2)
    let lastSlide = 0, support = 0, lift = 0
    let previous = toe('left')
    const anchor = new Vector3()
    const knees = sides.map(side => bones[side + 'Shin'].quaternion.clone())
    for (let i = 1; i <= 112; i++) {
      const time = i * dt
      tick({ ...idle, x: stop && time >= 1.12 ? 0 : -1, sprint: true, slide: time > .38 && time < 1.05 })
      if (frame.action === 'slide') {
        lastSlide = i
        anchor.copy(heel('left'))
        previous = toe('left')
        sides.forEach((side, j) => knees[j].copy(bones[side + 'Shin'].quaternion))
        continue
      }
      if (!lastSlide) continue
      const age = (i - lastSlide) * dt
      const p = toe('left')
      if (age <= .08) assert.ok(heel('left').distanceTo(anchor) < .014, 'planted heel shifted on frame ' + i)
      if (age <= .16) lift = Math.max(lift, heel('right').y)
      if (age <= .25 && p.y < .009 && previous.y < .009) {
        assert.ok(p.distanceTo(previous) < .012, 'left toe slid on frame ' + i)
        support++
      }
      if (stop) assert.ok(Math.min(p.y, heel('left').y, toe('right').y, heel('right').y) < .012)
      for (const [j, side] of sides.entries()) {
        const q = bones[side + 'Shin'].quaternion
        assert.ok(q.angleTo(knees[j]) < .5, side + ' knee snapped on frame ' + i)
        knees[j].copy(q)
      }
      previous = p
    }
    assert.ok(support >= 3 && lift > .05)
    assert.equal(frame.action, stop ? 'idle' : 'run')
  }
})

test('stair ascent and uneven pallets clear the lip without snapping a knee straight', t => {
  const { bones, reset, tick, toe, frame } = fixture(t, BOXES)
  for (const start of [[16.5, 0, -.3], [11.1, 0, -5.05]] as Point[]) {
    const pallets = start[2] < -1
    reset(start)
    const knees = sides.map(side => bones[side + 'Shin'].quaternion.clone())
    let height = 0, fell = false
    for (let i = 1; i <= (pallets ? 270 : 205); i++) {
      tick({ ...idle, z: i * dt < (pallets ? 3.6 : 2.35) ? 1 : 0 })
      height = Math.max(height, frame.position.y)
      fell ||= frame.action === 'fall'
      for (const [j, side] of sides.entries()) {
        const p = toe(side)
        const ground = frame.groundAt(p.x, p.z, frame.position.y + .35)
        assert.ok(p.y > ground - .012, side + ' toe through tread on frame ' + i)
        const q = bones[side + 'Shin'].quaternion
        const delta = q.angleTo(knees[j])
        assert.ok(delta < .64, side + ' knee changed ' + delta + ' radians on frame ' + i)
        knees[j].copy(q)
      }
    }
    assert.ok(height > .60)
    assert.equal(fell, pallets)
    assert.equal(frame.action, 'idle')
  }
})

test('vaulting three desks on centre and offset lines plants a spread palm and clears both shoes', t => {
  const { model, motion, bones, frame, reset, tick } = fixture(t, BOXES)
  const { mesh, skeleton } = model
  const { position, skinIndex } = mesh.geometry.attributes
  const sample: { i: number; foot: boolean }[] = []
  for (let i = 0; i < position.count; i += 5) {
    const name = skeleton.bones[skinIndex.getX(i)].name
    const foot = /Foot|Toe/.test(name)
    if (foot || /^left(Hand|Index|Middle|Ring|Pinky|Thumb)/.test(name)) sample.push({ i, foot })
  }
  const p = new Vector3(), q = new Quaternion()
  for (const offset of [0, -.30, .30]) {
    motion.setCup(offset === 0)
    reset([offset, 0, 12.5], Math.PI)
    const desks = new Set<number>()
    for (let i = 0; i < 220; i++) {
      tick({ ...idle, sprint: true, z: -1, jump:frame.vaultDistance!==undefined })
      if (frame.action !== 'vault' || frame.progress < .45 || frame.progress > .531) continue
      const target = frame.handTarget!
      desks.add(target.z)
      assert.equal(frame.handSide, 'left')
      assert.ok(bones.leftHand.getWorldPosition(p).distanceTo(motion.targets.leftHand) < .018)
      assert.ok(Math.abs(bones.leftForearm.rotation.x) < .46)
      assert.equal(motion.cup.visible, offset === 0)
      if (motion.cup.visible) {
        motion.cup.getWorldQuaternion(q)
        assert.ok(p.set(0, 1, 0).applyQuaternion(q).y > .995)
      }
      let handGap = Infinity, shoeGap = Infinity
      for (const { i, foot } of sample) {
        mesh.applyBoneTransform(i, p.fromBufferAttribute(position, i)).applyMatrix4(mesh.matrixWorld)
        if (foot) shoeGap = Math.min(shoeGap, p.y - target.y)
        else handGap = Math.min(handGap, p.y - target.y)
      }
      assert.ok(handGap >= -.006 && handGap < .016, 'skinned palm gap ' + handGap + ' m')
      assert.ok(shoeGap > .14, 'shoe clearance ' + shoeGap + ' m')
    }
    assert.equal(desks.size, 3)
  }
})

test('jump opens both arms, leads with one knee, and blends into a grounded recovery', t => {
  const { bones, reset, tick, frame, motion, controller, toe } = fixture(t)
  reset([0, 0, 0])
  let apex = false, landed = false
  const p = new Vector3(), q = new Vector3()
  for (let i = 0; i < 90; i++) {
    tick({ ...idle, z: 1, jump: i === 10, held: true })
    if (!apex && frame.position.y > .7 && Math.abs(frame.velocity.y) < .24) {
      apex = true
      assert.ok(bones.leftHand.getWorldPosition(p).distanceTo(bones.rightHand.getWorldPosition(q)) > 1.38)
      bones.leftShin.getWorldPosition(p)
      bones.rightShin.getWorldPosition(q)
      assert.ok(Math.abs(p.y - q.y) > .31 && Math.abs(p.x - q.x) > .45)
    }
    if (apex && frame.grounded) landed = true
  }
  assert.ok(apex && landed)
  motion.setCup(true)
  controller.knock(new Vector3(-13, 3, -28))
  tick(idle)
  assert.equal(frame.action, 'recover')
  assert.equal(motion.cup.visible, false)
  for (let i = 0; i < 120; i++) tick(idle)
  assert.equal(frame.action, 'idle')
  assert.equal(motion.cup.visible, true)
  assert.ok(Math.abs(toe('left').y) < .006 && Math.abs(toe('right').y) < .006)
})

test('wall run plants either palm and pushes off with the shoe without crossing the wall', t => {
  const wall = BOXES.find(b => b.label === 'north')!
  const face = wall.z + wall.d / 2
  const { model, frame, reset, tick } = fixture(t, [wall])
  const { position, skinIndex } = model.mesh.geometry.attributes
  const p = new Vector3()
  for (const sign of [1, -1]) {
    const side = sign > 0 ? 'left' : 'right'
    const sample: { index: number; foot: boolean }[] = []
    for (let index = 0; index < position.count; index += 8) {
      const name = model.skeleton.bones[skinIndex.getX(index)].name
      if (!name.startsWith(side)) continue
      const foot = /Foot|Toe/.test(name)
      if (foot || /Hand|Index|Middle|Ring|Pinky|Thumb/.test(name)) sample.push({ index, foot })
    }
    reset([sign > 0 ? 3.4 : 14.6, 0, face + .75], sign * Math.PI / 2)
    let support = 0, push = 0
    for (let i = 1; i <= 84; i++) {
      tick({ ...idle, x: sign, sprint: true, jump: i === 21, held: i >= 21 })
      if (frame.action !== 'wallrun' && support === 0) continue
      let palm = Infinity, shoe = Infinity
      for (const { index, foot } of sample) {
        model.mesh.applyBoneTransform(index, p.fromBufferAttribute(position, index))
          .applyMatrix4(model.mesh.matrixWorld)
        if (foot) shoe = Math.min(shoe, p.z - face)
        else palm = Math.min(palm, p.z - face)
      }
      assert.ok(Math.min(palm, shoe) > -.012, side + ' crossed the wall at frame ' + i)
      if (palm < .014) support++
      if (shoe < .02) push++
    }
    assert.ok(support > 20 && push > 5, side + ' wall support')
  }
})
