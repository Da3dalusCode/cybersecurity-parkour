import type {Box,Point,Task} from '../game/types'

export const CYTEK_SPAWN:Point=[259,0,-2]
export const CYTEK_TASKS:Task[]=[
  {room:'Cytek · Reception',title:'Take Fadi’s call',point:[259,0,10],radius:1.15,fixtures:['phone'],
    camera:[256,3.8,12],hint:'Vault the reception desk or walk around it.'},
  {room:'Print room',title:'Collect the client report',point:[259,0,31],radius:1.15,fixtures:['copier'],
    camera:[255,4.7,32],hint:'Head past the analysts to the copier.'},
  {room:'Client meeting',title:'Get the report signed',point:[281,0,31],radius:1.15,fixtures:['signingDesk','client'],
    camera:[284,4.2,28],hint:'Jump onto the conference table or take either aisle.'},
  {room:'Break room',title:'Grab Fadi’s coffee',point:[281,0,8],radius:1.15,fixtures:['brewer'],
    camera:[285,4.2,6],hint:'Head past the kitchen island to the coffee machine.'},
  {room:'President’s office',title:'Deliver to Fadi',point:[270,0,8],radius:1,fixtures:['president'],
    camera:[266,3.4,4],hint:'Bring the signed report and coffee to Fadi.'}
]
export const HIGH_ROUTE:Point[]=[[259,0,39],[268.4,2.8,39],[268.4,0,31]]
export const DECK_MEMO:Point=[268.4,4.26,39]
export const DECK_BONUS=1500
export const CYTEK_BOXES:Box[]=[]
function add(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0){
  const box={label,kind,x,y:base+h/2,z,w,h,d}
  CYTEK_BOXES.push(box)
  return box
}
const pi=Math.PI
export const CYTEK_SEATS:{x:number;y:number;z:number;facing:number;id:number}[]=[]
function seat(x:number,z:number,facing:number,id:number,client=false){
  CYTEK_SEATS.push({x,y:0,z,facing,id})
  add(client?'client':'staff','prop',x,z,.7,1.46,.7)
}
function glass(x:number,z:number,w:number,d:number){
  add('glass','wall',x,z,w,4.6,d)
}
add('floor','floor',270,19,38,.2,50,-.2)
for(const x of [250.9,289.1])add('wall','wall',x,19,.2,5.8,50)
for(const z of [-6.1,44.1])add('wall','wall',270,z,38,5.8,.2)

// Fadi's office opens directly into the kitchen corridor.
for(const z of [1,15])glass(270,z,12,.14)
add('walnut','wall',264,8,.22,4.6,14)
for(const z of [3.6,12.4])glass(276,z,.14,5.2)
add('president','prop',268.45,8,1,.79,3.1)
add('staff','prop',267.72,8,.9,1.5,.86)
add('cabinet','prop',264.48,8,.7,1,10)
for(const z of [3.2,12.8])add('sofa','prop',271.4,z,2.81,.89,.92)

// Keep low sections of the communal desks free of screens and chairs.
add('reception','desk',259,4,4.8,.76,.94)
add('phone','prop',256.95,9,.82,1.14,1.34)
add('sofa','prop',254,1,2.81,.89,.92)
add('sofa','prop',254,6,2.81,.89,.92)
add('lowTable','desk',254,3.5,1.87,.39,.77)
seat(260.66,4.84,pi,2)
add('monitor','prop',260.66,3.88,.76,.56,.3,.76)
for(const [z,x,id] of [[18,257.36,3],[24,260.64,4]]){
  add('analyst','desk',259,z,4.8,.76,.88)
  add('monitor','prop',x,z-.15,1.38,.56,.34,.76)
  seat(x,z+.84,pi,id)
}
add('videoWall','wall',270,15.24,11.84,4.53,.36)
for(const [x,id] of [[267.3,5],[272.7,11]]){
  add('pod','desk',x,20.5,3.78,.76,.88)
  add('monitor','prop',x,20.35,1.38,.56,.34,.76)
  seat(x,21.34,pi,id)
}
for(const x of [264,276])glass(x,21, .14,6.5)
add('files','prop',252,20.96,.73,1.24,8.3)
add('copier','prop',257.01,31,.97,1.29,1.43)
add('printSign','prop',257.09,32.64,2.08,2.52,.1)
add('sorter','desk',253.84,27.91,3.1,.88,1.2)
add('supply','prop',253.74,33.18,4.38,1.82,.72)
glass(254,34.3,6,.14)
glass(257,36.07,.14,3.54)
glass(257,42.1,.14,3.8)
add('private','desk',254,39,2.58,.76,.88)
add('monitor','prop',254,38.85,1.38,.56,.34,.76)
seat(254,39.84,pi,12)

