import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {Engine,DT} from '../src/game/engine'
import {clearInput,press} from '../src/game/input'
import {home,patch,start,state,request} from '../src/game/session'
import {AREAS} from '../src/content/building'
import {RUN} from '../src/game/controller'
import {legTimes,Shift,timeText} from '../src/game/shift'

test('the final tick, par stamp and displayed time agree at the boundary',()=>{
  const r=new Shift(0,false,true)
  r.elapsed=r.limit-DT+1e-10
  assert.equal(r.timer,DT)
  r.elapsed=r.limit-1e-10
  assert.equal(r.timer,0)
  r.outcome='success'
  r.elapsed=r.config.par+1e-10
  assert.equal(r.stamps[1].ok,true)
  r.elapsed+=DT
  assert.equal(r.stamps[1].ok,false)
  assert.equal(timeText(60-1e-10),'1:00.0')
  assert.equal(timeText(50.349999999998,true),'0:50.35')
})

test('split comparisons require the same start and end, including when both runs took the shortcut',()=>{
  const route=[2,0,0,10,13]
  assert.deepEqual(legTimes(route,[2,4,7,9,13]).map(l=>l.delta),[0,undefined,-1])
  assert.deepEqual(legTimes(route,[2,0,0,9,12])[1],{stop:3,start:2,end:10,seconds:8,delta:1})
  assert.deepEqual(legTimes([2,4,7,9,13],route).map(l=>l.delta),[0,undefined,undefined,undefined,1])
})

function launch(){
  const profile=state().profile
  patch({profile:{...profile,sound:false,mouse:false,reduced:false}})
  start(0,false,true,8)
  const game=new Engine(),cam=new PerspectiveCamera(52,16/9,.038,90)
  patch({phase:'running'})
  press('KeyW');press('ShiftLeft')
  return {game,cam,close(){clearInput();game.dispose();home();patch({profile})}}
}

test('high refresh and uneven draws advance smoothly without changing simulated distance or time',()=>{
  const runs=[]
  for(const pattern of [[DT],[1/120],[1/144],[.005,.006,.011,.018]]){
    const {game,cam,close}=launch()
    try{
      let elapsed=0,draw=0
      const z=()=>game.avatar.root.position.z
      while(elapsed<.8-1e-8){
        const dt=Math.min(.8-elapsed,pattern[draw++%pattern.length])
        const before=z()
        game.render(cam,dt)
        if(elapsed>.4)assert.ok(Math.abs(z()-before-RUN*dt)<1e-6,'irregular advance at '+elapsed+' with '+dt)
        elapsed+=dt
      }
      runs.push([game.shift.elapsed,...game.frame.position.toArray(),...game.frame.velocity.toArray()])
      request('reset');game.render(cam,DT)
      assert.ok(game.avatar.root.position.distanceTo(game.frame.position)<1e-8)
      assert.ok(Math.abs(z()-AREAS[8].start[2])<.001,'no blending across a respawn')
    }finally{close()}
  }
  for(const run of runs)assert.deepEqual(run,runs[0])
  assert.equal(Math.round(runs[0][0]*60),48)
})

test('a long render frame counts only the part after a camera insert',()=>{
  for(const key of ['interaction','cutaway'] as const){
    const {game,cam,close}=launch()
    try{
      game.shift[key]=5*DT
      game.render(cam,7*DT)
      assert.equal(Math.round(game.shift.elapsed/DT),2)
      assert.equal(game.shift[key],0)
    }finally{close()}
  }
})
