import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { HANDOUTS } from '../src/content/cytekLayout'
import { BOXES, SPAWN, VAULTS } from '../src/content/layout'
import type { Art } from '../src/content/finishes'
import { createPaperPhysics } from '../src/content/paperPhysics'
import { createController } from '../src/game/controller'

function setup(slide=false) {
  const room = new Group()
  const update = createPaperPhysics(room, {
    map: { sheet: [.125, .25, .0625, .125] }, materials: { print: { map: null } },
  } as unknown as Art,slide?HANDOUTS:undefined,slide?'slide':'vault')
  const mesh = room.children[0] as InstancedMesh
  const frames = () => Array.from({ length: mesh.count }, (_, i) => {
    const m = new Matrix4()
    mesh.getMatrixAt(i, m)
    return m
  })
  return { update, frames, mesh }
}

test('three actual desk vaults scatter printed sheets, settle on supporting surfaces and rewind', () => {
  const { update, frames, mesh } = setup()
  const c = createController(BOXES, () => {})
  c.reset(SPAWN, Math.PI)
  const start = frames()
  assert.equal(start.length, VAULTS.length * 4)
  assert.ok(mesh.castShadow && mesh.receiveShadow)
  const peaks = start.map(() => 0), tips = start.map(() => 0)
  const vertex = new Vector3()
  const paper = mesh.geometry.attributes.position
  const bend = mesh.geometry.attributes.pageBend
  const desks = VAULTS.map(z => BOXES.find(d => d.kind === 'desk' && d.z === z)!)
  let maxBend = 0
  for (let t = 0; t < 300; t++) {
    c.step({ x: 0, z: -1, sprint: true, jump:c.frame.vaultDistance!==undefined, slide: false, held: false }, 1 / 60)
    update(c.frame.position, t / 60, 1 / 60, c.frame.action)
    frames().forEach((m, i) => {
      const { x, z, w, d, h } = desks[Math.floor(i / 4)]
      const y = m.elements[13]
      if (c.frame.position.z > z + .7) assert.deepEqual(m, start[i])
      peaks[i] = Math.max(peaks[i], y)
      tips[i] = Math.max(tips[i], 1 - Math.abs(m.elements[5]))
      maxBend = Math.max(maxBend, Math.abs(bend.getX(i)))
      for (let v = 0; v < paper.count; v++) {
        vertex.fromBufferAttribute(paper, v)
        vertex.y += bend.getX(i) * (1 - (2 * vertex.z / .279) ** 2)
        vertex.applyMatrix4(m)
        assert.ok(vertex.y >= 0, 'corner below carpet')
        if (Math.abs(vertex.z - z) < d / 2 && Math.abs(vertex.x - x) < w / 2)
          assert.ok(vertex.y >= h, 'corner inside desk')
      }
    })
  }
  const final = frames()
  assert.ok(maxBend > .015 && maxBend < .027)
  final.forEach((m, i) => {
    assert.equal(Math.abs(bend.getX(i)), 0)
    assert.ok(peaks[i] > start[i].elements[13] + (i % 4 ? .35 : .05))
    assert.ok(tips[i] > (i % 4 ? .8 : .1))
    assert.equal(Math.abs(m.elements[5]), 1)
    assert.ok(Math.abs(m.elements[13] - (i % 4 ? 0 : .78)) < .005)
  })
  update(c.frame.position, 6, 1 / 30, 'idle')
  assert.deepEqual(frames(), final)
  update(new Vector3(...SPAWN), 0, 1 / 60, 'idle')
  assert.deepEqual(frames(), start)
})

test('only a nearby vault applies the draft, in the direction of travel and with frame-independent drag', () => {
  function sample(hz: number, direction: number) {
    const { update, frames } = setup()
    const start = frames()
    update(new Vector3(0, .5, 8), 0, 1 / hz, 'jump')
    update(new Vector3(3, .5, 8 - direction), .1, 1 / hz, 'vault')
    assert.deepEqual(frames(), start)
    for (let t = 0; t < hz / 2; t++) update(new Vector3(0, .5, 8), .2 + t / hz, 1 / hz, 'vault')
    const mid = frames()
    assert.deepEqual(mid.slice(4), start.slice(4))
    const drift = direction * (mid[1].elements[14] - start[1].elements[14])
    assert.ok(drift > .4 && drift < 2.52 * .5, 'air resistance slows forward motion')
    return mid
  }
  for (const direction of [-1, 1]) assert.deepEqual(sample(30, direction), sample(120, direction))
})

test('only a tabletop slide scatters both sets of handouts and a replay can restore them',()=>{
  const {update,frames,mesh}=setup(true)
  const before=frames(), p=new Vector3()
  assert.equal(mesh.count,8)
  const pass=(y:number,z:number,action:string)=>{
    for(let i=0;i<54;i++)update(p.set(271.6+i*.1,y,z),i/60,1/60,action)
  }
  pass(.76,31,'run')
  pass(0,31,'slide')
  pass(.76,33,'slide')
  assert.deepEqual(frames(),before)
  pass(.76,31,'slide')
  const after=frames()
  for(const i of [3,7])assert.ok(after[i].elements[13]>before[i].elements[13]+.1)
  update(p,5,0,'idle',true)
  assert.deepEqual(frames(),before)
})
