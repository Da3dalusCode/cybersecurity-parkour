// Exercise the actual Worker and an isolated local D1, never the live board.
// Run from scores/ after the app's npm ci, local schema and wrangler dev.
import {build} from '../app/node_modules/esbuild/lib/main.js'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {randomUUID} from 'node:crypto'

const target='http://127.0.0.1:8792/scores'
const headers={Origin:'https://da3daluscode.github.io','Content-Type':'application/json'}
const script=await build({stdin:{resolveDir:resolve('../app/src'),loader:'ts',contents:`
  import {PerspectiveCamera} from 'three'
  import {Engine,DT} from './game/engine'
  import {press,lift,look,clearInput} from './game/input'
  import {heading,wrap} from './game/camera'
  import {RACK_07} from './game/roulette'
  import {drive} from '../tests/manual'
  import {casinoAction,configure,patch,request,start} from './game/session'
  export {playerName,sendScore,loadScores} from './game/ranked'
  configure({sound:false})
  function play(id:number,follow=true,resetAtExit=false){
    start(id)
    const game=new Engine(),camera=new PerspectiveCamera()
    patch({phase:'running'})
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<4800&&!game.shift.outcome;i++){
      const p=game.frame.position
      if(id===3&&game.shift.taskIndex===80&&!game.shift.rackOpen&&p.z>=42){
        if(game.casinoOffer)request('casino')
        else{
          lift('Space');lift('KeyC')
          look.x=wrap(heading(p,p.z<44.5?[12.6,1.28,45]:[RACK_07.x,0,RACK_07.z])-game.chase.yaw)
        }
        game.render(camera,DT)
        continue
      }
      if(game.shift.casino){
        casinoAction('red')
        game.shift.casino!.pocket=7
        for(let j=0;j<160;j++)game.render(camera,DT)
        casinoAction('leave')
        press('KeyW');press('ShiftLeft')
      }
      if(resetAtExit&&game.shift.leavingCasino&&!game.shift.rackOpen&&!game.shift.resets){
        request('reset')
        game.render(camera,DT)
        press('KeyW');press('ShiftLeft')
      }
      if(i%5===0)drive(game,{slide:!follow&&game.shift.taskIndex===27?false:undefined})
      game.render(camera,DT)
    }
    clearInput()
    game.dispose()
    if(game.shift.outcome!=='success')throw Error('Failed to finish shift '+id)
    return game.shift
  }
  export const morning=play(0),cytek=play(7),missed=play(7,false),warehouse=play(3)
  export const resetRun=play(3,true,true)
`},write:false,platform:'node',bundle:true,format:'esm'})
const {morning,cytek,missed,warehouse,resetRun,playerName,sendScore,loadScores}=await import('data:text/javascript;base64,'+Buffer.from(script.outputFiles[0].contents).toString('base64'))
assert.equal(cytek.assignment,true)
assert.equal(missed.assignment,false)
assert.ok(cytek.score>missed.score)
const total=morning.score+cytek.score
const fullName='María José O’Neill-Sato'
const secondName='王小明'
for(const name of ["D'Angelo",fullName,secondName,'李','J. R. Hart, III','Sánchez‐Alba','آية حميد','AZ09'])assert.equal(playerName(name),name)
for(const name of ['','    ','...','\u3164','Test\u202EMark','No\nBreak','<>','A'.repeat(65)])assert.equal(playerName(name),'')

// Same scoring rule when previewing locally with storage unavailable.
assert.equal((await sendScore(morning,fullName)).rank,1)
assert.equal((await sendScore(cytek,secondName)).score,cytek.score)
assert.equal((await sendScore(cytek,fullName)).score,total)
assert.equal((await sendScore(missed,fullName)).improved,false)
const local=await loadScores(new AbortController().signal)
assert.deepEqual(local.map(({name,score,shifts})=>({name,score,shifts})),[
  {name:fullName,score:total,shifts:2},{name:secondName,score:cytek.score,shifts:1}
])

