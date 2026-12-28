import {checkRun} from './replay'

interface Env {
  DB:D1Database
  READS:RateLimit
  SUBMITS:RateLimit
}
const origin='https://da3daluscode.github.io'
const season=1
const maxBytes=65536
const order='score DESC,ms ASC,posted ASC,player'
const pointsOrder='score DESC,ms ASC'
const timeOrder='ms ASC,score DESC'
const isName=(s:unknown):s is string=>typeof s==='string'&&/^[A-Z0-9]{2,4}$/.test(s)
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
  if(url.pathname!=='/scores')return fail('Not found.',404)
  if(from&&from!==origin)return fail('Use the published game.',403)
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(request.method!=='GET'&&request.method!=='POST')return fail('Unsupported method.',405)
  try{
    const post=request.method==='POST'
    const limit=post?env.SUBMITS:env.READS
    const key=request.headers.get('CF-Connecting-IP')||'local'
    if(!(await limit.limit({key})).success)return fail('Too many attempts. Please wait a minute.',429)
    const db=env.DB
    if(!post){
      const shift=url.searchParams.get('shift')??''
      const sort=url.searchParams.get('sort')??'points'
      if(!/^[0-6]$/.test(shift)||!['points','time'].includes(sort))return fail('Choose a valid shift and board.')
      const by=sort==='time'?timeOrder:pointsOrder
      const rows=await db.prepare('SELECT name,score,ms FROM standings WHERE season=? AND shift=? AND board=? ORDER BY '+by+',posted ASC,player LIMIT 10')
        .bind(season,Number(shift),sort).all()
      return reply({entries:rows.results})
    }
    if(from!==origin)return fail('Submit from the published game.',403)
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('Expected JSON.',415)
    const data=await readBody(request)
    if(!isName(data?.name)||!isPlayer(data?.player))return fail('Use two to four initials or digits.')
    const {shift,name}=data
    const verified=checkRun(shift,data.proof)
    if(!verified)return fail('This run could not be verified. Your local result is saved.',422)
    const {score,ms}=verified
    const player=await playerKey(data.player)
    const best=(board:string,improvement:string)=>db.prepare(
      'INSERT INTO standings (season,shift,board,player,name,score,ms) VALUES (?,?,?,?,?,?,?) '+
      'ON CONFLICT (season,shift,board,player) DO UPDATE SET name=excluded.name,score=excluded.score,ms=excluded.ms,posted=unixepoch() WHERE '+improvement)
      .bind(season,shift,board,player,name,score,ms)
    // Atomic per-device bests. The faster time breaks ties on points and
    // the higher score breaks ties on time. No client totals are accepted.
    const [points,time,result]=await db.batch([
      best('points','excluded.score>score OR (excluded.score=score AND excluded.ms<ms)'),
      best('time','excluded.ms<ms OR (excluded.ms=ms AND excluded.score>score)'),
      db.prepare("SELECT score,ms,rank FROM (SELECT player,score,ms,row_number() OVER (ORDER BY "+order+") AS rank FROM standings WHERE season=? AND shift=? AND board='points') WHERE player=?")
        .bind(season,shift,player)
    ])
    return reply({ok:true,improved:points.meta.changes+time.meta.changes>0,...result.results[0] as {score:number;ms:number;rank:number}})
  }catch{
    return fail('Scores are temporarily unavailable. Try again shortly.',503)
  }
 }
}