// The presentation wall is offset to leave a continuous side aisle.
// The end of the table is 2.8 m past the mezzanine landing line.
glass(269.35,26.85,.14,1.5)
glass(269.35,35.55,.14,1.3)
add('presentation','wall',274.18,26.1,9.8,4.6,.16)
glass(286.7,26.1,4.6,.14)
glass(274.18,36.2,9.8,.14)
glass(286.7,36.2,4.6,.14)
export const BOARDROOM=add('boardroom','desk',274.4,31,6.4,.76,2)
export function onTable(p:{x:number;y:number;z:number}){
  const {x,y,z,w,h,d}=BOARDROOM
  return Math.abs(p.y-(y+h/2))<.1&&Math.abs(p.x-x)<=w/2&&Math.abs(p.z-z)<=d/2
}
export const HANDOUTS=[-1,1].map(side=>({
  desk:BOARDROOM,x:BOARDROOM.x+side*1.72,z:BOARDROOM.z-side*.265,
  yaw:pi/2+side*.092,height:side<0?.034:.026
}))
for(const [i,x] of [272.15,274.4,276.65].entries()){
  seat(x,29.57,0,[11,3,8][i])
  seat(x,32.43,pi,[5,9,7][i])
}
add('signingDesk','prop',282.45,31,.86,.76,2.35)
seat(283.24,31,-pi/2,6,true)
add('sideboard','prop',287.78,31,.81,.88,5.9)

// The staff library looks into the boardroom from the upper floor.
add('platform','floor',271,40.25,8,2.8,7.3)
for(let i=0;i<14;i++)add('deckStep','stair',260.25+i*.5,39,.5,.2*(i+1),2.75)
for(const z of [37.63,40.37])for(let i=0;i<7;i++)
  add('banister','rail',260.5+i, z,1,.94,.085,.4*(i+1))
add('guard','rail',272.62,36.68,4.74,1,.085,2.8)
add('guard','rail',274.92,40.23,.085,1,7.1,2.8)
add('guard','rail',267.07,42.15,.085,1,3.5,2.8)
add('library','prop',271.51,43.42,6.2,1.76,.8,2.8)
add('sofa','prop',272.3,40.21,2.81,.89,.92,2.8)
for(const x of [280,285]){
  add('sofa','prop',x,42.64,2.81,.89,.92)
  add('lowTable','desk',x,40.78,1.87,.39,.77)
}

// The galley opens onto the east aisle and a window-side lunch area.
glass(277.6,19.84,3.2,.14)
glass(286.6,19.84,4.8,.14)
add('island','desk',281,16.8,3.2,.91,1.03)
add('brewer','prop',283.24,8.92,.82,.925,4.16)
add('uppers','prop',283.46,8.92,.38,.87,4.16,1.65)
add('fridge','prop',283.14,11.62,.94,2.06,.97)
add('backsplash','wall',283.73,9.41,.16,3.1,5.54)
add('lunch','desk',286.5,14.24,2.3,.79,1.16)
seat(286.5,15.15,pi,9)
add('guest','obstacle',286.5,13.33,.64,1.05,.65)
add('sofa','prop',286.03,1.47,2.81,.89,.92)
add('lowTable','desk',286.03,3.18,1.87,.39,.77)
for(const x of [265.4,274.6])for(const z of [2.4,13.6])add('plant','prop',x,z,.65,1.68,.65)
for(const [x,z] of [[252,9],[262.43,1],[262.53,12],[252.8,14.4],[262.81,26.12],
    [256,35.65],[265.36,16.39],[274.58,16.39],[270.53,27.11],[287.58,27.17],[288,34.76],
    [288,38.09],[277.2,42.41],[278,18.83],[287.74,18.56],[283.87,5.58],[277.28,1.2]]){
  add('plant','prop',x,z,.65,1.68,.65)
}
