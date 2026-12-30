import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {checkRun} from '../../scores/replay'
import {DT,Engine} from '../src/game/engine'
import {heading,wrap} from '../src/game/camera'
import {clearInput,press,lift,look} from '../src/game/input'
import {home,patch,request,start,state} from '../src/game/session'
import {Shift,SHIFT_ORDER,readProfile,outfitReady} from '../src/game/shift'
import {Rush} from '../src/game/rush'
import {validateTrack} from '../src/game/ghostFormat'

function run(id:number,play:(game:Engine,tick:()=>void)=>void,autoVault=false){
  patch({profile:{...readProfile(),autoVault,sound:false,mouse:false}})
  start(id)
  const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.038,75)
  patch({phase:'running'})
  press('KeyW');press('ShiftLeft')
  try{play(game,()=>game.render(camera,DT))}
  finally{clearInput();game.dispose();home()}
}

test('holding sprint stops at the first desk. Jump recovers and cannot auto-vault the next two',()=>{
  run(0,(g,tick)=>{
    for(let i=0;i<150;i++)tick()
    assert.equal(g.frame.action,'idle')
    assert.equal(g.shift.moves,0)
    assert.equal(g.shift.stop,0)
    assert.match(g.message,/climb/)
    press('Space')
    tick()
    assert.equal(g.frame.action,'climb')
    for(let i=0;i<180;i++)tick()
    assert.equal(g.shift.styles.has('vault'),false)
    assert.equal(g.shift.assignment,false)
  })
})

test('one tap buys one vault, hitting gold shortens it, and a miss clears the charge',()=>{
  function opening(at:number){
    let duration=0
    run(0,(g,tick)=>{
      let tapped=false
      for(let i=0;i<130;i++){
        if(!tapped&&g.frame.vaultDistance!==undefined&&g.frame.vaultDistance<=at){
          press('Space');lift('Space')
          tapped=true
        }
        tick()
        if(g.frame.action==='vault')duration++
      }
      assert.equal(g.shift.moves,1)
      assert.equal(g.shift.perfectVaults,at<2?1:0)
      assert.ok(g.shift.injuries>0)
      assert.equal(g.shift.rush.charge(g.shift.elapsed),0)
    })
    return duration
  }
  assert.ok(opening(1.8)<opening(3))
})

test('optional Auto vault still requires a manual turn out of the copy room',()=>{
  run(0,(g,tick)=>{
    for(let i=0;i<290;i++)tick()
    assert.equal(g.shift.stop,1)
    assert.equal(g.shift.assignment,true)
    assert.equal(g.shift.perfectVaults,0)
    assert.equal(g.chase.yaw,0)
    assert.equal(g.frame.position.x,0)
  },true)
})

test('Rush banks linked stunts, ignores jump spam and extends once per different trick',()=>{
  const r=new Rush()
  r.trick('vault',0)
  r.trick('jump',3.26)
  r.trick('jump',4)
  r.trick('jump',5)
  assert.equal(r.spend(5),false)
  assert.equal(r.needsVariation,true)
  r.trick('roll',6)
  assert.equal(r.charge(60),3)
  assert.equal(r.spend(60),true)
  assert.equal(r.spend(60),false)
  r.trick('vault',60.4)
  r.trick('vault',61.4)
  assert.equal(r.remaining(61.4),2.4)
  r.trick('slide',62.5)
  r.trick('jump',63.2)
  assert.equal(r.best,3)
  assert.equal(r.remaining(65.4-DT),DT)
  assert.equal(r.remaining(65.4),0)
  r.trick('slide',66)
  assert.equal(r.charge(66),1)
  r.cancel()
  assert.equal(r.charge(66),0)
  assert.equal(r.best,3)
})

test('hat tricks require a finish, pay once per shift and unlock both jackets across the campaign',()=>{
  let profile=readProfile()
  for(const id of [...SHIFT_ORDER,0]){
    const s=new Shift(id)
    s.started=true
    const before=profile.hatTricks.length
    for(const z of [1,4,7])s.stunt('vault',{x:0,y:0,z})
    assert.ok(s.rush.spend(0))
    s.stunt('jump',{x:0,y:0,z:9})
    s.stunt('slide',{x:0,y:0,z:13})
    s.stunt('vault',{x:0,y:0,z:16})
    s.resetAt([0,0,0])
    assert.equal(s.rush.remaining(0),0)
    assert.equal(s.rush.best,3)
    assert.equal(s.settle(profile),profile)
    s.outcome='success'
    profile=s.settle(profile)
    assert.equal(s.firstHatTrick,before<8)
    assert.equal(profile.hatTricks.length,Math.min(before+1,8))
    assert.equal(outfitReady(profile,8),true)
    assert.equal(outfitReady(profile,9),before>=7)
  }
})

