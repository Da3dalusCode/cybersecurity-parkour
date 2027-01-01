import {createController} from '../src/game/controller'
import {WORLD} from '../src/content/building'
import {CYTEK_SPAWN} from '../src/content/cytekLayout'
import {idleInput} from '../src/game/input'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {checkRun} from '../../scores/replay'
import {validateTrack} from '../src/game/ghostFormat'
import {DT,Engine} from '../src/game/engine'
import {clearInput,press,steer} from '../src/game/input'
import {aim,drive,vaultKey} from './manual'
import {configure,decideCare,home,patch,pause,request,resume,start,state} from '../src/game/session'
import {events,COFFEE_SECONDS,SHIFT_ORDER,Shift,readProfile,punches,outfitReady} from '../src/game/shift'

function visit(id:number,area:number|undefined,run:(engine:Engine,tick:(frames?:number)=>void,camera:PerspectiveCamera)=>void,overtime=false){
  configure({sound:false,mouse:false,reduced:false})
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

test('longer layouts restart the personal clock while points, progress and stamps survive',()=>{
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let value=''
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>key==='xceltek.parkour.v1'?value:null
  }})
  try{
    const old=[4,4,8,6,5,5,5,5].map((n,i)=>({
      best:5100+i,stars:3,overtime:true,time:13+i,splits:Array.from({length:n},(_,j)=>j+1)
    }))
    value=JSON.stringify({records:old,xp:5100,foot:1,knit:7,mouse:false})
    const profile=readProfile()
    assert.equal(profile.knit,7)
    assert.equal('foot' in profile,false,'old injuries do not carry into new runs')
    assert.equal(profile.xp,5100)
    assert.equal(profile.mouse,false)
    assert.equal(punches(profile),8)
    for(const [id,record] of profile.records.entries()){
      assert.deepEqual(record,{...old[id],time:0,splits:[]})
    }
    const s=new Shift(7)
    s.outcome='success';s.elapsed=54;s.score=5000
    s.splits=s.config.route.map((_,i)=>4+i*5)
    const next=s.settle(profile)
    value=JSON.stringify(next)
    assert.deepEqual(readProfile().records[7],{...old[7],time:54,splits:s.splits})
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage)
    else Reflect.deleteProperty(globalThis,'localStorage')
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
    for(let i=0;i<162;i++){vaultKey(game);tick()}
    assert.equal(game.shift.boost,0)
    assert.ok(game.frame.position.z>14)
    request('reset');tick()
    const approach=()=>{
      const {x,z}=game.frame.position
      steer(z>6&&x>258.43?.12:0,-1)
      vaultKey(game)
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
    assert.equal(game.shift.foot,0)
    drop(false)
    assert.ok(s.hurt)
    assert.equal(game.shift.foot,1)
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
    assert.equal(game.shift.foot,2)
    assert.ok(s.hurt)
    decideCare(true)
    const t=s.elapsed
    tick(164);pause();tick(120);resume();tick(315)
    assert.equal(s.treatment,1)
    assert.equal(game.shift.foot,2)
    tick()
    assert.equal(game.shift.foot,0)
    assert.ok(Math.abs(s.elapsed-t-8)<1e-6)
    sprint();tick(30)
    assert.equal(Math.abs(game.frame.velocity.z),6.8)
    assert.equal(game.frame.limp,0)
    assert.equal(state().profile.xp,0)
  })
})

test('both injuries survive a checkpoint but clear on a full restart, including during surgery',()=>{
  patch({profile:readProfile()})
  visit(0,10,(game,tick)=>{
    for(const [foot,treat] of [[1,false],[2,false],[2,true]] as const){
      game.shift.foot=foot
      request('reset');tick()
      assert.equal(game.shift.foot,foot)
      assert.ok(game.frame.limp)
      pause()
      if(treat){
        decideCare(true);tick(60)
        assert.equal(game.shift.treatment,420)
        pause()
      }
      start(0,false,true,10)
      game.restart();patch({phase:'running'})
      assert.equal(game.shift.foot,0)
      assert.equal(game.shift.treatment,0)
      assert.equal(game.frame.limp,0)
      sprint();tick(22)
      assert.equal(Math.abs(game.frame.velocity.z),6.8)
      clearInput()
    }
  })
})

