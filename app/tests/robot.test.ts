import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { Vector3 } from 'three'
import { createRobot, type RobotMode } from '../src/character/robot'
import type { Box } from '../src/game/types'
import { EXEC_BOXES, PURSUIT } from '../src/content/executiveLayout'
import { makeWorld } from '../src/game/controllerWorld'
import { robotAt } from '../src/game/robotRoute'

const dt = 1 / 60

function fixture(t: TestContext) {
  const robot = createRobot()
  const { root, skeleton } = robot
  t.after(() => robot.dispose())
  let time = 0
  function advance(speed: number, mode: RobotMode, frames = 1, air = 0) {
    for (let i = 0; i < frames; i++) {
      time += dt
      root.position.z += speed * dt
      robot.update(time, dt, speed, mode, air)
    }
    root.updateMatrixWorld(true)
  }
  const bone = (name: string) => skeleton.getBoneByName(name)!
  const pos = (name: string) => new Vector3().setFromMatrixPosition(bone(name).matrixWorld)
  return { ...robot, advance, bone, pos }
}

test('robot armor stays rigidly attached to its articulated joints in one skinned batch', t => {
  const { mesh, skeleton } = fixture(t)
  assert.equal(Array.isArray(mesh.material), false)
  assert.ok(mesh.geometry.index!.count / 3 < 30000)
  const { skinIndex, skinWeight, normal } = mesh.geometry.attributes
  const n = new Vector3()
  const mounted = new Set<number>()
  for (let i = 0; i < skinIndex.count; i++) {
    const joint = skinIndex.getX(i)
    assert.ok(skeleton.bones[joint])
    assert.equal(skinWeight.getX(i), 1)
    assert.ok(Math.abs(n.fromBufferAttribute(normal, i).lengthSq() - 1) < 1e-5)
    mounted.add(joint)
  }
  assert.equal(mounted.size, skeleton.bones.length)
})

test('both robot feet plant in world space at slow walk, jog and full chase speed', t => {
  const { advance, pos, bone } = fixture(t)
  for (const speed of [.55, 1.35, 3.5, 8.62]) {
    const mode = speed < 3 ? 'idle' : 'runaway'
    advance(speed, mode, 90)
    const feet = ['left', 'right'].map(side => ({
      side, planted: 0, last: pos(side + 'Foot'), bend: bone(side + 'Shin').rotation.x,
    }))
    for (let i = 0; i < 120; i++) {
      advance(speed, mode)
      for (const f of feet) {
        const foot = pos(f.side + 'Foot')
        const bend = bone(f.side + 'Shin').rotation.x
        assert.ok(foot.y >= .08999 && pos(f.side + 'Toe').y >= .02139)
        assert.ok(bend > 0 && bend < 2.55 && Math.abs(bend - f.bend) < .65)
        if (foot.y < .09001 && f.last.y < .09001) {
          f.planted++
          assert.ok(f.last.distanceTo(foot) < .002, `${f.side} skid at ${speed} m/s`)
        }
        f.last.copy(foot)
        f.bend = bend
      }
    }
    for (const f of feet) assert.ok(f.planted > 10)
  }
})

test('robot tucks both feet on a vault, brakes, powers down on one knee, and resets', t => {
  const { advance, pos, skeleton } = fixture(t)
  advance(8.62, 'runaway', 90)
  advance(8.62, 'runaway', 8, 1.17)
  assert.ok(pos('rightFoot').y > .32 && pos('leftFoot').y > .32)
  assert.ok(pos('rightWrist').distanceTo(pos('leftWrist')) > 1.18)
  advance(0, 'runaway', 100)
  for (const side of ['left', 'right']) assert.ok(Math.abs(pos(side + 'Foot').y - .09) < .0001)
  advance(0, 'off', 95)
  assert.ok(pos('leftShin').y < .07 && pos('rightShin').y > .45)
  assert.ok(pos('head').y < 1.12)
  const resting = skeleton.bones.map(b => b.quaternion.clone())
  advance(0, 'off', 30)
  skeleton.bones.forEach((b, i) => assert.ok(b.quaternion.angleTo(resting[i]) < .0001))
  advance(0, 'idle', 90)
  assert.ok(pos('head').y > 1.5)
  assert.ok(pos('leftWrist').y < .94 && pos('rightWrist').y < .94)
})

test('the chase rig plants heel and toe across the route and on a stepped test surface in both directions', t => {
  const steps:Box[]=Array.from({length:16},(_,i)=>{
    const h=(i+1)*2.6/16
    return {kind:'stair',label:'step',x:0,y:h/2,z:i*.5+.25,w:4,h,d:.5}
  })
  const terrain:Box[] = [...EXEC_BOXES,...steps,{kind:'floor',x:0,y:2.5,z:12,w:4,h:.2,d:8}]
  const bot = createRobot(terrain)
  t.after(() => bot.dispose())
  const { ground } = makeWorld(terrain.filter(b => b.kind === 'stair' || b.kind === 'ramp' || b.kind === 'floor'))
  const points = ['left', 'right'].flatMap(side => [
    { bone: bot.skeleton.getBoneByName(side + 'Foot')!, local: new Vector3(0, -.09, -.074) },
    { bone: bot.skeleton.getBoneByName(side + 'Toe')!, local: new Vector3(0, -.0214, .0881) },
  ])
  const sample = new Vector3()
  let time = 0, contacts = 0
  for (const stage of [...PURSUIT.slice(1), 1, -1]) {
    for (let frame = 0; frame < 244; frame++) {
      const r = robotAt(Math.abs(stage), (stage < 0 ? 243 - frame : frame) * dt)
      if (Math.abs(stage)===1) {
        const z=(stage>0?frame:243-frame)*dt*3-2
        Object.assign(r,{x:0,y:Math.min(2.6,Math.max(0,z*.325)),z,speed:3,yaw:stage>0?0:Math.PI,mode:'runaway'})
      }
      bot.root.position.set(r.x, r.y, r.z)
      bot.root.rotation.y = r.yaw
      bot.update(time += dt, dt, r.speed, r.mode, r.air)
      bot.root.updateMatrixWorld(true)
      for (const point of points) {
        sample.copy(point.local).applyMatrix4(point.bone.matrixWorld)
        const surface = ground(sample.x, sample.z, Infinity)
        assert.ok(sample.y >= surface - .003, `${point.bone.name} clips stage ${stage} at frame ${frame}`)
        if (surface > .01 && surface < 2.59 && Math.abs(surface - sample.y) < .01) contacts++
      }
    }
  }
  assert.ok(contacts > 10)
})
