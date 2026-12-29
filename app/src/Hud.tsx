import {useEffect, useRef, type PointerEvent} from 'react'
import {Icon} from './Icons'
import {levelOf,timeText,MEMOS,ASSIGNMENTS,COFFEE_SECONDS} from './game/shift'
import {RelayPanel} from './RelayPanel'
import {DECK_BONUS,FADI_CALL,fadiLine,GATES,RETRY_SECONDS} from './content/cytekLayout'
import './Cluster.css'
import {careSeconds,decideCare,speedPenalty,patch,migrationAction,request,pause,useSession,showLift} from './game/session'
import {TRIALS} from './game/lab'
import {SAM_CALL,SAM_LINE} from './game/robotRoute'
import {lift,press,steer} from './game/input'

function Mobile(){
  const knob=useRef<HTMLDivElement>(null)
  // Unmounting captured controls for a phone call can swallow pointer-up.
  useEffect(()=>()=>{steer(0,0);lift('KeyC');lift('Space')},[])
  function move(e:PointerEvent<HTMLDivElement>){
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return
    const r=e.currentTarget.getBoundingClientRect()
    const dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2
    const scale=Math.max(r.width*.37,Math.hypot(dx,dy))
    const x=dx/scale,y=dy/scale
    steer(x,y)
    knob.current!.style.transform='translate('+x*72+'%,'+y*72+'%)'
  }
  return <div className="mobile">
    <div className="stick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e)}} onPointerMove={move}
      onLostPointerCapture={()=>{steer(0,0);if(knob.current)knob.current.style.transform=''}}><div ref={knob}/></div>
    <div className="touch-actions">
      <button aria-label="Recenter" onPointerDown={e=>{if(e.button===0)request('center')}}
        onClick={e=>{if(e.detail===0)request('center')}}><Icon name="reset"/></button>
      <button aria-label="Yell" onClick={()=>request('yell')}><Icon name="sound"/></button>
      {['KeyC','Space'].map((key,i)=><button key={key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);press(key)}}
        onLostPointerCapture={()=>lift(key)}><Icon name={i?'jump':'slide'}/>{i?'Jump':'Slide'}</button>)}
    </div>
  </div>
}
function Lab(){
  const s=useSession()
  return <div className="lab-controls">
    <div className="lab-row"><b>Movement lab</b><span>{s.stats.message}</span></div>
    <select value={TRIALS.findIndex(t=>t.name===s.stats.message)+1} onChange={e=>{request('test',+e.target.value);e.target.blur()}} aria-label="Movement test">
      <option value="0">0 · Free movement</option>
      {TRIALS.map((t,i)=><option value={i+1} key={t.name}>{i+1} · {t.name}</option>)}
    </select>
    <div className="lab-row">
      <button onClick={()=>request('test',TRIALS.findIndex(t=>t.name===s.stats.message)+1)}>Repeat</button>
      <button aria-pressed={s.debug} onClick={()=>patch({debug:!s.debug})}>Rig [B]</button>
      <button aria-pressed={s.slow} onClick={()=>patch({slow:!s.slow})}>¼× [T]</button>
    </div>
    <div className="lab-row">
      <button onClick={()=>patch({frozen:!s.frozen})}>{s.frozen?'Play':'Freeze'} [K]</button>
      <button onClick={()=>request('step')}>Step [.]</button>
      <button onClick={()=>request('cup')}>Cup</button>
    </div>
    <div className="lab-row"><small>Hit</small>
      {['Arm','Leg','Chest'].map((a,i)=><button key={a} onClick={()=>request('hit',[0,2,1][i])}>{a}</button>)}
    </div>
    <small>Drag to orbit · Scroll to zoom · R to reset</small>
  </div>
}
function Inspector(){
  const {stats:h}=useSession()
  return <div className="inspector">
    <strong>{h.action} · {h.speed.toFixed(1)} m/s</strong>
    <div>{h.fps} fps · {Math.round(h.scale*100)}% · {h.calls} draws · {Math.round(h.triangles/1000)}k tris</div>
    <div className="key-colors">{['Bones','Limits','Colliders','IK','Impulse'].map((t,i)=>
      <span key={t} style={{color:['#64ffe9','#ffe270','#70baff','#fb8cf2','#ff8271'][i]}}>● {t}</span>)}</div>
  </div>
}
function Replay(){
  const {stats:h,slow}=useSession()
  const clock=new Date((9*3600+h.elapsed)*1000).toISOString().slice(11,19)
  return <div className="replay">
    <div className="video-header"><b>{h.room}</b><span>{clock}</span></div>
    <div className="replay-controls">
      <b>REPLAY</b><progress max={h.duration||1} value={h.replayTime}/>
      <button onClick={()=>patch({slow:!slow})}>{slow?'½×':'1×'}</button>
      <button aria-label="Replay from start" onClick={()=>request('replay')}><Icon name="reset"/></button>
      <button aria-label="Exit replay" onClick={pause}><Icon name="close"/></button>
    </div>
  </div>
}
function ShiftHUD(){
  const {shift:r,profile,stats:h,touch,area}=useSession()
  const stamps=r.config.route.length
  const mark=r.elapsed-r.lastStamp<1
  const atStart=!r.started
  const urgent=r.robot&&r.stopped
  const gate=r.cytek&&!r.waypoint&&!r.scans[r.stop-1]?GATES[r.stop-1]:undefined
  const now=!!gate&&/^(Hold |C now|Slide now)/.test(h.message)
  const cue=gate&&h.meters<=(r.stop===4?12:18)&&!h.message.startsWith('Release')
  const prompt=touch?'Push the stick to sprint':<><kbd>Shift</kbd> + <kbd>W</kbd> Sprint</>
  const brief=r.overtime?'Overtime · Grab memos for +1s each.':r.cytek?'Vault the counter to take Fadi’s call.':
    r.waterRoute?'Fill the bottle at the cold tap.':r.roam?area===10?'Hold '+(touch?'Slide':'C')+' on landing to roll.':area===5?'Hold '+(touch?'Jump':'Space')+' at the AC unit to climb.':'Find memos across all floors.':r.id===1?'Slide under the standing desk.':
    r.id===2?'Beat the clock. Two laps.':r.wing?'Vault the reception desk.':r.robot?'Check on Sam’s prototype.':
    r.finale?'The building is shaking. Rebalance the clusters.':r.roof?'Vault the picnic tables.':'Run at a desk to vault it.'
  if(r.cutaway>0)return <div className={r.cytek?'cut call':'cut'}>
    <div className="speaker"><b>{r.cytek?'Fadi Basma':'Sam'}</b>{r.cytek&&<small>President · Xceltek</small>}</div>
    <div className="caption">{r.cytek?fadiLine(FADI_CALL-r.cutaway):SAM_LINE}</div>
    {r.cytek&&<button className="high-route" onClick={()=>request('high')}>
      {!touch&&<kbd>H</kbd>} High route <small>Roll off the deck · +{DECK_BONUS} pts</small>
    </button>}
    <button onClick={()=>request('skip')}>{touch?'Skip':'Space · Skip'}</button>
  </div>
  return <>
    {r.roam?<div className="note">
      <div><span>Free roam</span><span>{r.collected.size} / {MEMOS.length}</span></div>
      <strong>{r.waterRoute?['Fill water bottle','Back to the office','Deliver water'][r.water]:r.collected.size===MEMOS.length?'Found them all!':'Find the memos'}</strong>
      <button onClick={showLift}>Change floor <Icon name="arrow"/></button>
    </div>:<div className="note">
      <div><span>{r.waypoint?'High route':r.needsPapers?'Lost memos':r.goal.room}</span><span>{r.stop+1} / {stamps}</span></div>
      <strong>{r.waypoint?['Take the stairs','Grab the memo','Roll on landing'][r.detour]:urgent?'Robot offline':r.needsPapers?'Find lost memos':r.goal.title}</strong>
      <i>{Array.from({length:stamps},(_,i)=><span key={i} className={i<r.stop?'done':i===r.stop?'active':''}/>)}</i>
    </div>}
    <div className="scoreboard">
      <div><span className={r.limit&&r.timer<10?'urgent':''}><Icon name="clock"/>{timeText(r.timer)}</span>
        <span><Icon name="memo"/>{r.collected.size}{r.config.pages>0?'/'+r.config.pages:''}</span></div>
      <div><small>{r.overtime?'Overtime':'Lv. '+levelOf(profile.xp)}</small><b>{r.score.toLocaleString()}</b> pts</div>
      {r.boost>0&&<div className="boost"><span><Icon name="coffee"/> +25%</span>{r.boost.toFixed(1)}s<i style={{transform:'scaleX('+r.boost/COFFEE_SECONDS+')'}}/></div>}
      {!!profile.foot&&!r.treatment&&<div className="limp">Foot · −{speedPenalty(profile.foot)}% speed</div>}
      {r.cytek&&<div className="scans">Gates <span>{GATES.map((_,i)=><b key={i} data-result={r.scans[i]}>{r.scans[i]==='clear'?'✓':r.scans[i]==='alarm'?'×':'○'}</b>)}</span></div>}
      {r.escape&&<div className="lockdown" data-low={r.remaining<3}>Lockdown <span>{r.remaining.toFixed(1)}s</span></div>}
      {!r.stopped&&<button className="perform" onClick={()=>request('perform')} aria-label="Signature yell">
        {!touch&&<kbd>V</kbd>} Signature yell
      </button>}
    </div>
    {(!r.roam||r.waterRoute)&&!urgent&&<div id="pin" data-dir="down"><span>{h.meters} m</span><Icon name="pin"/></div>}
    {cue&&<div className="beam-cue" data-now={now} data-gate={r.stop} style={{color:gate.move==='jump'?'#ffb973':'#86e5ff'}}>
      {!touch&&<kbd>{gate.move==='jump'?'Space':'C'}</kbd>}
      <strong>{gate.move==='jump'?'Jump':'Slide'}{now?' now!':' ahead'}</strong>
    </div>}
    {r.chain>0 && <div className="chain"><strong>×{r.chain}</strong>
      <span>Chain<i style={{transform:'scaleX('+r.chainLife+')'}}/></span></div>}
    {r.elapsed<r.until && <div key={'move-'+r.toastId} className="toast">{r.toast} {r.bonus>0&&<b>+{r.bonus}</b>}</div>}
    {r.robot&&r.stop===1&&r.elapsed-r.lastStamp<SAM_CALL&&profile.reduced?<div className="stamp panic">SAM &nbsp; “{SAM_LINE}”</div>:
      mark&&!cue&&<div className="stamp" key={'stop-'+r.stop}><Icon name="check"/>{r.stop} done
        {r.splitDelta!==undefined&&<span>{r.splitDelta>0?'+':''}{r.splitDelta.toFixed(1)}s vs best</span>}</div>}
    {atStart ? <div className="keys">
      <span>{prompt}</span>
      <span>{brief}</span>
      {!r.roam&&<span className="bonus"><Icon name="star"/> {ASSIGNMENTS[r.id]} · 500 pts</span>}
    </div>:!cue && h.message && <div className="coach" key={h.message}>{h.message}</div>}
  </>
}
function Migration(){
  const {shift:r,touch}=useSession()
  const full=r.batches.length===3
  const help=r.balanced?'All hosts at 62%. Ready for live migration.':
    full?'Uneven load. Undo a batch and try another source.':
    'Choose three VM batches to move to host C. Aim for 62% on every host.'
  return <div className="hud planner">
    <section role="dialog" aria-label="Live migration">
      <header><b>Xceltek &nbsp; / &nbsp; Compute B01</b><span>Clock paused</span></header>
      <h2>Balance the cluster</h2>
      <p aria-live="polite">{help}</p>
      <div className="load-bars">{r.loads.map((load,i)=><div key={i} data-good={load===62} data-hot={load>80}>
        <b>Host {'ABC'[i]}</b><span><i style={{width:load+'%'}}/></span><strong>{load}%</strong>
      </div>)}</div>
      <div className="sources">{[0,1].map(i=><button key={i} disabled={full} onClick={e=>{e.currentTarget.blur();migrationAction(i===0?0:1)}}>
        {!touch&&<kbd>{i+1}</kbd>} {'AB'[i]} → C <small>{i===0?18:14}% load</small>
      </button>)}</div>
      <div className="plan-line">
        <div aria-label="Planned batches">{[0,1,2].map(i=><b key={i}>{i>=r.batches.length?'—':r.batches[i]?'B':'A'}</b>)}</div>
        <button disabled={!r.batches.length} onClick={e=>{e.currentTarget.blur();migrationAction('undo')}}>{!touch&&<kbd>Z</kbd>} Undo</button>
        <button className="execute" disabled={!r.balanced} onClick={()=>migrationAction('apply')}>Migrate {!touch&&<kbd>Enter</kbd>}</button>
      </div>
    </section>
  </div>
}

