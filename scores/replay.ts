import {events,Shift,SHIFTS} from '../app/src/game/shift'
import {AREAS,shiftArea} from '../app/src/content/building'
import {raceBounds} from '../app/src/game/ghostFormat'
import {exitCheckpoint} from '../app/src/game/roulette'

// Replay the scoring events through the same route and points logic as the
// client. This is a casual leaderboard, not a full rigid-body replay.
export function checkRun(id:number, proof:unknown, overtime=false){
  if(!Number.isInteger(id)||!SHIFTS[id]||!Array.isArray(proof)||proof.length>512||!proof.length)return null
  const run=new Shift(id,false,overtime)
  run.started=true
  const spawn=AREAS[shiftArea(id)].start
  let last=spawn, start=spawn, t=0, clock=0
  let earliestExit=Infinity
  const lastMove=new Map<number,number>()
  const bounds=raceBounds(id)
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
      const backToHall=run.id===1&&run.taskIndex===3&&run.resets<100
      const matches=(at:number[])=>x===at[0]&&z===at[2]&&y===at[1]
      // A winner can reset just beyond the shutter only after enough
      // travel time from the table. Older runs used the previous stamp.
      const backToExit=run.leavingCasino&&frame>=earliestExit&&matches(exitCheckpoint)
      if(!matches(start)&&!(backToHall&&matches(spawn))&&!backToExit)return null
    }else if(Math.hypot(last[0]-x,last[2]-z)>dt*12.5+.54||Math.abs(last[1]-y)>dt*16+1.5)return null
    // Add the same fixed steps, including those between events, so the
    // rounding of time bonuses is identical at exact frame boundaries.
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
    }else if(kind==='express'||kind==='jackpot'||kind==='house'){
      if(!run.settleBet(kind,p))return null
      if(run.leavingCasino)earliestExit=frame+Math.ceil(Math.hypot(x-exitCheckpoint[0],z-exitCheckpoint[2])*60/12.5)
      // The 5 s house penalty is spent stationary, never available for travel.
      clock=run.elapsed
    }else{
      if(frame-(lastMove.get(key)??-100)<(kind==='jump'?10:kind==='walljump'?4:kind==='stumble'||kind==='recover'?1:8))return null
      lastMove.set(key,frame)
      run.stunt(kind,p)
    }
    if(run.proof.length!==before+1||run.proof[before][1]!==key)return null
    last=[x,y,z]
    t=Math.round(clock*60)
  }
  if(run.outcome!=='success'||run.stop!==run.config.route.length)return null
  return {ms:Math.round(1000*run.elapsed),score:run.score}
}
