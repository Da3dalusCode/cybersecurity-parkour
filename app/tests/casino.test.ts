import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,SkinnedMesh,Vector3} from 'three'
import {checkRun} from '../../scores/replay'
import {DT,Engine} from '../src/game/engine'
import {sound} from '../src/game/audio'
import {validateTrack} from '../src/game/ghostFormat'
import {clearInput,press} from '../src/game/input'
import {createCasino} from '../src/content/casino'
import {LOSS_SECONDS,pocketColor,SPIN_TIME} from '../src/game/roulette'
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

for(const outcome of ['pass','express','house','jackpot'] as const)for(const overtime of [false,true]){
  test('manual Warehouse run, score replay and ghost · '+outcome+(overtime?' · late Overtime choice':''),t=>{
    const voice=t.mock.method(sound,'casinoWin',async()=>{})
    const profile=readProfile()
    profile.records[3].stars=1
    configure({...profile,sound:false,mouse:false,foot:0})
    start(3,false,false,0,overtime,'solo')
    const game=new Engine(),camera=new PerspectiveCamera(52,16/9,.038,90)
    const s=game.shift
    let entered=false,entry=0,stop=0
    patch({phase:'running'})
    const sprint=()=>{press('KeyW');press('ShiftLeft')}
    const tick=()=>game.render(camera,DT)
    try{
      sprint()
      for(let frame=0;frame<5400&&!s.outcome;frame++){
        if(!entered&&game.casinoOffer&&(!overtime||game.frame.position.x< -8)){
          entered=true
          entry=s.elapsed
          stop=s.stop
          const score=s.score
          request('casino');tick()
          assert.ok(s.casino)
          assert.equal(s.taskIndex,84)
          for(let i=0;i<50;i++)tick()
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
            assert.equal(s.taskIndex,outcome==='jackpot'?9:outcome==='express'?87:84)
          }
          assert.ok(Math.abs(s.elapsed-entry-(outcome==='house'?LOSS_SECONDS:0))<.00001)
          const payout=outcome==='express'?5000:outcome==='jackpot'?6000:0
          assert.equal(s.wagerPoints,payout)
          assert.equal(s.score,score+payout)
          for(let i=0;i<120;i++)tick()
          assert.equal(s.score,score+payout,'lingering at the table must not pay twice')
          assert.equal(voice.mock.callCount(),payout?1:0)
          casinoAction('leave')
          assert.equal(s.casino,undefined)
          assert.ok(!game.casinoOffer)
          sprint()
        }
        if(frame%5===0)drive(game)
        else aim(game)
        tick()
      }
      const report=[outcome,s.elapsed.toFixed(2)+'s',s.score+'pts',s.taskIndex,...game.frame.position.toArray().map(x=>x.toFixed(1))].join(' ')
      t.diagnostic(report)
      assert.ok(entered)
      assert.equal(s.outcome,'success',report)
      assert.equal(s.splits.length,s.config.route.length)
      assert.equal(s.splits.filter(x=>!x).length,outcome==='jackpot'?6:outcome==='express'?3:0)
      const ms=Math.round(s.elapsed*1000)
      assert.deepEqual(checkRun(3,s.proof,overtime),{score:s.score,ms})
      assert.ok(validateTrack(s.recording,3,ms,s.proof))
      assert.ok(validateTrack(s.recording,3,ms))
      const spins=s.proof.filter(row=>['express','jackpot','house'].includes(events[row[1]]))
      assert.equal(spins.length,outcome==='pass'?0:1)
      assert.equal(stop,7)
      if(spins.length){
        const row=spins[0],i=s.proof.indexOf(row)
        const twice=s.proof.slice()
        twice.splice(i,0,row)
        assert.equal(checkRun(3,twice,overtime),null)
        if(outcome==='house'){
          const early=s.proof.map(([frame,...rest],n)=>[n>i?frame-300:frame,...rest])
          assert.equal(checkRun(3,early,overtime),null)
        }
      }
    }finally{clearInput();game.dispose();home()}
  })
}
