import test,{type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Group,PerspectiveCamera} from 'three'
import {ANDREW_REST} from '../src/character/model'
import {DT,Engine} from '../src/game/engine'
import {GhostRun,personalGhostTime} from '../src/game/ghost'
import {SIZE,validateTrack,type GhostTrack} from '../src/game/ghostFormat'
import {createGhostView} from '../src/game/ghostView'
import {clearInput,lift,press} from '../src/game/input'
import {configure,home,patch,request,start} from '../src/game/session'
import {events,Shift} from '../src/game/shift'

function storage(t:TestContext){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const entries=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>entries.get(key)??null,
    setItem:(key:string,value:string)=>entries.set(key,value)
  }})
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else Reflect.deleteProperty(globalThis,'localStorage')
  })
  return entries
}

function runner(){
  return {root:new Group(),bones:Object.fromEntries(ANDREW_REST.map(({name})=>[name,new Bone()]))}
}
function record(s:Shift,ticks:number,timeout=false,opponent?:GhostTrack|null){
  const run=new GhostRun(s,false,opponent),rig=runner()
  s.started=true
  for(let i=1;i<=ticks;i++){
    s.elapsed=i*DT
    rig.root.position.set(343,-.125,50*i/ticks)
    if(i===ticks)s.outcome=timeout?'timeout':'success'
    run.record(rig)
  }
  return run
}

test('a ghost keeps the fastest recorded finish for this course and mode only',t=>{
  const entries=storage(t)
  assert.equal(record(new Shift(7),80,true).shared,undefined)
  assert.equal(entries.size,0)
  record(new Shift(7),90)
  assert.equal(record(new Shift(7),110).shared?.ticks,110)
  assert.equal(new GhostRun(new Shift(7),false).time,1.5)
  assert.equal(new GhostRun(new Shift(7),true).time,undefined)
  assert.equal(new GhostRun(new Shift(7,true),false).time,undefined)
  assert.equal(new GhostRun(new Shift(0),false).time,undefined)
  assert.equal(new GhostRun(new Shift(7,false,true),false).time,undefined)
  record(new Shift(7,false,true),60)
  const solo=record(new Shift(7),72,false,null)
  assert.equal(solo.time,undefined)
  assert.equal(personalGhostTime(7,false),1.2)
  assert.equal(personalGhostTime(7,true),1)
  assert.equal(new GhostRun(new Shift(7),false).time,1.2)
  assert.equal(new GhostRun(new Shift(7,false,true),false).time,1)
  const [key,raw]=[...entries][0]
  entries.set(key,JSON.stringify({...JSON.parse(raw),route:'old layout'}))
  assert.equal(new GhostRun(new Shift(7),false).time,undefined)
  entries.set(key,raw.slice(0,-1))
  assert.equal(new GhostRun(new Shift(7),false).time,undefined)
  localStorage.setItem=()=>{throw Error('No space')}
  assert.equal(record(new Shift(7),68).shared?.ticks,68)
})

test('long races keep the beginning, far side of Cytek and exact finish tick in bounded storage',t=>{
  const entries=storage(t)
  const ticks=18134
  record(new Shift(7),ticks)
  assert.ok([...entries.values()][0].length<175000)
  const replay=new Shift(7),run=new GhostRun(replay,false),rig=runner()
  assert.equal(run.time,ticks/60)
  assert.equal(run.play(rig),false)
  for(const i of [1,3,5761,11522,ticks-1,ticks]){
    replay.elapsed=i*DT
    assert.equal(run.play(rig),true)
    assert.equal(rig.root.position.x,343)
    assert.equal(rig.root.position.y,-.125)
    assert.ok(Math.abs(rig.root.position.z-50*i/ticks)<.008)
  }
  replay.elapsed+=DT
  assert.equal(run.play(rig),false)
})

test('a reset snaps across the gap instead of interpolating through a wall',t=>{
  storage(t)
  const s=new Shift(0),run=new GhostRun(s,false),rig=runner()
  s.started=true
  for(let i=1;i<=7;i++){
    s.elapsed=i*DT
    if(i===6){s.resets++;rig.root.position.x=18}
    if(i===7)s.outcome='success'
    run.record(rig)
  }
  const race=new Shift(0),ghost=new GhostRun(race,false)
  race.elapsed=6*DT
  ghost.play(rig)
  assert.equal(rig.root.position.x,0)
  race.elapsed=7*DT
  ghost.play(rig)
  assert.equal(rig.root.position.x,18)
})

