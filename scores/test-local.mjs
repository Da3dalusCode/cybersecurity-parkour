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
  import {press,lift} from './game/input'
  import {configure,patch,start} from './game/session'
  configure({sound:false,assists:true})
  start(0)
  const game=new Engine(),camera=new PerspectiveCamera()
  patch({phase:'running'})
  press('KeyW');press('ShiftLeft')
  for(let i=0;i<2600&&!game.shift.outcome;i++){
    const {x,z}=game.frame.position,goal=game.shift.taskIndex
    ;(goal===2&&z>2.85&&z<7.35?press:lift)('Space')
    ;(goal===3&&x<9.4&&x>3.9?press:lift)('KeyC')
    game.render(camera,DT)
  }
  if(game.shift.outcome!=='success')throw Error('Failed to finish run')
  export const run={proof:game.shift.proof,score:game.shift.score,ms:Math.round(game.shift.elapsed*1000)}
  game.dispose()
`},write:false,platform:'node',bundle:true,format:'esm'})
const {run}=await import('data:text/javascript;base64,'+Buffer.from(script.outputFiles[0].contents).toString('base64'))
const body={name:'QA',player:randomUUID(),shift:0,proof:run.proof}
const send=(data,extra={})=>fetch(target,{method:'POST',headers:{...headers,...extra},body:JSON.stringify(data)})
assert.equal((await send({...body,proof:[]})).status,422)
assert.equal((await send({...body,proof:body.proof.slice(1,4)})).status,422)
assert.equal((await send(body,{Origin:'https://example.com'})).status,403)
assert.equal((await send({...body,name:'<>'})).status,400)
const response=await send({...body,score:9999999,ms:10})
const first=await response.json()
assert.equal(response.status,200,JSON.stringify(first))
assert.equal(first.score,run.score)
assert.equal(first.ms,run.ms)
assert.ok(first.rank>=1&&first.improved)
assert.equal((await (await send(body)).json()).improved,false)
for(const sort of ['points','time']){
  const response=await fetch(target+'?shift=0&sort='+sort,{headers})
  const {entries}=await response.json()
  assert.ok(entries.some(v=>v.name===body.name&&v.ms===run.ms&&v.score===run.score))
  assert.ok(entries.every(v=>Object.keys(v).sort().join()==='ms,name,score'))
  assert.equal(response.headers.get('access-control-allow-origin'),headers.Origin)
}
console.log('Local D1 write, exact score, independent reads, duplicate and invalid submissions passed',first)
