import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,SkinnedMesh,Vector3} from 'three'
import {checkRun} from '../../scores/replay'
import {DT,Engine} from '../src/game/engine'
import {sound} from '../src/game/audio'
import {validateTrack} from '../src/game/ghostFormat'
import {heading,wrap} from '../src/game/camera'
import {clearInput,lift,look,press} from '../src/game/input'
import {createCasino} from '../src/content/casino'
import {RUN} from '../src/game/controller'
import {exitCheckpoint,LOSS_SECONDS,pocketColor,SPIN_TIME} from '../src/game/roulette'
import {casinoAction,configure,home,patch,pause,request,resume,start,state} from '../src/game/session'
import {events,readProfile,Shift} from '../src/game/shift'
import {aim,drive} from './manual'

test('the dealer releases one ball and the wheel stops on the awarded pocket',()=>{
  const {scene,pose,dispose}=createCasino()
  try{
    for(const name of ['Loai','Logan']){
      const host=scene.getObjectByName(name) as SkinnedMesh
      assert.ok(Number.isFinite(host.geometry.boundingSphere?.radius),name)
      assert.ok(host.geometry.attributes.position.array.every(Number.isFinite),name)
    }
    const ball=scene.getObjectByName('Ivory ball')!
    const wheel=scene.getObjectByName('Numbered wheel')!
    const paper=scene.getObjectByName('Confetti')!
    const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
    for(const reduced of [false,true]){
      pose(2,null,0,false,reduced)
      const ready=ball.position.clone()
      pose(2,0,0,false,reduced)
      assert.ok(ball.position.distanceTo(ready)<1e-5)
      for(const [i,pocket] of order.entries()){
        pose(2+SPIN_TIME,SPIN_TIME,pocket,true,reduced)
        assert.equal(paper.visible,!reduced)
        const a=-2*Math.PI*i/order.length
        const slot=wheel.localToWorld(new Vector3(.352*Math.sin(a),.061,.352*Math.cos(a)))
        assert.ok(ball.getWorldPosition(new Vector3()).distanceTo(slot)<1e-5,String(pocket))
      }
      pose(5,3,2,false,reduced)
      assert.equal(paper.visible,false)
    }
  }finally{dispose()}
})

test('single zero pays either color, and each color gets eighteen pockets',()=>{
  const pockets=Array.from({length:37},(_,i)=>pocketColor(i))
  assert.equal(pockets[0],'green')
  assert.equal(pockets.filter(c=>c==='red').length,18)
  assert.equal(pockets.filter(c=>c==='black').length,18)
})

test('a bet requires the warehouse fork and a loss can end Overtime',()=>{
  const p={x:-2,y:0,z:58}
  for(const s of [new Shift(0),new Shift(3,true),new Shift(3)]){
    s.started=true
    assert.equal(s.settleBet('jackpot',p),false)
    assert.deepEqual(s.proof,[])
  }
  const s=new Shift(3,false,true)
  s.started=true
  s.stop=s.config.route.findIndex(id=>id===84)
  assert.equal(s.canBet({...p,x:-18}),false)
  s.elapsed=s.limit-3
  assert.ok(s.settleBet('house',p))
  assert.equal(s.outcome,'timeout')
  assert.equal(s.timer,0)
  assert.equal(s.settleBet('express',p),false)
})

