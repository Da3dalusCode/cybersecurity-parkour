import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera} from 'three'
import {checkRun} from '../../scores/replay'
import {validateTrack} from '../src/game/ghostFormat'
import {createController} from '../src/game/controller'
import {DT,Engine} from '../src/game/engine'
import {clearInput,idleInput,lift,press,readInput,steer} from '../src/game/input'
import {home,patch,start,state} from '../src/game/session'
import type {Box,Input,MoveEvent,Point} from '../src/game/types'
import {drive} from './manual'

const east={x:1,sprint:true}
function run(boxes:Box[]=[],start:Point=[0,0,0]){
  const events:MoveEvent[]=[]
  const controller=createController(boxes,e=>events.push(e))
  controller.reset(start,Math.PI/2)
  const tick=(input:Partial<Input>={},count=1)=>{
    for(let i=0;i<count;i++)controller.step({...idleInput(),...input},1/60)
  }
  return {tick,events,frame:controller.frame,reset:controller.reset}
}

test('keyboard and touch share a single roll edge, independent of Slide and lab hits',()=>{
  const lab=state().lab
  try{
    press('KeyZ')
    assert.ok(readInput(0).roll)
    press('KeyZ')
    assert.ok(!readInput(0).roll)
    lift('KeyZ')
    steer(0,-1)
    press('KeyR');lift('KeyR')
    const touch=readInput(0)
    assert.ok(touch.roll&&touch.sprint&&!touch.slide)
    press('KeyC')
    const c=readInput(0)
    assert.ok(c.slide&&!c.roll)
    press('KeyZ')
    clearInput()
    assert.ok(!readInput(0).roll)
    patch({lab:true})
    press('KeyR')
    assert.ok(!readInput(0).roll)
    press('KeyZ')
    assert.ok(!readInput(0).roll)
  }finally{clearInput();patch({lab})}
})

test('standing roll uses facing, sprint dive carries speed without accelerating or repeating',()=>{
  const a=run()
  a.tick({roll:true})
  assert.equal(a.frame.action,'roll')
  assert.equal(a.frame.rollStyle,'forward')
  a.tick({},65)
  assert.equal(a.frame.action,'idle')
  assert.equal(a.frame.rollStyle,undefined)
  assert.ok(a.frame.position.x>1.25&&a.frame.position.x<1.8)
  assert.equal(a.events.filter(e=>e.type==='roll').length,1)

  const b=run()
  b.tick(east,30)
  const x=b.frame.position.x
  b.tick({...east,roll:true})
  assert.equal(b.frame.rollStyle,'dive')
  b.tick(east,43)
  assert.ok(b.frame.position.x-x>4.2)
  assert.ok(b.frame.velocity.x>5&&b.frame.velocity.x<6.8)
  b.tick(east,4)
  assert.equal(b.frame.action,'run')
  assert.deepEqual(b.events.filter(e=>e.type==='roll').map(e=>e.rollStyle),['dive'])
  for(let i=0;i<300;i++)b.tick({...east,roll:i%3===0})
  assert.ok(b.frame.position.x-x<6.8*348/60)
  assert.ok(b.events.filter(e=>e.type==='roll').length<=6)
})

test('repeated rolls cannot outrun walking or erase an injury slowdown',()=>{
  for(const penalty of [0,.2,.35]){
    const walk=run(),rolling=run()
    walk.tick({x:1,penalty},600)
    for(let i=0;i<600;i++)rolling.tick({x:1,penalty,roll:i%3===0})
    assert.ok(rolling.frame.position.x<=walk.frame.position.x)
  }
})

test('a late Jump tap leaves the tuck at foot plant, a late Roll tap protects a landing',()=>{
  const {tick,frame,events}=run()
  tick(east,25)
  tick({...east,roll:true})
  tick(east,28)
  tick({...east,jump:true})
  assert.equal(frame.action,'roll')
  tick(east,10)
  assert.equal(frame.action,'jump')
  assert.ok(frame.velocity.x>5)
  tick(east,17)
  assert.equal(frame.action,'fall')
  tick({...east,roll:true})
  tick(east,10)
  assert.equal(frame.action,'roll')
  assert.equal(frame.rollStyle,undefined)
  assert.deepEqual(events.filter(e=>e.type!=='step').map(e=>e.type),['roll','jump','land','roll'])
})

