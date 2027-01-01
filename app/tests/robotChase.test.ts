import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,PerspectiveCamera,Ray,Vector3} from 'three'
import {createRobot} from '../src/character/robot'
import {AREAS,WORLD} from '../src/content/building'
import {EXEC_BOXES,FINISH,PURSUIT,WEST,SAM_DESK,SAM_OFFICE,SAM_POSITION} from '../src/content/executiveLayout'
import {drive} from './manual'
import {createController} from '../src/game/controller'
import {HEIGHT,makeWorld,touches} from '../src/game/controllerWorld'
import {DT,Engine} from '../src/game/engine'
import {clearInput,press} from '../src/game/input'
import {robotAt,RobotChase} from '../src/game/robotRoute'
import {configure,home,patch,request,start,state} from '../src/game/session'
import {STOPS} from '../src/game/shift'
import {checkRun} from '../../scores/replay'

test('Sam’s suite is private from the public aisles and walkable through the open door',()=>{
  assert.deepEqual([SAM_OFFICE.w,SAM_OFFICE.d],[12,14])
  const walls=EXEC_BOXES.filter(b=>b.kind==='wall'&&b.label!=='partition'&&b.label!=='loungeGlass').map(b=>
    new Box3().setFromCenterAndSize(new Vector3(b.x,b.y,b.z),new Vector3(b.w,b.h,b.d)))
  const seenFrom=(x:number,z:number,targets=[SAM_POSITION,SAM_DESK])=>{
    const eye=new Vector3(x,2.2,z)
    return targets.some(([a,,b])=>{
      const aim=new Vector3(a,1.45,b),ray=new Ray(eye,aim.clone().sub(eye).normalize())
      return walls.every(w=>{
        const hit=ray.intersectBox(w,new Vector3())
        return !hit||eye.distanceTo(hit)>eye.distanceTo(aim)
      })
    })
  }
  for(let dx=1;dx<=81;dx++){
    for(const z of [29,43,54])assert.ok(!seenFrom(WEST+dx,z),'open office '+dx+','+z)
  }
  for(let z=11;z<=24;z++)for(const dx of [14,18,25,40])
    assert.ok(!seenFrom(WEST+dx,z,[SAM_DESK]),'desk exposed at '+dx+','+z)
  assert.ok(seenFrom(FINISH[0],FINISH[2],[SAM_POSITION]),'Sam visible from the finish')
  const [x,,z]=AREAS.find(a=>a.name==='Sam’s office')!.start
  assert.ok(seenFrom(x,z),'free roam starts inside the suite')
  const world=makeWorld(WORLD)
  let a=WEST+18,b=18
  for(const [tx,tz] of [[a,10],[WEST+10,10],[x,z],[x,6]]){
    for(let i=0;i<=90;i++)assert.ok(!world.blocked(a+(tx-a)*i/90,0,b+(tz-b)*i/90,HEIGHT))
    a=tx;b=tz
  }
})

test('the floor stays level through the two running aisles and the glass lounge offers a two-sofa shortcut',()=>{
  assert.ok(!EXEC_BOXES.some(b=>b.ramp||b.kind==='ramp'||b.kind==='stair'))
  assert.ok(EXEC_BOXES.filter(b=>b.kind==='floor').every(b=>b.y+b.h/2===0))
  const world=makeWorld(EXEC_BOXES)
  for(const z of [17.2,18,18.8]){
    let vaults=0
    const {frame,step,reset}=createController(EXEC_BOXES,e=>{if(e.type==='vault')vaults++})
    reset([WEST+47,0,z],-Math.PI/2)
    for(let i=0;i<320&&frame.position.x>WEST+18;i++)
      step({x:-1,z:0,sprint:true,held:false,slide:false,jump:frame.vaultDistance!==undefined},DT)
    assert.ok(frame.position.x<=WEST+18)
    assert.equal(vaults,2)
    assert.equal(frame.position.y,0)
  }
  for(const z of [23,23.5,24])for(let dx=20;dx<=43;dx+=.25)
    assert.ok(!world.blocked(WEST+dx,0,z,HEIGHT),'corridor blocked at '+dx+','+z)
})