test('Knock is confined to the front of Rack 07 between the network test and rack assembly',()=>{
  configure({...readProfile(),sound:false,mouse:false})
  start(3,false,false,0,false,'solo')
  const game=new Engine(),s=game.shift
  try{
    const offered=(x=7.14,z=49.7,y=0)=>{
      game.frame.position.set(x,y,z)
      return game.casinoOffer
    }
    s.started=true
    s.stop=2
    assert.equal(s.taskIndex,6)
    assert.equal(offered(),false)
    s.stop=3
    assert.equal(s.taskIndex,80)
    assert.equal(offered(),true)
    assert.equal(s.canBet(game.frame.position),false,'cannot place a bet from the shelf')
    assert.equal(s.canBet({x:3.35,y:0,z:50.95}),true)
    assert.equal(s.canBet({x:-2,y:0,z:58}),false,'old fork is only valid at the old stop')
    for(const sign of [-1,1]){
      assert.equal(offered(7.14,49.7+sign*1.64),true)
      assert.equal(offered(7.14,49.7+sign*1.66),false)
    }
    assert.equal(offered(7.08),false,'behind the rack')
    assert.equal(offered(7.09),true)
    assert.equal(offered(8.79),true)
    assert.equal(offered(8.80),false,'back in the aisle')
    assert.equal(offered(7.4,49.7,-.11),false)
    assert.equal(offered(7.4,49.7,-.1),true)
    assert.equal(offered(7.4,49.7,1.49),true)
    assert.equal(offered(7.4,49.7,1.5),false)
    s.interaction=.2
    assert.equal(offered(),false)
    s.interaction=0
    s.stop=4
    assert.equal(offered(),false)
    s.stop=7
    assert.equal(offered(),false)
  }finally{clearInput();game.dispose();home()}
})

