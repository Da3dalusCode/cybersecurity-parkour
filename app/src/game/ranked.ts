import type {Shift} from './shift'
import {validateTrack,type GhostTrack} from './ghostFormat'

// Only the published game contacts the public Worker. Previews run entirely locally.
export const scoresUrl:string=typeof location!=='undefined' && location.origin==='https://da3daluscode.github.io'
  ?'https://cybersecurity-parkour-scores.colours256.workers.dev'
  :''

export const nameLimit=64
export function playerName(value:unknown):string {
  if(typeof value!=='string')return ''
  const name=value.normalize('NFC').replace(/\p{Zs}+/gu,' ').trim()
  return name.length<=nameLimit && !/\p{Default_Ignorable_Code_Point}/u.test(name)
    && /^[\p{L}\p{Nd}][\p{L}\p{M}\p{Nd} '’.,·‐‑-]*$/u.test(name)?name:''
}

export type Entry={name:string;score:number;shifts:number}
export type Receipt={rank:number;score:number;shifts:number;improved:boolean;shared?:'saved'|'kept'|'failed'}
export type Challenger={rank:number;name:string;token:string|null;score:number|null;ms:number|null}
export type Rival=Challenger & {track:GhostTrack;token:string;score:number;ms:number}
export class ScoreError extends Error {}
const key='xceltek.parkour.leaderboard.'

function stored(field:string) {
  try { return localStorage.getItem(key+field)??'' } catch { return '' }
}
function save(field:string,value:string) {
  try { localStorage.setItem(key+field,value); return true } catch { return false }
}
export const lastName=()=>playerName(stored('name'))
let sessionId=''
function playerId(){
  const saved=stored('player')
  if(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(saved))return saved
  sessionId ||= crypto.randomUUID()
  save('player',sessionId)
  return sessionId
}

// Local play supports passing the keyboard between players. Names identify
// local entries only. The hosted board keeps using the browser's player ID.
type Best={name:string;shift:number;score:number;ms:number;posted:number}
let sessionBests:Best[]|undefined
const positive=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0
function localBests():Best[]{
  if(sessionBests)return sessionBests
  try {
    const rows=JSON.parse(stored('local')||'[]')
    return rows.filter((r:Best)=>r&&playerName(r.name)&&positive(r.score)&&positive(r.ms)
      &&positive(r.posted)&&Number.isSafeInteger(r.shift)&&r.shift>=0)
  }catch{return []}
}
function localScores(runs:Best[]) {
  const totals=new Map<string,Entry & {ms:number;posted:number}>()
  for(const run of runs) {
    const id=run.name.toLowerCase()
    const row=totals.get(id)??{name:run.name,score:0,shifts:0,ms:0,posted:0}
    row.score+=run.score
    row.shifts++
    row.ms+=run.ms
    row.posted=Math.max(row.posted,run.posted)
    totals.set(id,row)
  }
  return [...totals.values()].sort((a,b)=>b.score-a.score||a.ms-b.ms||a.posted-b.posted)
}
function saveLocal(run:Shift,name:string):Receipt {
  const runs=localBests()
  const id=name.toLowerCase(),ms=Math.round(run.elapsed*1000)
  const index=runs.findIndex(r=>r.name.toLowerCase()===id&&r.shift===run.id)
  const previous=runs[index]
  const improved=!previous||run.score>previous.score||run.score===previous.score&&ms<previous.ms
  if(improved){
    runs[index<0?runs.length:index]={name,shift:run.id,score:run.score,ms,posted:Date.now()}
    if(!save('local',JSON.stringify(runs)))sessionBests=runs
  }
  const rows=localScores(runs)
  const at=rows.findIndex(r=>r.name.toLowerCase()===id)
  return {rank:at+1,score:rows[at].score,shifts:rows[at].shifts,improved}
}

export async function loadScores(signal:AbortSignal):Promise<Entry[]> {
  if(!scoresUrl)return localScores(localBests()).slice(0,10)
  const response=await fetch(scoresUrl+'/scores',{signal,cache:'no-store',credentials:'omit'})
  if(!response.ok)throw Error()
  const {entries}=await response.json() as {entries:Entry[]}
  if(!Array.isArray(entries)||!entries.every(row=>row&&positive(row.score)&&positive(row.shifts)&&playerName(row.name)))throw Error()
  return entries.slice(0,10)
}
export async function sendScore(run:Shift,name:string):Promise<Receipt> {
  name=playerName(name)
  if(!name||run.roam||run.outcome!=='success')throw Error()
  const ghost=run.recording
  if(!ghost)throw new ScoreError('No recording found. Retry the shift to post a run.')
  save('name',name)
  if(!scoresUrl){
    const receipt=saveLocal(run,name)
    receipt.shared=shareLocal(run,name,ghost)
    return receipt
  }
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  try {
    const response=await fetch(scoresUrl+'/scores',{
      method:'POST',signal:controller.signal,credentials:'omit',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,player:playerId(),shift:run.id,proof:run.proof,ghost,overtime:run.overtime})
    })
    const data=await response.json() as Receipt & {ok?:boolean;error?:unknown}
    if(!response.ok&&typeof data?.error==='string')throw new ScoreError(data.error.slice(0,150))
    if(!response.ok||data?.ok!==true||typeof data.improved!=='boolean'||!positive(data.score)||!positive(data.shifts)||!positive(data.rank))throw Error()
    if(ghost&&!data.shared)data.shared='failed'
    return data
  }finally{clearTimeout(timer)}
}

