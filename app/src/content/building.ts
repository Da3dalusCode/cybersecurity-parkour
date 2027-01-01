import {departments} from './departments'
import {FRONT_BOXES} from './frontLayout'
import {BOXES,SPAWN,WING_SPAWN,WING_CEILING,CEILING,FREIGHT_FACE,FREIGHT_SHAFT,OFFICE_DOOR} from './layout'
import {ROOF_BOXES,ROOF_SPAWN,ROOF_LIFT,ROOF_FACE} from './roofLayout'
import {EXEC_LIFT,DATA_LIFT,CYTEK_LIFT} from './liftLayout'
import {EXEC_BOXES,EXEC_SPAWN,SAM_VISIT} from './executiveLayout'
import {CYTEK_BOXES,CYTEK_SPAWN} from './cytekLayout'
import {DATA_BOXES,DATA_SPAWN} from './dataLayout'
import {COFFEE_BOXES} from './coffeeLayout'
import type {Point} from '../game/types'

export const WORLD=[...BOXES,...EXEC_BOXES,...ROOF_BOXES,...DATA_BOXES,...CYTEK_BOXES,...COFFEE_BOXES,...FRONT_BOXES,...departments.flatMap(d=>d.boxes)]
export const AREAS=[
  {name:'Front office',note:'Demo studio, auditorium and conference room',start:SPAWN},
  {name:'Warehouse',note:'IT staging, network gear and loading docks',start:WING_SPAWN},
  {name:'Executive floor',note:'Commons, Support and the glass lounge',start:EXEC_SPAWN},
  {name:'Roof terrace',note:'Solar array, beacon and glasshouse',start:ROOF_SPAWN},
  {name:'Andrew’s office',note:'CTO suite, sliding doors and standing desk',start:[-5.06,0,12.5] as Point},
  {name:'Rooftop AC units',note:'Practice climbing and jumping between units',start:[152.5,0,26.22] as Point},
  {name:'Water break',note:'Fill the water bottle and run it back to your office',start:[-.955,0,26.1] as Point},
  {name:'Server room',note:'Cooling plant, power gallery and network racks',start:DATA_SPAWN},
  {name:'Cytek',note:'Finance, Security, boardroom and kitchen',start:CYTEK_SPAWN},
  {name:'Fadi’s office',note:'Meet Fadi Basma, president of Xceltek',start:[273,0,8] as Point},
  {name:'Landing practice',note:'Drop from the library mezzanine and roll on impact',start:[268.6,2.8,39] as Point},
  {name:'Sam’s office',note:'Visit the CEO in his corner of the executive suite',start:SAM_VISIT}
]
export const shiftArea=(id:number)=>id===7?8:id===6?7:Math.max(0,id-2)
const upperLifts=[EXEC_LIFT,{landing:ROOF_LIFT,face:ROOF_FACE},DATA_LIFT,CYTEK_LIFT]
export const lifts:Point[]=[[OFFICE_DOOR.x,0,16.84],[9.75,0,FREIGHT_SHAFT.z],...upperLifts.map(l=>l.landing)]
export function atLift(x:number,z:number,y=0){
  if(Math.abs(y)>.52)return false
  // Only the landing in front of each door can call it. The staging tier,
  // coffee cart and through aisles are all outside these two rectangles.
  if(x<40){
    return Math.abs(x-OFFICE_DOOR.x)<1.66&&z>OFFICE_DOOR.z-2.66&&z<OFFICE_DOOR.z||
      Math.abs(z-FREIGHT_SHAFT.z)<1.66&&x>FREIGHT_FACE-2.66&&x<FREIGHT_FACE
  }
  return upperLifts.some(({landing,face})=>Math.abs(x-landing[0])<1.66&&z>face&&z<face+2.66)
}
export const floorAt=(x:number)=>x>360?2:x>240?5:x>180?4:x>100?3:1
export const ceilingAt=(x:number,z:number)=>x>360?4.85:x>240?5.8:x>180?6.2:x>100?11:z>18?WING_CEILING:CEILING
