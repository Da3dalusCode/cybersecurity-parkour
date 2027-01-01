import assert from 'node:assert/strict'
import test from 'node:test'
import {atLift,ceilingAt,WORLD} from '../src/content/building'
import {EXEC_LIFT,DATA_LIFT,CYTEK_LIFT} from '../src/content/liftLayout'
import {ROOF_LIFT,ROOF_FACE} from '../src/content/roofLayout'
import {createController} from '../src/game/controller'
import {HEIGHT,makeWorld,RADIUS,touches} from '../src/game/controllerWorld'

const world=makeWorld(WORLD)
const hasFloor=(x:number,z:number)=>world.near(x,z).some(b=>b.kind==='floor'&&b.top===0&&touches(b,x,z,0))
const indoor=[EXEC_LIFT,DATA_LIFT,CYTEK_LIFT]

test('upper lift housings occupy a full-depth bay with a recessed doorway and solid returns',()=>{
  for(const {shaft,face} of indoor){
    const {x,z,d}=shaft
    assert.ok(d>=2.5&&shaft.w>=3&&shaft.h===ceilingAt(x,z))
    for(const y of [0,shaft.h-.5]){
      for(const depth of [.1,1.5,2.4]){
        assert.ok(world.blocked(x,y,face-depth,.4),`missing shaft at ${x}, ${face-depth}`)
      }
    }
    assert.ok(!world.blocked(x,0,face+.32,HEIGHT))
    assert.ok(world.blocked(x,1.4,face+.32,HEIGHT),'lintel')
    for(const side of [-1,1]){
      assert.ok(world.blocked(x+side*1.5,0,face+.32,HEIGHT),'jamb')
      assert.ok(!world.blocked(x+side*1.5,0,face+.72,HEIGHT),'clear space at controls')
    }
  }
})

test('all upper lifts can be approached on foot but cannot be called through a wall or from above',()=>{
  const c=createController(WORLD,()=>{})
  for(const {landing,face} of [...indoor,{landing:ROOF_LIFT,face:ROOF_FACE}]){
    const [x,,z]=landing
    assert.ok(atLift(x,z))
    assert.ok(!atLift(x,face-.05))
    assert.ok(!atLift(x,z,1.1))
    assert.ok(!atLift(x+2.1,z))
    c.reset([x,0,face+3],Math.PI)
    const p=c.frame.position
    assert.ok(!atLift(p.x,p.z))
    for(let i=0;i<105;i++){
      c.step({x:0,z:-1,sprint:false,jump:false,held:false,slide:false},1/60)
      assert.ok(c.frame.grounded&&hasFloor(p.x,p.z))
    }
    assert.ok(Math.abs(p.z-face-RADIUS)<.01,'stop against the closed doors')
    assert.ok(atLift(p.x,p.z,p.y))
  }
})

test('the office side of the executive lift is sealed and commons exits have continuous floors',()=>{
  const {shaft:{x,z,d}}=EXEC_LIFT
  assert.ok(world.blocked(x,0,z-d/2,HEIGHT))
  assert.ok(!atLift(x,z-d/2))
  assert.ok(!world.blocked(x,0,z-d/2-.45,HEIGHT))
  assert.ok(!atLift(x,z-d/2-.45))
  for(const [cx,cz,turned] of [[404,47,false],[382.8,47,false],[397,63.5,true]] as const){
    for(const dx of [-1.5,0,1.5])for(let i=0;i<90;i++){
      const advance=(i-45)*.025
      const x=cx+(turned?advance:dx),z=cz+(turned?dx:advance)
      assert.ok(hasFloor(x,z)&&!world.blocked(x,0,z,HEIGHT)&&!atLift(x,z),`blocked lane at ${x},${z}`)
    }
  }
})
