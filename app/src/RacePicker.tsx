import {useEffect,useMemo,useState} from 'react'
import {Icon} from './Icons'
import {personalGhostTime} from './game/personalGhost'
import {challengers,downloadGhost,type Challenger,type Rival} from './game/ranked'
import {patch,start,useSession} from './game/session'
import {SHIFTS,timeText} from './game/shift'
import './RacePicker.css'

export function RacePicker(){
  const {selected:id,raceMode:ot,profile}=useSession()
  return <>
    <div className="race-course"><b>{SHIFTS[id].name}</b>
      {profile.records[id].stars>0?<div className="options">
        <button aria-pressed={!ot} onClick={()=>patch({raceMode:false})}>Regular</button>
        <button aria-pressed={ot} onClick={()=>patch({raceMode:true})}>Overtime</button>
      </div>:<small>Regular</small>}
    </div>
    <Lineup key={id+'-'+ot} id={id} ot={ot}/>
  </>
}

function Lineup({id,ot}:{id:number;ot:boolean}){
  const best=useMemo(()=>personalGhostTime(id,ot),[id,ot])
  const [rows,setRows]=useState<Challenger[]>()
  const [selected,select]=useState<Challenger>()
  const [ghost,setGhost]=useState<Rival>()
  const [error,fail]=useState('')
  const [retry,refresh]=useState(0)
  const race=(choice:'personal'|'solo'|Rival)=>start(id,false,false,0,ot,choice)
  useEffect(()=>{
    const c=new AbortController()
    const timer=setTimeout(()=>c.abort('timeout'),9000)
    const load=async()=>{
      if(selected){
        const g=await downloadGhost(id,ot,selected,c.signal)
        if(!c.signal.aborted)setGhost(g)
      }else{
        const list=await challengers(id,ot,c.signal)
        if(!c.signal.aborted)setRows(list)
      }
    }
    load().catch(()=>{
      if(!c.signal.aborted||c.signal.reason==='timeout')
        fail(selected?'Run unavailable. The standings may have changed.':'Couldn’t load the top five.')
    }).finally(()=>clearTimeout(timer))
    return ()=>{clearTimeout(timer);c.abort()}
  },[selected,id,ot,retry])
  return <div className="race-picker">
    <div className="race-personal">
      <button data-default-action={!best||undefined} onClick={()=>race('solo')}><Icon name="play"/>Run solo</button>
      <button disabled={!best} data-default-action={!!best||undefined} onClick={()=>race('personal')}>
        <Icon name="ghost"/><span>My best<small>{best?timeText(best,true):'Finish once to unlock'}</small></span>
      </button>
    </div>
    <h3>Overall top 5 <small>Runs on this shift</small></h3>
    <div className="lineup">
      {rows?.map(row=><button key={row.rank} disabled={!row.token} aria-pressed={selected===row}
        onClick={()=>{if(row!==selected){setGhost(undefined);select(row);fail('')}}}>
        <b>#{row.rank}</b><bdi>{row.name}</bdi>
        {row.token?<><small>{row.score!.toLocaleString()} pts</small><strong>{timeText(row.ms!/1000,true)}</strong>
          <Icon name={selected===row?'check':'ghost'}/></>:<small>No recording yet</small>}
      </button>)}
    </div>
    <div aria-live="polite">
      {error?<p>{error} <button className="race-refresh" onClick={()=>{
        fail('');select(undefined);setGhost(undefined);setRows(undefined);refresh(retry+1)
      }}>Refresh</button></p>:!rows?<p>Checking the leaderboard…</p>:selected?
      <button className="primary wide" disabled={!ghost} onClick={()=>ghost&&race(ghost)}>
        <Icon name="play" fill/>{ghost?'Race #'+ghost.rank:'Loading run…'}
      </button>:<p>{rows.some(r=>r.token)?'Pick a runner to race their highest-scoring recording.':
        'No one in the top five has posted a recording for this shift yet. Finish a run and post your score to add yours.'}</p>}
    </div>
  </div>
}
