import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {Chase,wrap} from '../src/game/camera'
import {createController} from '../src/game/controller'
import {RADIUS} from '../src/game/controllerWorld'
import {WORLD} from '../src/content/building'
import {DT,Engine} from '../src/game/engine'
import {clearInput,lift,look,press,steer} from '../src/game/input'
import {home,patch,request,start,state} from '../src/game/session'
import {arrived} from '../src/game/arrival'
import {Shift,STOPS} from '../src/game/shift'
import {ROOF_LIFT,ROOF_SPAWN} from '../src/content/roofLayout'
import {checkRun} from '../../scores/replay'
import {drive} from './manual'

test('sidestepping never turns the view, including without mouse capture',()=>{
  try{
    const view=new Chase()
    view.reset(1)
    press('KeyW')
    for(const k of ['KeyD','KeyD','KeyD','KeyA','ArrowLeft','ArrowRight']){
      press(k)
      for(let i=0;i<6;i++)view.advance(DT,false)
      lift(k)
      view.advance(DT,false)
      assert.equal(view.yaw,1)
      assert.equal(view.inputYaw,1)
    }
    lift('KeyW')
    steer(-1,0)
    view.advance(DT,false)
    assert.equal(view.yaw,1)
    assert.equal(view.inputYaw,1)
  }finally{clearInput()}
})

test('minor mouse noise preserves a requested pan, deliberate aim takes over smoothly',()=>{
  const view=new Chase()
  const quarter=Math.PI/2
  look.x=.00285
  view.advance(DT,false)
  assert.ok(Math.abs(view.yaw-.00285)<1e-6)
  view.recenter(quarter)
  for(let i=0;i<6;i++)view.advance(DT,false)
  look.x=-.00285
  view.advance(DT,false)
  assert.equal(view.inputYaw,quarter)
  const angle=view.yaw
  look.x=.05
  view.advance(DT,false)
  assert.ok(view.yaw>angle)
  assert.notEqual(view.inputYaw,quarter)
  assert.ok(Math.abs(view.inputYaw-quarter)<.2)
  const manual=view.yaw
  for(let i=0;i<36;i++)view.advance(DT,false)
  assert.equal(view.yaw,manual)
  assert.ok(Math.abs(view.inputYaw-manual)<1e-6)
  assert.equal(view.yaw,manual)
})

function play(id:number,run:(game:Engine,tick:()=>void,camera:PerspectiveCamera)=>void){
  const profile=state().profile
  patch({profile:{...profile,mouse:false,reduced:false,sound:false}})
  start(id)
  const g=new Engine(),cam=new PerspectiveCamera(52,16/9,.038,90)
  patch({phase:'running'})
  try{run(g,()=>g.render(cam,DT),cam)}
  finally{clearInput();g.dispose();home();patch({profile})}
}

test('forward and the optical axis agree through a vault, jump, landing and slide',()=>{
  play(0,(g,tick,cam)=>{
    const seen=new Set<string>(),dir=new Vector3()
    press('KeyW');press('ShiftLeft')
    let nudged=false
    for(let i=0;i<4200&&!g.shift.outcome;i++){
      if(i%5===0)drive(g,{smooth:true})
      if(g.shift.stop===3&&!nudged&&Math.abs(wrap(g.chase.inputYaw-g.chase.yaw))>1){
        look.x=.00285
        nudged=true
      }
      tick()
      seen.add(g.frame.action)
      cam.getWorldDirection(dir)
      assert.ok(Math.abs(wrap(Math.atan2(dir.x,-dir.z)-g.chase.yaw))<1e-6,g.frame.action)
    }
    assert.ok(nudged)
    for(const move of ['vault','jump','land','slide'])assert.ok(seen.has(move),move)
    assert.equal(g.shift.outcome,'success')
  })
})

