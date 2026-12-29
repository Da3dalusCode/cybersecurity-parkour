import {isolate} from './relay'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {checkRun} from '../../scores/replay'
import {DT,Engine} from '../src/game/engine'
import {clearInput,lift,press,steer} from '../src/game/input'
import {configure,decideCare,home,patch,pause,request,resume,start,state} from '../src/game/session'
import {events,COFFEE_SECONDS,SHIFT_ORDER,Shift,readProfile,punches,outfitReady} from '../src/game/shift'

function visit(id:number,area:number|undefined,run:(engine:Engine,tick:(frames?:number)=>void,camera:PerspectiveCamera)=>void,overtime=false){
  configure({sound:false,mouse:false,assists:true,reduced:false})
  start(id,false,area!==undefined,area,overtime)
  assert.equal(state().phase,'loading')
  const engine=new Engine()
  const camera=new PerspectiveCamera(52,16/9,.038,89)
  patch({phase:'running'})
  try {
    run(engine,(frames=1)=>{for(let i=0;i<frames;i++)engine.render(camera,DT)},camera)
  }finally{
    clearInput()
    engine.dispose()
    home()
  }
}
function sprint(){press('ShiftLeft');press('KeyW')}
function button(k:string,on:boolean){if(on)press(k);else lift(k)}

test('all eight routes open on a fresh save, but Overtime follows a finish on that route',()=>{
  assert.deepEqual(SHIFT_ORDER,[0,3,4,7,5,6,1,2])
  for(const id of SHIFT_ORDER){
    patch({profile:readProfile()})
    start(id,false,false,0,true)
    assert.equal(state().phase,'home')
    start(id)
    assert.equal(state().phase,'loading')
    assert.equal(state().shift.id,id)
    home()
  }
})

test('coffee accelerates a real sprint, wears off on game time and cannot be farmed by resetting',t=>{
  const p=readProfile()
  const touch=state().touch
  t.after(()=>patch({touch}))
  patch({profile:p,touch:true})
  visit(0,8,(game,tick)=>{
    // Pass the cart in the normal lane, then cut half a step toward the cup
    // using the same analog input as the mobile stick. No pickup key.
    steer(0,-1)
    tick(162)
    assert.equal(game.shift.boost,0)
    assert.ok(game.frame.position.z>14)
    request('reset');tick()
    const approach=()=>{
      const {x,z}=game.frame.position
      steer(z>6&&x>258.43?.12:0,-1)
      tick()
    }
    steer(0,-1)
    tick(43)
    const speed=()=>Math.hypot(game.frame.velocity.x,game.frame.velocity.z)
    assert.equal(speed(),6.8)
    for(let i=0;i<160&&!game.shift.boost;i++)approach()
    assert.equal(game.shift.boost,COFFEE_SECONDS)
    tick(10)
    assert.equal(speed(),8.5)
    const left=game.shift.boost
    pause();tick(60);resume()
    assert.equal(game.shift.boost,left)
    clearInput();tick(289)
    assert.equal(game.shift.boost,DT)
    tick()
    assert.equal(game.shift.boost,0)
    tick(20)
    request('reset');tick()
    for(let i=0;i<162;i++)approach()
    assert.equal(game.shift.boost,0)
    assert.equal(speed(),6.8)
    assert.equal(game.shift.coffees.size,1)
  })
})

