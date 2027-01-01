import type {Box,Point,Task} from '../game/types'
import type {Seat} from './staffReactions'
import {EXEC_LIFT} from './liftLayout'
import {TEAM_BOXES,TEAM_SEATS} from './teamLayout'
import {PRIVATE_BOXES,PRIVATE_SEATS,SUITE_X,SAM_OFFICE} from './privateLayout'
export {SAM_OFFICE,SAM_POSITION,SAM_DESK,SAM_VISIT,SAM_WELCOME,SAM_AT_DESK} from './privateLayout'

// Plan coordinates are metres from the northwest corner. The whole floor
// has a dedicated horizontal range beyond Cytek, including for saved races.
export const WEST=SUITE_X, HEIGHT=SAM_OFFICE.h
export const at=(x:number,z:number,y=0):Point=>[WEST+x,y,z]
export const EXEC_SPAWN=at(6,64),ROBOT_HOME=at(12,64),SAM_START=at(12.6,61.84)
export const COMMONS_GUESTS:Point[]=[at(9.76,60.46),at(10.78,60.94),at(10.1,66.97),at(11.64,66.52)]
export const FINISH=at(18,10)
export const PURSUIT=[10,11,90,91,92,93,94,95,96,12,13,97,14]
function stop(point:Point,room:string,title:string,hint:string,done:string,dx:number,dz:number,radius=1.16):Task{
  return {point,room,title,hint,done,radius,camera:[point[0]+dx,3.71,point[2]+dz]}
}
// The opening cue is on the approach to Sam. All twelve running legs
// have a clear turn or a destination, with no pickups required to advance.
export const EXEC_TASKS=[
  stop(at(10.55,64),'Commons','Meet Sam’s robot','Join the group by the windows.','It’s off!',3.6,4,1.48),
  stop(at(34,64),'Commons','Catch up to the robot','Vault the sofa and coffee counter.','Into the print room',3.8,2.6),
  stop(at(47,54),'Boardroom','Cross the table','Jump onto the table, then slide between the chairs.','Meeting adjourned',3.7,3.4),
  stop(at(47,18),'Central aisle','Head for the glass lounge','Back through the crossing. This time go straight.','Take the shortcut',-2.5,-4),
  stop(FINISH,'Executive suite','Stop the robot','Get close and yell CYBERSECURITY!','Robot stopped',1.7,1.7,3.35)
]
export const OFFICE_TASKS=[
  stop(at(34,43),'Print room','Through the print room','Slide under the worktable and vault the sorting counter.','Print room clear',-3,-3.5),
  stop(at(7,43),'Support','Cut across Support','Vault the ends of both desk banks.','Past the desks',-3,2.8),
  stop(at(7,29),'Support','Turn at the windows','Slide under the standing desk.','Clear of the phones',-3,-3.2),
  stop(at(59,29),'Support','Race to training','Over the desks, then jump onto the project table.','Training ahead',3,3.4),
  stop(at(59,7),'Training','Through the classroom','Vault the first desk, slide under the next.','Past the classroom',-3,-3.5),
  stop(at(76,7),'Training','Cut across the table','Jump onto the wide table and turn at the windows.','Window aisle',3,-3),
  stop(at(76,54),'Sales','Down the window aisle','Chain the desks all the way to the boardroom.','Into the meeting',3.5,3),
  stop(at(18,18),'Glass lounge','Beat it through the lounge','The robot’s going around. Vault both sofas.','By Sam’s office',-2.4,3)
]
export const OFFICE_MEMOS:Point[]=[
  at(17,64,1.47),at(25,64,1.5),at(34,57,.56),at(34,49,1.46),
  at(27,43,1.48),at(19.2,43,1.48),at(7,36,.54),at(15.9,29,1.46),at(24,29,1.46),
  at(33,29,1.52),at(53,29,1.5),at(59,21,1.52),at(59,14,.57),at(67,7,1.53),
  at(76,15,1.5),at(76,25,.58),at(76,36,1.5),at(76,46,1.46),at(64,54,1.54),
  at(60,54,1.35),at(47,47,1.48),at(47,37,.55),at(36,18,1.48),at(27,18,1.48),
  at(22,50.1,2.02),at(6,6.2,1.05)
]
export const EXEC_BOXES:Box[]=[...PRIVATE_BOXES,...TEAM_BOXES,...EXEC_LIFT.boxes]
export const EXEC_SEATS:Seat[]=[...PRIVATE_SEATS,...TEAM_SEATS]
function place(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0){
  EXEC_BOXES.push({label,kind,x:WEST+x,y:base+h/2,z,w,h,d})
}
export const BAYS=[[41,30.5,82,61],[20,65.5,40,9]] as const
for(const [x,z,w,d] of BAYS){
  place('floor','floor',x,z,w,.2,d,-.2)
  place('ceiling','prop',x,z,w,.1,d,HEIGHT)
}
// The print room projects south of the main window wall.
export const PERIMETER=[
  [41,-.1,82,0],[82.1,30.5,61,-Math.PI/2],[61,61.1,42,Math.PI],
  [40.1,65.5,9,-Math.PI/2],[20,70.1,40,Math.PI],[-.1,35,70,Math.PI/2]
] as const
for(const [x,z,w,yaw] of PERIMETER){
  const turned=Math.abs(yaw)===Math.PI/2
  place('outside','wall',x,z,turned?.2:w,HEIGHT,turned?w:.2)
}
export const DIVIDERS:Box[]=[]
function wall(x:number,z:number,w:number,d:number,glass=true){
  const panel:Box={label:glass?'partition':'plaster',kind:'wall',x:WEST+x,z,w,d,y:HEIGHT/2,h:HEIGHT}
  EXEC_BOXES.push(panel);DIVIDERS.push(panel)
}
const across=(a:number,b:number,z:number,glass=true)=>wall((a+b)/2,z,b-a,.14,glass)
const along=(x:number,a:number,b:number,glass=true)=>wall(x,(a+b)/2,.14,b-a,glass)
across(0,10.8,47,false);across(14.8,29,47,false)
along(27,47,60,false);along(27,67,70,false)
across(39,43,47,false);along(43,41,47,false)
along(40,52,61,false);across(40,44,52,false);across(50,53,52)
along(50,0,24,false);across(50,56,24);across(62,66,24)
along(66,12,24);across(66,73,12);across(78.5,82,12)
along(43,32,35.5);along(51,33,41);across(51,55,41);across(59,69,41);along(69,32,41)
across(53,71,49,false)
// An acoustic wall separates the window seating from the last Sales desks.
// The inlaid stripes mark the optional wall run past the final desk.
place('wallLine','wall',77.17,45,.14,HEIGHT,10)
place('commonsSofa','obstacle',80.86,45,.973,.82,2.81)
place('sideTable','prop',79.32,45,.83,.53,1.68)
for(const z of [41.85,48.15])place('plant','prop',80.68,z,.67,1.48,.67)
for(const x of [53,71]){
  along(x,49,51.45);along(x,56.55,61)
}
for(const [x,,z] of COMMONS_GUESTS)place('staff','prop',x-WEST,z,.65,1.78,.65)
// The two sofas and end table form a seating nook by the windows.
place('commonsSofa','obstacle',17,64,.973,.82,2.81)
place('commonsSofa','obstacle',15.02,66.58,2.81,.82,.973)
place('sideTable','prop',17,66.58,.96,.56,.96)
place('island','desk',25,62.38,1.1,.937,6.24)
place('pantry','prop',21.08,47.58,9.16,2.6,1.02)
place('records','obstacle',22,50.1,5.16,1.41,1.46)
for(const z of [59.96,61.43])place('stool','prop',23.98,z,.51,.73,.51)
export const CAFE_TABLES=[1.69,9.15]
for(const x of CAFE_TABLES){
  place('cafeTable','desk',x,52.6,1.64,.77,1.64)
  for(const side of [-1,1])place('cafeSeat','prop',x,52.6+side*1.24,.69,1.1,.72)
}
export const PLANTS=[[1.1,48.3],[1.25,68.6],[19.3,68.96],[26,58.79],[25.92,68.9],[49,11.4],[49.1,42.35],[65.04,23.12]]
for(const [x,z] of PLANTS)place('plant','prop',x,z,.67,1.48,.67)