test('roll into a timed vault and buffer a second dive before the vault lands',()=>{
  const {tick,frame,events}=run([{kind:'desk',x:7.65,z:0,y:.4,w:.9,h:.8,d:2}])
  tick(east,30)
  tick({...east,roll:true})
  tick(east,31)
  assert.equal(frame.action,'roll')
  assert.ok(frame.vaultDistance!==undefined&&frame.vaultDistance<=1.92)
  tick({...east,jump:true})
  tick(east,25)
  assert.equal(frame.action,'vault')
  assert.ok(events.some(e=>e.type==='vault'&&e.perfect))
  tick({...east,roll:true})
  tick(east,18)
  assert.equal(frame.rollStyle,'dive')
  assert.deepEqual(events.filter(e=>e.type!=='step').map(e=>e.type),['roll','vault','land','roll'])
})

test('only a late slide tap during a vault queues one slide at touchdown',()=>{
  const vault=()=>{
    const runner=run([{kind:'desk',x:7.65,z:0,y:.4,w:.9,h:.8,d:2}])
    for(let i=0;i<70&&runner.frame.vaultDistance===undefined;i++)runner.tick(east)
    runner.tick({...east,jump:true})
    for(let i=0;i<30&&runner.frame.action!=='vault';i++)runner.tick(east)
    assert.equal(runner.frame.action,'vault')
    return runner
  }
  const reference=vault()
  let length=0
  while(reference.frame.action==='vault'&&length<50){reference.tick(east);length++}
  assert.ok(length>20&&length<50)
  for(const remaining of [21,16]){
    const {tick,events}=vault()
    tick(east,length-remaining)
    tick({...east,slide:true})
    tick(east,90)
    assert.equal(events.filter(e=>e.type==='slide').length,remaining===16?1:0)
  }
})

test('a beam forces a tuck and then a crawl, a wall blocks the roll, a ledge still drops',()=>{
  const bench=run([{kind:'low',x:5.75,z:0,y:1.11,w:5,h:.10,d:3}])
  bench.tick(east,30)
  bench.tick({...east,roll:true})
  assert.equal(bench.frame.rollStyle,'forward')
  bench.tick(east,40)
  assert.equal(bench.frame.action,'slide')
  bench.tick({...east,jump:true})
  assert.equal(bench.frame.action,'slide')
  bench.tick(east,110)
  assert.equal(bench.frame.action,'run')
  assert.ok(bench.frame.position.x>8.6)
  assert.ok(!bench.events.some(e=>e.type==='slide'||e.type==='jump'||e.type==='impact'))

  const wall=run([{kind:'wall',x:.55,z:0,y:2,w:.1,h:4,d:4}])
  wall.tick({roll:true})
  assert.equal(wall.frame.action,'idle')
  assert.equal(wall.events.length,0)

  const ledge=run([{kind:'floor',x:-2,z:0,y:1.4,w:4,h:2.8,d:4}],[-.2,2.8,0])
  ledge.tick({roll:true})
  ledge.tick({},12)
  assert.equal(ledge.frame.action,'fall')
  ledge.tick({},32)
  assert.ok(ledge.events.some(e=>e.type==='impact'&&e.landingSpeed!>10))
})

test('a stationary roll starts the clock and both new styles replay through the original score event',()=>{
  const profile=state().profile
  patch({profile:{...profile,sound:false,mouse:false,reduced:true}})
  start(0)
  const g=new Engine(),cam=new PerspectiveCamera(52,16/9,.038,90)
  patch({phase:'running'})
  try{
    press('KeyR');lift('KeyR')
    g.render(cam,DT)
    assert.ok(g.shift.started&&g.shift.elapsed>0)
    assert.equal(g.shift.lastStunt,'Forward roll')
    for(let i=0;i<45;i++)g.render(cam,DT)
    press('KeyW');press('ShiftLeft')
    let tapped=false,dive=false
    for(let i=0;i<4200&&!g.shift.outcome;i++){
      if(!tapped&&g.shift.taskIndex===40&&g.frame.position.x< -3){
        press('KeyR');lift('KeyR')
        tapped=true
      }
      drive(g)
      g.render(cam,DT)
      if(g.frame.rollStyle==='dive'){
        dive=true
        assert.equal(g.shift.lastStunt,'Dive roll')
      }
    }
    assert.ok(dive&&g.shift.outcome==='success')
    assert.deepEqual(checkRun(0,g.shift.proof),{score:g.shift.score,ms:Math.round(g.shift.elapsed*1000)})
    assert.ok(validateTrack(g.shift.recording,0,Math.round(g.shift.elapsed*1000),g.shift.proof))
  }finally{clearInput();g.dispose();home();patch({profile})}
})
