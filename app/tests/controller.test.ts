import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { BOXES, SPAWN, TASKS } from '../src/content/layout.ts'
import { createController } from '../src/game/controller.ts'
import type { Input, MotionFrame, MoveEvent, Point } from '../src/game/types.ts'

const rest = { x: 0, z: 0, sprint: false, jump: false, held: false, slide: false }
const north = { z: -1, sprint: true }
const east = { x: 1, sprint: true }
const south = { z: 1, sprint: true }
const west = { x: -1, sprint: true }
const near = (a: number, b: number, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, [a, b].join(' ≉ '))

function run(point: Point = [0, 0, 0], boxes = BOXES, yaw = Math.PI) {
  const events: MoveEvent[] = []
  const { frame, reset, step, knock } = createController(boxes, event => events.push(event))
  reset(point, yaw)
  const advance = (ticks: number, input: Partial<Input> | (()=>Partial<Input>) = {}, check: (f: MotionFrame, i: number) => void = () => {}) => {
    for (let i = 0; i < ticks; i++) {
      const keys = typeof input==='function' ? input() : {...input,jump:i===0&&!!input.jump}
      step({ ...rest, ...keys }, 1 / 60)
      check(frame, i)
    }
  }
  return {
    frame, reset, step, knock, advance,
    events: (type: MoveEvent['type']) => events.filter(e => e.type === type),
  }
}

test('walk, sprint, change direction and stop with bounded acceleration and yaw rate', () => {
  const c = run([0, 0, 0], [])
  let velocity = new Vector3(), yaw = c.frame.yaw
  function bounded(f: MotionFrame) {
    assert.ok(f.velocity.distanceTo(velocity) <= 26 / 60 + 1e-6)
    assert.ok(Math.abs(f.yaw - yaw) <= 11 / 60 + 1e-6)
    velocity.copy(f.velocity)
    yaw = f.yaw
  }
  c.advance(30, { z: -1 }, bounded)
  assert.equal(c.frame.action, 'walk')
  near(c.frame.velocity.length(), 2.3)
  c.advance(30, north, bounded)
  assert.equal(c.frame.action, 'run')
  near(c.frame.velocity.length(), 6.8)
  c.advance(60, east, bounded)
  near(Math.sin(c.frame.yaw), 1)
  c.advance(30, {}, bounded)
  assert.equal(c.frame.action, 'idle')
  assert.ok(c.events('step').length >= 6)
})

test('held jumps clear more than taps, with late takeoff and pre-landing buffering', () => {
  function apex(held: boolean) {
    const c = run([0, 0, 0], [])
    let highest = 0
    c.advance(65, { jump: true, held }, f => highest = Math.max(highest, f.position.y))
    assert.equal(c.events('jump').length, 1)
    assert.equal(c.events('land').length, 1)
    return highest
  }
  assert.ok(apex(true) > 1.15 && apex(false) < .93)
  const c = run([0, .8, .25], [{ x: 0, y: .4, z: 1, w: 3, d: 2, h: .8 }])
  c.advance(14, north)
  assert.equal(c.frame.grounded, false)
  c.advance(1, { ...north, jump: true })
  assert.ok(c.frame.velocity.y > 6)
  const fall = run([0, 1, 0], [])
  fall.advance(14)
  fall.advance(10, { jump: true, held: true })
  assert.equal(fall.events('jump').length, 1)
  assert.equal(fall.frame.action, 'jump')
})

test('sprinting without a fresh jump never starts a vault, including after a reset',()=>{
  const c=run(SPAWN)
  for(const held of [false,true]){
    c.reset(SPAWN)
    let prompt=false
    c.advance(175,{...north,held},f=>{if(f.vaultDistance!==undefined)prompt=true})
    assert.ok(prompt)
    assert.equal(c.events('vault').length,0)
  }
})

test('a fresh tap before landing queues only the next reachable desk, without a timing bonus', () => {
  function opening(tapAt: number, boxes = BOXES) {
    const c = run(SPAWN, boxes)
    let first = false, second = false
    c.advance(132, () => {
      const f = c.frame
      let jump = false
      if (!first && f.vaultDistance !== undefined && f.vaultDistance <= 1.82) {
        first = jump = true
      } else if (!second && f.action === 'vault' && f.progress >= tapAt) {
        second = jump = true
      }
      return { ...north, jump, held: tapAt === Infinity && first }
    })
    return c
  }
  for (const phase of [.8, .95]) {
    const c = opening(phase)
    assert.deepEqual(c.events('vault').map(e => e.perfect), [true, false])
    assert.equal(c.events('jump').length, 0)
    assert.equal(c.events('land').length, 2)
    assert.equal(c.events('stumble').length, 1, 'no third tap at the last desk')
  }
  // Too early, or simply holding the original press.
  for (const phase of [.25, Infinity]) assert.equal(opening(phase).events('vault').length, 1)
  const clear = opening(.8, [{ kind: 'desk', x: 0, y: .39, z: 8, w: 3, h: .78, d: .84 }])
  assert.equal(clear.events('vault').length, 1)
  assert.equal(clear.events('jump').length, 1)
})

