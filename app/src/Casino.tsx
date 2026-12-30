import {Icon} from './Icons'
import {casinoAction,pause,request,useSession} from './game/session'
import {LOSS_SECONDS,PAYOUT,pocketColor,SPIN_TIME} from './game/roulette'
import './Casino.css'

export function Invitation(){
  const touch=useSession(s=>s.touch)
  return <button className="casino-invite" onPointerDown={e=>{if(e.button===0)request('casino')}}
    onClick={e=>{if(e.detail===0)request('casino')}}>
    {!touch&&<kbd>F</kbd>} Knock on Rack 07
  </button>
}

export function Casino(){
  const {shift:s,touch}=useSession()
  const table=s.casino!
  const {bet,pocket}=table
  const result=s.wager
  const line=s.overtime?'You’re billing this as overtime?':s.injuries?'At least the wheel still works.':
    s.rush.ready?'You’re in a rush and you stopped for this?':'Andrew, this is why your ticket’s still open.'
  const house=result==='house',jackpot=result==='jackpot'
  const paidAt=(table.spin??0)-SPIN_TIME
  const cheer=paidAt<1.25?'Hurray!':paidAt<2.2?'Free loot!':'Free loot! Score!'
  const leave=()=>casinoAction('leave')
  return <div role="dialog" aria-label="Warehouse casino" className="hud casino">
    <button className="circle pause" aria-label="Pause" onClick={pause}><Icon name="pause"/></button>
    <header><small>Warehouse casino</small>
      <h2>{result? <><span className={'chip '+pocketColor(pocket)}>{pocket}</span>
        {jackpot?'Jackpot':house?'House wins':'Shortcut won'}</>:bet?'On '+bet:'Bet five seconds?'}</h2>
    </header>
    <footer aria-live="polite">
      {!bet?<><div className="payouts">
          <span>Match <strong>+{PAYOUT.express.toLocaleString()} pts</strong><small>Back door to the printer</small></span>
          <span>Zero <strong>+{PAYOUT.jackpot.toLocaleString()} pts</strong><small>Straight to dispatch</small></span>
        </div>
        <div className="bets">
          <button className="red" onClick={()=>casinoAction('red')}>{!touch&&<kbd>1</kbd>} Red</button>
          <button className="black" onClick={()=>casinoAction('black')}>{!touch&&<kbd>2</kbd>} Black</button>
          <button className="pass" onClick={leave}>Pass {!touch&&<kbd>Space</kbd>}</button>
        </div>
        <small>Clock paused · One spin · Lose and add {LOSS_SECONDS}s</small>
      </>:result?<>{!house&&<strong className="paid">+{s.wagerPoints.toLocaleString()} pts</strong>}
        <p>{s.outcome?'The five-second penalty used up your overtime.':
        house?'Five seconds added. Head out the way you came in.':
        paidAt<3.25?cheer:
        jackpot?'The back door is open. Run straight to dispatch.':
        'Logan opened the back door. Head to the label printer.'}</p>
        <button className="cash" onClick={leave}>
          {s.outcome?'Show results':house?'Back to work':'Sprint out'}
          {!touch&&<kbd>{house?'Space':'W'}</kbd>} <Icon name="arrow"/>
        </button></>:<p className="dealer"><b>Loai</b> “{line}”</p>}
    </footer>
  </div>
}