test('the doctor takes four seconds of the actual run, including a deadline expired during care',()=>{
  const profile=readProfile()
  profile.records[3].stars=1
  patch({profile})
  visit(3,undefined,(game,tick)=>{
    game.shift.foot=1
    tick();pause();decideCare(true)
    tick(239);assert.equal(game.shift.treatment,1)
    tick();assert.equal(game.shift.foot,0)
    assert.ok(Math.abs(game.shift.elapsed-4)<1e-6)
    sprint()
    for(let i=0;i<4400&&!game.shift.outcome;i++){
      drive(game)
      tick()
    }
    const s=game.shift
    assert.equal(s.outcome,'success')
    assert.deepEqual(checkRun(3,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
  })
  visit(3,undefined,(game,tick)=>{
    game.shift.foot=1
    game.shift.started=true
    tick(Math.round(game.shift.limit/DT)-180);pause();decideCare(true);tick(190)
    assert.equal(game.shift.outcome,'timeout')
    assert.equal(game.shift.foot,1)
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
    for(let frame=0;frame<5900&&state().phase==='running';frame++){
      if(frame%5===0)drive(game)
      else aim(game)
      if(game.message.startsWith('Press F')&&!s.stopped)request('yell')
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
    assert.deepEqual(checkRun(id,s.proof,true),{score:s.score,ms:Math.round(s.elapsed*1000)})
    assert.ok(validateTrack(s.recording,id,Math.round(s.elapsed*1000),s.proof),report)
    if(id===7)assert.ok(s.tableSlide)
  },true)
  assert.equal(punches(state().profile),8)
  assert.equal(outfitReady(state().profile,7),true)
})

test('a boardroom slide has to be on the table during the meeting leg and cannot be farmed',()=>{
  const s=new Shift(7)
  s.started=true
  s.stunt('slide',{x:272,y:.76,z:31})
  assert.equal(s.assignment,false)
  s.tick(DT,{x:259,y:0,z:10})
  for(const task of [30,31,32,33,34,35,26]){
    assert.equal(s.taskIndex,task)
    const [x,y,z]=s.goal.point
    s.tick(DT,{x,y,z})
  }
  s.stunt('slide',{x:272,y:0,z:34})
  s.stunt('slide',{x:275,y:0,z:31})
  s.stunt('slide',{x:279,y:.76,z:31})
  assert.equal(s.assignment,false)
  s.stunt('slide',{x:272,y:.76,z:31})
  assert.equal(s.assignment,true)
  const score=s.score
  s.resetAt([259,0,31])
  s.stunt('slide',{x:272,y:.76,z:31})
  assert.equal(s.score,score)
  assert.equal(s.chain,0)
})

test('the optional high route awards a deck roll or pauses on a missed landing, and both runs post',t=>{
  let directScore=0
  for(const route of ['direct','roll','limp']){
    patch({profile:readProfile()})
    visit(7,undefined,(game,tick)=>{
      const s=game.shift
      let injured=false
      sprint()
      for(let n=0;n<4800&&!s.outcome;n++){
        if(s.cutaway)request(route==='direct'?'skip':'high')
        if(s.hurt){
          injured=true
          decideCare(false)
          sprint()
        }
        if(n%5===0)drive(game,{slide:route==='limp'&&s.waypoint?false:undefined})
        tick()
      }
      t.diagnostic([route,s.stop,s.lastAction,s.score,s.elapsed.toFixed(2)].join(' · '))
      assert.equal(s.outcome,'success')
      assert.equal(s.deckRoll,route==='roll')
      assert.equal(injured,route==='limp')
      assert.equal(game.shift.foot,0)
      if(route==='direct'){
        directScore=s.score
        const playback=game.tape
        const remarks=new Set<string>()
        let sliding=false
        for(let frame=0;frame<playback.duration*30;frame++){
          const sample=playback.play(frame/30)
          if(sample.remark)remarks.add(sample.remark.speaker)
          if(sample.action==='slide'&&sample.reaction?.tableSlide)sliding=true
        }
        assert.ok(sliding)
        for(const speaker of ['Reception','Finance','Security','Client meeting'])assert.ok(remarks.has(speaker),JSON.stringify([...remarks]))
        assert.equal(playback.play(0).remark,undefined)
      }
      if(route==='roll')assert.ok(s.score>directScore,'A clean high route must pay for the detour.')
      if(route==='limp')assert.ok(s.score<directScore)
      assert.ok(s.tableSlide)
      assert.deepEqual(checkRun(7,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
    })
  }
})

test('both aisles are walkable from the lift through all eleven stops without a single stunt',()=>{
  for(const side of [28.5,34]){
    const s=new Shift(7)
    const c=createController(WORLD,e=>s.stunt(e.type,c.frame.position))
    c.reset(CYTEK_SPAWN)
    s.started=true
    const p=c.frame.position
    const receipts:number[][]=[]
    for(const [x,z] of [[255.91,2],[255.91,6.6],[259,10],[259,16.4],[270,17.9],[281,18.65],[291.5,18.65],
      [292,21.45],[303.9,21.45],[307,18.55],[304.24,14.1],[304.24,2.22],[307,-2],[314,.92],
      [326,.92],[338,.92],[343,-2],[346.41,3.2],[346.41,19],[346.41,35.4],[343,39],[338,41.47],
      [327.7,41.47],[318,39],[321.24,36.1],[321.24,29],[318,25.26],[312,28.36],[295.5,28.36],
      [294.2,25.26],[292,25.26],[280,25.26],[269,25.26],[259,25.26],[259,31],
      [267,31],[269,side],[279.6,side],[281,31],[281,21.5],[278.9,18.9],[278.9,15],[281,8],[270,8]]){
      let ticks=0
      while(Math.hypot(p.x-x,p.z-z)>.16&&!s.outcome){
        assert.ok(ticks++<480,'stuck at '+p.toArray()+' on the way to '+[x,z])
        const d=Math.hypot(p.x-x,p.z-z)
        c.step({...idleInput(),x:(x-p.x)/d,z:(z-p.z)/d},DT)
        const before=s.stop
        s.tick(DT,p)
        if(s.stop>before)receipts.push(s.proof[s.proof.length-1])
      }
    }
    assert.equal(s.outcome,'success')
    assert.equal(s.stop,11)
    assert.equal(s.assignment,false)
    assert.equal(s.moves,0)
    assert.equal(s.injuries,0)
    assert.deepEqual(checkRun(7,s.proof),{score:s.score,ms:Math.round(s.elapsed*1000)})
    assert.equal(receipts.length,11)
    for(const row of receipts){
      assert.equal(row[1],events.indexOf('checkpoint'))
      assert.equal(checkRun(7,s.proof.filter(r=>r!==row)),null,'no missing errands')
    }
  }
})
