import type {Box,Point,Task} from '../game/types'

export const CYTEK_SPAWN:Point=[259,0,-2]
export const CYTEK_TASKS:Task[]=[
  {room:'Cytek · reception',title:'Take Fadi’s call',point:[259,0,10],radius:1.15, fixtures:['terminal'],
    camera:[256,3.8,12],hint:'Vault the counter to answer the call.'},
  {room:'West scanner',title:'Jump the firewall',point:[259,0,31],radius:1.15, fixtures:['terminal'],
    camera:[255,4.7,32],hint:'Jump over the orange beam.'},
  {room:'Control deck',title:'Isolate the breach',point:[281,1.4,31],radius:1.15, fixtures:['relay'],
    camera:[284,4.7,28],hint:'Slide under the blue beam.'},
  {room:'Emergency exit',title:'Outrun lockdown',point:[281,0,8],radius:1.15, fixtures:['terminal'],
    camera:[285,4.2,6],hint:'Jump the last orange beam.'},
  {room:'President’s office',title:'Slide to Fadi',point:[270,0,8],radius:1, fixtures:['president'],
    camera:[266,3.4,4],hint:'Slide under the shutter into Fadi’s office.'}
]
export const FADI_CALL=8.32
export function fadiLine(t:number){
  if(t<1.94)return 'Andrew, we’ve got a breach.'
  if(t<4.31)return 'Jump over orange. Slide under blue.'
  return 'Isolate the signal, then get to my office before lockdown!'
}
// Optional guidance between the west scanner and control room. The standard
// lane stays open, and a manually steered deck roll earns the same bonus.
export const HIGH_ROUTE:Point[]=[[259,0,39],[268.4,2.8,39],[268.4,0,31]]
export const DECK_MEMO:Point=[268.4,4.26,39]
export const DECK_BONUS=1500
export const GATES=[
  {x:259,z:20,angle:0,move:'jump'},
  {x:271.15,z:31,angle:Math.PI/2,move:'slide'},
  {x:281,z:17.35,angle:Math.PI,move:'jump'},
  {x:276.45,z:8,angle:-Math.PI/2,move:'slide'}
] as const
export const EXIT_SECONDS=9
export const RETRY_SECONDS=1.18
export type Gate=typeof GATES[number]
// Positive on the approach, negative on the far side.
export function toGate(gate:Gate,p:{x:number,z:number}){
  return (gate.z-p.z)*Math.cos(gate.angle)+(gate.x-p.x)*Math.sin(gate.angle)
}
export const CYTEK_BOXES:Box[]=[]
function add(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0){
  CYTEK_BOXES.push({label,kind,x,y:base+h/2,z,w,h,d})
}
add('floor','floor',270,19,38,.2,50,-.2)
for(const x of [250.9,289.1])add('wall','wall',x,19,.2,5.8,50)
for(const z of [-6.1,44.1])add('wall','wall',270,z,38,5.8,.2)
// Glass office with a clear 3.6 m entrance on the east side.
for(const z of [1,15])add('glass','wall',270,z,12,4.6,.14)
add('walnut','wall',264,8,.22,4.6,14)
for(const z of [3.6,12.4])add('glass','wall',276,z,.14,4.6,5.2)
add('president','prop',268.45,8,1,.79,3.1)
add('staff','prop',267.72,8,.9,1.5,.86)
add('cabinet','prop',264.48,8,.7,1,10)
for(const z of [3.2,12.8])add('sofa','prop',271.4,z,3.2,.89,.92)
for(const x of [265.4,274.6])for(const z of [2.4,13.6])add('plant','prop',x,z,.65,1.68,.65)
for(const x of [259,281]){
  if(x===259)add('scannerDesk','desk',x,26,3,.82,.87)
  for(const z of [12,18,24,30,36]){
    const side=x===259?253.7:286.3
    add('operations','prop',side,z,2.1,1.47,3.6)
  }
  for(const z of x===259?[9,33]:[9])add('terminal','prop',x===259?256.95:283.05,z,.8,1.49,.9)
}
add('scannerDesk','desk',259,4,3,.85,.98)
add('scannerDesk','desk',264,31,.8,.86,2.55)
// The west staircase meets the control deck. Run off its striped south lip.
add('core','wall',270,22.2,8,5.6,8)
for(let i=0;i<7;i++)add('relayStep','stair',275.75+i*.5,31,.5,.2*(i+1),3.4)
add('relayDeck','floor',281,28.5,4,1.4,9)
add('turnSign','prop',281,4.79,4.32,2.83,.29)
add('relay','prop',282.52,31,.75,1.46,2.8,1.4)
for(const x of [279.1,282.9])add('guard','rail',x,26,.12,.92,4,1.4)
add('guard','rail',281,32.91,4,.92,.12,1.4)
for(const g of GATES)for(const sign of [-1,1]){
  add('scanner','prop',g.x+sign*2.1*Math.cos(g.angle),g.z-sign*2.1*Math.sin(g.angle),.32,3.25,.32)
}
// The observation platform doubles as a place to learn the landing roll.
add('platform','floor',270,39,6,2.8,4.8)
for(let i=0;i<14;i++)add('deckStep','stair',260.25+i*.5,39,.5,.2*(i+1),2.75)
add('console','prop',277,39,5,1.3,1.5)
for(const x of [254,286])for(const z of [3,40])add('plant','prop',x,z,.65,1.68,.65)