test('rolling prevents injury, the untreated foot survives reset, a second hard drop leads to surgery',()=>{
  patch({profile:readProfile()})
  visit(0,10,(game,tick,cam)=>{
    const s=game.shift
    const drop=(roll:boolean)=>{
      request('reset');tick()
      sprint()
      for(let i=0;i<100&&!s.hurt&&game.frame.action!=='roll';i++){
        if(roll&&game.frame.action==='fall')press('KeyC')
        tick()
      }
      clearInput()
    }
    drop(true)
    assert.equal(game.frame.action,'roll')
    assert.equal(state().profile.foot,0)
    drop(false)
    assert.ok(s.hurt)
    assert.equal(state().profile.foot,1)
    const at=s.elapsed
    tick(60)
    assert.equal(s.elapsed,at)
    const point=game.avatar.bones.rightFoot.getWorldPosition(new Vector3()).project(cam)
    assert.ok(Math.abs(point.x)<.85&&Math.abs(point.y)<.85&&Math.abs(point.z)<1)
    decideCare(false)
    tick(100);sprint();tick(28)
    assert.ok(Math.abs(game.frame.velocity.z+5.44)<.01)
    assert.ok(game.frame.limp!>0)
    clearInput()
    drop(false)
    assert.equal(state().profile.foot,2)
    assert.ok(s.hurt)
    decideCare(true)
    const t=s.elapsed
    tick(164);pause();tick(120);resume();tick(315)
    assert.equal(s.treatment,1)
    assert.equal(state().profile.foot,2)
    tick()
    assert.equal(state().profile.foot,0)
    assert.ok(Math.abs(s.elapsed-t-8)<1e-6)
    sprint();tick(30)
    assert.equal(Math.abs(game.frame.velocity.z),6.8)
    assert.equal(game.frame.limp,0)
    assert.equal(state().profile.xp,0)
  })
})