test('the camera clears the bench smoothly on slide jumps and late slides from a stop',()=>{
  const runner=createController(WORLD,()=>{})
  const view=new Chase(),cam=new PerspectiveCamera(52,16/9,.038,90)
  const last=new Vector3(),dir=new Vector3()
  const bench=WORLD.find(b=>b.label==='studioBench'&&b.x===-36)!
  for(const {zoom,yaw=0,offset=0,jump=false,late=false,reduced=false} of [
    {zoom:2.86,jump:true},{zoom:5.7,yaw:.42,jump:true,reduced:true},{zoom:1.5,reduced:true},
    {zoom:2.86,yaw:1.2,jump:true},{zoom:2.86,late:true},{zoom:2.86,yaw:.35,offset:.8,jump:true}
  ]){
    runner.reset([bench.x+5,0,bench.z+offset],-Math.PI/2)
    view.reset(-Math.PI/2+yaw)
    view.distance=zoom
    let crossed=false,jumped=false,tapped=false,stumbled=false
    const f=runner.frame
    for(let i=0;i<164;i++){
      const slide=late?i>=62:f.position.x<bench.x+3.3
      const tap=jump&&!tapped&&f.action==='slide'&&f.progress>.47
      if(tap)tapped=true
      runner.step({x:-1,z:0,sprint:true,jump:tap,held:false,slide},DT)
      if(f.action==='jump')jumped=true
      if(f.action==='stumble')stumbled=true
      last.copy(cam.position)
      view.apply(cam,f,DT,reduced)
      const p=cam.position
      if(i)assert.ok(p.distanceTo(last)<.45,'camera cut at '+i+' on zoom '+zoom)
      if(Math.abs(p.x-bench.x)<bench.w/2){
        crossed=true
        assert.ok(p.y>.2&&p.y<bench.y-bench.h/2-.1)
        assert.ok(p.distanceTo(f.position)>.85,'camera pushed into the runner by a leg')
      }
      cam.getWorldDirection(dir)
      assert.ok(Math.abs(wrap(Math.atan2(dir.x,-dir.z)-view.yaw))<1e-6)
      if(p.x<bench.x-2.6)break
    }
    assert.equal(stumbled,late)
    assert.equal(jumped,jump)
    assert.ok(crossed&&cam.position.x<bench.x-2.6&&cam.position.y>1)
  }
})

test('a badge at the counter guides the player through the doorway, including after a reset',()=>{
  for(const reset of [false,true])play(3,(g,tick)=>{
    press('KeyW')
    for(let i=0;i<90;i++)tick()
    assert.equal(g.shift.stop,1)
    assert.ok(g.frame.position.z<20)
    if(reset){request('reset');tick()}
    else press('Space')
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<240&&g.shift.stop<2;i++){drive(g);tick()}
    assert.equal(g.shift.stop,2)
  })
})