test('the debrief isolates a slow leg even when the next finish sets a record',()=>{
  const profile=readProfile(), run=new Shift(0)
  run.splits=run.config.route.map((_,i)=>4*(i+1)+(i>=2?1.35:0)-(i>=6?2:0))
  run.elapsed=run.splits.at(-1)!
  run.outcome='success'
  profile.records[0].splits=run.config.route.map((_,i)=>4*(i+1))
  profile.records[0].time=profile.records[0].splits.at(-1)!
  const next=run.settle(profile)
  assert.deepEqual(run.slowLeg,{stop:2,seconds:1.35})
  assert.deepEqual(next.records[0].splits,run.splits)
})

test('the studio cart, bench and slide jump earn a hat trick with one tap during the prompt',()=>{
  for (const when of [.29, .67, .9]) run(0,(g,tick)=>{
    const s=g.shift
    let tapped=false
    for(let i=0;i<580&&!s.slideJumps;i++){
      if(s.cutaway||s.interaction)request('skip')
      const d=g.frame.vaultDistance
      if(s.rush.ready&&d!==undefined)request('rush')
      if(i%2===0){
        look.x=wrap(heading(g.frame.position,g.goal)-g.chase.yaw)
        if(g.message.startsWith('C now'))press('KeyC')
        else lift('KeyC')
        const jump=!tapped&&g.message.includes('Slide jump')&&g.frame.progress>=when
        if(jump)tapped=true
        if(jump||d!==undefined&&d<=1.88){press('Space');lift('Space')}
      }
      tick()
    }
    assert.ok(tapped)
    assert.equal(s.slideJumps,1)
    assert.equal(s.rush.best,3)
    assert.equal(s.injuries,0)
    assert.ok(g.frame.position.x < -36.75)
  })
})

test('all eight manual routes finish with Rush and replayable scores',t=>{
  for(const id of SHIFT_ORDER)run(id,(g,tick)=>{
    const s=g.shift
    const key=(k:string,on:boolean)=>on?press(k):lift(k)
    for(let i=0;i<6600&&state().phase==='running';i++){
      const {x,z}=g.frame.position,goal=g.goal
      if(s.migrating){s.plan(0);s.plan(1);s.plan(0);assert.ok(s.applyMigration())}
      if(s.cutaway||s.interaction)request('skip')
      else if(g.message.startsWith('Press F')&&!s.stopped)request('yell')
      else if(s.rush.ready&&Math.hypot(goal[0]-x,goal[2]-z)>12)request('rush')
      // Model deliberate mouse steering and timed key presses at 30 Hz.
      if(i%2===0){
        look.x=wrap(heading(g.frame.position,goal)-g.chase.yaw)
        const reverse=id===1&&s.taskIndex<40, cue=g.message
        const d=g.frame.vaultDistance
        key('Space',d!==undefined&&d<=1.88||(reverse?s.taskIndex===1&&z<11.7&&z>8.1:cue.startsWith('Hold Space')))
        key('KeyC',reverse?s.taskIndex===2&&x>2.6&&x<6.4||s.taskIndex===1&&z<7.9&&z>5.2:cue.startsWith('C now')||cue.startsWith('C to slide'))
      }
      tick()
    }
    t.diagnostic(s.config.name+' · '+s.elapsed.toFixed(2)+'s · '+s.perfectVaults+' perfect · '+s.rush.uses+' bursts')
    assert.equal(s.outcome,'success',s.config.name+' '+s.stop+' at '+g.frame.position.toArray())
    assert.equal(s.injuries,0)
    assert.ok(s.rush.uses>0&&s.perfectVaults>0)
    assert.deepEqual(checkRun(id,s.proof),{ms:Math.round(s.elapsed*1000),score:s.score})
    assert.ok(validateTrack(s.recording,id,Math.round(s.elapsed*1000),s.proof),s.config.name+' recording')
    assert.ok(validateTrack(s.recording,id,Math.round(s.elapsed*1000)),s.config.name+' playback')
  })
})
