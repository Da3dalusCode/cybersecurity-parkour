import type {Box, Point, Task} from '../game/types'
import {EXEC_LIFT} from './liftLayout'

export const ROBOT_HOME:Point=[69,0,10.3]
export const EXEC_SPAWN: Point=[69,0,-1.6]
export const EXEC_TASKS: Task[]=[
  {title:'Check the robot',room:'Prototype gallery',point:[69,0,8],radius:1.65,camera:[72.85,3.15,10.9],
    hint:'Sam’s calling from his office. Check the robot.'},
  {title:'Cut motor power',room:'East gallery',point:[84,0,8],radius:1.45, fixtures:['fuse'],camera:[87.1,3.72,4],
    hint:'It’s loose! Chase it over the display tables.'},
  {title:'Trip the relay',room:'Observation deck',point:[84,1.28,33],radius:1.45, fixtures:['fuse'],camera:[80.12,4.84,36],
    hint:'Up the steps. Slide under the maintenance bench.'},
  {title:'Arm the override',room:'Demo studio',point:[55,0,33],radius:1.45, fixtures:['fuse'],camera:[49.6,4.08,28],
    hint:'Follow the robot down the ramp. Jump onto the long table.'},
  {title:'Stop the robot',room:'West gallery',point:[55,0,9.8],radius:3.35,camera:[51,3.89,5.9],
    hint:'Get close. Yell the voice command to shut it down.'}
]
export const EXEC_BOXES: Box[]=[]
function place(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0,ramp?:Box['ramp']){
  EXEC_BOXES.push({label,kind,x,y:base+h/2,z,w,h,d,ramp})
}
place('floor','floor',69,17.5,42,.2,47,-.2)
place('ceiling','prop',69,17.5,42,.09,47,6.25)
for(const x of [47.91,90.09])place('city','wall',x,17.5,.18,6.25,47)
place('wall','wall',69,41.09,42,6.25,.18)
for(const [x,w] of [[57.5,19],[76.5,11],[88,4]])place('wall','wall',x,-6.09,w,6.25,.18)
EXEC_BOXES.push(...EXEC_LIFT.boxes)
for(const x of [69,84])place('threshold','floor',x,-6.09,4,.2,.18,-.2)
for(const x of [59.52,78.48])place('partition','wall',x,21.5,.12,4.1,20)
for(const x of [62.35,75.65])place('partition','wall',x,5,8.84,3.92,.14)
for(const x of [64.55,73.45])place('woodWall','wall',x,13.7,6.84,4.72,.22)
// Private office against the back wall. Keep the cross-floor chase lane clear.
for (const x of [61.1,69.85]) place('partition','wall',x,38.32,.12,3.52,5.36)
place('partition','wall',63.62,35.64,5.04,3.52,.12)
place('partition','wall',69.18,35.64,1.34,3.52,.12)
place('lintel','prop',67.325,35.64,2.37,.88,.14,2.64)
place('boss','desk',65.4,38,3.05,.83,1.17)
place('sam','prop',67.35,38.5,.72,1.84,.74)
place('plant','prop',61.84,36.46,.68,1.45,.68)
place('plant','prop',69.08,40.22,.68,1.45,.68)
place('shelves','prop',63.72,40.7,4.3,2.48,.48)
place('show','desk',76.18,8,1.13,.74,3.16)
place('show','desk',80.1,8,1.18,.78,2.72)
place('fuse','prop',86.03,8,.65,1.65,1.17)
place('fuse','prop',84,35.15,1.17,1.65,.65,1.28)
place('fuse','prop',53.05,33,.65,1.65,1.17)
place('fuse','prop',55,6.25,1.17,1.65,.65)
place('show','desk',84,13.24,3.4,.82,.94)
for(let i=0;i<8;i++)place('step','stair',84,16.2+i*.44,12,(i+1)*.16,.44)
place('deck','floor',84,30.15,12,1.28,21.7)
place('bar','low',84,25.38,3.26,.12,.88,2.34)
for(const x of [82.59,85.41])place('barLeg','prop',x,25.38,.09,1.06,.79,1.28)
place('ramp','ramp',74,35,8,1.28,12,0,'x')
place('long','desk',65.4,33,3.96,.77,2.12)
for(const z of [27.4,21.5,15.6])place('show','desk',55,z,3.6,.79,.94)
for(const x of [59.55,78.45]){
  for(const z of [1.6,10.3,38.7])place('column','wall',x,z,.62,6.25,.62,z>36&&x>78?1.28:0)
}
for(const x of [51.49,55.45,81.5,87.55]){
  place('sofa','obstacle',x,-2.64,2.81,.82,.973)
  place('lounge','desk',x,-.35,2.12,.54,1)
}
for(const [x,z] of [[62,7],[76.2,12.31],[62.25,12.25],[72.77,2.1],[65.23,2.1],
    [49.62,38.5],[72,12.55],[49.7,2.9],[88.28,2.52],[88.21,31.4],[81,38.25],[85,38.25]]){
  place('plant','prop',x,z,.68,1.45,.68,z>19&&x>78?1.28:0)
}
// Two side galleries and the central prototypes hall allow long parkour lines
// independent of the marked chase. A narrow elevated walk runs above the pit.
for(const x of [62.2,75.8]){
  for(const z of [16.55,22.84,28.2])place('exhibit','desk',x,z,3.6,.86,1.6)
}
for(let i=0;i<7;i++){
  const z=15.3+i*2.05
  place('pod','obstacle',69+(i%2?.7:-.7),z,1.75,.45+.37*(3-Math.abs(3-i)),1.5)
}
for(const x of [50.17,51.8])for(let j=0;j<6;j++)place('pod','obstacle',x,13.1+2.5*j,1.45,.45+.32*(j%4),1.55)
for(const x of [81.2,85.75])for(const z of [22.3,29.42])place('exhibit','desk',x>84?87.4:81.2,z,2.76,.85,.92,1.28)
for(const x of [54,59])place('sofa','obstacle',x,39.5,2.81,.82,.973)
