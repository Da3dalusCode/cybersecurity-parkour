import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {createRobot} from '../src/character/robot'
import {WORLD} from '../src/content/building'
import {PURSUIT,lab} from '../src/content/departments'
import {EXEC_BOXES} from '../src/content/executiveLayout'
import {drive} from './manual'
import {makeWorld,touches} from '../src/game/controllerWorld'
import {DT,Engine} from '../src/game/engine'
import {clearInput,press} from '../src/game/input'
import {robotAt,RobotChase} from '../src/game/robotRoute'
import {configure,home,patch,request,start,state} from '../src/game/session'
import {STOPS} from '../src/game/shift'
import {checkRun} from '../../scores/replay'

test('the prototype clears furniture and stays above the 2.6 m test track throughout its stride',t=>{
  const bot=createRobot([...EXEC_BOXES,...lab.boxes])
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

for(const mode of ['Rush','reduced motion','early vaults'])test('chase and voice override · '+mode,()=>{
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
          assert.ok(Math.hypot(game.robot.x-55,game.robot.z-9.8)<.01)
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
      // Review across the lab and the return to the gallery. Replay must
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
