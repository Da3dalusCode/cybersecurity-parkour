import {events,Shift,SHIFTS} from '../app/src/game/shift'
import {AREAS,shiftArea} from '../app/src/content/building'

// Replay the scoring events through the same route and points logic as the
// client. This is a casual leaderboard, not a full rigid-body replay.
export function checkRun(id:number, proof:unknown){
  if(!Number.isInteger(id)||!SHIFTS[id]||!Array.isArray(proof)||proof.length>512||!proof.length)return null
  const run=new Shift(id)
  run.started=true
  const spawn=AREAS[shiftArea(id)].start
  let last=spawn, start=spawn, t=0, clock=0
  const lastMove=new Map<number,number>()
  const bounds=[[-22,34,-23,48],[47,91,-7,42],[98,160,-14,41],[189,227,-9,65],[250,290,-7,45]][Math.max(0,id-3)]
  if(!bounds)return null
  for(const row of proof){
    if(!Array.isArray(row)||row.length!==5||!row.every(Number.isFinite)||run.outcome)return null
    const [frame,key,x,y,z]=row
    const kind=events[key]
    if(!Number.isInteger(key)||!kind||!Number.isInteger(frame)||frame<t||frame>60*60*30||
      y< -2||y>8||x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return null
    const dt=(frame-t)/60
    const tick=kind==='checkpoint'||kind==='shutdown'
    if(tick&&dt===0)return null
    if(kind==='reset'){
      const backToHall=run.id===1&&run.stop===3&&run.resets<100
      const matches=(at:number[])=>x===at[0]&&z===at[2]&&y===at[1]
      if(!matches(start)&&!(backToHall&&matches(spawn)))return null
    }else if(Math.hypot(last[0]-x,last[2]-z)>dt*12.5+.54||Math.abs(last[1]-y)>dt*16+1.5)return null
    // Add the same fixed steps, including those between events, so the
    // rounding of time bonuses is identical at exact frame boundaries.
    if(kind==='turn1'||kind==='turn2'||kind==='turn3'||kind==='turn4'){
      const turn=key-events.indexOf('turn1')
      if(!run.relay||frame!==t||x!==last[0]||y!==last[1]||z!==last[2]||
        run.relay.turns[turn]===3)return null
      run.relay.rotate(turn)
      if(run.relay.connected===4&&!run.connect())return null
      continue
    }
    if(run.relay||run.gateError&&kind!=='reset')return null
    if(run.migrating){
      if((kind!=='moveA'&&kind!=='moveB')||frame!==t||x!==last[0]||y!==last[1]||z!==last[2])return null
      run.plan(kind==='moveA'?0:1)
      if(run.batches.length===3&&!run.applyMigration())return null
      continue
    }
    if(kind==='moveA'||kind==='moveB')return null
    const before=run.proof.length
    const end=frame-(tick?1:0)
    for(let i=t;i<end;i++)clock+=1/60
    run.elapsed=clock
    if(!run.chainLife)run.breakChain()
    const p={x,y,z}
    if(tick){
      if(kind==='shutdown'&&(run.taskIndex!==14||run.stopped))return null
      const goal=run.goal.point,stop=run.stop
      run.tick(1/60,p,kind==='shutdown')
      clock=run.elapsed
      if(stop!==run.stop)start=goal
    }else if(kind==='reset'){
      run.resetAt([x,y,z])
    }else{
      if(frame-(lastMove.get(key)??-100)<(kind==='jump'?10:kind==='walljump'?4:kind==='stumble'||kind==='recover'?1:8))return null
      lastMove.set(key,frame)
      run.stunt(kind==='duck'?'slide':kind,p)
    }
    if(run.proof.length!==before+1||run.proof[before][1]!==key)return null
    last=[x,y,z]
    t=frame
  }
  if(run.outcome!=='success'||run.stop!==run.config.route.length)return null
  return {ms:Math.round(1000*run.elapsed),score:run.score}
}
