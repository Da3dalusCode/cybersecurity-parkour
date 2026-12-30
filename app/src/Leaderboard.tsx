import {useEffect, useState, type FormEvent} from 'react'
import {Icon} from './Icons'
import {lastName, loadScores, nameLimit, playerName, ScoreError, scoresUrl, sendScore, type Entry, type Receipt} from './game/ranked'
import type {Shift} from './game/shift'
import './Leaderboard.css'

const submissions=new WeakMap<Shift,Promise<Receipt>>()
const points=(value:number)=>value.toLocaleString('en-US')

export function Leaderboard({shift,onBack}:{shift:Shift|number;onBack:()=>void}){
  const run=typeof shift!=='number'&&shift.outcome==='success'&&!shift.roam?shift:null
  const [rows,setRows]=useState<Entry[]|null>(null)
  const [error,setError]=useState(false)
  const [version,setVersion]=useState(0)
  const [name,setName]=useState(lastName)
  const [pending,setPending]=useState(()=>run?submissions.get(run):undefined)
  const [receipt,setReceipt]=useState<Receipt>()
  const [failure,setFailure]=useState('')
  const normalized=playerName(name)

  useEffect(()=>{
    setRows(null)
    setError(false)
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),8000)
    let current=true
    loadScores(controller.signal)
      .then(entries=>{if(current)setRows(entries)})
      .catch(()=>{if(current)setError(true)})
      .finally(()=>clearTimeout(timer))
    return ()=>{current=false;clearTimeout(timer);controller.abort()}
  },[version])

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
    if(!run||submissions.has(run)||!normalized)return
    setFailure('')
    const submission=sendScore(run,normalized)
    submissions.set(run,submission)
    setPending(submission)
  }

  return <section className="leaderboard" aria-label="Overall rankings">
    <p className="lb-summary">Your best posted score from each shift counts toward your total.{!scoresUrl&&' Scores stay on this device.'}</p>
    {run&&<div className="lb-run">
      <div><strong>{run.config.name}</strong><span>{points(run.score)} pts</span></div>
      {receipt?<div role="status" className="lb-receipt">
        <Icon name="check"/>#{receipt.rank} overall · {points(receipt.score)} pts{!receipt.improved&&' · Best kept'}
      </div>:<form onSubmit={submit}>
        <label htmlFor="lb-name">{scoresUrl?'Display name (public)':'Display name'}</label>
        <input id="lb-name" autoCapitalize="words" autoComplete="off" spellCheck={false} dir="auto"
          maxLength={nameLimit} required placeholder="Name or alias" value={name} disabled={!!pending}
          aria-invalid={!!name.trim()&&!normalized} onChange={e=>setName(e.target.value)}/>
        <button className="primary" disabled={!!pending||!normalized}>
          {pending?'Sending…':failure?'Try again':'Submit score'}
        </button>
        <small className="sharing">{scoresUrl?'Posting includes your movement recording. Anyone can race your best posted ghost while you’re in the overall top five.':'The score and ghost stay on this device.'}</small>
      </form>}
      {!!name.trim()&&!normalized&&<div className="lb-error" role="alert">Use letters, numbers, spaces and name punctuation.</div>}
      {failure&&<div className="lb-error" role="alert">{failure}</div>}
      {receipt?.shared&&<div className="lb-ghost">{receipt.shared==='saved'?'Ghost saved for this shift.':receipt.shared==='kept'?'Your stronger ghost stays in the race.':'Score saved. Ghost storage unavailable.'}</div>}
    </div>}
    {error?<div className="lb-notice" role="status">Rankings unavailable.
        <button onClick={()=>setVersion(v=>v+1)}><Icon name="reset"/>Retry</button></div>:
      rows===null?<div className="lb-notice" role="status">Loading scores…</div>:
      !rows.length?<div className="lb-notice" role="status">{run?'Be the first to post a score.':'Finish any shift to post the first score.'}</div>:
      <table aria-label="Top 10 players">
        <thead><tr><th scope="col">Rank</th><th scope="col">Player</th>
          <th scope="col">Shifts</th><th scope="col" aria-sort="descending">Points</th></tr></thead>
        <tbody>{rows.map((row,i)=><tr key={i}>
          <td>{i+1}</td><th scope="row"><bdi>{row.name}</bdi></th><td>{row.shifts}</td><td>{points(row.score)}</td>
        </tr>)}</tbody>
      </table>}
    <button className="lb-back" onClick={onBack}><Icon name="back"/>{run?'Back to results':'Back to menu'}</button>
  </section>
}
