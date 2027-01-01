import assert from 'node:assert/strict'
import test from 'node:test'
import { BOXES } from '../src/content/layout.ts'
import { EXEC_BOXES } from '../src/content/executiveLayout.ts'
import { ROOF_BOXES } from '../src/content/roofLayout.ts'
import { createController } from '../src/game/controller.ts'
import type { Box, Input, MoveEvent, Point } from '../src/game/types.ts'

function run(boxes: Box[], point: Point, yaw = 0) {
  const events: MoveEvent[] = []
  const { frame, step, reset } = createController(boxes, event => events.push(event))
  reset(point, yaw)
  const tick = (input: Partial<Input>) => step({
    x: 0, z: 0, sprint: false, held: false, jump: false, slide: false, ...input,
  }, 1 / 60)
  return { frame, events, tick }
}

function climb(boxes: Box[], point: Point, yaw: number, top: number, direction: Partial<Input> = {}) {
  const c = run(boxes, point, yaw)
  for (let i = 0; i < 100; i++) {
    c.tick({ ...direction, held: true, jump: i === 0 })
    if (c.frame.action === 'climb') {
      const grip = c.events.find(e => e.type === 'climb')!.point!
      assert.ok(Math.abs(grip.y - top) < .001)
      assert.equal(c.frame.handTarget?.distanceTo(grip), 0)
      assert.ok(c.frame.position.y >= top - 1.48)
    }
    if (c.frame.grounded && c.events.some(e => e.type === 'climb')) break
  }
  assert.equal(c.events.filter(e => e.type === 'climb').length, 1, String(point))
  assert.ok(c.frame.grounded && Math.abs(c.frame.position.y - top) < .001, String(point))
  assert.ok(!c.events.some(e => e.type === 'impact'))
  return c
}

test('chillers catch a standing jump, running approaches and a descending grab', () => {
  for (const gap of [.28, .45, .7, 1.3, 1.9, 2.4]) {
    const c = climb(ROOF_BOXES, [152.5, 0, 27.805 - gap], 0, 1.87, gap <= .45 ? {} : { z: 1, sprint: true })
    assert.deepEqual(c.events.map(e => e.type), ['jump', 'climb', 'land'])
  }
  const c = run(ROOF_BOXES, [152.5, 1.42, 27.4])
  for (let i = 0; i < 10; i++) c.tick({})
  assert.ok(c.frame.velocity.y < 0)
  c.tick({ jump: true, held: true })
  assert.equal(c.frame.action, 'climb')
  assert.ok(!c.events.some(e => e.type === 'jump'))
})

test('run off the first roof unit and clear the 3.94 m gap using the normal jump', () => {
  const c = climb(ROOF_BOXES, [152.5, 0, 27.525], 0, 1.87)
  const sprint = { z: 1, sprint: true }
  for (let i = 0; i < 19; i++) c.tick(sprint)
  assert.ok(c.frame.position.z < 29.855)
  let top = 0
  for (let i = 0; i < 60; i++) {
    c.tick({ ...sprint, jump: i === 0, held: true })
    top = Math.max(top, c.frame.position.y)
    if (c.frame.grounded) break
  }
  assert.ok(top < 1.87 + 1.25)
  assert.ok(c.frame.grounded && Math.abs(c.frame.position.y - 1.87) < .001)
  assert.ok(c.frame.position.z > 33.795 && c.frame.position.z < 35.845)
  assert.deepEqual(c.events.slice(-2).map(e => e.type), ['jump', 'land'])
})

test('mount real desks, counters, storage, seats, freight and mechanical equipment', () => {
  climb(BOXES, [0, 0, 8.85], Math.PI, .78)
  climb(BOXES, [-7.7, 0, -1.02], -Math.PI / 2, 1.06)
  climb(BOXES, [16.5, 0, -12.38], Math.PI, .925)
  climb(BOXES, [20.12, 0, -12.22], Math.PI, 2.06)
  climb(BOXES, [-6, 0, -12.18], Math.PI, 2.15)
  climb(BOXES, [-6.04, 0, 8.32], 0, .64)
  climb(BOXES, [4.11, 0, 25.565], 0, .83)
  climb(BOXES, [-4.23, 0, 38.09], 0, 1.154)
  climb(EXEC_BOXES, [392, 0, 51.25], Math.PI, 1.41)
  climb(ROOF_BOXES, [128.8, 1.44, 29.6], 0, 2.39)
  climb(ROOF_BOXES, [146, 0, 6.18], 0, .79)
  climb(ROOF_BOXES, [122.65, 1.44, 34.4], 0, 3.31)
})

test('unreachable, thin, obstructed and prohibited surfaces cannot initiate a climb', () => {
  const tall: Box = { kind: 'prop', x: 0, y: .95, z: .9, w: 2, h: 1.9, d: 1 }
  for (const boxes of [
    [{ ...tall, h: 3, y: 1.5 }], [{ ...tall, kind: 'wall' as const }],
    [{ ...tall, kind: 'rail' as const }], [{ ...tall, w: .1 }],
    [tall, { ...tall, y: 2.25, h: .7, label: 'monitor' }],
    ...['coolant', 'screen', 'staff', 'studentChair', 'sam', 'microwaveWait'].map(label => [{ ...tall, label }]),
  ]) {
    const c = run(boxes, [0, 0, 0])
    for (let i = 0; i < 90; i++) c.tick({ held: true, jump: i === 0, z: 1 })
    assert.ok(!c.events.some(e => e.type === 'climb'))
    assert.ok(c.frame.grounded && c.frame.position.z < .4)
  }
})
