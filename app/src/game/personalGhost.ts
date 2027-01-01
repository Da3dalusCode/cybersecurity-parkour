import {hasTrackShape,type GhostTrack} from './ghostFormat'

// Menus only need the time. Keep the 3D pose codec off this import path.
export const ghostKey=(id:number,overtime:boolean)=>'xceltek.ghost.v1.'+id+(overtime?'.ot':'')
export function loadPersonalGhost(id:number,overtime:boolean):GhostTrack|undefined{
  try {
    const record=JSON.parse(localStorage.getItem(ghostKey(id,overtime))??'null')
    if(hasTrackShape(record,id))return record
  }catch{return}
}
export function personalGhostTime(id:number,overtime:boolean):number|undefined{
  const best=loadPersonalGhost(id,overtime)
  return best&&best.ticks/60
}