function Celebration(){
  const reduced=useSession(s=>s.profile.reduced)
  return <div className={'hud celebration'+(reduced?' still':'')}>
    {!reduced&&Array.from({length:88},(_,i)=><i key={i} style={{
      left:(i*43.19%101)+'%',animationDelay:(i*13.13%1.4-.48)+'s',animationDuration:(1.28+i*1.93%1.9)+'s',
      backgroundColor:['#ffd556','#fff4c0','#8dffd0','#f48f5a','#7ee3ff'][i%5]}}/>)}
    <div className="victory">
      <b>✓ &nbsp; All systems online &nbsp; · &nbsp; 62% &nbsp; / &nbsp; 62% &nbsp; / &nbsp; 62%</b>
      <strong>Clusters successfully rebalanced!</strong>
    </div>
  </div>
}

function Injury(){
  const {profile:{foot},touch}=useSession()
  const worse=foot===2
  return <div className="hud injury">
    <section role="dialog" aria-modal="true" aria-labelledby="injury-title">
      <header><span>Incident report · {worse?'02':'01'}</span> Clock paused</header>
      <h2 id="injury-title">{worse?'Now you need surgery.':'You broke your foot!'}</h2>
      <p>{worse?'Turns out “walk it off” was a terrible plan.':'Andrew checks his watch. Still on pace for a personal best.'}</p>
      <button onClick={()=>decideCare(true)}>
        {!touch&&<kbd>1</kbd>}<span>{worse?'Get the surgery':'Seek medical attention'}
          <small>Spend {careSeconds(foot)} seconds recovering. Full speed afterward.</small></span>
      </button>
      <button onClick={()=>decideCare(false)}>
        {!touch&&<kbd>2</kbd>}<span>{worse?'Finish the workout anyway':'Ignore it and hope it goes away on its own'}
          <small>−{speedPenalty(foot)}% speed {worse?'until surgery. Get treated from Pause.':'until you finish a shift. Another bad landing means surgery.'}</small></span>
      </button>
    </section>
  </div>
}
export function HUD(){
  const s=useSession()
  if(s.phase==='running'&&s.shift.hurt)return <Injury/>
  if(s.phase==='running'&&s.shift.treatment)return <div className="hud">
    <div className="treatment" role="status"><b>{s.profile.foot===2?'Out of surgery':'Doctor’s orders'}</b>
      <span>Off your feet · {(s.shift.treatment/60).toFixed(1)}s</span>
      <progress max={careSeconds(s.profile.foot)*60} value={s.shift.treatment}/>
    </div>
    <button className="circle pause" aria-label="Pause" onClick={pause}><Icon name="pause"/></button>
  </div>
  if(s.phase==='running'&&s.shift.relay)return <RelayPanel/>
  if(s.phase==='running'&&s.shift.gateError){
    const r=s.shift,gate=GATES[r.stop-1]
    return <div className="hud"><div className="trip-alert" role="alert"><div>
      <b>{r.gateError==='late'?'Shutter closed':r.gateError==='missed'?'Missed the gate':'Alarm tripped'}</b>
      <span>{r.gateError==='late'?'Sprint for the office!':gate.move==='jump'?'Hold '+(s.touch?'Jump':'Space')+' over orange.':'Press '+(s.touch?'Slide':'C')+' under blue.'} Retrying…</span>
      <i style={{transform:'scaleX('+r.retryDelay/RETRY_SECONDS+')'}}/>
    </div></div></div>
  }
  if(s.phase==='running'&&s.shift.migrating)return <Migration/>
  if(s.phase==='running'&&s.shift.finale&&s.shift.outcome&&s.shift.interaction>0&&s.shift.interaction<=3.5)return <Celebration/>
  if(s.phase==='running'&&s.shift.interaction>0)return <div className="hud"><div className="cut">
    <button onClick={()=>request('skip')}>{s.touch?'Skip':'Space · Skip'}</button>
  </div></div>
  return <div className="hud">
    {s.phase==='replay'?<Replay/>:<>
      {s.lab?<Lab/>:s.stats.performing?null:<ShiftHUD/>}
      {s.debug&&<Inspector/>}
      <button className="circle pause" aria-label="Pause" title="Pause (Esc)" onClick={pause}><Icon name="pause"/></button>
      {s.touch&&!s.shift.cutaway&&<Mobile/>}
    </>}
    {s.stats.caption&&<div className="caption">CYBERSECURITY!</div>}
  </div>
}
