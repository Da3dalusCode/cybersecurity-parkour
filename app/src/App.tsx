import {Component, Suspense, lazy, useState, useEffect, useRef, type ReactNode} from 'react'
import {Icon, type Glyph} from './Icons'
import {SplitReview,Totals,watch} from './Finish'
import {RacePicker} from './RacePicker'
import {Leaderboard} from './Leaderboard'
import {ASSIGNMENTS,SHIFT_ORDER,nextShift,KNITS,CAMPAIGN,OVERTIME,outfitReady,punches} from './game/shift'
import {bindInput} from './game/input'
import {SHIFTS,levelOf, LEVELS, timeText, nextLevel} from './game/shift'
import {AREAS,floorAt} from './content/building'
import {loadScenery,routeScenery} from './content/scenery'
import {DECK_BONUS} from './content/cytekLayout'
import {careSeconds,configure,decideCare,escapeMenu,home,musicEnabled,patch,resume,start,ride,showLift,showRaces,toggleMusic,toggleMute,useSession} from './game/session'
import {release} from './game/mouse'
import './App.css'
import './Finish.css'

const loadGame=()=>import('./Game')
const Game=lazy(loadGame)
// Start the download on play intent, before a shift is chosen. The import
// cache is shared with React.lazy. Don't mount a WebGL context on the menu.
function warmGame(){void loadGame().catch(()=>{})}
class RenderGuard extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error:Error){console.error(error);release();patch({phase:'error'})}
  render(){return this.state.failed?null:this.props.children}
}
export function Circle({label,icon,click}:{label:string;icon:Glyph;click:()=>void}) {
  return <button className="circle" aria-label={label} title={label} onClick={click}><Icon name={icon}/></button>
}
function Level(){
  const p=useSession(s=>s.profile),n=levelOf(p.xp)
  return <div className="level"><div className="stripe"><Icon name="level"/></div>
    <div><strong>Lv. {n} &nbsp; {LEVELS[n-1]}</strong><small>{p.xp.toLocaleString()}{nextLevel(p.xp)?' / '+nextLevel(p.xp).toLocaleString():''} XP</small>
      <progress value={p.xp} max={nextLevel(p.xp)||p.xp}/></div>
  </div>
}
function MusicSwitch(){
  const music=useSession(s=>s.music),enabled=useSession(musicEnabled)
  return <button className="music-switch" aria-pressed={enabled} aria-label="Music" onClick={toggleMusic}
    title={music==='failed'?'Couldn’t load the track. Click to retry.':'Out of Office · ’80s instrumental'}>
    <Icon name="music"/><span aria-live="polite">{music==='failed'?'Retry music':music==='loading'?'Loading…':enabled?'Music on':'Music off'}</span>
  </button>
}
function Title(){
  const s=useSession(),shift=SHIFTS[s.selected]
  const record=s.profile.records[s.selected]
  const audible=s.profile.sound||musicEnabled(s)
  return <div className="title-screen">
    <div className="tools">
      <MusicSwitch/>
      <Circle icon={audible?'sound':'mute'} label={audible?'Mute sound':'Enable sound'} click={toggleMute}/>
      <Circle icon="gear" label="Settings" click={()=>patch({panel:'settings'})}/>
    </div>
    <div className="title-block">
      <div className="wordmark">
        <h1><span>Cybersecurity</span><em>Parkour</em></h1>
        <svg aria-hidden="true" viewBox="0 0 360 25" preserveAspectRatio="none"><path fill="currentColor" d="M2 17Q132 0 352 3L321 6 357 9Q193 10 57 23L91 16 14 22 28 18Z"/></svg>
      </div>
      <div className="menu-gap"/>
      <div className="shift-strip">
        <span>{[1,2,3].map(i=><Icon key={i} name="star" fill={i<=record.stars}/>)}</span>
        {record.time?<span>Best {timeText(record.time,true)}</span>:<span>Par {shift.par}s</span>}
        <button className="race-link" onClick={()=>showRaces()}><Icon name="ghost"/>Race a ghost</button>
        {s.profile.hatTricks.includes(s.selected)&&<span><Icon name="rush" fill/> Hat trick</span>}
      </div>
      <div className="start-row" onPointerEnter={warmGame} onFocus={warmGame}>
        <button className="primary" onClick={()=>start()}><Icon name="play" fill/> Start shift <kbd>Enter</kbd></button>
        <button className="shift-link" onClick={()=>patch({panel:'shifts'})} aria-label="Choose shift"><span>Choose shift</span><strong>{shift.name} <Icon name="arrow"/></strong></button>
      </div>
      <div className="sub-menu">
        <button onClick={showLift}><Icon name="list"/> Explore building</button>
        <button onClick={()=>patch({panel:'scores'})}><Icon name="star"/> High scores</button>
        <button onClick={()=>patch({panel:'guide'})}><Icon name="help"/> How to play</button>
      </div>
    </div>
    <div className="foot"><Level/>{!s.saved&&<small>Saving unavailable in this browser</small>}</div>
  </div>
}
const instructions=[
  ['W A S D','Move','Use the arrows or WASD. Follow the yellow marker to each errand.'],
  ['Shift','Sprint & vault','Sprint and tap Space as the vault bar appears. Hit gold for a faster vault. Missed it? Hold Space against the desk to climb.'],
  ['X','Rush','Link three stunts, including something besides jumping. Press X for three seconds of faster sprinting. A stumble or reset costs your charge.'],
  ['Space','Jump & climb','Hold while moving into a ledge to mantle. Sprint and jump along a wall, then tap again to kick away.'],
  ['R','Forward roll','Roll from a standstill or a walk. Sprint for a longer dive roll. Tap near the end of a vault to roll on touchdown. Z also works.'],
  ['C','Slide & roll','Slide under a standing desk. Jump on the way out for 180 extra points. Hold C on a long drop to roll.'],
  ['Q E','Look around','Move the mouse or turn with Q and E. Scroll to zoom. G faces the next goal. Esc releases the mouse.'],
  ['F','Yell','Andrew shouts during stunts. F works between them, too.'],
  ['V','Signature yell','Andrew faces the camera and raises one finger for an especially enthusiastic shout.'],
]
function Guide() {
  const {touch,phase}=useSession()
  return <>
    <p>Turn where the gold arrow bends. {touch?'Swipe to steer. Tap the turn arrow or Recenter to face the marker once.':'Use the mouse or Q and E to steer. Press G to face the marker once.'}</p>
    <p>Link tricks within 3¼ seconds to charge Rush. Each different trick during Rush adds 0.8 seconds. Do three different tricks in one burst and finish the shift for a <b>hat trick</b>. Try a vault, slide and slide jump.</p>
    <p>Each memo earns 75 points. Brush past a steaming cup for five seconds of extra speed. Tap R to roll or sprint and tap R to dive.</p>
    <details><summary>Warehouse hint</summary>
      <p>After stop 3, follow the papers through the green doorway. Read the note on the first pallet. Step off the right edge beside it and walk up to the numbered shelf. {touch?'Tap Knock':'Press F to knock'}, then walk through.</p>
    </details>
    <p>Every finish records Andrew’s movements. Race your fastest run or pick a ghost from the overall top five. Posting a score includes that recording. Only the highest-scoring recording for each shift and mode is kept on the board.</p>
    <p>Finish any shift to post your score and unlock Overtime on that route. In Overtime, every memo buys one extra second. Collect all eight stamps for a new quarter zip.</p>
    <p>Hold Slide as you land a long drop to roll. Miss the roll and Andrew can break his foot. Get it treated now or limp on and risk surgery. Every new run starts at full speed.</p>
    {touch&&<p>Push the stick to its edge to sprint. Swipe to turn. Tap Jump for each vault. Tap Roll at a sprint to dive and tap Rush when it turns gold.</p>}
    <div className="instructions">{instructions.map(([key,action,explain])=>
      <div key={action}><kbd>{key}</kbd><div><b>{action}</b> {explain}</div></div>)}</div>
    <p className="shortcut">Backspace &nbsp; Reset to last stop &nbsp; · &nbsp; B &nbsp; Skeleton &nbsp; · &nbsp; M &nbsp; Mute all &nbsp; · &nbsp; Esc &nbsp; Pause</p>
    {phase==='home'&&<button className="lift-link" onClick={()=>start(0,true)}><Icon name="lab"/> Movement lab</button>}
    <button className="primary wide" onClick={escapeMenu}>Got it <Icon name="check"/></button>
  </>
}
function Settings(){
  const s=useSession(),p=s.profile
  return <>
    <div className="settings">
      <button role="switch" aria-checked={musicEnabled(s)} onClick={toggleMusic}>
        <span><b>Music</b><small>{s.music==='failed'?'Couldn’t load music. Tap to retry.':s.music==='loading'?'Loading Out of Office…':
          s.phase==='paused'&&musicEnabled(s)?'Out of Office · Plays when you resume':'Out of Office · ’80s rock · Loops during play'}</small></span><i/>
      </button>
      {([['sound','Voices & effects','Calls, yells, footsteps and impacts'],['mouse','Mouse look','Capture the mouse on desktop. Turn off to drag instead.'],['ghost','Race a ghost','Offer opponents on return visits and show your ghost. Solo runs still record.'],['reduced','Reduce motion','Steadier camera and fewer effects']] as const).map(([k,a,b])=>
        <button role="switch" aria-checked={p[k]} key={k} onClick={()=>configure({[k]:!p[k]})}><span><b>{a}</b><small>{b}</small></span><i/></button>)}
    </div>
    <div className="wardrobe"><b>Andrew’s quarter zip</b>
      <select aria-label="Quarter zip color" value={p.knit} onChange={e=>configure({knit:Number(e.target.value)})}>
        {KNITS.map(([name],i)=><option key={name} value={i} disabled={!outfitReady(p,i)}>{name}{!outfitReady(p,i)&&(i<6?' · Level '+(i+1):' · '+['1 stamp','8 stamps','1 hat trick','8 hat tricks'][i-6])}</option>)}
      </select>
    </div>
    <b>Graphics</b>
    <div className="options">{(['auto','low','high'] as const).map(q=>
      <button key={q} aria-pressed={p.quality===q} onClick={()=>configure({quality:q})}>{q==='low'?'Performance':q==='high'?'Quality':'Auto'}</button>)}</div>
    <p>Auto adjusts resolution as you play. Performance lowers resolution and disables real-time shadows.</p>
    <button className="primary wide" onClick={escapeMenu}>Done</button>
  </>
}
function Lift(){
  return <>
    <p>Explore at your own pace. Use the elevators or pause to change floors.</p>
    <div className="routes">{[0,4,1,6,2,11,3,5,7,8,9,10].map(i=><button className="shift-card" key={AREAS[i].name} onClick={()=>ride(i)}>
      <span>0{floorAt(AREAS[i].start[0])}</span><div><b>{AREAS[i].name}</b><small>{AREAS[i].note}</small></div><Icon name="arrow"/>
    </button>)}</div>
  </>
}
function Shifts() {
  const {profile:p,selected}=useSession()
  const stars=p.records.reduce((sum,r)=>sum+r.stars,0)
  return <>
    <div className="route-stats"><span>★ {stars} / {SHIFTS.length*3}</span><span>Overtime · {punches(p)} / {SHIFTS.length}</span><span><Icon name="rush"/> Hat tricks · {p.hatTricks.length} / {SHIFTS.length}</span></div>
    <div className="routes">{SHIFT_ORDER.map((i,order)=>{
      const c=SHIFTS[i],r=p.records[i]
      return <div key={i} className="route">
        <button className={'shift-card '+(selected===i?'selected':'')} onClick={()=>{
          void routeScenery(i).load().catch(()=>{})
          patch({selected:i,panel:null})
        }}>
          <span>0{order+1}</span><div><b>{order>=CAMPAIGN.length?'Bonus · ':''}{c.name}</b>
            <small>{c.brief}</small>
            <small className="challenge">★ {ASSIGNMENTS[i]}</small>
            {p.hatTricks.includes(i)&&<small className="hat-won"><Icon name="rush" fill/> Hat trick</small>}
            {!!r.stars&&<small className="record">{'★'.repeat(r.stars)} · {r.best.toLocaleString()} pts{!!r.time&&' · '+timeText(r.time,true)}</small>}
          </div><Icon name={selected===i?'check':'arrow'}/>
        </button>
        {!!r.stars&&<button className="rush-link" onClick={()=>start(i,false,false,0,true)}>
          <Icon name={r.overtime?'check':'clock'}/>Overtime · {OVERTIME[i]}s <small>+1s per memo</small>
        </button>}
      </div>
    })}</div>
    <p className="shift-tip">Three different tricks in one Rush earn a hat trick when you finish. The first unlocks Ultraviolet. All eight unlock Flame.</p>
  </>
}
function PauseMenu(){
  const {lab,selected,shift,area}=useSession()
  return <>
    <p>{lab?'Try a movement test or explore the office freely.':shift.roam?'Explore freely or choose a floor.':shift.config.brief}</p>
    {!lab&&!shift.roam&&<div className="pause-goals">{shift.stamps.map(g=><span key={g.label}>★ {g.label}</span>)}</div>}
    <button className="primary wide" data-default-action onClick={resume}><Icon name="play" fill/> Resume</button>
    <MusicSwitch/>
    {!!shift.foot&&!lab&&!shift.hurt&&!shift.treatment&&!shift.migrating&&!shift.casino&&!shift.outcome&&
      <button className="lift-link" onClick={()=>decideCare(true)}>{shift.foot===2?'Get surgery':'See a doctor'} · {careSeconds(shift.foot)}s</button>}
    {shift.roam&&!shift.hurt&&!shift.treatment&&<button className="lift-link" onClick={showLift}>Change floor <Icon name="arrow"/></button>}
    <div className="pause-actions">
      <button onClick={()=>patch({panel:'guide'})}><Icon name="help"/>How to play</button>
      <button onClick={()=>patch({panel:'settings'})}><Icon name="gear"/>Settings</button>
      <button onClick={()=>start(selected,lab,shift.roam,area,shift.overtime)}><Icon name="reset"/>Restart</button>
      <button onClick={home}><Icon name="back"/>Main menu</button>
    </div>
  </>
}
function Result(){
  const {shift:r,profile,selected,saved,stats,touch,opponent}=useSession()
  const won=r.outcome==='success'
  const to=nextShift(selected)
  const next=won&&to!==undefined
  const ghost=stats.ghostTime
  const margin=ghost?Math.round((r.elapsed-ghost)*100):0
  const versus=opponent?<bdi>#{opponent.rank} {opponent.name}</bdi>:'your ghost'
  const [review,setReview]=useState(false)
  const retry=()=>start(selected,false,false,0,r.overtime)
  return <div className="result-body"><div>
    <Totals run={r}/>
    {r.splits.some(Boolean)&&<button className="review-toggle" aria-expanded={review} onClick={()=>setReview(!review)}>
      <Icon name={review?'back':'list'}/>{review?'Back to summary':'Review splits'}
      {!review&&r.slowLeg&&<span>+{r.slowLeg.seconds.toFixed(2)}s · {r.goalAt(r.slowLeg.stop).room}</span>}
      {!review&&!r.slowLeg&&<span>{r.splits.filter(Boolean).length} stops</span>}
      {!review&&<Icon name="arrow"/>}
    </button>}
    {review?<SplitReview run={r}/>:<>
    {r.deckRoll&&<div className="deck-win">✓ Library roll +{DECK_BONUS} pts</div>}
    {won&&<div className="recap">
      {r.wager&&<b>{r.wager==='house'?'Roulette · +5s':
        <>{r.wager==='jackpot'?'Jackpot':'Roulette'} +{r.wagerPoints.toLocaleString()} pts</>}</b>}
      {!!ghost&&<b><Icon name="ghost"/> {margin===0?'Tied with ':margin<0?'Beat ':'Behind '}{versus}{margin!==0&&' by '+(Math.abs(margin)/100).toFixed(2)+'s'}</b>}
      {!!r.perfectVaults&&<span>{r.perfectVaults} perfect vault{r.perfectVaults===1?'':'s'}</span>}
      <span><Icon name="rush"/> {r.rush.best>=3?'Hat trick!':r.rush.uses?r.rush.best+' / 3 different tricks in one Rush':r.rush.ready?'Rush left unused':'Link 3 tricks to charge Rush'}</span>
    </div>}
    <div className="stamps">{r.stamps.map(m=><div key={m.label} className={m.ok?'earned':''}><Icon name="star" fill={m.ok}/>{m.label}</div>)}</div>
    <p className="summary">{won? <>{r.finale&&<>All systems online · All three hosts at 62%<br/></>}{r.cytek&&<>Fadi says {r.tableSlide?'“Why is there a footprint on page two?”':r.deckRoll?'“Was that you coming out of the library?”':r.moves?'“I’m pretty sure I said walk.”':'“Thank you, Andrew.”'}<br/></>}{r.robot&&<>The robot stopped. Andrew’s still yelling.<br/></>}{r.slideJumps>0&&<>Slide jump ×{r.slideJumps} · +{r.slideJumps*180} pts<br/></>}<b>+{r.gained} XP</b> · {r.timeBonus.toLocaleString()} time bonus<br/>
      {levelOf(profile.xp)>r.previousLevel && (KNITS[levelOf(profile.xp)-1][0]+' quarter zip unlocked! ')}{LEVELS[levelOf(profile.xp)-1]} · Lv. {levelOf(profile.xp)}
      {r.firstPunch&&<><br/>Overtime stamp {punches(profile)} / {SHIFTS.length}{punches(profile)===1?' · Cytek teal unlocked!':punches(profile)===SHIFTS.length?' · Champagne unlocked!':''}</>}
      {r.firstHatTrick&&<><br/>Hat trick {profile.hatTricks.length} / {SHIFTS.length} · Includes 250 bonus XP{profile.hatTricks.length===1?' · Ultraviolet unlocked!':profile.hatTricks.length===SHIFTS.length?' · Flame unlocked!':''}</>}
      {!saved&&' · Progress only saved for this session'}</>:r.stop+' of '+r.config.route.length+' stops. '+(r.overtime?'Each memo adds one second.':'Try the desks to cut your time.')}</p>
    </>}
    </div><div>
    <button className="primary wide" data-default-action onClick={()=>next?start(to):retry()}>
      {next?(to===1||to===2?'Bonus · ':'Next shift · ')+SHIFTS[to].name:<>Try again {!touch&&<kbd>T</kbd>}</>} <Icon name="arrow"/>
    </button>
    <div className="pause-actions">
      <button onClick={()=>showRaces(selected,r.overtime)}><Icon name="ghost"/>Race a ghost</button>
      {won&&<button className="post-score" onClick={()=>patch({panel:'scores'})}><Icon name="star"/> Post score</button>}
      <button onClick={()=>watch()} disabled={stats.duration===0}><Icon name="replay"/>Watch replay</button>
      {next&&<button className="retry" onClick={retry}><Icon name="reset"/>Retry {!touch&&<kbd>T</kbd>}</button>}
      {won&&!r.overtime&&<button onClick={()=>start(selected,false,false,0,true)} title="Every memo adds one second"><Icon name="clock"/> Overtime · {OVERTIME[selected]}s</button>}
      {r.overtime&&<button onClick={()=>start(selected)}><Icon name="play"/>Regular shift</button>}
      <button onClick={home}><Icon name="back"/>Menu</button>
    </div>
    </div></div>
}
function Paper(){
  const {panel,phase,shift,lab,selected,profile}=useSession()
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    // Returning from a subpanel remounts the dialog. Enter should continue
    // the shift or resume play, even if the phase itself did not change.
    // Space is still a jump or a vault at the finish. Don't give a late
    // press to the default button. Enter still continues via bindInput.
    if(phase==='result'&&!panel)el.querySelector('h2')?.focus({preventScroll:true})
    else el.querySelector<HTMLButtonElement>('[data-default-action]')?.focus({preventScroll:true})
    return ()=>el.close()
  },[])
  const title=panel==='ghosts'?'Race a ghost':panel==='scores'?'High scores':panel==='guide'?'How to play':panel==='settings'?'Settings':panel==='lift'?'Explore building':panel==='shifts'?'Choose shift':
    phase==='paused'?'On break':shift.outcome==='success'?shift.finale?'Clusters rebalanced':shift.cytek?'Report delivered':shift.robot?'Robot offline':'Shift complete':'Time’s up'
  return <dialog ref={ref} id="paper" className={panel==='shifts'||panel==='lift'?'picker':phase==='result'&&!panel?profile.reduced?'result still':'result':''} onCancel={e=>e.preventDefault()} aria-label={title}>
    <div className="paper-top"><small>{panel?'Xceltek  /  Staff handbook':lab?'Movement lab':shift.roam?'Free roam':shift.config.name}</small>
      <Circle icon="close" label="Close" click={escapeMenu}/></div>
    <h2 tabIndex={-1}>{title}</h2>
    {panel==='ghosts'?<RacePicker/>:panel==='scores'?<Leaderboard shift={phase==='result'?shift:selected} onBack={escapeMenu}/>:panel==='guide'?<Guide/>:panel==='settings'?<Settings/>:panel==='lift'?<Lift/>:panel==='shifts'?<Shifts/>:phase==='paused'?<PauseMenu/>:<Result/>}
  </dialog>
}
export default function App(){
  const phase=useSession(s=>s.phase),panel=useSession(s=>s.panel)
  useEffect(bindInput,[])
  const shift=useSession(s=>s.shift)
  useEffect(()=>{
    if(phase==='home'&&(panel==='shifts'||panel==='ghosts'||panel==='lift'))warmGame()
    if(phase==='loading'){
      let active=true
      void loadScenery(shift).catch(error=>{
        if(!active)return
        console.error(error);release();patch({phase:'error'})
      })
      return ()=>{active=false}
    }
  },[phase,panel,shift])
  useEffect(()=>{
    if((phase==='running'||phase==='loading'||phase==='replay')&&document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
  },[phase])
  return <main className="app">
    {phase==='home'||phase==='loading'?<div className="art"/>:null}
    {phase==='home'?<Title/>:phase==='error'?<div className="failure"><h2>The graphics session stopped</h2>
      <p>Check that WebGL 2 and hardware acceleration are available.</p><button className="primary" onClick={()=>location.reload()}>Reload</button></div>:
      <RenderGuard><Suspense fallback={null}><Game/></Suspense></RenderGuard>}
    {phase==='loading'&&<div className="loading"><Icon name="memo"/> Clocking in…</div>}
    {(panel||phase==='paused'||phase==='result')&&<Paper key={panel??phase}/>}
  </main>
}
