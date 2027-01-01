import assert from 'node:assert/strict'
import test,{type TestContext} from 'node:test'
import {Group, Mesh, MeshBasicMaterial, SkinnedMesh, Vector3} from 'three'
import {COMMONS_GUESTS,EXEC_BOXES,ROBOT_HOME,SAM_POSITION,SAM_START,SAM_WELCOME} from '../src/content/executiveLayout'
import type {Art} from '../src/content/finishes'
import {createSam} from '../src/content/sam'
import {commonsGuests} from '../src/content/staff'
import {SAM_CALL} from '../src/game/robotRoute'

function actor(t:TestContext){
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
  const root=room.getObjectByName('Sam')!
  const player=new Vector3(...ROBOT_HOME)
  return {root,room,animate,point,bone,player,mesh}
}

test('Sam signals with one arm, reaches, points, then lowers both arms with fixed limb lengths', t => {
  const {root,room,animate,point,bone,player,mesh}=actor(t)
  const local=(id:string)=>root.worldToLocal(point(id))
  const last=new Map<string,Vector3>()
  for(let frame=0;frame<360;frame++){
    const time=frame/60
    animate(time+1.26,1/60,Math.max(0,time-SAM_CALL),player,time<SAM_CALL?time:undefined)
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
      if(frame===355)assert.ok(wrist.y<.91,'hands still raised after his call')
    }
    if(frame===13)assert.ok(point('wrist-1').y-point('wrist1').y>.25)
    if(frame===61)assert.ok(local('wrist-1').z>local('shoulder-1').z+.28)
    if(frame===136)assert.ok(point('digit-1_1Tip').y>point('wrist-1').y+.075)
    if(frame===179) {
      assert.ok(local('wrist-1').x<local('shoulder-1').x-.31)
      assert.ok(bone('digit-1_0').rotation.x<0&&bone('digit-1_1').rotation.x>.85)
    }
  }
})

test('Sam walks through the hall on planted feet, with the same stride at a replay seek',t=>{
  const {root,room,animate,point,player,mesh}=actor(t)
  const pose=(age:number,dt=1/30)=>{
    animate(0,dt,age,player)
    room.updateMatrixWorld(true)
  }
  const home=new Vector3(...SAM_POSITION),start=new Vector3(...SAM_START)
  const walls=EXEC_BOXES.filter(b=>b.kind!=='floor'&&b.y-b.h/2<1.8)
  const positions=mesh.geometry.attributes.position
  const soles:number[]=[]
  for(let i=0;i<positions.count;i++)if(positions.getY(i)<.03)soles.push(i)
  const sample=new Vector3()
  const previous=start.clone(),replay=new Vector3()
  let leftSteps=0,rightSteps=0
  for(let frame=0;frame<=43*30;frame++){
    const age=frame/30
    pose(age)
    const {x,z}=root.position
    if(age<=3)assert.ok(root.position.equals(start))
    if(age===16)assert.ok(Math.abs(x-start.x)<.01&&Math.abs(z-42.67)<.3)
    if(age===33)assert.ok(Math.abs(x-home.x-4.02)<.01&&Math.abs(z-17.55)<.01)
    if(age===34.2)assert.ok(Math.abs(x-home.x-4.5)<.01&&Math.abs(z-16)<.3)
    if(age===42)assert.ok(root.position.equals(home))
    if(age===36)replay.copy(point('ankle1'))
    assert.ok(root.position.distanceTo(previous)<1.51/30,'discontinuous walk')
    previous.copy(root.position)
    assert.ok(!walls.some(b=>Math.abs(x-b.x)<b.w/2+.28&&Math.abs(z-b.z)<b.d/2+.28),'walked through furniture')
    let floor=Infinity
    for(const i of soles)floor=Math.min(floor,mesh.applyBoneTransform(i,sample.fromBufferAttribute(positions,i)).y)
    assert.ok(floor>=0&&floor<.007,'lost contact with the floor')
    const a=point('ankle-1'),b=point('ankle1')
    assert.ok(a.distanceTo(b)>.17,'shoes intersect on a turn')
    if(a.y>.17)rightSteps++
    if(b.y>.17)leftSteps++
  }
  assert.ok(leftSteps>100&&rightSteps>100,'both feet should swing')
  assert.ok(root.position.equals(home))
  assert.equal(root.rotation.y,Math.PI/2)
  pose(36,0)
  assert.ok(point('ankle1').distanceTo(replay)<1e-6)
  pose(-Infinity,0)
  assert.ok(root.position.equals(start))
  pose(Infinity,0)
  assert.ok(root.position.equals(new Vector3(...SAM_WELCOME)))
})

test('all standing guests are on the commons floor and facing the demonstration',t=>{
  const room=new Group(),body=new MeshBasicMaterial()
  const watch=commonsGuests(room,{materials:{body}} as Art,COMMONS_GUESTS,ROBOT_HOME)
  t.after(()=>{
    room.traverse(node=>{if(node instanceof Mesh)node.geometry.dispose()})
    body.dispose()
  })
  const target=new Vector3(...ROBOT_HOME)
  watch(target,target,0,false)
  room.updateMatrixWorld(true)
  assert.equal(room.children.length,4)
  for(const guest of room.children){
    assert.ok(guest instanceof SkinnedMesh)
    guest.geometry.computeBoundingBox()
    const bounds=guest.geometry.boundingBox!.clone().applyMatrix4(guest.matrixWorld)
    assert.ok(Math.abs(bounds.min.y)<.005&&bounds.max.y>1.65)
    const direction=target.clone().sub(guest.position).setY(0).normalize()
    assert.ok(guest.getWorldDirection(new Vector3()).dot(direction)>.99)
  }
})