for(const outcome of ['bypass','pass','express','house','jackpot'] as const)for(const overtime of [false,true]){
  const win=outcome==='express'||outcome==='jackpot'
  const name='manual Warehouse run, score replay and ghost · '+outcome+(overtime?' · Overtime':'')
  for(const reset of win?[false,true]:[false])test(name+(reset?' · Backspace after exit':''),t=>{
    const voice=t.mock.method(sound,'casinoWin',async()=>{})
    const profile=readProfile()
    profile.records[3].stars=1
    configure({...profile,sound:false,mouse:false,reduced:outcome==='pass'&&overtime})
    start(3,false,false,0,overtime,'solo')
    const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.038,90)
    const s=game.shift
    let knocked=false,entered=false,played=false,exited=false,triedAtThreshold=false
    let oldFork:number[]|undefined
    patch({phase:'running'})
    const sprint=()=>{press('KeyW');press('ShiftLeft')}
    const p=game.frame.position
    const tick=()=>{
      const {x,z}=p
      game.render(camera,DT)
      if(!knocked||exited)return
      assert.ok(Math.hypot(p.x-x,p.z-z)<.25,'walking through the room must be continuous')
      if(!entered&&x>6&&p.x<=6){
        assert.ok(Math.abs(p.z-49.7)<1.25,'walk in through the open rack')
        entered=true
      }
      if(played&&x<6&&p.x>=6){
        assert.ok(!win&&Math.abs(p.z-49.7)<1.25,'pass and loss return through the rack')
        exited=true
      }
      if(played&&x>-.85&&p.x<=-.85){
        assert.ok(win&&Math.abs(p.z-47.5)<1.05,'winners use the rear exit')
        exited=true
      }
    }
    try{
      sprint()
      for(let frame=0;frame<6500&&!s.outcome;frame++){
        if(outcome==='bypass'){
          assert.equal(game.casinoOffer,false,'no invitation on the main route')
          assert.equal(s.casino,undefined)
          assert.equal(s.rackOpen,false)
          if(!oldFork&&s.taskIndex===84&&p.x< -8&&s.canBet(p)){
            oldFork=[Math.round(s.elapsed*60),events.indexOf('house'),p.x,p.y,p.z]
            request('casino') // A stale prompt cannot open the room here.
          }
        }else if(!knocked&&s.taskIndex===80&&p.z>=42){
          assert.equal(s.stop,3)
          if(!game.casinoOffer||overtime&&p.x>7.68){
            // Leave the normal lane before the pallet. Steer off the
            // right side of the deck and approach the rack from the aisle.
            look.x=wrap(heading(p,p.z<44.5?[12.6,1.28,45]:[7.14,0,49.7])-game.chase.yaw)
            tick()
            continue
          }
          assert.ok(Math.abs(p.z-49.7)<=1.65)
          assert.ok(overtime?p.x>=7.09&&p.x<=7.68:p.x>8.6&&p.x<=8.79,'near and far approaches')
          knocked=true
          lift('KeyW');lift('ShiftLeft')
          request('casino');tick()
          assert.ok(s.rackOpen)
          assert.equal(s.casino,undefined)
          assert.equal(game.casinoOffer,false)
          casinoAction('black')
          casinoAction('leave')
          assert.equal(s.wager,undefined)
          assert.equal(s.declined,false)
          for(let i=0;i<42;i++)tick()
          assert.equal(s.casino,undefined,'opening the rack does not start a game')
          sprint()
        }
        if(s.casino){
          assert.ok(knocked&&entered&&!played)
          assert.ok(Math.hypot(p.x-3.35,p.z-50.95)<=1.125,'walk up to the table')
          assert.equal(s.shortcutOpen,false)
          const entry=s.elapsed,score=s.score
          assert.equal(s.taskIndex,80)
          for(let i=0;i<60;i++)tick()
          assert.equal(s.elapsed,entry)
          if(outcome!=='pass'){
            const pocket=outcome==='jackpot'?0:(outcome==='house')!==overtime?2:1
            const random=t.mock.method(Math,'random',()=>pocket/37)
            casinoAction(overtime?'black':'red')
            random.mock.restore()
            casinoAction(overtime?'red':'black')
            assert.equal(s.casino.bet,overtime?'black':'red')
            for(let i=0;i<80;i++)tick()
            pause()
            const at=s.casino.spin
            for(let i=0;i<160;i++)tick()
            assert.equal(s.casino.spin,at)
            resume()
            casinoAction('leave')
            assert.ok(s.casino)
            for(let i=0;i<120;i++)tick()
            assert.equal(s.wager,outcome)
            assert.equal(s.taskIndex,outcome==='jackpot'?9:outcome==='express'?87:80)
          }
          assert.ok(Math.abs(s.elapsed-entry-(outcome==='house'?LOSS_SECONDS:0))<.00001)
          const payout=outcome==='express'?10500:outcome==='jackpot'?12000:0
          assert.equal(s.wagerPoints,payout)
          assert.equal(s.score,score+payout)
          for(let i=0;i<120;i++)tick()
          assert.equal(s.score,score+payout,'lingering at the table must not pay twice')
          assert.equal(voice.mock.callCount(),payout?1:0)
          casinoAction('leave')
          assert.equal(s.casino,undefined)
          assert.equal(s.shortcutOpen,win)
          assert.ok(!game.casinoOffer)
          played=true
          if(win){
            if(!overtime)press('KeyW')
            tick()
            const v=game.frame.velocity
            assert.ok(Math.hypot(v.x,v.z)>=RUN-.01,'push off at full sprint without a second key')
          }
          sprint()
        }
        if(reset&&exited&&!triedAtThreshold){
          // Still in the doorway. Never send a winner back to Network Test.
          triedAtThreshold=true
          assert.ok(s.rackOpen&&p.x>exitCheckpoint[0])
          request('reset');tick()
          assert.equal(s.resets,0)
          assert.ok(p.x<-.85)
        }
        if(reset&&exited&&!s.rackOpen&&!s.resets&&p.x< -5){
          // Backspace after the shutter seals, before the next real stamp.
          // The skipped stops must not put us back behind the locked gate.
          const task=s.taskIndex
          assert.equal(task,outcome==='express'?87:9)
          assert.equal(game.chase.doors,'closed')
          request('reset');tick()
          assert.equal(s.resets,1)
          assert.equal(s.taskIndex,task)
          assert.ok(p.x< -1.2&&p.distanceTo(new Vector3(...exitCheckpoint))<.01,'reset outside the rear exit')
          assert.ok(game.goal[0]<p.x,'guidance should lead away from the shutter')
          assert.ok(game.frame.grounded)
          assert.equal(game.chase.doors,'closed')
          sprint()
        }
        if(frame%5===0)drive(game)
        else aim(game)
        tick()
      }
      const report=[outcome,s.elapsed.toFixed(2)+'s',s.score+'pts',s.taskIndex,...game.frame.position.toArray().map(x=>x.toFixed(1))].join(' ')
      t.diagnostic(report)
      assert.equal(played,outcome!=='bypass',report)
      assert.equal(exited,outcome!=='bypass',report)
      assert.equal(s.rackOpen,false,'doors close again after the visit')
      assert.equal(game.chase.doors,'closed')
      assert.equal(s.outcome,'success',report)
      assert.equal(s.resets,reset?1:0)
      assert.equal(s.splits.length,s.config.route.length)
      assert.equal(s.splits.filter(x=>!x).length,outcome==='jackpot'?10:outcome==='express'?7:0)
      const ms=Math.round(s.elapsed*1000)
      assert.deepEqual(checkRun(3,s.proof,overtime),{score:s.score,ms})
      assert.ok(validateTrack(s.recording,3,ms,s.proof))
      assert.ok(validateTrack(s.recording,3,ms))
      if(played&&!reset){
        // Replay the actual run from the start with both doors closed at
        // the finish. A stale collision panel pushes the camera into Andrew.
        patch({phase:'replay'})
        const head=new Vector3(),center=new Vector3()
        let shelf=false,shutter=false
        for(let i=0;i<game.tape.duration*30;i++){
          game.render(camera,1/30)
          const {x,y,z}=game.avatar.root.position
          const rack=Math.abs(x-6.58)<.85&&Math.abs(z-49.7)<1.2
          const exit=Math.abs(x+.85)<.65&&Math.abs(z-47.5)<1.05
          if(!rack&&!exit)continue
          shelf||=rack;shutter||=exit
          const distance=camera.position.distanceTo(center.set(x,y+.98,z))
          const screenY=game.avatar.bones.head.getWorldPosition(head).project(camera).y
          assert.ok(distance>1&&Math.abs(screenY)<1,'replay camera at '+[x,z,distance,screenY])
        }
        assert.ok(shelf)
        assert.equal(shutter,win)
      }
      const spins=s.proof.filter(row=>['express','jackpot','house'].includes(events[row[1]]))
      assert.equal(spins.length,outcome==='pass'||outcome==='bypass'?0:1)
      if(outcome==='bypass'){
        assert.ok(oldFork,'main route crosses the historical betting zone')
        assert.equal(s.declined,false)
        // An older run could have a loss in the aisle. Preserve the same
        // movements, adding that event and the mandatory five-second delay.
        const [when]=oldFork
        const at=s.proof.findIndex(row=>row[0]>when)
        assert.ok(at>0)
        const legacy=[...s.proof.slice(0,at),oldFork,
          ...s.proof.slice(at).map(([frame,...rest])=>[frame+LOSS_SECONDS*60,...rest])]
        assert.equal(checkRun(3,legacy,overtime)?.ms,ms+LOSS_SECONDS*1000)
      }
      if(spins.length){
        const row=spins[0],i=s.proof.indexOf(row)
        const twice=s.proof.slice()
        twice.splice(i,0,row)
        assert.equal(checkRun(3,twice,overtime),null)
        if(reset){
          // The rear checkpoint cannot be used at the table to skip the run out.
          const early=s.proof.filter(([,key])=>events[key]!=='reset')
          early.splice(i+1,0,[row[0],events.indexOf('reset'),...exitCheckpoint])
          assert.equal(checkRun(3,early,overtime),null)
        }
        if(outcome==='house'){
          const early=s.proof.map(([frame,...rest],n)=>[n>i?frame-300:frame,...rest])
          assert.equal(checkRun(3,early,overtime),null)
        }
      }
    }finally{clearInput();game.dispose();home()}
  })
}