test('printer run pins the palm to each desk, with a continuous root trajectory', () => {
  const c = run(SPAWN)
  let first: Vector3 | undefined, previous = c.frame.position.clone()
  let plants = 0
  c.advance(215, ()=>({...north,jump:c.frame.vaultDistance!==undefined}), f => {
    assert.ok(previous.distanceTo(f.position) < .20)
    previous.copy(f.position)
    if (f.action !== 'vault') { first = undefined; return }
    if (!first) {
      first = f.handTarget!.clone()
      plants++
      near(first.x, -.35)
      near(first.y, .78)
      near(f.groundAt(first.x, first.z, first.y), first.y)
      assert.equal(f.handSide, 'left')
    }
    assert.deepEqual(f.handTarget, first)
    if (f.progress > .42 && f.progress < .65) near(f.position.y, .81)
  })
  assert.equal(plants, 3)
  assert.equal(c.events('impact').length, 0)
  assert.equal(c.events('land').length, 3)
})

test('a monitor over a desk blocks the entire vault before takeoff', () => {
  const c = run([0, 0, 3], [
    { kind: 'desk', x: 0, y: .4, z: 0, w: 2, h: .8, d: 1 },
    { kind: 'prop', x: 0, y: 1.1, z: -.25, w: .6, h: .6, d: .05 },
  ])
  let attempted=false
  c.advance(75, ()=>{
    const jump=!attempted&&c.frame.vaultDistance!==undefined
    if(jump)attempted=true
    return {...north,jump}
  })
  assert.ok(attempted)
  assert.equal(c.events('vault').length, 0)
  assert.equal(c.events('impact')[0].bone, 'leftThigh')
  assert.ok(c.frame.position.z >= .779)
})

test('stairs and alternating pallet heights stay grounded in both directions', () => {
  for (const point of [[16.5, 0, .6], [11.1, 0, -4.7]] as Point[]) {
    const c = run(point, BOXES, 0)
    const uneven = point[0] < 12
    let previous = 0, dipped = false
    function onSteps(f: MotionFrame) {
      assert.ok(f.grounded)
      if (f.position.y < previous - .002) dipped = true
      assert.ok(Math.abs(f.position.y - previous) < .11)
      previous = f.position.y
    }
    c.advance(uneven ? 176 : 84, { z: 1 }, onSteps)
    c.advance(12, {}, onSteps)
    near(c.frame.position.y, uneven ? .62 : .64, .001)
    assert.equal(dipped, uneven)
    c.advance(uneven ? 176 : 84, { z: -1 }, onSteps)
    c.advance(12, {}, onSteps)
    near(c.frame.position.y, 0, .001)
    const { groundAt } = c.frame
    near(groundAt(8.75, 12.5, 1), .16)
    near(groundAt(9.5, 12.5, 1), .32)
    near(groundAt(10.25, 12.5, 1), .48)
    near(groundAt(16.5, 8, 1), .64)
    near(groundAt(16.5, 8, 1.5), 1.4)
  }
})

test('climb from a stop and leave the table without a lateral pop', () => {
  const c = run([16.5, .64, 5.4], BOXES, 0)
  c.advance(20, { z: 1 })
  c.advance(39, { z: 1, jump: true })
  assert.equal(c.events('climb').length, 1)
  near(c.frame.position.y, 1.4)
  let previous = c.frame.position.z
  c.advance(134, { z: 1 }, f => {
    assert.ok(Math.abs(f.position.z - previous) <= 2.3 / 60 + .001)
    previous = f.position.z
  })
  assert.ok(c.frame.position.z > 11)
  near(c.frame.position.y, .64)
})

test('take off uphill without being pushed to the side of the ramp or stairwell', () => {
  for (const [start, direction] of [
    [[9, .64 / 3, 12.5], east],
    [[16.5, .16, 1.63], south],
  ] as const) {
    const c = run([...start])
    const before = c.frame.position.clone()
    c.advance(20, { ...direction, held: true, jump: true }, f => {
      assert.ok(f.position.distanceTo(before) < .13)
      assert.ok(f.position.x >= before.x && f.position.z >= before.z)
      before.copy(f.position)
    })
    assert.ok(c.frame.position.y > 1.25)
  }
})

test('a raised worktop blocks walking, permits sliding and cannot force a premature stand', () => {
  const c = run([8, 0, 12.5])
  c.advance(100, { x: -1 })
  near(c.frame.position.x, 5.76)
  c.advance(95, { x: -1, slide: true })
  assert.equal(c.events('slide').length, 1)
  assert.ok(c.frame.position.x < 4)
  const crawl = run([0, 0, 0], [{ x: 0, z: 0, y: 1, w: 2, h: .1, d: 3, kind: 'low' }])
  crawl.advance(70, { jump: true })
  assert.equal(crawl.frame.action, 'slide')
  crawl.advance(140, { z: 1 })
  assert.equal(crawl.frame.action, 'walk')
})

