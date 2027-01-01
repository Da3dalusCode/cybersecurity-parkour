import {useEffect, useRef, type MouseEvent, type PointerEvent} from 'react'
import {Icon} from './Icons'
import {TurnSign} from './TurnSign'
import {Casino,Invitation} from './Casino'
import {EXTRA_SECONDS,PERFECT_NEAR,PERFECT_FAR,VAULT_RANGE} from './game/rush'
import {levelOf,timeText,MEMOS,ASSIGNMENTS,COFFEE_SECONDS} from './game/shift'
import {FADI_CALL,fadiLine} from './content/fadiCall'
import {DECK_BONUS} from './content/cytekLayout'
import './Cluster.css'
import {careSeconds,decideCare,speedPenalty,patch,migrationAction,request,pause,useSession,showLift} from './game/session'
import {TRIALS} from './game/lab'
import {SAM_CALL,SAM_LINE} from './game/robotRoute'
import {lift,press,steer} from './game/input'

// A second finger gets pointer events but may never get a click while the
// first holds the stick. Keep normal click semantics for solo taps, mouse
// and keyboard, and ignore a follow-up click from a handled touch.
const handledTouches=new WeakSet<HTMLButtonElement>()
function hudAction(run:(button:HTMLButtonElement)=>void){
  return {
    onPointerDown(e:PointerEvent<HTMLButtonElement>){
      const button=e.currentTarget
      handledTouches.delete(button)
      if(button.disabled||e.pointerType!=='touch'||e.isPrimary||e.button!==0)return
      handledTouches.add(button)
      run(button)
    },
    onClick(e:MouseEvent<HTMLButtonElement>){
      if(handledTouches.delete(e.currentTarget)&&e.detail!==0)return
      run(e.currentTarget)
    }
  }
}

function Mobile(){
  const knob=useRef<HTMLDivElement>(null)
  // Unmounting captured controls for a phone call can swallow pointer-up.
  useEffect(()=>()=>{steer(0,0);lift('KeyC');lift('KeyR');lift('Space')},[])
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
      <button aria-label="Yell" {...hudAction(()=>request('yell'))}><Icon name="sound"/></button>
      <button className="roll-btn" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);press('KeyR')}}
        onLostPointerCapture={()=>lift('KeyR')}><Icon name="roll"/>Roll</button>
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
      <b>REPLAY</b>
      <input type="range" aria-label="Replay position" min={0} max={h.duration||1} step="any"
        value={Math.min(h.duration,h.replayTime)} onChange={e=>request('seek',e.currentTarget.valueAsNumber)}/>
      <button onClick={()=>patch({slow:!slow})}>{slow?'½×':'1×'}</button>
      <button aria-label="Replay from start" onClick={()=>request('replay')}><Icon name="reset"/></button>
      <button aria-label="Exit replay" onClick={pause}><Icon name="close"/></button>
    </div>
  </div>
}
function RushMeter(){
  const {shift:s,touch}=useSession()
  const r=s.rush, seconds=r.remaining(s.elapsed)
  const charge=r.charge(s.elapsed)
  const extended=seconds>0&&s.elapsed-r.extendedAt<.85
  const hint=seconds>0?r.styles.size>=3?'Hat trick!':r.styles.size+' / 3 styles'
    :r.ready?'Sprint +30%':charge&&r.needsVariation?'Vary tricks':'Link 3 tricks'
  return <button className={'rush-meter'+(seconds?' active':r.ready?' ready':'')} disabled={!r.ready}
    aria-label="Activate Rush" {...hudAction(button=>{button.blur();request('rush')})}>
    <Icon name="rush" fill/>
    <span><b>Rush</b><small>{hint}</small>
      <i>{[1,2,3].map(i=><u key={i} className={i<=(seconds?r.styles.size:charge)?'lit':''}/>)}</i>
    </span>
    {seconds>0?<strong>{seconds.toFixed(1)}s</strong>:r.ready?<kbd>{touch?'Tap':'X'}</kbd>:null}
    {extended&&<em key={r.styles.size}>+{EXTRA_SECONDS}s</em>}
  </button>
}

