import assert from 'node:assert/strict'
import test from 'node:test'
import {Group, Mesh, MeshBasicMaterial, SkinnedMesh, Vector3} from 'three'
import type {Art} from '../src/content/finishes'
import {createSam} from '../src/content/sam'

test('Sam signals with one arm, reaches, points, then lowers both arms with fixed limb lengths', t => {
  const room=new Group()
  const contact=new MeshBasicMaterial()
  const animate=createSam(room,{materials:{contact}} as Art)
  const mesh=room.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  assert.ok(mesh instanceof SkinnedMesh)
  t.after(()=>{
    room.traverse(node=>{if(node instanceof Mesh)node.geometry.dispose()})
    assert.ok(!Array.isArray(mesh.material))
    mesh.material.dispose()
    contact.dispose()
  })
  const bone=(id:string)=>mesh.skeleton.getBoneByName(id)!
  const point=(id:string)=>new Vector3().setFromMatrixPosition(bone(id).matrixWorld)
  const player=new Vector3(69,0,6.8)
  const last=new Map<string,Vector3>()
  for(let frame=0;frame<360;frame++){
    const time=frame/60
    animate(time+1.26,1/60,frame<300,player,time<3.33?time:undefined)
    room.updateMatrixWorld(true)
    mesh.skeleton.update()
    assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite))
    for(const s of ['-1','1']) {
      const elbow=point('elbow'+s),wrist=point('wrist'+s)
      assert.ok(Math.abs(elbow.distanceTo(point('shoulder'+s))-.31)<1e-5)
      assert.ok(Math.abs(wrist.distanceTo(elbow)-.28)<1e-5)
      const joint=bone('elbow'+s)
      assert.equal(joint.rotation.y,0)
      assert.equal(joint.rotation.z,0)
      const bend=Math.PI/2-joint.rotation.x
      assert.ok(bend>=0&&bend<2.5)
      if(last.has(s))assert.ok(wrist.distanceTo(last.get(s)!)<.075,'wrist snapped')
      last.set(s,wrist)
      if(frame===355)assert.ok(wrist.y<.91,'hands still raised after shutdown')
    }
    if(frame===13)assert.ok(point('wrist-1').y-point('wrist1').y>.25)
    if(frame===61)assert.ok(point('wrist-1').z<point('shoulder-1').z-.28)
    if(frame===136)assert.ok(point('digit-1_1Tip').y>point('wrist-1').y+.075)
    if(frame===179) {
      assert.ok(point('wrist-1').x>point('shoulder-1').x+.31)
      assert.ok(bone('digit-1_0').rotation.x<0&&bone('digit-1_1').rotation.x>.85)
    }
  }
})