test('the doctor takes four seconds of the actual run, including a deadline expired during care',()=>{
  const profile=readProfile()
  profile.foot=1
  profile.records[3].stars=1
  patch({profile})
  visit(3,undefined,(game,tick)=>{
    tick();pause();decideCare(true)
    tick(239);assert.equal(game.shift.treatment,1)
    tick();assert.equal(state().profile.foot,0)
    assert.ok(Math.abs(game.shift.elapsed-4)<1e-6)
    sprint()
    for(let i=0;i<1450&&!game.shift.outcome;i++){
      button('KeyC',game.message.startsWith('C now'))
      tick()
    }
    const s=game.shift
    assert.equal(s.outcome,'success')
    assert.deepEqual(checkRun(3,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
  })
  configure({foot:1})
  visit(3,undefined,(game,tick)=>{
    game.shift.started=true
    tick(300);pause();decideCare(true);tick(190)
    assert.equal(game.shift.outcome,'timeout')
    assert.equal(state().profile.foot,1)
  },true)
})

test('first Overtime wins award one stamp each and unlock both outfits. Exact points still replay',t=>{
  const p=readProfile()
  for(const r of p.records)r.stars=1
  patch({profile:p})
  assert.equal(outfitReady(p,6),false)
  for(const id of [...SHIFT_ORDER,7])visit(id,undefined,(game,tick)=>{
    const s=game.shift
    const punched=state().profile.records[id].overtime
    sprint()
    for(let frame=0;frame<2900&&state().phase==='running';frame++){
      const {x,z}=game.frame.position
      if(frame%5===0){
        button('Space',id===1?s.taskIndex===1&&z<11.7&&z>8.1:game.message.startsWith('Hold Space'))
        button('KeyC',id===1?s.taskIndex===2&&x>2.6&&x<6.4||s.taskIndex===1&&z<7.9&&z>5.2:game.message.startsWith('C now')||game.message.startsWith('C to slide'))
      }
      if(game.message.startsWith('Press F')&&!s.stopped)request('yell')
      if(s.relay)isolate()
      if(s.migrating){s.plan(0);s.plan(1);s.plan(0);s.applyMigration()}
      tick()
    }
    const report=[s.config.name,s.outcome,s.stop,s.collected.size,s.elapsed.toFixed(2),s.timer.toFixed(2)].join(' ')
    t.diagnostic(report)
    assert.equal(s.outcome,'success',report)
    assert.equal(s.coffees.size,0,'straight route should leave optional cups on the cart · '+report)
    assert.equal(s.firstPunch,!punched)
    assert.ok(state().profile.records[id].overtime)
    assert.ok(outfitReady(state().profile,6))
    assert.deepEqual(checkRun(id,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
    if(id===7)assert.deepEqual(s.scans,['clear','clear','clear','clear'])
  },true)
  assert.equal(punches(state().profile),8)
  assert.equal(outfitReady(state().profile,7),true)
})

test('missed scanners break combos, award no bonus and cannot be retried in place',()=>{
  const s=new Shift(7)
  s.started=true
  s.tick(DT,{x:259,y:0,z:10})
  s.stunt('jump',{x:259,y:0,z:12})
  const score=s.score
  s.tick(DT,{x:259,y:0,z:20})
  assert.equal(s.chain,0)
  s.tick(DT,{x:259,y:1,z:20})
  assert.deepEqual(s.scans,['alarm'])
  assert.equal(s.score,score+75)
  assert.equal(s.assignment,false)
})

test('the optional high route awards a deck roll or pauses on a missed landing, and both runs post',t=>{
  let directScore=0
  for(const route of ['direct','roll','limp']){
    patch({profile:readProfile()})
    visit(7,undefined,(game,tick)=>{
      const s=game.shift
      let injured=false
      sprint()
      for(let n=0;n<2100&&!s.outcome;n++){
        if(s.relay)isolate()
        if(s.cutaway)request(route==='direct'?'skip':'high')
        if(s.hurt){
          injured=true
          decideCare(false)
          sprint()
        }
        if(n%5===0){
          button('Space',game.message.startsWith('Hold Space'))
          button('KeyC',game.message.startsWith('C now')&&(route!=='limp'||!s.waypoint))
        }
        tick()
      }
      t.diagnostic([route,s.stop,s.scans.join(', '),s.score,s.elapsed.toFixed(2)].join(' · '))
      assert.equal(s.outcome,'success')
      assert.equal(s.deckRoll,route==='roll')
      assert.equal(injured,route==='limp')
      assert.equal(state().profile.foot,0)
      if(route==='direct')directScore=s.score
      if(route==='roll')assert.ok(s.score>directScore,'A clean high route must pay for the detour.')
      if(route==='limp')assert.ok(s.score<directScore)
      assert.deepEqual(s.scans,['clear','clear','clear','clear'])
      assert.deepEqual(checkRun(7,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
    })
  }
})

test('the lockdown requires the scanner lanes, four switches and a sprint before the shutter closes',()=>{
  const skip=new Shift(7)
  skip.started=true
  skip.tick(DT,{x:259,y:0,z:10})
  skip.tick(DT,{x:259,y:0,z:31})
  assert.equal(skip.gateError,'missed')
  assert.equal(skip.stop,1)

  patch({profile:readProfile()})
  visit(7,undefined,(game,tick)=>{
    const r=game.shift
    sprint()
    let isolated=false,missed=false,late=false
    for(let i=0;i<3300&&!r.outcome;i++){
      if(r.cutaway)request('skip')
      if(r.relay){
        assert.equal(isolated,false)
        assert.equal(r.scans.filter(v=>v==='clear').length,2)
        const before=r.elapsed
        clearInput()
        tick(180)
        assert.equal(r.elapsed,before)
        isolate()
        isolated=true
        assert.equal(r.connect(),false)
        assert.equal(r.remaining,9)
        tick(542)
        assert.equal(r.gateError,'late')
        assert.equal(r.stop,3)
        late=true
      }
      if(r.gateError){
        if(!late){
          assert.equal(r.gateError,'beam')
          assert.equal(r.stop,1)
          missed=true
        }
        tick(71)
        sprint()
      }
      if(missed&&i%5===0){
        button('Space',game.message.startsWith('Hold Space'))
        button('KeyC',game.message.startsWith('C now'))
      }
      tick()
    }
    assert.ok(missed&&isolated&&late)
    assert.equal(r.alarms,2)
    assert.equal(r.assignment,false)
    assert.equal(r.outcome,'success')
    assert.deepEqual(checkRun(7,r.proof),{score:r.score,ms:Math.round(r.elapsed*1000)})
    assert.equal(checkRun(7,r.proof.filter(a=>a[1]!==events.indexOf('turn3'))),null)
    assert.equal(checkRun(7,r.proof.filter(a=>a[1]!==events.indexOf('reset'))),null)
  })
})
