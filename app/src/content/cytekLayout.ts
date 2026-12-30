import type {Box,Point,Task} from '../game/types'
import {CYTEK_LIFT} from './liftLayout'

export const CYTEK_SPAWN:Point=[259,0,-2]
export const CYTEK_ROUTE:number[]=[25,30,31,32,33,34,35,26,27,28,29]
export const CYTEK_TASKS:Task[]=[
  {room:'Cytek · Reception',title:'Take Fadi’s call',point:[259,0,10],radius:1.15,fixtures:['phone'],
    camera:[256,3.8,12],hint:'Vault the reception desk or walk around it.'},
  {room:'Print room',title:'Pick up the report',point:[259,0,31],radius:1.15,fixtures:['copier'],
    camera:[255,4.7,32],via:[[259,0,25.26]],hint:'Pick up the incident response report at the copier.'},
  {room:'Client meeting',title:'Get the report signed',point:[281,0,31],radius:1.15,fixtures:['signingDesk','client'],
    camera:[284,4.2,28],hint:'Jump onto the conference table or take either aisle.'},
  {room:'Break room',title:'Get Fadi’s tea',point:[281,0,8],radius:1.15,fixtures:['brewer'],
    camera:[277.16,4.2,4.18],hint:'Look for the kettle past the kitchen island.'},
  {room:'President’s office',title:'Deliver to Fadi',point:[270,0,8],radius:1,fixtures:['president'],
    camera:[266,3.4,4],hint:'Bring the signed report and tea to Fadi.'},
  {room:'Finance',title:'Get the flagged invoice',point:[307,0,18.55],radius:1.15,fixtures:['finance'],
    camera:[310,4.1,15.2],via:[[259,0,16.4],[281,0,18.65]],done:'Flagged invoice collected',
    hint:'Finance spotted a suspicious invoice. Check with the team in the east wing.'},
  {room:'Records',title:'Find the invoice number',point:[307,0,-2],radius:1.15,fixtures:['register'],
    camera:[303.8,4.1,-3.71],done:'Invoice number found',hint:'Check the records desk for the matching invoice number.'},
  {room:'Invoice archive',title:'Recover the original',point:[343,0,-2],radius:1.15,fixtures:['original'],
    camera:[346.52,4.32,1.28],done:'Original invoice recovered',hint:'Find the original invoice at the end of the archive.'},
  {room:'Purchasing',title:'Compare the invoices',point:[343,0,39],radius:1.15,fixtures:['purchasing'],
    camera:[346.83,4.16,42.87],done:'Fake invoice confirmed',hint:'Take both copies to Purchasing by the south windows.'},
  {room:'Security',title:'Hand over the evidence',point:[318,0,39],radius:1.15,fixtures:['security'],
    camera:[314.79,4.3,42.83],done:'Evidence received',hint:'Get both invoices to the security team.'},
  {room:'Incident response',title:'Confirm containment',point:[292,0,25.26],radius:1.15,fixtures:['response'],
    camera:[289.61,4.18,22.68],via:[[318,0,25.26]],done:'All 12 fake emails removed',
    hint:'Check that Security removed every copy of the fake email.'}
]
export const CYTEK_MEMOS:Point[]=[
  [294,1.44,18.6],[300.5,1.42,18.55],[307,.53,10.75],[307,1.52,4.1],
  [319,2.12,-2],[333.1,1.46,-2],[343,1.36,5.8],[343,1.42,12.3],[343,.54,20.5],
  [343,1.47,29.4],[331.9,1.57,39],[318,1.39,32.7],[305.45,.51,25.26],[296.56,1.47,25.26]
]
export const HIGH_ROUTE:Point[]=[[259,0,39],[268.04,2.8,39],[268.04,0,31]]
export const DECK_MEMO:Point=[268.04,4.26,39]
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
add('floor','floor',319,19,60,.2,50,-.2)
for(const x of [250.9,349.1])add('wall','wall',x,19,.2,5.8,50)
for(const z of [-6.1,44.1])add('wall','wall',300,z,98,5.8,.2)
CYTEK_BOXES.push(...CYTEK_LIFT.boxes)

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
  const side=z===18?1:-1
  add('analyst','desk',259,z,4.8,.76,.88)
  add('monitor','prop',x,z-.15*side,1.38,.56,.34,.76)
  seat(x,z+.84*side,side>0?pi:0,id)
}
add('videoWall','wall',270,15.24,11.84,4.53,.36)
for(const [x,id] of [[267.3,5],[272.7,11]]){
  add('pod','desk',x,20.5,3.78,.76,.88)
  add('monitor','prop',x,20.35,1.38,.56,.34,.76)
  seat(x,21.34,pi,id)
}
for(const x of [264,276])glass(x,21.89,.14,4.62)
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
    [256,35.65],[265.36,22.47],[274.58,22.47],[270.53,27.11],[287.58,27.17],[288,34.76],
    [288,38.09],[277.2,42.41],[278,13.83],[287.74,11.56],[283.87,5.58],[277.28,1.2]]){
  add('plant','prop',x,z,.65,1.68,.65)
}