// Local previews share recordings only between players on this device.
const localKey=(id:number,ot:boolean,name:string)=>'shared.'+id+'.'+Number(ot)+'.'+name.toLowerCase()
function localGhost(id:number,ot:boolean,name:string):Rival|undefined {
  try{
    const row=JSON.parse(stored(localKey(id,ot,name)))
    if(positive(row.ms)&&positive(row.score)&&validateTrack(row.track,id,row.ms))return row
  }catch{/* First visit or unavailable storage. */}
}
function shareLocal(run:Shift,name:string,track:GhostTrack):Receipt['shared']{
  const ms=Math.round(run.elapsed*1000)
  if(!validateTrack(track,run.id,ms,run.proof))return 'failed'
  const prior=localGhost(run.id,run.overtime,name)
  if(prior&&(prior.score>run.score||prior.score===run.score&&prior.ms<=ms))return 'kept'
  return save(localKey(run.id,run.overtime,name),JSON.stringify({track,ms,score:run.score,token:crypto.randomUUID()}))?'saved':'failed'
}
const ghostURL=(id:number,ot:boolean)=>scoresUrl+'/ghosts?shift='+id+'&overtime='+Number(ot)
const eligible=(row:Challenger)=>row&&positive(row.rank)&&row.rank<=5&&playerName(row.name)&&
  (row.token===null||typeof row.token==='string'&&positive(row.score)&&positive(row.ms))
export async function challengers(id:number,ot:boolean,signal:AbortSignal):Promise<Challenger[]> {
  if(!scoresUrl)return localScores(localBests()).slice(0,5).map(({name},i)=>{
    const ghost=localGhost(id,ot,name)
    return {rank:i+1,name,token:ghost?.token??null,ms:ghost?.ms??null,score:ghost?.score??null}
  })
  const res=await fetch(ghostURL(id,ot),{signal,credentials:'omit',cache:'no-store'})
  if(!res.ok)throw Error()
  const {entries}=await res.json() as {entries:Challenger[]}
  if(!Array.isArray(entries)||entries.length>5||!entries.every(eligible))throw Error()
  return entries
}
export async function downloadGhost(id:number,ot:boolean,row:Challenger,signal:AbortSignal):Promise<Rival>{
  if(!row.token)throw Error()
  let rival:Rival
  if(scoresUrl){
    const res=await fetch(ghostURL(id,ot)+'&run='+encodeURIComponent(row.token),{signal,credentials:'omit',cache:'no-store'})
    if(!res.ok)throw Error()
    rival=await res.json()
  }else{
    const local=localGhost(id,ot,row.name)
    if(!local)throw Error()
    rival={...row,...local}
  }
  if(!eligible(rival)||rival.token!==row.token||rival.name!==row.name||rival.rank!==row.rank||
    !validateTrack(rival.track,id,rival.ms))throw Error()
  return rival
}
