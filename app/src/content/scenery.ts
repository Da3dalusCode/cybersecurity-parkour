import {AREAS,floorAt,shiftArea} from './building'
import type {Shift} from '../game/shift'

// Keep the always-available collision and scoring layouts separate from
// the visual assets. Only the loading screen can wait for a new floor.
function scenery<T extends object>(load:()=>Promise<T>){
  let module:T|undefined,pending:Promise<void>|undefined
  return {
    load:()=>pending??=load().then(m=>{module=m}),
    get ready(){return !!module},
    get assets(){
      if(!module)throw Error('Floor scenery was not loaded')
      return module
    }
  }
}

export const ground=scenery(()=>import('./groundScene'))
export const executiveFloor=scenery(()=>import('./executiveScene'))
export const terrace=scenery(()=>import('./roof'))
export const serverFloor=scenery(()=>import('./serverScene'))
export const cytekFloor=scenery(()=>import('./cytek'))
const floors=[ground,executiveFloor,terrace,serverFloor,cytekFloor]
export const routeScenery=(id:number)=>floors[floorAt(AREAS[shiftArea(id)].start[0])-1]

// Free roam allows instant elevator rides. Prepare all destinations before
// entering it so the elevator stays synchronous, even on a slow connection.
export function loadScenery(shift:Shift){
  return shift.roam?Promise.all(floors.map(f=>f.load())):routeScenery(shift.id).load()
}
export function sceneryReady(shift:Shift){
  return shift.roam?floors.every(f=>f.ready):routeScenery(shift.id).ready
}
