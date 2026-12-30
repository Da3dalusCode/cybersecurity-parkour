import type {Box,Point,Task} from '../game/types'
import {DATA_LIFT} from './liftLayout'

export const DATA_SPAWN:Point=[198,0,-3]
export const DATA_TASKS:Task[]=[
  {room:'Server room · A01',title:'Inspect the cluster',point:[198,0,35],radius:1.05, fixtures:['console'],camera:[195.3,4,33],
    hint:'Sprint over the carts. Follow aisle A to the alarm.'},
  {room:'Storage · C01',title:'Check replication',point:[218,0,35],radius:1.05, fixtures:['console'],camera:[216,3.6,38],
    hint:'Check that the replicas are in sync before moving data.'},
  {room:'Compute · C02',title:'Restore host C',point:[218,0,13],radius:1.05, fixtures:['console'],camera:[215.2,3.6,15],
    hint:'Bring the spare host out of maintenance.'},
  {room:'Compute · B01',title:'Migrate workloads',point:[208,0,13],radius:1.05, fixtures:['console'],camera:[210.4,3.6,10.4],
    hint:'Use the console to spread the load across all three hosts.'},
  {room:'Core · B02',title:'Verify the balance',point:[208,0,58],radius:1.05, fixtures:['console'],camera:[205.3,4.3,56],
    hint:'Reach the last console to confirm all three hosts are healthy.'}
]
export const DATA_BOXES:Box[]=[]
function add(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0){
  DATA_BOXES.push({label,kind,x,y:base+h/2,z,w,h,d})
}
add('floor','floor',208,28,36,.22,72,-.22)
for(const x of [189.9,226.1])add('wall','wall',x,28,.2,6.2,72)
add('wall','wall',208,-8.1,36,6.2,.2)
DATA_BOXES.push(...DATA_LIFT.boxes)
for(const [x,w] of [[193,6],[208,16],[223,6]])add('wall','wall',x,64.1,w,6.2,.2)
for(const x of [191,194.5,201.5,204.5,211.5,214.5,221.5,225]){
  for(const [z,d] of [[5,8],[20,8],[28.5,7],[43,10],[54,10]])
    add('rackRow','wall',x,z,1.2,2.46,d)
}
for(const x of [195.075,200.925])add('firedoor','wall',x,-1.12,.21,3.86,2.28)
for(const x of [194.5,201.5])add('doorframe','wall',x,0,1.3,4.05,.25)
// Transverse service corridors at z 13 & 35 leave space for a clean turn.
for(const [x,z] of [[196.65,36.36],[219.35,36.36],[219.35,11.64],[206.2,11.65]])
  add('console','prop',x,z,.76,1.72,1.52)
add('console','prop',208,59.35,1.52,1.72,.76)
for(const [x,z] of [[198,5],[198,26],[218,20],[208,29],[208,46]])
  add('cart','desk',x,z,2.16,.88,.85)
for(const [x,z] of [[198,12],[218,27],[208,19],[208,51]])
  add('switches','obstacle',x,z,2.5,.65,.85)
add('switches','obstacle',213,13,.85,.66,2.31)
add('cart','desk',204,35,.85,.88,2.15)
add('servers','desk',211,35,.93,.92,2.54)
add('servers','desk',198,19,2.36,.95,.91)
add('servers','desk',208,39,2.36,1.13,2.5)
add('conduit','low',208,24,3.8,.25,.6,1.09)
for(const x of [206.2,209.8])add('post','prop',x,24,.2,1.09,.6)
