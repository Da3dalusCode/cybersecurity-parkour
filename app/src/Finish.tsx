import {Icon} from './Icons'
import {patch,request} from './game/session'
import {legTimes,timeText,type Shift} from './game/shift'

export function watch(at=0){
  request('replay',at)
  patch({phase:'replay',slow:false})
}

const signed=(v:number)=>(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(2)+'s'
export function Totals({run:r}:{run:Shift}){
  const previous=r.previousRecord
  const won=r.outcome==='success'
  const best=previous?.time
  const pace=won?Math.round((r.elapsed-(best||r.config.par))*100)/100:0
  const roll=r.finishAction==='roll',slide=r.finishAction==='slide'
  const moment=roll?r.id===0?'Rolled into the CTO’s office':'Rolling finish':slide?'Slid across the finish':null
  const tag=won&&(r.newBest?'High score':best&&pace<0?'Fastest run':r.stamps.every(m=>m.ok)?'All stars':null)
  return <>
    {tag&&<div className="record-seal"><Icon name="star" fill/>{tag}</div>}
    <div className="totals">
      <span><small>Score</small><b>{r.score.toLocaleString()}</b>
        <em>{previous?.best&&won?(r.score>previous.best?'+':'')+(r.score-previous.best).toLocaleString()+' vs best':'points'}</em></span>
      <span><small>Time</small><b>{timeText(r.elapsed,true)}</b>
        <em className={pace<0?'ahead':''}>{won?signed(pace)+(best?' vs best':' vs par'):'elapsed'}</em></span>
      <span><small>Best chain</small><b>×{r.longest}</b>
        <em className="chain-steps">{Array.from({length:8},(_,i)=><i key={i} className={i<r.longest?'lit':''}/>)}</em></span>
    </div>
    {moment&&<button className="finish-move" onClick={()=>watch(Math.max(0,r.elapsed-5))}>
      <Icon name={roll?'roll':'slide'}/>{moment}<Icon name="replay"/>
    </button>}
  </>
}

export function SplitReview({run:r}:{run:Shift}){
  const legs=legTimes(r.splits,r.previousRecord?.splits)
  return <div className="split-review">
    <div className="split-head"><b>Watch each leg</b><span>Time</span><span>vs best</span></div>
    <div className="split-list">
      {legs.map(({stop:i,start,end,seconds,delta})=>{
        // Only the last 180 s of a long shift are retained.
        const clipped=end<r.replayStart
        return <button key={i} disabled={clipped} title={clipped?'Outside the replay window':'Watch the approach to '+r.goalAt(i).room}
          className={r.slowLeg?.stop===i?'lost':''} onClick={()=>watch(start)}>
          <strong><i>{i+1}</i>{r.goalAt(i).room}</strong>
          <span>{seconds.toFixed(2)}s</span>
          <b className={delta===undefined?'':delta<0?'saved':delta>0?'behind':''}>{delta===undefined?'—':signed(delta)}</b>
          <Icon name={clipped?'lock':'play'}/>
        </button>
      })}
    </div>
    {r.wagerPoints>0&&<small>Stops skipped through the shortcut are omitted.</small>}
  </div>
}