test('missing the timing costs momentum, but a single late tap after a stumble still works', () => {
  const table = run([16.5, 0, -.5], BOXES, 0)
  table.advance(65, south)
  assert.equal(table.frame.action, 'stumble')
  table.advance(70, { ...south, jump: true })
  assert.equal(table.events('climb').length, 1)
  near(table.frame.position.y, 1.4)
  const raised = run([13, .64, 12.5], BOXES, -Math.PI / 2)
  raised.advance(75, west)
  assert.equal(raised.frame.action, 'stumble')
  raised.advance(1, { ...west, slide: true })
  raised.advance(90, west)
  assert.equal(raised.events('slide').length, 1)
  assert.ok(raised.frame.position.x < 4)
})

test('run the break room wall above the bins and kick away on a second jump', () => {
  const c = run([3.4, 0, -12.85], BOXES, Math.PI / 2)
  c.advance(20, east)
  c.advance(30, { ...east, jump: true, held: true })
  assert.equal(c.frame.action, 'wallrun')
  near(c.frame.position.z, -13.03, .002)
  near(c.frame.handTarget!.z, -13.6)
  assert.equal(c.frame.wallNormal!.z, 1)
  c.advance(1, { ...east, jump: true })
  assert.ok(c.frame.velocity.z > 4 && c.frame.velocity.y > 4)
  c.advance(53, east)
  assert.equal(c.events('wallrun').length, 1)
  assert.equal(c.events('walljump').length, 1)
  assert.ok(c.frame.grounded)
  assert.equal(c.events('impact').length, 0)
})

test('hard falls knock down and recover, a timed roll protects forward momentum', () => {
  const c = run([3, 2.5, 2])
  c.advance(42)
  assert.equal(c.frame.action, 'recover')
  near(c.frame.position.x, 3)
  near(c.frame.position.z, 2)
  assert.equal(c.events('impact')[0].bone, 'hips')
  assert.ok(c.events('impact')[0].impulse!.y > 23)
  c.advance(70)
  assert.equal(c.frame.action, 'idle')
  const roll = run([0, 2.25, 0], [])
  roll.advance(34, { ...east, slide: true })
  assert.equal(roll.frame.action, 'roll')
  assert.equal(roll.events('impact').length, 0)
  assert.ok(roll.frame.velocity.x > 2)
})

test('chest, head and side impacts differ and have the right normal', () => {
  const c = run([3, 0, -10])
  c.advance(42, north)
  const chest = c.events('impact')[0]
  assert.equal(chest.bone, 'chest')
  assert.ok(chest.impulse!.z > 18)
  assert.equal(c.frame.action, 'stumble')
  const h = run([0, 0, 0], [{ x: 0, z: 0, y: 2.15, w: 4, d: 4, h: .1 }])
  h.advance(20, { jump: true, held: true })
  const head = h.events('impact')[0]
  assert.equal(head.bone, 'head')
  assert.ok(head.impulse!.y < 0 && head.strength! < chest.strength!)
  const wall = [{ x: 0, z: 0, y: 2, w: 20, d: .012, h: 4, kind: 'wall' as const }]
  for (const sign of [-1, 1]) {
    const side = run([0, 0, 4], wall)
    side.advance(60, { x: sign * Math.SQRT1_2, z: -Math.SQRT1_2, sprint: true })
    assert.equal(side.events('impact')[0].bone, (sign > 0 ? 'left' : 'right') + 'UpperArm')
    assert.ok(side.frame.position.z >= .285)
  }
})

test('one continuous office circuit, at 30, 60 and 120 Hz, completes all four tasks', () => {
  let previous
  for (const hz of [30, 60, 120]) {
    const c = run(SPAWN)
    const keys = (ticks: number, input: Partial<Input> = {}) => {
      for (let i = 0; i < ticks * hz / 60; i++) {
        const tap=input.sprint&&c.frame.vaultDistance!==undefined
        c.step({ ...rest, ...input, jump: !!tap || i === 0 && !!input.jump }, 1 / hz)
      }
    }
    function stopAt(index: number) {
      keys(30)
      const { point, radius } = TASKS[index]
      assert.ok(c.frame.position.distanceTo(new Vector3(...point)) <= radius)
    }
    keys(214, north)
    stopAt(0)
    keys(148, east)
    stopAt(1)
    keys(150, south)
    keys(36, { ...south, jump: true, held: true })
    keys(30, { ...south, slide: true })
    stopAt(2)
    keys(90, west)
    keys(64, { ...west, slide: true })
    // Turn off the south edge of the aisle and aim through the centre of
    // the private office doorway, clear of the return on the L desk.
    keys(30,{...west,x:-.967,z:-.254})
    keys(30,west)
    stopAt(3)
    assert.equal(c.events('vault').length, 4)
    assert.equal(c.events('slide').length, 2)
    assert.equal(c.events('impact').length, 0)
    if (previous) near(previous.distanceTo(c.frame.position), 0)
    previous = c.frame.position.clone()
  }
})
