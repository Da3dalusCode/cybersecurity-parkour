import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {AREAS,WORLD,atLift,lifts} from '../src/content/building'
import {BOXES,FREIGHT_SHAFT,FREIGHT_FACE,OFFICE_SHAFT,OFFICE_DOOR,LIFT_HEADER,LIFT_REVEAL,WING_CEILING} from '../src/content/layout'
import {makeWorld,HEIGHT,RADIUS} from '../src/game/controllerWorld'
import {Engine,DT} from '../src/game/engine'
import {clearInput,lift,look,press} from '../src/game/input'
import {heading,wrap} from '../src/game/camera'
import {configure,home,patch,request,ride,start,state} from '../src/game/session'

test('the two lobby lifts have full-height cores, recessed doors and clear approaches',()=>{
  const world=makeWorld(WORLD)
  for(const b of [OFFICE_SHAFT,FREIGHT_SHAFT]){
    assert.ok(Math.min(b.w,b.d)>2.8)
    assert.equal(b.y-b.h*.5,0)
    assert.equal(b.h,WING_CEILING)
    assert.ok(world.blocked(b.x,0,b.z,HEIGHT))
    assert.ok(world.blocked(b.x,3,b.z,HEIGHT))
  }
  for(const a of BOXES.filter(b=>[OFFICE_SHAFT,FREIGHT_SHAFT].includes(b)||b.label?.startsWith('lift'))){
    for(const b of WORLD){
      if(a===b)continue
      const overlap=Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.001&&
        Math.abs(a.y-b.y)<(a.h+b.h)/2-.001
      assert.ok(!overlap,a.label+' intersects '+b.label)
    }
  }
  for(const [x,,z] of lifts.slice(0,2)){
    assert.equal(world.blocked(x,0,z,HEIGHT),false)
    assert.equal(atLift(x,z),true)
    assert.equal(atLift(x,z,1.2),false)
  }
  for(const {start:[x,y,z]} of AREAS.filter(a=>a.start[0]<40)){
    assert.equal(world.blocked(x,y,z,HEIGHT),false,'spawn at '+[x,y,z])
  }
  // The runner can enter the recess all the way up to the closed door.
  for(const [x,z] of [[FREIGHT_FACE-RADIUS-.01,FREIGHT_SHAFT.z],[OFFICE_DOOR.x,OFFICE_DOOR.z-RADIUS-.01]]){
    assert.equal(world.blocked(x,0,z,HEIGHT),false)
    assert.equal(world.blocked(x,0,z,LIFT_HEADER+.01),true)
  }
  assert.ok(LIFT_REVEAL>RADIUS)
  assert.equal(atLift(11.12,27.36),false)
  assert.equal(atLift(1.36,18.22),false)
  assert.equal(atLift(8.8,25.18),false)
  assert.equal(atLift(-1.43,17.15),false)
})

test('walk from the Warehouse to the freight lift and take both elevators in free roam',t=>{
  configure({sound:false,mouse:false})
  start(0,false,true,1)
  const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.05,90)
  patch({phase:'running'})
  t.after(()=>{clearInput();game.dispose();home()})
  const tick=()=>game.render(camera,DT)
  function walkTo(x:number,z:number){
    press('KeyW')
    for(let frame=0;frame<210;frame++){
      const p=game.frame.position
      if(Math.hypot(p.x-x,p.z-z)<.14)return
      look.x=wrap(heading(p,[x,0,z])-game.chase.yaw)
      tick()
    }
    assert.fail('Blocked at '+game.frame.position.toArray()+' heading to '+[x,z])
  }
  function changeFloor(area:number){
    lift('KeyW')
    assert.match(game.message,/Elevator/)
    request('lift');tick()
    assert.equal(state().panel,'lift')
    assert.equal(state().phase,'paused')
    ride(area);tick()
    assert.equal(state().phase,'running')
    assert.equal(state().panel,null)
    const [x,,z]=AREAS[area].start,p=game.frame.position
    assert.ok(Math.hypot(p.x-x,p.z-z)<.02)
  }
  request('lift');tick()
  assert.equal(state().panel,null,'a request from the dispatch aisle is ignored')
  walkTo(4,19.36)
  walkTo(4,21.91)
  walkTo(6.52,23.43)
  walkTo(6.52,27.36)
  walkTo(9.75,27.36)
  changeFloor(0)
  walkTo(1.91,12.5)
  walkTo(1.91,15.98)
  walkTo(1.36,16.84)
  changeFloor(1)
  assert.equal(game.shift.injuries,0)
})