const player=randomUUID()
const submission=(run,name=fullName)=>({player,name,shift:run.id,proof:run.proof,ghost:run.recording,overtime:run.overtime})
const body=submission(morning)
const send=(data,extra={})=>fetch(target,{method:'POST',headers:{...headers,...extra},body:JSON.stringify(data)})
async function submit(data){
  const response=await send(data),receipt=await response.json()
  assert.equal(response.status,200,JSON.stringify(receipt))
  return receipt
}
async function board(){
  const response=await fetch(target,{headers})
  assert.equal(response.status,200)
  assert.equal(response.headers.get('access-control-allow-origin'),headers.Origin)
  const {entries}=await response.json()
  assert.ok(entries.every(v=>Object.keys(v).sort().join()==='name,score,shifts'))
  assert.ok(entries.length<=10)
  return entries
}
const empty=!(await board()).length
const ghosts=(shift,ot=0,token='')=>fetch(target.replace('/scores','/ghosts')+'?shift='+shift+'&overtime='+ot+(token?'&run='+token:''),{headers})
assert.equal((await send({...body,ghost:undefined})).status,422)
assert.equal((await send({...body,ghost:cytek.recording})).status,422)
assert.equal((await send({...body,ghost:{...body.ghost,poses:'broken'}})).status,422)
assert.equal((await send({...body,proof:[]})).status,422)
assert.equal((await send({...body,proof:body.proof.slice(1,4)})).status,422)
assert.equal((await send(body,{Origin:'https://example.com'})).status,403)
for(const name of ['<script>','   ','A'.repeat(65)])assert.equal((await send({...body,name})).status,400)

const first=await submit({...body,name:'  Mari\u0301a  José O’Neill-Sato ',score:9999999,ms:10})
assert.equal(first.score,morning.score)
assert.equal(first.shared,'saved')
assert.equal(first.shifts,1)
assert.ok(first.rank>=1&&first.improved)
if(empty)assert.equal(first.rank,1)
const firstRows=await board()
if(first.rank<=10)assert.deepEqual(firstRows[first.rank-1],{name:fullName,score:morning.score,shifts:1})
assert.equal((await submit(body)).improved,false)

const other=await submit({...submission(cytek,secondName),player:randomUUID()})
assert.equal(other.score,cytek.score)
const second=await submit(submission(missed))
assert.equal(second.score,morning.score+missed.score)
assert.equal(second.shifts,2)
const best=await submit(submission(cytek))
assert.ok(best.improved)
assert.equal(best.score,total)
assert.equal(best.shifts,2)
const renamed="Zoë O'Connor"
const retry=await submit(submission(missed,renamed))
assert.equal(retry.shared,'kept')
assert.equal(retry.improved,false)
assert.equal(retry.score,total)
const finalRows=await board()
if(retry.rank<=10)assert.deepEqual(finalRows[retry.rank-1],{name:renamed,score:total,shifts:2})
if(empty)assert.deepEqual(finalRows,[{name:renamed,score:total,shifts:2},{name:secondName,score:cytek.score,shifts:1}])
const lineup=(await (await ghosts(7)).json()).entries
assert.deepEqual(lineup.map(r=>r.name),finalRows.slice(0,5).map(r=>r.name))
assert.ok(lineup.every(r=>Object.keys(r).sort().join()==='ms,name,rank,score,token'))
if(retry.rank<=5){
  const row=lineup[retry.rank-1]
  assert.equal(row.score,cytek.score)
  const recording=await (await ghosts(7,0,row.token)).json()
  assert.deepEqual(recording.track,cytek.recording)
  assert.equal((await ghosts(0,0,row.token)).status,404)
  assert.equal((await ghosts(7,1,row.token)).status,404)
  assert.equal((await (await ghosts(7,1)).json()).entries[retry.rank-1].token,null)
}
assert.equal(warehouse.wager,'express')
assert.equal(warehouse.wagerPoints,10500)
const dispatch=await submit(submission(warehouse,renamed))
assert.equal(dispatch.score,total+warehouse.score)
assert.equal(dispatch.shared,'saved')
if(dispatch.rank<=5){
  const entry=(await (await ghosts(3)).json()).entries[dispatch.rank-1]
  const recording=await (await ghosts(3,0,entry.token)).json()
  assert.deepEqual(recording.track,warehouse.recording)
}
assert.equal(resetRun.resets,1)
const recovery=await submit({...submission(resetRun,'Second chance'),player:randomUUID()})
assert.equal(recovery.score,resetRun.score)
assert.equal(recovery.shared,'saved')
if(recovery.rank<=5){
  const entry=(await (await ghosts(3)).json()).entries[recovery.rank-1]
  assert.deepEqual((await (await ghosts(3,0,entry.token)).json()).track,resetRun.recording)
}
console.log('Required recordings, Warehouse shortcut and reset, top-five aliases, matching playback, mode isolation and best-run retention passed.')
console.log('Local and D1 rankings, full names, score verification, duplicates, retries and improvements passed.',{first,other,second,best,retry})
