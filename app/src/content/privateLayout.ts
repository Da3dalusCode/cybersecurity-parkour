import type {Box,Point} from '../game/types'
import type {Seat} from './staffReactions'

// The floor plan is measured from the north-west corner. Only exported
// positions and colliders use world coordinates.
export const SUITE_X=370
export const SAM_OFFICE={x:SUITE_X+6,z:7,w:12,d:14,h:4.85}
export const SAM_POSITION:Point=[SUITE_X+10,0,10]
export const SAM_DESK:Point=[SAM_OFFICE.x,0,3]
export const SAM_VISIT:Point=[SAM_OFFICE.x+.6,0,8]
export const SAM_WELCOME:Point=[SAM_OFFICE.x-2.94,0,3.1]
export const SAM_AT_DESK:Box={label:'sam',kind:'prop',x:SAM_WELCOME[0],z:SAM_WELCOME[2],y:.9,w:.61,h:1.8,d:.56}
export const PRIVATE_BOXES:Box[]=[]
export const PRIVATE_SEATS:Seat[]=[]
function place(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0){
  PRIVATE_BOXES.push({label,kind,x:SUITE_X+x,y:base+h/2,z,w,h,d})
}

const H=SAM_OFFICE.h
function across(x0:number,x1:number,z:number,label='suiteWall'){
  place(label,'wall',(x0+x1)/2,z,x1-x0,H,.18)
}
function along(x:number,z0:number,z1:number,label='suiteWall'){
  place(label,'wall',x,(z0+z1)/2,.18,H,z1-z0)
}
along(12,0,9.15,'officeWall')
along(12,10.85,14,'officeWall')
across(0,12,14,'officeWall')
along(21,0,10)
along(35,0,10)
across(21,24,10)
across(25.6,39,10)
across(40.6,50,10)
across(0,10.8,24)
across(14.8,17,24)
across(19.3,44,25)
for(const x of [19.3,44])along(x,20.6,25)

// Each leaf sits fully open inside the room, with a solid header above it.
place('officeDoor','wall',11.12,9.19,1.58,2.61,.08)
place('lintel','prop',12,10,.18,H-2.64,1.7,2.64)
for(const x of [24,39]){
  place('officeDoor','wall',x+.04,9.16,.08,2.61,1.5)
  place('lintel','prop',x+.8,10,1.6,H-2.64,.18,2.64)
}

// An open four-metre entrance on each end. The robot can go around the
// glass via the south corridor while Andrew vaults the two facing sofas.
for(const z of [12,22])across(22,41,z,'loungeGlass')
for(const x of [22,41]){
  along(x,12,16,'loungeGlass')
  along(x,20,22,'loungeGlass')
  place('lintel','prop',x,18,.15,H-3.62,4,3.62)
}
for(const x of [27,36])place('sofa','obstacle',x,18,1.12,.89,4.08)
place('coffeeTable','desk',31.65,20.35,2.7,.45,1.1)

place('boss','desk',6,3,4.24,.83,1.3)
place('bossChair','prop',6,1.62,.8,1.31,.8)
place('monitor','prop',7.19,3.09,.79,.55,.44,.83)
for(const x of [4.68,7.32])place('guest','prop',x,4.72,.76,1.02,.76)
place('shelves','prop',11.48,4.18,.79,3.82,6.8)
place('officeSofa','obstacle',5,11.6,4.08,.89,1.12)
place('coffeeTable','desk',5,9.7,2.8,.45,1.16)
place('credenza','prop',5,15.04,8,.92,.94)

export const PRIVATE_DESKS=[
  {x:30,z:3,id:5,room:'HR'},
  {x:44,z:3,id:12,room:'Accounting'}
]
for(const {x,z,id} of PRIVATE_DESKS){
  place('workstation','desk',x,z,4.24,.78,1.3)
  place('monitor','prop',x,z+.16,.71,.57,.26,.78)
  PRIVATE_SEATS.push({x:SUITE_X+x,y:0,z:z-1.17,facing:0,id})
  place('staff','prop',x,z-1.17,.76,1.46,.76)
  for(const side of [-1,1])place('guest','prop',x+side*1.1,z+1.62,.74,1.02,.74)
  place('files','prop',x-8.48,4.1,.68,1.05,4.32)
}
for(const [x,z] of [[1.5,2],[10.5,12],[23.7,14],[39.2,20.4],[1.4,22.6],
  [13.35,1.26],[19.65,1.26],[33.42,1.57],[36.57,1.57]]){
  place('plant','prop',x,z,.65,1.55,.65)
}