function ShiftHUD(){
  const {shift:r,profile,stats:h,touch,area,opponent}=useSession()
  const stamps=r.config.route.length
  const mark=r.elapsed-r.lastStamp<1&&!!r.splits[r.stop-1]
  const atStart=!r.started
  const trick=r.chain>0&&r.elapsed-r.lastTrick<1.25
  const urgent=r.robot&&r.stopped
  const prompt=touch?'Push the stick to sprint':<><kbd>Shift</kbd> + <kbd>W</kbd> Sprint</>
  const brief=r.overtime?'Overtime · Grab memos for +1s each.':r.cytek?'Take Fadi’s call at reception.':
    r.waterRoute?'Fill the bottle at the cold tap.':r.roam?area===10?'Hold '+(touch?'Slide':'C')+' on landing to roll.':area===5?'Hold '+(touch?'Jump':'Space')+' at the AC unit to climb.':'Find memos across all floors.':r.id===1?'Slide under the standing desk.':
    r.id===2?'Beat the clock. Two laps.':r.wing?'Vault the dispatch counter.':r.robot?'Meet Sam in the commons.':
    r.finale?'Rebalance the clusters.':r.roof?'Vault the picnic tables.':'Tap '+(touch?'Jump':'Space')+' at each desk. Aim for gold.'
  if(r.cutaway>0)return <div className={r.cytek?'cut call':'cut'}>
    <div className="speaker"><b>{r.cytek?'Fadi Basma':'Sam'}</b><small>{r.cytek?'President · Xceltek':'CEO'}</small></div>
    <div className="caption">{r.cytek?fadiLine(FADI_CALL-r.cutaway):SAM_LINE}</div>
    {r.cytek&&<button className="high-route" onClick={()=>request('high')}>
      {!touch&&<kbd>H</kbd>} Library route <small>Roll on landing · +{DECK_BONUS} pts</small>
    </button>}
    <button onClick={()=>request('skip')}>{touch?'Skip':'Space · Skip'}</button>
  </div>
  return <>
    {r.roam?<div className="note">
      <div><span>Free roam</span><span>{r.collected.size} / {MEMOS.length}</span></div>
      <strong>{r.waterRoute?['Fill water bottle','Back to the office','Deliver water'][r.water]:r.collected.size===MEMOS.length?'Found them all!':'Find the memos'}</strong>
      <button {...hudAction(showLift)}>Change floor <Icon name="arrow"/></button>
    </div>:<div className="note">
      <div><span>{r.visiting?'Stock room':r.waypoint?'Library route':r.needsPapers?'Lost memos':r.goal.room}</span><span>{r.stop+1} / {stamps}</span></div>
      <strong>{r.visiting?'Walk inside':r.waypoint?['Take the stairs','Grab the memo','Roll on landing'][r.detour]:urgent?'Robot offline':r.needsPapers?'Find lost memos':r.goal.title}</strong>
      <i>{Array.from({length:stamps},(_,i)=><span key={i} className={i<r.stop?r.splits[i]?'done':'skipped':i===r.stop?'active':''}/>)}</i>
    </div>}
    <div className="scoreboard">
      <div><span className={r.limit&&r.timer<10?'urgent':''}><Icon name="clock"/>{timeText(r.limit?Math.ceil(r.timer*10-1e-7)/10:r.timer)}</span>
        <span><Icon name="memo"/>{r.collected.size}{r.config.pages>0?'/'+r.config.pages:''}</span></div>
      <div><small>{r.overtime?'Overtime':'Lv. '+levelOf(profile.xp)}</small><b>{r.score.toLocaleString()}</b> pts</div>
      {!!h.ghostTime&&<div className="ghost-time"><span><Icon name="ghost"/> {opponent?<bdi>#{opponent.rank} {opponent.name}</bdi>:'My best'}</span>{timeText(h.ghostTime)}</div>}
      {r.boost>0&&<div className="boost"><span><Icon name="coffee"/> +25%</span>{r.boost.toFixed(1)}s<i style={{transform:'scaleX('+r.boost/COFFEE_SECONDS+')'}}/></div>}
      {!!r.foot&&!r.treatment&&<div className="limp">Foot · −{speedPenalty(r.foot)}% speed</div>}
      {!r.stopped&&<button className="perform" {...hudAction(()=>request('perform'))} aria-label="Signature yell">
        {!touch&&<kbd>V</kbd>} Signature yell
      </button>}
    </div>
    {opponent&&<bdi id="rival-tag" hidden>#{opponent.rank} {opponent.name}</bdi>}
    {(!r.roam||r.waterRoute)&&!urgent&&<div id="pin" data-dir="down" data-control={touch?'Tap':'G'}>
      <TurnSign/><span>{h.meters} m</span><Icon name="pin"/>
      {touch&&<button aria-label="Face goal" {...hudAction(()=>request('center'))}/>}
    </div>}
    {r.chain>0 && <div className="chain"><strong key={r.moves}>×{r.chain}</strong>
      <span>{trick?r.lastStunt:'Chain'}{trick&&<b> +{r.stuntPoints}</b>}<i style={{transform:'scaleX('+r.chainLife+')'}}/></span></div>}
    {h.casinoOffer&&!r.wager&&!r.declined?<Invitation/>:
      r.elapsed<r.until && r.toast!==r.lastStunt && <div key={'move-'+r.toastId} className="toast">{r.toast} {r.bonus>0&&<b>+{r.bonus.toLocaleString()}</b>}</div>}
    {!atStart&&!urgent&&<RushMeter/>}
    <div id="vault-cue" hidden>
      <strong>{touch?'Tap Jump':<><kbd>Space</kbd> Vault</>}</strong>
      <i><b style={{left:(1-PERFECT_FAR/VAULT_RANGE)*100+'%',width:(PERFECT_FAR-PERFECT_NEAR)/VAULT_RANGE*100+'%'}}/></i>
    </div>
    {r.robot&&r.stop===1&&r.elapsed-r.lastStamp<SAM_CALL&&profile.reduced?<div className="stamp panic">SAM &nbsp; “{SAM_LINE}”</div>:
      mark&&<div className="stamp" key={'stop-'+r.stop}><Icon name="check"/>Stop {r.stop} complete
        {r.splitDelta!==undefined&&<span>{r.splitDelta>0?'+':''}{r.splitDelta.toFixed(1)}s vs best</span>}</div>}
    {atStart ? <div className="keys">
      <span>{prompt}</span>
      <span>{brief}</span>
      <span className="aim">{touch?'Swipe to turn':<>{profile.mouse?'Mouse':'Drag'} to turn <kbd>G</kbd> Face goal</>}</span>
      {!touch&&<span className="roll-tip"><kbd>R</kbd> Roll</span>}
      {!r.roam&&<span className="bonus"><Icon name="star"/> {ASSIGNMENTS[r.id]} · 500 pts</span>}
    </div>:!h.casinoOffer&&h.message && <div className="coach" key={h.message}>{h.message}</div>}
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
  const {shift:{foot},touch}=useSession()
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
          <small>−{speedPenalty(foot)}% speed for this run or until treated. {worse?'Get surgery from Pause.':'Another bad landing means surgery.'}</small></span>
      </button>
    </section>
  </div>
}
export function HUD(){
  const s=useSession()
  if(s.phase==='running'&&s.shift.casino)return <Casino/>
  if(s.phase==='running'&&s.shift.hurt)return <Injury/>
  if(s.phase==='running'&&s.shift.treatment)return <div className="hud">
    <div className={'treatment'+(s.shift.foot===2?' surgery':'')} role="status">
      <b>{s.shift.foot!==2?'Doctor’s orders':s.profile.reduced?'Surgery':s.shift.treatment>345?'Medics on the way':
        s.shift.treatment>100?'Wrapping the foot':'Cleared for takeoff'}</b>
      <span>Off your feet · {(s.shift.treatment/60).toFixed(1)}s</span>
      <progress max={careSeconds(s.shift.foot)*60} value={s.shift.treatment}/>
    </div>
    <button className="circle pause" aria-label="Pause" {...hudAction(pause)}><Icon name="pause"/></button>
  </div>
  if(s.phase==='running'&&s.shift.migrating)return <Migration/>
  if(s.phase==='running'&&s.shift.finale&&s.shift.outcome&&s.shift.interaction>0&&s.shift.interaction<=3.5)return <Celebration/>
  if(s.phase==='running'&&s.shift.interaction>0)return <div className="hud"><div className="cut">
    {s.stats.pickupTurn&&<button className="exit-turn" data-turn={s.stats.pickupTurn} onClick={()=>request('center')}>
      <TurnSign/>{!s.touch&&<kbd>G</kbd>} Turn {s.stats.pickupTurn}
    </button>}
    <button onClick={()=>request('skip')}>{s.touch?'Skip':'Space · Skip'}</button>
  </div></div>
  return <div className={'hud'+(s.profile.reduced?' still':'')}>
    {s.phase==='replay'?<Replay/>:<>
      {s.lab?<Lab/>:s.stats.performing?null:<ShiftHUD/>}
      {s.debug&&<Inspector/>}
      <button className="circle pause" aria-label="Pause" title="Pause (Esc)" {...hudAction(pause)}><Icon name="pause"/></button>
      {s.touch&&!s.shift.cutaway&&<Mobile/>}
    </>}
    {s.stats.remark&&!s.shift.cutaway&&<aside className="remark" key={s.stats.remark.at} aria-live="polite">
      <small>{s.stats.remark.speaker}</small>{s.stats.remark.line}
    </aside>}
    {s.stats.caption&&<div className="caption">CYBERSECURITY!</div>}
  </div>
}
