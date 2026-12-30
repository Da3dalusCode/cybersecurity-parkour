import type { Box, Point, Task } from '../game/types'
import {ANNEX} from './roofAnnexLayout'
export {ROOF_ROUTE,TERRACE_TASKS,TERRACE_MEMOS} from './roofAnnexLayout'

export const ROOF_SPAWN: Point = [118,0,-3]
export const ROOF_LIFT: Point = [118,0,-6]
export const ROOF_FACE=-7.6
export const ROOF_TASKS: Task[] = [
  { room:'Sky terrace',title:'Reserve the patio',point:[118,0,12],radius:1.3, fixtures:['menu'],
    camera:[114,3.5,13.7],hint:'Sprint over both picnic tables.' },
  { room:'Weather mast',title:'Check wind speed',point:[118,1.44,31.75],radius:1.3, fixtures:['weather'],
    camera:[111,5.85,33.2],hint:'Take the stairs to the service deck.' },
  { room:'Cooling plant',title:'Reset the AC',point:[146,1.44,31.75],radius:1.3, fixtures:['panel'],
    camera:[141.25,6.1,36.75],hint:'Jump onto the wide unit, then slide under the pipes.' },
  { room:'Solar array',title:'Read the meter',point:[146,0,-3],radius:1.3, fixtures:['meter'],
    camera:[152,5.7,2.9],hint:'Run down the ramp. Slide under the pipe.' },
  { room:'Elevators',title:'Catch the lift',point:ROOF_LIFT,radius:2.2,
    camera:[116,4.1,-7.5],via:[[151,0,-3]],hint:'Cross the garden bridge and vault the skylights to the lift.' },
]

export const ROOF_BOXES: Box[] = []
function place(label:string, kind:Box['kind'], x:number, y:number, z:number,
  w:number, h:number, d:number, ramp?:Box['ramp']) {
  ROOF_BOXES.push({label,kind,x,y:y+h*.5,z,w,h,d,ramp})
}

// The perimeter is a continuous safety fence. Its collision surface extends
// above standing jump height, including where the service deck meets it.
place('floor','floor',132.5,-.24,14,45,.24,48)
for (const x of [109.9,155.1]) place('roofFence','wall',x,0,14,.2,5.9,48.4)
place('roofFence','wall',132.5,0,38.1,45,5.9,.2)
place('roofFence','wall',126.5,0,-10.1,33,5.9,.2)
place('roofFence','wall',154.5,0,-10.1,1,5.9,.2)
place('lift','prop',ROOF_LIFT[0],0,ROOF_FACE-1.2,8.2,4.12,2.4)
place('serviceDeck','floor',132.5,0,32.6,35,1.44,10.8)
for(let i=0;i<9;i++)place('roofStep','stair',118,0,18.7+i*.4,5,.16*(i+1),.4)
place('landing','floor',118,0,24.65,5,1.44,5.1)
place('serviceRamp','ramp',146,0,23.6,5.4,1.44,7.2,'z')
for(const z of [2.45,7.48])place('picnic','desk',118,0,z,2.85,.77,.89)
place('vent','obstacle',118,1.44,25.2,2.83,.73,.9)
place('exchanger','desk',128.8,1.44,31.75,3.08,.95,3.5)
place('vent','obstacle',146,0,7,3.28,.79,.84)
// Keep all three vaults on the line from the meter to the elevator lobby.
for(const [x,z] of [[136.8,-3.8],[131.9,-4.1],[127,-4.35]])place('skyLight','desk',x,0,z,1.18,.58,3.15)
function crossing(x:number,y:number,z:number,alongX:boolean) {
  place('coolant','low',x,y+1.07,z,alongX?.83:3.42,.23,alongX?3.42:.83)
  for(const s of [-1,1])place('stanchion','prop',x+(alongX?0:s*1.58),y,z+(alongX?s*1.58:0),.18,1.07,.18)
}
crossing(141.4,1.44,31.75,true)
crossing(146,0,14,false)

