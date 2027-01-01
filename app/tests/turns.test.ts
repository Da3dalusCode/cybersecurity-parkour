import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {heading,wrap} from '../src/game/camera'
import {DT,Engine} from '../src/game/engine'
import {pastCorner,rejoinPoint,turnCue} from '../src/game/guide'
import {clearInput,lift,press,steer} from '../src/game/input'
import {home,patch,request,start,state} from '../src/game/session'
import {readProfile,saveProfile,STOPS} from '../src/game/shift'
import {HIGH_ROUTE} from '../src/content/cytekLayout'
import {SPAWN} from '../src/content/layout'
import {drive,vaultKey} from './manual'

test('legacy movement preferences are ignored and removed on save without losing progress',()=>{
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let data=''
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>data,setItem:(_key:string,value:string)=>{data=value}
  }})
  try{
    const defaults=readProfile()
    const old={assists:true,autoTurn:true,autoVault:true}
    for(const key in old)assert.ok(!(key in defaults))
    data=JSON.stringify({xp:1700,...old,sound:false,music:true,knit:2})
    const migrated=readProfile()
    assert.deepEqual(migrated,{...defaults,xp:1700,sound:false,knit:2})
    assert.ok(saveProfile(migrated))
    for(const key in old)assert.ok(!(key in JSON.parse(data)))
    assert.deepEqual(readProfile(),migrated)
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})

function manual(id:number,run:(game:Engine,tick:()=>void)=>void){
  const profile=state().profile
  patch({profile:{...profile,mouse:false,reduced:true,sound:false}})
  start(id)
  const game=new Engine(),cam=new PerspectiveCamera(52,16/9,.038,90)
  patch({phase:'running'})
  try{run(game,()=>game.render(cam,DT))}
  finally{clearInput();game.dispose();home();patch({profile})}
}

test('a left sign previews the studio, holding sprint stays straight, Recenter turns once',()=>{
  manual(0,(g,tick)=>{
    const cue=()=>turnCue(g.frame,g.chase.yaw,g.goal,g.nextGoal,false)
    assert.equal(cue(),undefined,'clear on the opening straight')
    g.controller.reset([0,0,-6.6])
    assert.deepEqual(cue(),{turn:'left',when:'ahead'})
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<90&&g.shift.stop===0;i++)tick()
    assert.equal(g.shift.stop,1)
    for(let i=0;i<12;i++)tick()
    assert.equal(g.chase.yaw,0)
    assert.equal(g.frame.position.x,0)
    assert.deepEqual(cue(),{turn:'left',when:'now'})
    clearInput()
    for(let i=0;i<50;i++)tick()
    const angle=heading(g.frame.position,g.goal)
    request('center')
    for(let i=0;i<30;i++)tick()
    assert.ok(Math.abs(wrap(g.chase.yaw-angle))<1e-5)
    assert.equal(cue(),undefined)
    assert.equal(turnCue(g.frame,angle+Math.PI,g.goal,g.nextGoal,false)?.turn,'back')
    assert.equal(turnCue(g.frame,angle-Math.PI+.005,g.goal,g.nextGoal,true)?.turn,'back')
  })
})

test('a late projector turn can sprint beside the AV cases all the way to the scanner',()=>{
  manual(0,(g,tick)=>{
    patch({profile:{...state().profile,reduced:false}})
    press('KeyW');press('ShiftLeft')
    let stop=0,turnAt=-1,vault=0,slide=0,climb=0
    let bypassed=false
    for(let i=0;i<25/DT&&g.shift.stop<5;i++){
      if(stop!==g.shift.stop){
        stop=g.shift.stop
        // Press G once per stop, after 200 ms or half a second at the projector.
        turnAt=i+(stop===4?30:12)
      }
      if(i===turnAt)request('center')
      const cue=g.message
      vault=g.frame.vaultDistance!==undefined?vault+1:0
      slide=cue.startsWith('C now')?slide+1:0
      climb=cue.startsWith('Hold Space')?climb+1:0
      if(vault===13||climb>10)press('Space');else lift('Space')
      if(slide>10)press('KeyC');else lift('KeyC')
      tick()
      const {x,z}=g.frame.position
      if(stop===4&&x>-49&&x< -48&&z> -3)bypassed=true
    }
    assert.ok(bypassed,'take the glass-side aisle rather than climbing over the cases')
    assert.equal(g.shift.stop,5,'reach the scanner without another turn or reset')
  })
})

