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
  import {press,lift,clearInput} from './game/input'
  import {configure,patch,start} from './game/session'
  export {playerName,sendScore,loadScores} from './game/ranked'
  configure({sound:false,assists:true})
  function play(id:number,follow=true){
    start(id)
    const game=new Engine(),camera=new PerspectiveCamera()
    patch({phase:'running'})
    press('KeyW');press('ShiftLeft')
    for(let i=0;i<2600&&!game.shift.outcome;i++){
      const relay=game.shift.relay
      if(relay){
        for(let j=0;j<4;j++)for(let n=0;n<3&&relay.connected===j;n++)relay.rotate(j)
        if(!game.shift.connect())throw Error('Relay not connected')
      }
      if(i%5===0&&(follow||game.shift.resets)){
        ;(game.message.startsWith('Hold Space')?press:lift)('Space')
        ;(game.message.startsWith('C now')||game.message.startsWith('C to slide')?press:lift)('KeyC')
      }
      game.render(camera,DT)
    }
    clearInput()
    game.dispose()
    if(game.shift.outcome!=='success')throw Error('Failed to finish shift '+id)
    return game.shift
  }
  export const morning=play(0),cytek=play(7),missed=play(7,false)
`},write:false,platform:'node',bundle:true,format:'esm'})
const {morning,cytek,missed,playerName,sendScore,loadScores}=await import('data:text/javascript;base64,'+Buffer.from(script.outputFiles[0].contents).toString('base64'))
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
const submission=(run,name=fullName)=>({player,name,shift:run.id,proof:run.proof})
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
assert.equal((await send({...body,proof:[]})).status,422)
assert.equal((await send({...body,proof:body.proof.slice(1,4)})).status,422)
assert.equal((await send(body,{Origin:'https://example.com'})).status,403)
for(const name of ['<script>','   ','A'.repeat(65)])assert.equal((await send({...body,name})).status,400)

const first=await submit({...body,name:'  Mari\u0301a  José O’Neill-Sato ',score:9999999,ms:10})
assert.equal(first.score,morning.score)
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
assert.equal(retry.improved,false)
assert.equal(retry.score,total)
const finalRows=await board()
if(retry.rank<=10)assert.deepEqual(finalRows[retry.rank-1],{name:renamed,score:total,shifts:2})
if(empty)assert.deepEqual(finalRows,[{name:renamed,score:total,shifts:2},{name:secondName,score:cytek.score,shifts:1}])
console.log('Local and D1 rankings, full names, score verification, duplicates, retries and improvements passed.',{first,other,second,best,retry})