// East wing. Each main aisle has an unobstructed walking line beside
// the worktables. Keep the shared west-wing doorway and its return clear.
function bench(x:number,z:number,alongX:boolean){
  add('sortingBench','low',x,z,alongX?.96:3.88,.096,alongX?3.88:.96,1.08)
  for(const sign of [-1,1])
    add('benchFoot','prop',x+(alongX?0:1.71*sign),z+(alongX?1.71*sign:0),
      alongX?.79:.113,1.08,alongX?.113:.79)
}
export const EAST_DOORS=[[16.36,20.55],[23.38,26.23]] as const
for(const [start,end] of [[-6,EAST_DOORS[0][0]],[EAST_DOORS[0][1],EAST_DOORS[1][0]],[EAST_DOORS[1][1],44]]){
  add('partition','wall',289,(start+end)/2,.18,5.8,end-start)
}
add('eastCart','desk',294,18.6,.83,.87,2.34)
add('accounts','desk',300.5,18.55,.88,.76,4.8)
add('monitor','prop',300.35,16.91,.34,.56,1.38,.76)
seat(301.34,16.91,-pi/2,13)
add('finance','prop',308.93,18.55,.88,.76,2.65)
seat(309.77,18.55,-pi/2,5)
bench(307,10.75,false)
add('eastCart','desk',307,4.1,2.34,.87,.83)
add('register','prop',307,-4.02,2.65,.93,.88)
add('filing','obstacle',319,-2,2.6,1.36,4.22)
add('recordsTable','desk',333.1,-2,4,.82,2.5)
add('original','prop',345.12,-2,.87,1.53,2.68)
add('accounts','desk',343,5.8,4.8,.76,.88)
add('monitor','prop',344.64,5.65,1.38,.56,.34,.76)
seat(344.64,6.64,pi,4)
add('accounts','desk',343,12.3,4.8,.76,.88)
add('monitor','prop',341.36,12.15,1.38,.56,.34,.76)
seat(341.36,13.14,pi,3)
bench(343,20.5,false)
add('eastCart','desk',343,29.4,2.34,.87,.83)
add('purchasing','prop',343,40.98,2.65,.76,.88)
seat(343,41.82,pi,11)
add('projectTable','desk',331.9,39,4,.82,2.5)
add('security','prop',316.04,39,.88,.76,2.65)
seat(315.2,39,pi/2,2)
add('accounts','desk',318,32.7,4.8,.76,.88)
add('monitor','prop',316.36,32.55,1.38,.56,.34,.76)
seat(316.36,33.54,pi,12)
bench(305.45,25.26,true)
add('eastCart','desk',296.56,25.26,.83,.87,2.34)
add('response','prop',292,27.38,2.65,.76,.88)
seat(292,28.22,pi,8)

