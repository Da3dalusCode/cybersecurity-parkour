import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Mesh,MeshLambertMaterial,Vector3} from 'three'
import type {Art} from '../src/content/finishes'
import {seatedTeam,type Reaction,type Seat} from '../src/content/staff'
import {reactionTrack} from '../src/content/staffReactions'

const seat:Seat={x:0,y:0,z:0,id:3,facing:0}
const yell:Reaction={x:1,z:1,at:5,type:'yell',level:3}

test('a startle is local, clock driven and settles even when the last event stays active',()=>{
  const track=reactionTrack(seat)
  assert.equal(track(0,4.9,yell),undefined)
  assert.equal(track(0,5,yell),undefined)
  const wave=track(0,5.51,yell)!
  assert.ok(wave.raise>.6 && wave.focus>.8)
  const quiet=track(0,5.51,yell,true)!
  assert.ok(quiet.focus>0 && quiet.focus<.5)
  assert.equal(quiet.raise+quiet.lean+quiet.jolt,0)
  assert.equal(track(0,7.39,yell),undefined)
  assert.equal(track(0,9.4,{...yell,at:9,z:20}),undefined)
  assert.ok(track(0,.51,{...yell,at:0})!.raise>.6)
  assert.equal(track(0,.52),undefined)
})

test('seated witnesses track a slide below the desk and a wall jump above it',()=>{
  const aim=(type:Reaction['type'])=>reactionTrack(seat)(0,5.38,{...yell,type})!.pitch
  assert.ok(aim('slide')>0)
  assert.ok(aim('walljump')<0)
  const turn=reactionTrack(seat)
  assert.ok(turn(0,5.34,yell)!.yaw>0)
  assert.ok(turn(-.8,5.99,yell)!.yaw<0)
  const sequence=reactionTrack(seat)
  const jump:Reaction={...yell,type:'jump'}
  const slide:Reaction={...yell,type:'slide',at:5.44}
  const raised=sequence(0,5.44,jump)!.raise
  assert.equal(sequence(0,5.44,slide)!.raise,raised)
  assert.ok(sequence(0,5.68,slide)!.pitch>0)
})

test('the memo stays in both hands and the phone and pencil stay on their proper arms', t=>{
  const body=new MeshLambertMaterial({vertexColors:true})
  const room=new Group()
  const update=seatedTeam(room,{materials:{body}} as Art,[0,1,2,7,10].map(id=>({...seat,id})))
  t.after(()=>{
    room.traverse(m=>{
      if(m instanceof Mesh){
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    body.dispose()
  })
  const [reader,typist,caller,writer,coffee]=room.children
  const arm=(person:typeof reader,name:string)=>person.getObjectByName(name)!.rotation.x
  const player=new Vector3(1,0,1)
  for(let frame=0;frame<180;frame++){
    update(player,5+frame/60,1/60,yell)
    assert.equal(arm(reader,'memo'),arm(reader,'relbow'))
    assert.equal(arm(reader,'memo'),arm(reader,'lelbow'))
    assert.equal(arm(coffee,'left forearm'),arm(coffee,'right forearm'))
    assert.equal(arm(caller,'right forearm'),0)
    assert.ok(Math.abs(arm(writer,'left forearm'))<.1)
    if(frame===18)assert.ok(arm(reader,'memo')<-.3)
    if(frame===18)for(const actor of [reader,typist,caller,writer,coffee]){
      assert.ok(actor.getObjectByName('gasp')!.scale.y>.7)
    }
    if(frame===34){
      assert.ok(arm(typist,'relbow')<-.55 && arm(typist,'lelbow')<-.55)
      assert.ok(arm(caller,'left forearm')<-.7)
      assert.ok(arm(writer,'right forearm')<-.7)
    }
  }
  assert.ok(Math.abs(arm(typist,'relbow'))<.01)
  assert.ok(Math.abs(arm(caller,'left forearm'))<.01)
  assert.ok(caller.getObjectByName('gasp')!.scale.y<.01)
})
