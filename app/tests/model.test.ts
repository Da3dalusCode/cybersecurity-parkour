import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { ANDREW_REST, createAndrew } from '../src/character/model'

test('Andrew is a single weighted humanoid with a complete bind pose, including fingers', () => {
  const avatar = createAndrew()
  const { mesh, root, bones, skeleton } = avatar
  try {
    assert.ok(mesh.isSkinnedMesh)
    assert.equal(mesh.skeleton, skeleton)
    assert.equal(Object.keys(bones).length, ANDREW_REST.length)
    for (const { name, parent, at } of ANDREW_REST) {
      const bone = bones[name]
      assert.equal(bone.parent, parent ? bones[parent] : root, name)
      assert.ok(bone.getWorldPosition(new Vector3()).distanceTo(new Vector3(...at)) < 1e-6, name)
    }
    const { skinIndex, skinWeight, position } = mesh.geometry.attributes
    assert.equal(skinWeight.count, position.count)
    assert.equal(skinIndex.count, position.count)
    const weighted = new Set<string>()
    const shared = new Set<string>()
    const vertex = new Vector3(), bound = new Vector3()
    for (let i=0; i<position.count; i++) {
      const labels = []
      let sum = 0
      for (let slot=0; slot<4; slot++) {
        const w = skinWeight.getComponent(i,slot)
        assert.ok(w >= 0 && w <= 1)
        if (!w) continue
        const bone = skeleton.bones[skinIndex.getComponent(i,slot)]
        assert.ok(bone)
        sum+=w
        weighted.add(bone.name)
        labels.push(bone.name)
      }
      if (labels.length > 1) labels.forEach(name=>shared.add(name))
      assert.ok(Math.abs(1-sum) < 1e-6)
      vertex.fromBufferAttribute(position,i)
      mesh.getVertexPosition(i,bound)
      assert.ok(bound.distanceTo(vertex)<1e-6, 'skin binding changed the rest pose')
    }
    for (const side of ['left','right']) {
      for (const finger of ['Index','Middle','Ring','Pinky','Thumb']) {
        for (const part of [1,2,3]) assert.ok(weighted.has(side+finger+part))
      }
      for (const name of ['Shoulder','UpperArm','Forearm','Hand','Thigh','Shin','Foot','Toe']) {
        assert.ok(shared.has(side+name), 'missing cross-joint weights for '+side+name)
      }
    }
    for (const name of ['hips','spine','chest','neck','head','jaw']) assert.ok(shared.has(name))
  } finally {
    avatar.dispose()
  }
})

test('Skin data survives independent replay and player transforms', () => {
  const player = createAndrew()
  const replay = createAndrew()
  try {
    const compare = (i: number) => {
      const a = player.mesh.getVertexPosition(i,new Vector3())
      const b = replay.mesh.getVertexPosition(i,new Vector3())
      return a.distanceTo(b)
    }
    player.root.position.set(9,2,-5)
    player.root.rotation.y = 1.4
    player.root.updateMatrixWorld(true)
    const count = player.mesh.geometry.attributes.position.count
    for(let i=0;i<count;i+=7) assert.ok(compare(i)<1e-6)
    player.bones.jaw.rotation.x = .29
    player.root.updateMatrixWorld(true)
    assert.equal(replay.bones.jaw.rotation.x, 0)
    let largest=0
    for(let i=0;i<count;i++) largest=Math.max(largest,compare(i))
    assert.ok(largest>.02 && largest<.045, 'the lower jaw must actually deform the face')
  } finally {
    player.dispose()
    replay.dispose()
  }
})

test('The outside of a deeply bent elbow and knee retains volume on both sides', () => {
  const avatar=createAndrew()
  const { mesh, root, bones }=avatar
  try {
    const { position }=mesh.geometry.attributes
    const p=new Vector3(), pivot=new Vector3()
    for (const side of ['left','right']) {
      for (const name of ['Shin','Forearm']) {
        const joint=bones[side+name]
        joint.getWorldPosition(pivot)
        const direction=name==='Shin'?1:-1
        let index=-1, radius=0
        for (let i=0;i<position.count;i++) {
          p.fromBufferAttribute(position,i).sub(pivot)
          if (Math.abs(p.y)>.014 || Math.abs(p.x)>.02) continue
          if (p.z*direction>radius) {
            index=i
            radius=p.z*direction
          }
        }
        assert.ok(index>=0 && radius>.04)
        joint.rotation.x=1.86*direction
        root.updateMatrixWorld(true)
        const bent=mesh.getVertexPosition(index,p).distanceTo(pivot)
        assert.ok(bent>radius*.79 && bent<radius*1.18,
          side+name+' collapsed or overextended when flexed')
        joint.rotation.x=0
        root.updateMatrixWorld(true)
      }
    }
  } finally {
    avatar.dispose()
  }
})

test('The shout opens the lips and lifts the cheeks without moving the glasses', () => {
  const avatar=createAndrew()
  const { mesh, root, bones }=avatar
  try {
    const { position,normal }=mesh.geometry.attributes
    const { normal: posed }=mesh.geometry.morphAttributes
    const p=new Vector3()
    for (const attribute of [normal,...posed!]) {
      for (let i=0;i<attribute.count;i++) {
        const n=p.fromBufferAttribute(attribute,i).length()
        assert.ok(Number.isFinite(n) && n>.99 && n<1.01,'non-unit normal at '+i)
      }
    }
    const find=(x:number,y:number,z:number,tolerance=1e-6)=>{
      const landmark=new Vector3(x,y,z).multiplyScalar(.001)
      for (let i=0;i<position.count;i++) {
        if (p.fromBufferAttribute(position,i).distanceTo(landmark)<tolerance) return i
      }
      throw new Error('Missing facial landmark')
    }
    const upper=find(0,1585,124), lower=find(0,1584,124)
    const corner=find(39,1591,111), cheek=find(45,1604,110)
    // The dark upper rim is a tube with a 3.6 mm radius around this point.
    const lens=find(66,1673,116,.00361)
    const sample=(i:number)=>mesh.getVertexPosition(i,new Vector3())
    const lensRest=sample(lens)
    assert.ok(sample(upper).distanceTo(sample(lower))<.002)
    bones.jaw.rotation.x=.157 // a partially open syllable at the vault apex
    root.updateMatrixWorld(true)
    assert.ok(sample(upper).y-sample(lower).y>.026)
    assert.ok(sample(corner).x>.044)
    assert.ok(sample(cheek).y>1.607)
    assert.ok(lensRest.distanceTo(sample(lens))<1e-6)
  } finally {
    avatar.dispose()
  }
})