// Public terrace. A clear second line past each table leaves room to walk.
for(const x of [114.4,121.6]) {
  for(const z of [.24,9.68])place('pergola','prop',x,0,z,.18,3.7,.18)
  for(const z of [2.45,7.48])place('cushion','obstacle',x,0,z,1.6,.84,2.4)
}
place('pergolaTop','prop',118,3.6,4.96,7.74,.22,10)
place('pergolaTop','prop',128.05,3.6,13.4,7.74,.22,10)
for(const x of [124.45,131.65])for(const z of [8.68,18.12])place('pergola','prop',x,0,z,.18,3.7,.18)
for(const x of [126,130]) for(const z of [10.5,16.3]) {
  place('cafe','desk',x,0,z,1.23,.75,1.23)
  for (const s of [-1,1]) place('bistro','obstacle',x,0,z+s*.895,.63,.91,.59)
}
for (const z of [4.27,16.8]) {
  place('hedge','obstacle',110.63,0,z,1.26,.84,6.85)
  place('railBench','rail',112.16,0,z,1.92,.74,.64)
}
for(const [x,z] of [[114.4,-.37],[121.6,-.37],[114.4,10.29],[121.6,10.29],
  [114,13.6],[122,13.6],[124.45,8.07],[131.65,8.07],[124.45,18.73],[131.65,18.73],
  [114.85,-6.54],[121.15,-6.54],[116.2,36],[147,36.5]]) {
  place('urn','prop',x,z>30?1.44:0,z,.88,1.34,.88)
}
for(const [x,z] of [[112.7,-3.1],[111.4,11.37],[125.93,3.75],[131.4,3.75],[123.3,21.12],[132,20.46],
  [125.57,24.77],[137.56,23.6],[153.69,-4],[151.45,16.4],[153.55,30.84]]) {
  place('tree','prop',x,0,z,1.31,3.46,1.31)
}
place('lunchBar','desk',128.7,0,3.77,3.64,1.02,1.09)
for (const x of [124.71,131.71])place('picnic','desk',x,0,21.2,2.85,.77,.89)
place('menu','prop',115.6,0,12.63,1.1,1.62,.4)
for(const z of [14.27,21.51,25.03])place('railBench','rail',112.25,0,z,2.6,.74,.64)

// Alternate ascent by the back walkway. The planter path ends on a broad landing.
for(let i=0;i<9;i++)place('roofStep','stair',112.42,0,27.83+i*.4,4.72,.16*(i+1),.4)
place('landing','floor',112.42,0,34.615,4.72,1.44,6.77)
place('bridge','floor',114.89,0,34.615,.22,1.44,6.77)
// Leave the chase camera room to rotate behind Andrew at each turn.
place('weather','prop',116.54,1.44,33.68,1.03,3.2,.95)
for(const x of [122.65,136.13,146.37])place('chiller','prop',x,1.44,35.82,3.3,1.87,2.05)
place('panel','prop',147.63,1.44,32.08,.9,1.65,1.28)
place('meter','prop',147.48,0,-5.07,1.06,1.86,.66)
for (const x of [123.1,132.65,140.49])place('vent','obstacle',x,1.44,28.7,1.9,.72,.93)
for (const x of [128.38,139])place('collector','prop',x,1.44,35.97,1.93,2.74,1.83)
for (const x of [136.41,141.17,151.94])for(const z of [1.69,5.86,10.02,14.26,18.47]) {
  if(x>150&&z>12)continue
  place('photovoltaic','ramp',x,0,z,3.78,.93,2.61,'-z')
}
for(let i=0;i<7;i++)place('ductStep','stair',152.48,0,19.9+i*.87,1.9,.19*(i+1),.87)
for(const z of [28.83,34.82])place('chiller','prop',152.5,0,z,2.98,1.87,2.05)
for(const x of [129.71,135.84,143.25])place('vent','obstacle',x,0,-8.18,3.86,.88,1.49)
ROOF_BOXES.push(...ANNEX)
