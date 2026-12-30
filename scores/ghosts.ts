import {routeKey,validateTrack,type GhostTrack} from '../app/src/game/ghostFormat'
import {SHIFTS} from '../app/src/game/shift'

type GhostRow={name:string;rank:number;ms:number;score:number;token:string;track:string}

export async function raceList(db:D1Database,season:number,params:URLSearchParams) {
  const code=params.get('shift'), mode=params.get('overtime')
  if(!code||!/^\d$/.test(code)||!SHIFTS[+code]||!(mode==='0'||mode==='1'))return null
  const args=[+code,+mode,routeKey(+code),season]
  // Recheck rank on download. A token names one recording even if two
  // players swap places while the dialog is open.
  const source=' FROM rankings r LEFT JOIN shared_ghosts g ON g.season=r.season AND g.player=r.player '+
    'AND g.shift=? AND g.overtime=? AND g.route=? WHERE r.season=? AND r.rank<=5'
  const token=params.get('run')
  if(token!==null){
    if(!/^[a-f0-9-]{36}$/.test(token))return null
    const row=await db.prepare('SELECT r.name,r.rank,g.ms,g.score,g.token,g.track'+source+' AND g.token=?')
      .bind(...args,token).first<GhostRow>()
    return row&&{...row,track:JSON.parse(row.track)}
  }
  const rows=await db.prepare('SELECT r.name,r.rank,g.ms,g.score,g.token'+source+' ORDER BY r.rank').bind(...args).all()
  return {entries:rows.results}
}

export function validGhost(shift:number,ms:number,data:{ghost:unknown;overtime:unknown;proof:unknown}){
  return typeof data.overtime==='boolean'&&validateTrack(data.ghost,shift,ms,data.proof)
}

export function shareRun(db:D1Database,season:number,player:string,score:number,ms:number,
    data:{shift:number;ghost:GhostTrack;overtime:boolean}){
  const {ghost,shift,overtime}=data
  const {route,ticks,stride,poses}=ghost
  return db.prepare('INSERT INTO shared_ghosts (season,player,shift,overtime,score,ms,route,token,track) '+
      'VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(season,player,shift,overtime) DO UPDATE SET '+
      'score=excluded.score,ms=excluded.ms,route=excluded.route,token=excluded.token,track=excluded.track '+
      'WHERE excluded.route<>route OR excluded.score>score OR (excluded.score=score AND excluded.ms<ms)')
      .bind(season,player,shift,+overtime,score,ms,route,crypto.randomUUID(),JSON.stringify({route,ticks,stride,poses}))
}
