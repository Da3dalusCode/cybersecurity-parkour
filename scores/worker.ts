import {checkRun} from './replay'
import {raceList,shareRun,validGhost} from './ghosts'
import {playerName} from '../app/src/game/ranked'

interface Env {
  DB:D1Database
  READS:RateLimit
  SUBMITS:RateLimit
}
const origin='https://da3daluscode.github.io'
const season=1
const scoreBytes=65536, maxBytes=scoreBytes+180000
const isPlayer=(s:unknown):s is string=>typeof s==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-)4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(s)
async function playerKey(id:string){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('parkour:'+id.toLowerCase()))
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
async function readBody(request:Request){
  if(!request.body||Number(request.headers.get('content-length'))>maxBytes)return null
  const reader=request.body.getReader()
  const decoder=new TextDecoder()
  let total=0,body=''
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    total+=value.length
    if(total>maxBytes){void reader.cancel();return null}
    body+=decoder.decode(value,{stream:true})
  }
  try{return JSON.parse(body+decoder.decode())}catch{return null}
}

export default {
 async fetch(request:Request,env:Env){
  const url=new URL(request.url)
  const from=request.headers.get('Origin')
  const headers={
    'Access-Control-Allow-Origin':origin,
    'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Content-Type',
    'Access-Control-Max-Age':'3600',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'
  }
  const reply=(data:unknown,status=200)=>Response.json(data,{status,headers})
  const fail=(error:string,status=400)=>reply({error},status)
  const ghosts=url.pathname==='/ghosts'
  if(!ghosts&&url.pathname!=='/scores')return fail('Not found.',404)
  if(from&&from!==origin)return fail('Use the published game.',403)
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(request.method!=='GET'&&request.method!=='POST')return fail('Unsupported method.',405)
  try{
    const post=request.method==='POST'
    const limit=post?env.SUBMITS:env.READS
    const key=request.headers.get('CF-Connecting-IP')||'local'
    if(!(await limit.limit({key})).success)return fail('Too many attempts. Please wait a minute.',429)
    const db=env.DB
    if(ghosts&&post)return fail('Unsupported method.',405)
    if(ghosts){
      const data=await raceList(db,season,url.searchParams)
      return data?reply(data):fail('Recording unavailable. Refresh the list.',404)
    }
    if(!post){
      const rows=await db.prepare('SELECT name,score,shifts FROM rankings WHERE season=? ORDER BY rank LIMIT 10')
        .bind(season).all()
      return reply({entries:rows.results})
    }
    if(from!==origin)return fail('Submit from the published game.',403)
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('Expected JSON.',415)
    const data=await readBody(request)
    if(!isPlayer(data?.player))return fail('Missing player ID. Reload the game and try again.')
    const player=await playerKey(data.player)
    const name=playerName(data?.name)
    if(!name)return fail('Enter a name of up to 64 characters.')
    if(JSON.stringify(data.proof??[]).length>scoreBytes)return fail('Run is too large.')
    const {shift}=data
    const verified=checkRun(shift,data.proof,data.overtime===true)
    if(!verified)return fail('This run could not be verified. Your local result is saved.',422)
    const {score,ms}=verified
    if(!data.ghost)return fail('A recording is required. Refresh the game and retry the shift.',422)
    if(!validGhost(shift,ms,data))return fail('Recording could not be verified. Your local result is saved.',422)
    // A new name also replaces old initials on an equal or lower-scoring run.
    // Best scores and the resulting rank are read in one atomic D1 batch.
    const [,best,result,shared]=await db.batch([
      db.prepare('INSERT INTO players (season,player,name) VALUES (?,?,?) '+
        'ON CONFLICT (season,player) DO UPDATE SET name=excluded.name WHERE name<>excluded.name')
        .bind(season,player,name),
      db.prepare('INSERT INTO best_runs (season,player,shift,score,ms) VALUES (?,?,?,?,?) '+
        'ON CONFLICT (season,player,shift) DO UPDATE SET score=excluded.score,ms=excluded.ms,posted=unixepoch() '+
        'WHERE excluded.score>score OR (excluded.score=score AND excluded.ms<ms)')
        .bind(season,player,shift,score,ms),
      db.prepare('SELECT score,shifts,rank FROM rankings WHERE season=? AND player=?')
        .bind(season,player),
      shareRun(db,season,player,score,ms,data)
    ])
    return reply({ok:true,shared:shared.meta.changes?'saved':'kept',
      improved:best.meta.changes>0,...result.results[0] as {score:number;shifts:number;rank:number}})
  }catch{
    return fail('Scores are temporarily unavailable. Try again shortly.',503)
  }
 }
}