test('a live retry uses shift time and the vault pose, hiding during cutaways and close passes',t=>{
  storage(t)
  configure({sound:false,mouse:false,assists:true,reduced:false})
  start(0)
  const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.038,75)
  const view=createGhostView(game.avatar)
  t.after(()=>{clearInput();view.dispose();game.dispose();home()})
  patch({phase:'running'})
  press('KeyW');press('ShiftLeft')
  let cuts=0,mark=0
  const pose=game.avatar.bones.leftThigh.quaternion.clone(),pos=game.frame.position.clone()
  for(let i=0;i<5400&&!game.shift.outcome;i++){
    if(i===161)request('reset')
    if(i===162){press('KeyW');press('ShiftLeft')}
    const {x,z}=game.frame.position,id=game.shift.taskIndex
    const jump=id>=40?game.message.startsWith('Hold Space'):id===2&&z>2.85&&z<7.35
    const slide=id>=40?game.message.startsWith('C now'):id===3&&x<9.4&&x>3.9||id===2&&z>8.2&&z<10.7
    if(jump)press('Space');else lift('Space')
    if(slide)press('KeyC');else lift('KeyC')
    game.render(camera,DT)
    if(game.shift.interaction)cuts++
    if(!mark&&game.frame.action==='vault'&&game.frame.position.y>.7&&i%4===0){
      mark=game.shift.elapsed
      pos.copy(game.frame.position)
      pose.copy(game.avatar.bones.leftThigh.quaternion)
    }
  }
  assert.ok(cuts>60&&mark>0)
  assert.equal(game.shift.outcome,'success')
  const best=game.shift.elapsed
  assert.equal(game.shift.resets,1)
  const track=game.ghost.shared!,ms=Math.round(best*1000)
  assert.ok(validateTrack(track,0,ms))
  assert.ok(validateTrack(track,0,ms,game.shift.proof))
  assert.equal(validateTrack(track,0,ms,game.shift.proof.filter(r=>events[r[1]]!=='reset')),false)
  assert.equal(validateTrack(track,1,ms),false)
  assert.equal(validateTrack(track,0,ms+1),false)
  assert.equal(new GhostRun(new Shift(1),false,track).time,undefined)
  const binary=atob(track.poses)
  const corrupt=(i:number,str:string)=>({poses:btoa(binary.slice(0,i)+str+binary.slice(i+str.length))})
  for(const bad of [
    {ticks:NaN},{stride:1},{stride:8},{extra:1},{poses:track.poses+'AAAA'},{poses:'!'+track.poses.slice(1)},
    corrupt(10,'\x80\x80\x80\x80'),corrupt(0,'\x01'),corrupt(8*SIZE,'\x7f'),corrupt(12*SIZE,'\x03'),
  ])assert.equal(validateTrack({...track,...bad},0,ms),false)
  clearInput();start(0);game.restart();patch({phase:'running'})
  assert.ok(Math.abs(game.ghost.time!-best)<1e-6)
  game.shift.elapsed=mark
  const update=(show=true)=>view.update(game,camera,show,false)
  camera.position.copy(game.avatar.root.position)
  camera.position.z+=3
  const live=game.avatar.bones.leftThigh.quaternion.clone()
  update()
  assert.equal(view.root.visible,true)
  assert.ok(view.root.position.distanceTo(pos)<.013)
  assert.ok(view.root.getObjectByName('leftThigh')!.quaternion.angleTo(pose)<.02)
  assert.ok(game.avatar.bones.leftThigh.quaternion.equals(live))
  update(false)
  assert.equal(view.root.visible,false)
  game.shift.cutaway=1
  update()
  assert.equal(view.root.visible,false)
  game.shift.cutaway=0
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document')
  const tag={hidden:true,style:{left:'',top:''}}
  Object.defineProperty(globalThis,'document',{configurable:true,value:{
    getElementById:(id:string)=>id==='rival-tag'?tag:null
  }})
  try{
    game.ghost=new GhostRun(game.shift,false,track)
    camera.position.y=2.18
    camera.lookAt(0,1.12,12.5)
    camera.updateMatrixWorld()
    update()
    assert.equal(tag.hidden,false)
    assert.match(tag.style.left,/^\d+(\.\d+)?%$/)
    assert.match(tag.style.top,/^\d+(\.\d+)?%$/)
    camera.rotateY(Math.PI)
    camera.updateMatrixWorld()
    update()
    assert.equal(tag.hidden,true)
  }finally{
    if(previous)Object.defineProperty(globalThis,'document',previous)
    else Reflect.deleteProperty(globalThis,'document')
  }
  game.avatar.root.position.copy(pos)
  update()
  assert.equal(view.root.visible,false)
  game.avatar.root.position.z-=2
  update()
  assert.equal(view.root.visible,false)
  const slower=record(new Shift(0),track.ticks+30,false,track)
  assert.equal(slower.rival,true)
  assert.equal(slower.time,track.ticks/60)
  assert.equal(slower.shared?.ticks,track.ticks+30)
  assert.equal(personalGhostTime(0,false),track.ticks/60)
  const faster=record(new Shift(0),track.ticks-30,false,track)
  assert.equal(personalGhostTime(0,false),faster.shared!.ticks/60)
  assert.equal(new GhostRun(new Shift(0),false,track).time,track.ticks/60)
})
