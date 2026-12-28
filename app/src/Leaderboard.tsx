import {useEffect, useState, type FormEvent} from 'react'
import {Icon} from './Icons'
import {scoresUrl} from './game/ranked'
import {useSession} from './game/session'
import {SHIFTS, SHIFT_ORDER, type Shift} from './game/shift'
import './Leaderboard.css'

type Entry = {name:string,score:number,ms:number}
type Receipt = {ok:true,score:number,ms:number,improved:boolean,rank:number}
type Sort = 'points'|'time'
const validName=/^[A-Z0-9]{2,4}$/
const key='xceltek.parkour.leaderboard.'
const submissions=new WeakMap<Shift,Promise<Receipt>>()

function stored(field:string) {
  try { return localStorage.getItem(key+field)??'' } catch { return '' }
}
function save(field:string,value:string) {
  try { localStorage.setItem(key+field,value) } catch { /* Session only */ }
}
let sessionId=''
function playerId(){
  const saved=stored('player')
  if(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(saved))return saved
  sessionId ||= crypto.randomUUID()
  save('player',sessionId)
  return sessionId
}
function clock(ms:number){
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
const points=(value:number)=>value.toLocaleString('en-US')
const isScore=(v:Entry|Receipt)=>v && Number.isSafeInteger(v.score) && v.score>=0 && Number.isSafeInteger(v.ms) && v.ms>0

async function loadScores(id:number,sort:Sort,signal:AbortSignal):Promise<Entry[]> {
  const response=await fetch(scoresUrl+'/scores?shift='+id+'&sort='+sort,{signal,cache:'no-store',credentials:'omit'})
  if(!response.ok)throw Error()
  const {entries}=await response.json()
  if(!Array.isArray(entries)||!entries.every(row=>isScore(row)&&typeof row.name==='string'&&validName.test(row.name)))throw Error()
  return entries.slice(0,10)
}
async function sendScore(run:Shift,name:string):Promise<Receipt> {
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  try {
    const response=await fetch(scoresUrl+'/scores',{
      method:'POST',signal:controller.signal,credentials:'omit',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name,player:playerId(),shift:run.id,proof:run.proof})
    })
    const data=await response.json()
    if(!response.ok&&typeof data?.error==='string')throw new ScoreError(data.error.slice(0,150))
    if(!response.ok||!data?.ok||!isScore(data)||!Number.isSafeInteger(data.rank)||data.rank<1)throw Error()
    return data
  }finally{clearTimeout(timer)}
}
class ScoreError extends Error {}

export function Leaderboard({shift,onBack}:{shift:Shift|number;onBack:()=>void}){
  const run=typeof shift!=='number'&&shift.outcome==='success'&&!shift.roam?shift:null
  const [id,setId]=useState(typeof shift==='number'?shift:shift.id)
  const [sort,setSort]=useState<Sort>('points')
  const [rows,setRows]=useState<Entry[]|null>(null)
  const [error,setError]=useState(false)
  const [version,setVersion]=useState(0)
  const [name,setName]=useState(()=>{const value=stored('name');return validName.test(value)?value:''})
  const [pending,setPending]=useState(()=>run?submissions.get(run):undefined)
  const [receipt,setReceipt]=useState<Receipt>()
  const [failure,setFailure]=useState('')
  const record=useSession(s=>s.profile.records[id])
  const showRun=run&&id===run.id

  useEffect(()=>{
    setRows(null)
    setError(false)
    if(!scoresUrl)return
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),8000)
    let current=true
    loadScores(id,sort,controller.signal)
      .then(entries=>{if(current)setRows(entries)})
      .catch(()=>{if(current)setError(true)})
      .finally(()=>clearTimeout(timer))
    return ()=>{current=false;clearTimeout(timer);controller.abort()}
  },[id,sort,version])

  // Returning to this result from a replay must not resubmit the run.
  useEffect(()=>{
    if(!pending||!run)return
    let current=true
    pending.then(result=>{
      if(current){setReceipt(result);setVersion(v=>v+1)}
    },err=>{
      submissions.delete(run)
      if(current){
        setFailure(err instanceof ScoreError?err.message:'Couldn’t confirm your score. Try submitting again.')
        setPending(undefined)
      }
    })
    return ()=>{current=false}
  },[pending,run])

  function submit(e:FormEvent){
    e.preventDefault()
    if(!run||!showRun||!scoresUrl||submissions.has(run)||!validName.test(name))return
    setFailure('')
    save('name',name)
    const submission=sendScore(run,name)
    submissions.set(run,submission)
    setPending(submission)
  }

  return <section className="leaderboard" aria-label="Shift rankings">
    <div className="lb-controls">
      <select aria-label="Shift" value={id} onChange={e=>setId(Number(e.target.value))}>
        {SHIFT_ORDER.map(i=><option key={i} value={i}>{SHIFTS[i].name}</option>)}
      </select>
      {scoresUrl&&<div role="group" aria-label="Rank by">
        <button aria-pressed={sort==='points'} onClick={()=>setSort('points')}>Points</button>
        <button aria-pressed={sort==='time'} onClick={()=>setSort('time')}>Fastest</button>
      </div>}
    </div>
    {showRun&&scoresUrl&&<div className="lb-run">
      <div><strong>Your run</strong><span>{points(run.score)} pts</span><span>{clock(Math.round(run.elapsed*1000))}</span></div>
      {receipt?<div role="status" className="lb-receipt">
        <Icon name="check"/>{receipt.improved?'New best!':'Best kept.'} #{receipt.rank} by points
      </div>:<form onSubmit={submit}>
        <label htmlFor="lb-name">Public initials <small>2–4 letters or digits</small></label>
        <input id="lb-name" autoCapitalize="characters" autoComplete="off" spellCheck={false}
          maxLength={4} required pattern="[A-Z0-9]{2,4}" placeholder="AG" value={name} disabled={!!pending}
          onChange={e=>setName(e.target.value.replace(/[^a-zA-Z0-9]/g,'').toUpperCase())}/>
        <button className="primary" disabled={!!pending||!validName.test(name)}>
          {pending?'Sending…':failure?'Try again':'Submit score'}
        </button>
      </form>}
      {failure&&<div className="lb-error" role="alert">{failure}</div>}
    </div>}
    <div className="lb-personal">
      <strong>Device bests</strong>
      {record?.stars?<><span>{points(record.best)} pts</span><span>{clock(Math.round(record.time*1000))}</span></>:<span>No finish yet</span>}
    </div>
    {!scoresUrl?<p className="lb-notice">Local play only. Online rankings are off.</p>:
      error?<div className="lb-notice" role="status">Online rankings unavailable.
        <button onClick={()=>setVersion(v=>v+1)}><Icon name="reset"/>Retry</button></div>:
      rows===null?<div className="lb-notice" role="status">Loading scores…</div>:
      !rows.length?<div className="lb-notice" role="status">No scores posted for {SHIFTS[id].name} yet.</div>:
      <table aria-label={SHIFTS[id].name+' top 10 by '+sort}>
        <thead><tr><th scope="col">Rank</th><th scope="col">Player</th>
          <th scope="col" aria-sort={sort==='points'?'descending':undefined}>Points</th>
          <th scope="col" aria-sort={sort==='time'?'ascending':undefined}>Time</th></tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>
          <td>{i+1}</td><th scope="row">{row.name}</th><td>{points(row.score)}</td><td>{clock(row.ms)}</td>
        </tr>)}</tbody>
      </table>}
    <button className="lb-back" onClick={onBack}><Icon name="back"/>{run?'Back to results':'Back to menu'}</button>
  </section>
}