test('Network Test points through Rack Assembly without sending a sprint down the dispatch ramp',()=>{
  for(const delay of [0,6,24])manual(3,(g,tick)=>{
    patch({profile:{...state().profile,reduced:delay===0}})
    const p=g.frame.position
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<600&&g.shift.stop<3;i++){
      if(i%5===0)drive(g)
      if(g.shift.taskIndex===6&&p.z>29){
        assert.equal(g.nextGoal?.[2],42,'preview the door, not the side ramp')
        assert.equal(turnCue(g.frame,g.chase.yaw,g.goal,g.nextGoal,false),undefined)
      }
      tick()
    }
    assert.equal(g.shift.taskIndex,80)
    assert.ok(g.goal[2]>p.z+5)
    for(let i=0;i<120&&p.z<42.2;i++){
      if(i===delay)request('center')
      tick()
      assert.ok(p.x>11&&p.y>1.22,'stay on the upper deck')
      assert.notEqual(turnCue(g.frame,g.chase.yaw,g.goal,g.nextGoal,false)?.turn,'back')
    }
    assert.ok(p.z>=42.2&&p.x<14.45,'enter between the jambs on a single press')
    assert.equal(g.goal,STOPS[80].point)
    assert.equal(g.shift.injuries,0)
  })
})

test('a manual turn during the printer close-up exits cleanly with the earned Rush',()=>{
  manual(0,(g,tick)=>{
    patch({profile:{...state().profile,reduced:false}})
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<300&&!g.shift.interaction;i++){vaultKey(g);tick()}
    assert.equal(g.pickupTurn,'left')
    assert.ok(g.shift.rush.ready)
    const target=heading(g.frame.position,g.goal)
    for(let i=0;i<20;i++)tick()
    assert.equal(g.chase.yaw,0)
    request('center')
    tick()
    assert.equal(g.shift.interaction,0)
    assert.equal(g.pickupTurn,undefined)
    for(let i=0;i<50;i++)tick()
    assert.ok(Math.abs(wrap(g.chase.yaw-target))<1e-5)
    assert.ok(g.frame.position.x < -3)
    assert.ok(g.shift.rush.ready)
    assert.equal(g.shift.injuries,0)
  })
})

test('a diagonal stick does not cancel Recenter or make it track a later target',()=>{
  manual(0,(g,tick)=>{
    g.controller.reset([0,0,-6.6])
    g.chase.reset(.75)
    const target=heading(g.frame.position,g.goal)
    steer(.35,-.9)
    request('center')
    for(let i=0;i<22;i++)tick()
    assert.ok(Math.abs(wrap(g.chase.yaw-target))<1e-5)
    assert.ok(Math.abs(heading(g.frame.position,g.goal)-target)>.1)
    steer(0,-1)
    for(let i=0;i<60;i++)tick()
    assert.equal(g.shift.stop,1)
    assert.ok(Math.abs(wrap(g.chase.yaw-target))<1e-5)
    assert.ok(Math.abs(wrap(heading(g.frame.position,g.goal)-target))>1)
  })
})

test('turn previews follow doorways and optional detours instead of cutting through rooms',()=>{
  manual(7,g=>{
    const s=g.shift
    assert.equal(g.nextGoal,STOPS[30].via![0])
    s.stop=1
    assert.equal(g.goal,STOPS[30].via![0])
    assert.equal(g.nextGoal,STOPS[30].via![1])
    s.stop=s.config.route.indexOf(26)
    s.detour=0
    assert.equal(g.nextGoal,STOPS[26].point)
    s.stop++
    assert.equal(g.goal,HIGH_ROUTE[0])
    assert.equal(g.nextGoal,HIGH_ROUTE[1])
    s.detour=2
    assert.equal(g.nextGoal,STOPS[27].point)
    s.stop=s.config.route.length-1
    assert.equal(g.nextGoal,undefined)
  })
  manual(2,g=>{
    g.shift.stop=2
    assert.equal(g.nextGoal,SPAWN)
  })
})

test('an open corner cut advances the sign, a blocked line points back into the aisle',()=>{
  manual(0,g=>{
    const [bend]=STOPS[48].via!,printer=STOPS[48].point
    assert.ok(pastCorner({x:1.2,z:.4},bend,printer))
    assert.equal(pastCorner({x:2.4,z:-5.65},bend,printer),false)
    g.controller.reset([2.4,0,-5.5])
    const throughDoor=rejoinPoint(g.frame,bend,printer)
    assert.ok(throughDoor&&throughDoor[0]===0&&throughDoor[2]>-6)
    g.controller.reset([0,0,-5.5])
    assert.equal(rejoinPoint(g.frame,bend,printer),undefined)
  })
})

test('a wall behind the runner cannot force the camera into his back',()=>{
  manual(0,g=>{
    const cam=new PerspectiveCamera(52,16/9,.038,90)
    for(const point of [[0,0,-12.15],[1.1,0,-13.25]] as const){
      g.controller.reset([...point])
      g.chase.reset(Math.PI)
      g.chase.apply(cam,g.frame,DT,true)
      const forward=cam.getWorldDirection(new Vector3())
      assert.ok(cam.position.y>1.9,'above the standing avatar')
      assert.ok(cam.position.z>-13.6,'inside the room')
      assert.ok(Math.abs(forward.x)<1e-6&&forward.z>.85,'still looking down the aisle')
    }
  })
})
