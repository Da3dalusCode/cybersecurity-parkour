import {EXIT_SECONDS} from './content/cytekLayout'
import {relayAction,useSession,pause} from './game/session'
import {Icon} from './Icons'
import './Relay.css'

// Match the elbows to the wiring. The lit trace is continuous from the
// source to the first open switch, even when the layout is mirrored.
export function RelayPanel(){
  const {shift,touch,profile}=useSession()
  const panel=shift.relay!
  const active=panel.connected,ok=active===4
  const a=panel.mirror?230:50,b=280-a
  const positions=[[116,140],[300,a],[300,b],[484,140]]
  const traces=['M43 140 H116',`M116 140 V${a} H300`,`M300 ${a} V${b}`,`M300 ${b} H484 V140`,'M484 140 H557']
  return <div className="hud relay-panel" data-ok={ok} data-static={profile.reduced}>
    <section role="dialog" aria-modal="true" aria-labelledby="relay-heading">
      <header><b>Cytek &nbsp; / &nbsp; Control deck</b><span><Icon name="clock"/>Clock paused</span></header>
      <h2 id="relay-heading">{ok?'Ready to isolate':'Contain the breach'}</h2>
      <p aria-live="polite">{ok?'Start the sprint. Jump the laser and slide into Fadi’s office.':
        (touch?'Tap the switches':'Press 1–4 or click a switch')+' to turn the wires. Route the signal to the shield.'}</p>
      <div className="wiring">
        <svg viewBox="0 0 600 280" aria-hidden="true" fill="none" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round">
          {traces.map((d,i)=><g key={i}>
            <path d={d} stroke="#40556a"/>
            {i<=active&&<><path d={d} stroke="currentColor"/><path d={d} stroke="#fffadd" strokeDasharray="2 23" strokeWidth="4" className="flow"/></>}
          </g>)}
          <g stroke="currentColor" strokeWidth="4">
            <circle cx="40" cy="140" r="24" fill="#14283b"/>
            <path d="M44 124 L28 144 H40 L36 156 L52 136 H40 Z" fill="currentColor" strokeWidth="2"/>
          </g>
          <g stroke={ok?'currentColor':'#82a4bd'} strokeWidth="5">
            <path d="M560 113 L584 122 V139 Q584 156 560 170 Q536 156 536 139 V122 Z" fill="#14283b"/>
            {ok&&<path d="M548 140 L557 149 L572 131"/>}
          </g>
        </svg>
        {positions.map(([x,y],i)=><button key={i} aria-label={'Rotate switch '+(i+1)} data-lit={active>i}
          aria-description={['Up and right','Right and down','Down and left','Left and up'][panel.angles[i]]}
          style={{left:(x/6)+'%',top:(y/2.8)+'%'}}
          onClick={e=>{e.currentTarget.blur();relayAction(i)}}>
          <svg viewBox="0 0 80 80" aria-hidden="true" style={{transform:'rotate('+90*panel.angles[i]+'deg)'}}>
            <path d="M40 0 V29 Q40 40 51 40 H80" stroke="currentColor" strokeWidth="10" fill="none"/>
          </svg>
          <b>{i+1}</b>
        </button>)}
      </div>
      <footer><strong aria-live="polite">{active} / 4 linked</strong>
        <button className="commit" disabled={!ok} onClick={()=>relayAction('apply')}>Start {EXIT_SECONDS}s sprint {!touch&&<kbd>Enter</kbd>}</button>
      </footer>
    </section>
    <button className="circle pause" aria-label="Pause" onClick={pause}><Icon name="pause"/></button>
  </div>
}
