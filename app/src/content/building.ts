import {departments} from './departments'
import {FRONT_BOXES} from './frontLayout'
import {BOXES,SPAWN,WING_SPAWN,WING_CEILING,CEILING} from './layout'
import {ROOF_BOXES,ROOF_SPAWN,ROOF_LIFT} from './roofLayout'
import {EXEC_BOXES,EXEC_SPAWN} from './executiveLayout'
import {CYTEK_BOXES,CYTEK_SPAWN} from './cytekLayout'
import {DATA_BOXES,DATA_SPAWN} from './dataLayout'
import {COFFEE_BOXES} from './coffeeLayout'
import type {Point} from '../game/types'

export const WORLD=[...BOXES,...EXEC_BOXES,...ROOF_BOXES,...DATA_BOXES,...CYTEK_BOXES,...COFFEE_BOXES,...FRONT_BOXES,...departments.flatMap(d=>d.boxes)]
export const AREAS=[
  {name:'Front office',note:'Demo studio, auditorium and conference room',start:SPAWN},
  {name:'South wing',note:'Training, soundstage and loading bridge',start:WING_SPAWN},
  {name:'Executive floor',note:'Sam’s office, test track and prototype gallery',start:EXEC_SPAWN},
  {name:'Roof terrace',note:'Solar array, beacon and glasshouse',start:ROOF_SPAWN},
  {name:'Andrew’s office',note:'CTO suite, sliding doors and standing desk',start:[-5.06,0,12.5] as Point},
  {name:'Rooftop AC units',note:'Practice climbing and jumping between units',start:[152.5,0,26.22] as Point},
  {name:'Water break',note:'Fill the water bottle and run it back to your office',start:[-.955,0,26.1] as Point},
  {name:'Server room',note:'Cooling plant, power gallery and network racks',start:DATA_SPAWN},
  {name:'Cytek',note:'Finance, Security, boardroom and kitchen',start:CYTEK_SPAWN},
  {name:'Fadi’s office',note:'Meet Fadi Basma, president of Xceltek',start:[273,0,8] as Point},
  {name:'Landing practice',note:'Drop from the library mezzanine and roll on impact',start:[268.6,2.8,39] as Point}
]
export const shiftArea=(id:number)=>id===7?8:id===6?7:Math.max(0,id-2)
export const lifts:Point[]=[[1.36,0,16.84],[9.75,0,27.36],[73.3,0,-4.32],ROOF_LIFT,[198,0,-6],[259,0,-4.5]]
export function atLift(x:number,z:number){return lifts.some(pt=>Math.hypot(x-pt[0],z-pt[2])<2.2)}
export const floorAt=(x:number)=>x>240?5:x>180?4:x>100?3:x>40?2:1
export const ceilingAt=(x:number,z:number)=>x>240?5.8:x>180?6.2:x>100?11:x>40?6.25:z>18?WING_CEILING:CEILING