test('standing at either door or the call panel completes the roof and verifies the score',()=>{
  for(const x of [116.9,117.4,118,118.6,119.1,119.344]){
    const s=new Shift(5)
    s.started=true
    const visit=(x:number,y:number,z:number)=>{
      for(let i=0;i<240;i++)s.elapsed+=DT
      s.tick(DT,{x,y,z})
    }
    visit(116.43,0,12.63) // patio sign
    visit(117.4,1.44,33.68) // weather mast
    visit(146.88,1.44,32.08) // AC panel
    visit(147.48,0,-4.43) // solar meter
    assert.equal(s.stop,4)
    for(const id of [60,61,62,63,64]){
      assert.equal(s.taskIndex,id)
      visit(...s.goal.point)
    }
    assert.equal(s.goal.point,ROOF_LIFT)
    visit(...ROOF_SPAWN)
    assert.equal(s.outcome,null)
    visit(x,0,-7.32) // collision stop at the face of the lift
    assert.equal(s.outcome,'success',String(x))
    assert.deepEqual(checkRun(5,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
  }
})

test('each objective accepts its floor ring and the reachable side of its fixture',()=>{
  const contacts:[number,number,number][]=[
    [0,.96,-12.38],[1,15.36,-12.46],[2,15.08,13.52],[3,-6.53,13.3],
    [4,4.83,19.88],[5,16.49,21.57],[5,16.5,18.82],[6,16.5,36.92],[7,-7.13,36.76],
    [8,-7.67,22.43],[9,4.83,21.32],[10,379.1,64],[11,402.85,64],[12,418.15,54],[13,417,19.15],[14,388,13.34],
    [20,197.34,36.36],[21,218.66,36.36],[22,218.66,11.64],[23,206.89,11.65],[24,208,58.68],
    [48,.96,-12.38],[50,.96,-12.38],[96,446,52.85],[97,389.15,18],
    [25,257.65,9],[26,257.82,31],[27,281.65,30],[28,282.45,9],[29,269.24,9.4]
  ]
  for(const t of Object.values(STOPS)){
    const [x,y,z]=t.point
    assert.ok(arrived(t,{x:x+t.radius*.999,y,z}),t.title)
    assert.equal(arrived(t,{x,y:y+3,z}),false)
  }
  for(const [i,x,z] of contacts){
    const t=STOPS[i]
    assert.ok(arrived(t,{x,y:t.point[1],z}),t.title)
  }
  assert.equal(arrived(STOPS[5],{x:16.5,y:.64,z:17.68}),false,'other side of projector wall')
  assert.equal(arrived(STOPS[2],{x:16.5,y:.64,z:6}),false,'near end of the conference table')
  const laps=new Shift(2)
  laps.stop=3
  assert.equal(arrived(laps.goal,{x:-7,y:0,z:12.5}),false,'lap two starts in the aisle')
})

test('a grazing pass touches the painted ring and replays without expanding the voice command',()=>{
  // Cross the tangent between 60 Hz samples with the runner's centre outside.
  for(const task of Object.values(STOPS)){
    const [x,y,z]=task.point
    const p={x:x+task.radius+RADIUS,y,z:z+.08}
    assert.equal(arrived(task,p),task!==STOPS[14],task.title)
    assert.equal(arrived(task,{...p,y:y+1.7}),false,task.title)
  }
  const s=new Shift(5)
  s.started=true
  for(const id of s.config.route){
    const [x,y,z]=s.goal.point
    const contact={x:x+s.goal.radius+RADIUS,y,z:z+.08}
    if(id===19)assert.equal(arrived(s.goal,{...contact,x:contact.x+.03}),false,'clear miss at the lift')
    for(let i=0;i<240;i++)s.elapsed+=DT
    s.tick(DT,contact)
  }
  assert.equal(s.outcome,'success')
  assert.deepEqual(checkRun(5,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
})

test('a glancing doorway marker advances the route without awarding the actual pickup',()=>{
  play(0,(g,tick)=>{
    const s=g.shift
    s.stop=s.config.route.indexOf(48)
    const [x,y,z]=g.goal
    assert.equal(g.goal,s.goal.via![0])
    g.controller.reset([x+g.goalRadius+RADIUS,y,z])
    tick()
    assert.equal(g.goal,s.goal.point)
    assert.equal(s.taskIndex,48)
  })
})

test('console and tea stops still require their prerequisites',()=>{
  const data=new Shift(6)
  data.started=true;data.stop=data.config.route.indexOf(23)
  data.tick(DT,{x:206.89,y:0,z:11.65})
  assert.ok(data.migrating)
  assert.equal(data.taskIndex,23)
  const cyber=new Shift(7)
  cyber.started=true;cyber.stop=cyber.config.route.indexOf(27)
  cyber.tick(DT,{x:282.45,y:0,z:9})
  assert.equal(cyber.taskIndex,27)
  cyber.tick(DT,{x:281.65,y:0,z:30})
  assert.equal(cyber.taskIndex,28)
  cyber.tick(DT,{x:270,y:0,z:8})
  assert.equal(cyber.taskIndex,28)
})