// Offices along the inside of the new wing look into the planted atrium.
// The records stacks open to the glazing on the north side. Keep the wall
// aisle wide enough to run around the tall cabinet without climbing it.
function partition(x:number,z:number,w:number,d:number,solid=false){
  add(solid?'eastWall':'eastGlass','wall',x,z,w,4.45,d)
}
partition(302.65,-.95,.14,10.1)
partition(302.65,11.1,.14,8)
partition(295.82,15.1,13.66,.14)
partition(295.82,22.03,13.66,.16,true)
partition(307.27,22.03,4.8,.16,true)
partition(311.6,16.69,.16,10.68,true)
partition(311.6,6.23,.14,4.9)
partition(313.06,1.78,7.2,.14)
partition(326,1.78,12.55,.14)
partition(336.4,1.78,3.2,.14)
partition(338,5.09,.14,6.62)
partition(338,16.76,.14,9.76)
partition(332,21.64,12,.14)
partition(317.08,21.64,10.96,.14)
partition(331.33,28.42,13.35,.14)
partition(331.33,35.87,13.35,.14)
partition(324.66,29.54,.14,2.24)
partition(324.66,34.75,.14,2.24)
partition(338,32.15,.14,7.46,true)
partition(314,37.57,.14,12.86)
partition(299.11,30.36,11.78,.14)
partition(311.3,30.36,5.4,.14)
partition(302.75,42.43,19.1,.24,true)
for(const x of [292.7,297.77])for(const z of [2.12,8.24]){
  add('officePod','prop',x,z,3.53,1.32,1.68)
}
add('officePod','prop',296.31,34.32,4.3,1.32,1.68)
add('officePod','prop',301.61,34.32,4.3,1.32,1.68)
add('officePod','prop',306.91,34.32,4.3,1.32,1.68)
add('officePod','prop',311.18,38.34,3.76,1.32,1.68)
for(const x of [293.1,297.53])add('eastCouch','prop',x,13.74,2.72,.891,.91)
add('eastCouch','prop',293.64,39.57,2.72,.891,.91)
for(const x of [291.93,294.19,296.45,298.71,300.97]){
  add('wallCabinet','prop',x,-5.41,2.19,1.38,.69)
}
for(const x of [313.88,318.98,324.08,329.18,334.28]){
  add('stacks','prop',x,5.19,.93,2.16,4.94)
}
for(const x of [311.91,316.02,325.82,329.91,334]){
  add('fileBank','prop',x,-5.51,3.92,1.79,.61)
}
for(const z of [3.8,10.36,16.92,23.48,30.04,36.6]){
  add('store','prop',348.21,z,.876,.984,3.76)
}
add('sampleTable','desk',331.22,32.16,5.38,.78,1.55)
add('noticeBoard','prop',338.16,32.15,.25,2.85,5.45)
for(const x of [329.72,331.22,332.72]){
  for(const z of [30.92,33.4])add('eastSeat','obstacle',x,z,.67,1.08,.68)
}
add('conservatory','prop',324.83,14.45,4.38,3.69,4.38)
for(const x of [319.08,330.59]){
  for(const z of [12.03,16.86])add('eastCouch','prop',x,z,2.72,.891,.91)
  add('magazines','desk',x,14.45,1.52,.44,.885)
}
for(const [x,z] of [[290.1,12.75],[301.56,1.5],[302,13.76],[310.96,21.42],[310.86,12.04],
    [312.67,9.38],[325,20.29],[336.77,12.5],[339.08,20.71],[344.75,-5.04],[347.92,40.85],
    [326,29.4],[337.08,34.87],[322.39,42.85],[314.91,31.3],[312.8,41.04],[290.43,41.04],[290.41,31.2]]){
  add('eastPalm','prop',x,z,.59,1.65,.59)
}