test('the robot clears the office furniture and stays above the boardroom table throughout its stride',t=>{
  const bot=createRobot(EXEC_BOXES)
  t.after(()=>bot.dispose())
  const obstacles=makeWorld(WORLD.filter(b=>b.kind!=='floor'&&b.kind!=='stair'&&b.kind!=='ramp'))
  const head=bot.skeleton.getBoneByName('head')!,point=new Vector3()
  let time=0,previous=0
  for(const id of PURSUIT.slice(1)){
    for(let i=0;i<600;i++){
      const r=robotAt(id,i*DT)
      for(const b of obstacles.near(r.x,r.z)){
        if(b.bottom<r.y+1.72&&b.top>r.y+.03)
          assert.ok(!touches(b,r.x,r.z,.31),'body clips '+b.label+' in '+id+' at '+i)
      }
      bot.root.position.set(r.x,r.y,r.z)
      bot.root.rotation.y=r.yaw
      bot.update(time+=DT,DT,r.speed,r.mode,r.air)
      head.getWorldPosition(point)
      assert.ok(point.y-r.y>1.15,'head dropped through deck in '+id+' at '+i)
      if(i)assert.ok(Math.abs(point.y-previous)<.4,'vertical pop in '+id+' at '+i)
      previous=point.y
      if(!r.speed)break
    }
  }
})

test('reset restores a grounded lead and a waiting player never leaves the robot suspended',()=>{
  const bot=new RobotChase()
  for(const [i,id] of PURSUIT.slice(1).entries()){
    const [x,,z]=STOPS[PURSUIT[i]].point
    let r=bot.reset(id)
    assert.equal(r.air,0)
    assert.ok(Math.hypot(x-r.x,z-r.z)>2.6)
    for(let k=0;k<300;k++)r=bot.advance(id,{x,z},DT,false)
    assert.ok(r.speed<.01&&r.air<.001,'still moving or hovering in '+id)
    assert.ok(Math.hypot(x-r.x,z-r.z)<15)
  }
})

for(const mode of ['Rush','reduced motion','early vaults'])test('chase and final yell · '+mode,()=>{
  const rush=mode!=='early vaults'
  configure({sound:false,mouse:false,reduced:mode==='reduced motion'})
  for(const overtime of [false,true]){
    start(4,false,false,0,overtime,'solo')
    assert.equal(state().phase,'loading')
    const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.038,89)
    const s=game.shift,history=[game.robot]
    patch({phase:'running'})
    press('KeyW');press('ShiftLeft')
    let shouted=false
    try{
      for(let i=0;i<5400&&!s.outcome;i++){
        const p=game.frame.position,goal=game.goal
        if(s.cutaway)request('skip')
        else if(game.message.startsWith('Press F')&&!shouted){
          assert.ok(game.canShutDown)
          assert.ok(Math.hypot(game.robot.x-FINISH[0],game.robot.z-FINISH[2])<.01)
          request('yell');shouted=true
        }else if(rush&&s.rush.ready&&Math.hypot(goal[0]-p.x,goal[2]-p.z)>12)request('rush')
        if(i%2===0)drive(game,{gold:rush})
        const old=game.robot
        game.render(camera,DT)
        const r=game.robot
        history[Math.round(s.elapsed/DT)]=r
        assert.ok(Math.hypot(r.x-old.x,r.z-old.z)<.3,'snap at '+s.taskIndex)
        if(r.mode==='runaway'&&s.taskIndex!==14){
          const gap=Math.hypot(r.x-p.x,r.z-p.z)
          assert.ok(gap>(s.taskIndex===11?2.5:3.5)&&gap<11,'gap '+gap+' at '+s.taskIndex)
        }
      }
      assert.ok(shouted&&s.stopped&&s.outcome==='success')
      assert.equal(s.injuries,0)
      assert.deepEqual(checkRun(4,s.proof,overtime),{score:s.score,ms:Math.round(s.elapsed*1000)})
      // Review through Support and the return to the central aisle. Replay must
      // reflect this player's pace, including Rush, instead of a fixed clock.
      patch({phase:'replay'})
      for(const tick of [361,681,961,1201,1701,2001,2301]){
        game.tape.time=(tick-1)*DT
        game.render(camera,0)
        const at=history[tick]
        assert.ok(Math.hypot(at.x-game.robot.x,at.y-game.robot.y,at.z-game.robot.z)<.001)
      }
    }finally{game.dispose();clearInput();home()}
  }
})
