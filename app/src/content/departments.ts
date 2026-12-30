import type {Box,Point,Task} from '../game/types'
import {RACK_07,BACK_DOOR} from '../game/roulette'

// Extensions start at the open ends of three existing floors. Collision,
// furniture and scoring all use these same dimensions, including doorways.
export const DISPATCH_ROUTE=[4,5,6,80,81,82,83,84,85,86,87,7,8,9]
export const PURSUIT=[10,11,90,91,92,93,94,95,96,12,13,14]
export const RECOVERY=[20,100,101,102,103,104,21,22,23,24]

function department(x0:number,x1:number,z0:number,z1:number,height:number,south:boolean){
  const boxes:Box[]=[],tasks:Task[]=[],memos:Point[]=[]
  function place(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0,ramp?:Box['ramp']){
    boxes.push({label,kind,x,y:base+h/2,z,w,h,d,ramp})
  }
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
  place('floor','floor',x,z,w,.2,d,-.2)
  place('ceiling','prop',x,z,w,.1,d,height)
  for(const a of [x0-.08,x1+.08])place('panel','wall',a,z,.16,height,d)
  place('panel','wall',x,south?z1+.08:z0-.08,w,height,.16)
  function opening(left:number,right:number){
    place('panel','wall',(left+right)*.5,south?z0+.08:z1-.08,right-left,height,.16)
  }
  // Turn the terminal towards the player. Approaching the actual fixture
  // from a side aisle works just like crossing the painted circle.
  function objective(room:string,title:string,done:string,hint:string,point:Point,dx:number,dz:number,via?:Point[]){
    const [x,y,z]=point
    const post='terminal'+tasks.length
    const camera:Point=[x+(dx>0?-3:3),Math.min(y+4,height-.3),z+(dz>0?-3:3)]
    tasks.push({room,title,done,hint,point,radius:1.12,camera,fixtures:[post],via})
    place(post,'prop',x+dx,z+dz,dx?.52:1.28,1.55,dx?1.28:.52,y)
  }
  function obstacle(label:string,x:number,z:number,across=false,y=0){
    const low=label==='under',long=label==='bench',high=label==='cargo'
    const depth=low?.84:long?3.6:high?2.25:.9
    const width=low?3.55:long?2.25:2.82
    const h=low?.16:high?1.47:long?.8:.84
    place(label,low?'low':'desk',x,z,across?depth:width,h,across?width:depth,y+(low?1.065:0))
    if(low)for(const s of [-1.58,1.58])place('support','prop',x+(across?0:s),z+(across?s:0),across?.68:.1,1.065,across?.1:.68,y)
    memos.push([x,y+(low?.54:h+.75),z])
  }
  return {boxes,tasks,memos,place,opening,objective,obstacle,height,x0,x1,z0,z1}
}
export type Department=ReturnType<typeof department>

export const studio=department(-34,21,42.14,106,5.6,true)
{
  const {objective,place,obstacle,opening,memos}=studio
  opening(-34,-9)
  // The staging deck overlooks the network racks. The high route drops
  // straight into assembly. There are stairs beside it for a safe descent.
  place('rostrum','floor',16,48.57,10,1.28,13.14)
  for(let i=0;i<8;i++)place('tread','stair',18.6,55.34+i*.4,3.4,(8-i)*.16,.4)
  obstacle('case',12.65,48,false,1.28)
  // Aim at the opening on the same deck. The side ramp leads to Dispatch.
  objective('Rack assembly','Check the patch panels','Racks checked','Follow the upper deck to the racks. Drop or take the stairs.',[12.65,0,68],-1.66,0,[[12.85,1.28,42]])
  obstacle('under',12.65,61)
  place('partition','wall',6,44.35,.16,4.8,2.5)
  place('partition','wall',6,75.7,.16,4.8,42.4)
  place('partition','wall',9.67,73,7.34,4.8,.16)
  place('partition','wall',18.86,73,4.28,4.8,.16)
  objective('Client orders','Pick up the packing list','Packing list ready','Climb the pallet or use the aisle beside the crates.',[14.9,0,99],0,1.8,[[14.9,0,68]])
  obstacle('cargo',14.9,80)
  obstacle('bench',14.9,91)
  objective('Packing','Seal the PC crates','Crates sealed','Vault the cartons to reach the packing line.',[-1.5,0,99],0,1.7)
  obstacle('case',7.6,99,true)
  place('partition','wall',-8,84,.16,4.8,44)
  // A walkable stock room with two doorways. The moving barriers are
  // handled per run so opening a door never changes the shared map.
  for(const z of [45.6,54.5])place('stockWall','wall',2.575,z,7.01,3.8,.16)
  for(const [x,z,d] of [[6,RACK_07.z,2.50],[BACK_DOOR.x,BACK_DOOR.z,BACK_DOOR.width]]){
    const left=z-d/2,right=z+d/2
    place('stockWall','wall',x,(45.68+left)/2,.16,3.8,left-45.68)
    place('stockWall','wall',x,(54.42+right)/2,.16,3.8,54.42-right)
    place('stockHeader','prop',x,z,.16,.96,d,2.84)
  }
  place('stockCeiling','prop',2.575,50.05,6.7,.12,8.74,3.74)
  place('rouletteTable','wall',1.6,50.95,1.8,1.19,3.42)
  place('dealerArea','wall',-.02,50.95,1.46,2.95,4.16)
  objective('Quality control','Reach the scanner','Serials matched','Run into the yellow ring by the computer.',[-1.5,0,58],0,-1.7)
  for(const z of [90,73,65])obstacle('case',-1.5,z)
  obstacle('under',-1.5,82)
  objective('Freight office','Check the dock number','Dock 4 assigned','Slide under the conveyor to the dock office.',[-28,0,58],-1.65,0)
  obstacle('under',-13.5,58,true)
  obstacle('case',-21,58,true)
  place('partition','wall',-21,78,.16,5,30)
  // Opposing ramps meet at the loading bridge above the truck bays.
  place('incline','ramp',-28,75,6,2.5,14,0,'z')
  place('rostrum','floor',-28,88,6,2.5,12)
  place('rostrum','floor',-21.5,99,19,2.5,10)
  place('rostrum','floor',-32.5,99,3,2.5,6.4)
  // The high end meets the bridge at z=94. A reversed incline forces a
  // second drop and a recovery roll straight into the first sorting case.
  place('incline','ramp',-13.9,92,3.8,2.5,4,0,'z')
  objective('Loading bridge','Open bay four','Loading bay open','Run up the loading bridge to the shutter controls.',[-28,2.5,99],0,1.8)
  obstacle('case',-28,65)
  obstacle('under',-28,87,false,2.5)
  objective('Bay four','Release the shipment','Shipment released','Cross the bridge and release the shipment.',[-15,2.5,99],0,1.8)
  obstacle('case',-21.6,99,true,2.5)
  objective('Label station','Print the shipping label','Label printed','Find the label printer at the end of the sorting lane.',[-15,0,46],0,-1.7)
  for(const z of [82,66,52])obstacle('case',-15,z)
  obstacle('under',-15,74)
  memos.push([12.65,1.3,58],[-15,1.6,59],[-28,2.33,75],[-6.5,1.3,45.6])
}
export const lab=department(48,90,-83,-6.18,6.25,false)
{
  const {objective,place,obstacle,memos}=lab
  objective('Fabrication','Kill the charger','Charger offline','It’s running on reserve power. Follow it into fabrication.',[84,0,-41],1.65,0)
  obstacle('bench',84,-16)
  obstacle('under',84,-25)
  obstacle('case',84,-34)
  place('partition','wall',77,-39,.15,5.1,65)
  place('partition','wall',63,-52,.15,5.1,38)
  place('incline','ramp',84,-56,6,2.6,14,0,'-z')
  place('rostrum','floor',84,-66.5,6,2.6,7)
  place('rostrum','floor',69,-76.5,42,2.6,13)
  objective('Test track','Close the test track','Track closed','Chase it up the ramp to the observation bridge.',[84,2.6,-76],0,-1.75)
  obstacle('case',84,-46)
  obstacle('under',84,-67,false,2.6)
  objective('Control room','Cut remote control','Remote disconnected','Clear the technicians’ table and reach the red switch.',[54,2.6,-76],0,-1.75)
  obstacle('bench',72,-76,true,2.6)
  obstacle('case',62,-76,true,2.6)
  // Leave a clear drop in front of the runner and a ramp on the right.
  place('incline','ramp',50,-63,3.6,2.6,14,0,'-z')
  objective('Repair line','Stop the assembly line','Line stopped','Roll off the deck or take the side ramp.',[54,0,-22],-1.8,0)
  for(const z of [-60,-43,-29])obstacle('case',54,z)
  obstacle('under',54,-52)
  place('partition','wall',62,-13,.15,5,12)
  objective('Design office','Lock the service door','Door locked','Catch it before it gets back into the demo.',[69,0,-22],1.8,0)
  obstacle('case',61.5,-22,true)
  objective('Prototype gallery','Recall the robot','Signal received','Through the gallery doors. Bring the robot back to its dock.',[69,0,8],-1.76,0)
  obstacle('under',69,-13)
  // Reuse the existing East gallery switch after completing the bypass.
  lab.tasks.push({room:'East gallery',title:'Isolate the battery',done:'Battery isolated',point:[84,0,8],fixtures:['fuse'],
    camera:[87.1,3.72,4],radius:1.45,hint:'Back over the display tables to the power switch.'})
  memos.push([84,2.7,-56],[54,1.15,-66],[54,1.36,-36],[69,1,-4])
}

export const plant=department(190,226,64.2,131,6.2,true)
{
  const {objective,place,obstacle,memos}=plant
  objective('Cooling loop','Check the inlet','Coolant flow low','Follow aisle A through the fire doors to the cooling plant.',[198,0,80],-1.75,0)
  obstacle('under',198,70)
  objective('Pump room','Start the standby pump','Standby pump running','Climb over the spares or take the aisle by the wall.',[198,0,103],-1.75,0)
  obstacle('cargo',198,89)
  obstacle('case',198,97)
  place('partition','wall',208,91,.18,5.3,53.5)
  place('incline','ramp',198,114,6,2.6,12,0,'z')
  place('rostrum','floor',208,125.5,34,2.6,11)
  objective('Power gallery','Engage backup power','Power stable','Run up the service ramp to the transfer switch.',[198,2.6,125],0,1.67)
  objective('Exhaust gallery','Open the dampers','Exhaust open','Get past the duct to start the exhaust fans.',[218,2.6,125],0,1.67)
  obstacle('under',208,125,true,2.6)
  place('incline','ramp',222,114,3.8,2.6,12,0,'z')
  objective('Cold aisle','Verify temperature','Temperature normal','Drop and roll or take the service ramp. Check the return air.',[218,0,80],1.76,0)
  obstacle('case',218,110)
  obstacle('under',218,101)
  obstacle('bench',218,89)
  obstacle('case',218,71)
  memos.push([198,1.34,46],[198,1.36,54],[198,2.54,114],[218,1.42,115],[218,1.4,55],[218,1.46,44])
}
export const departments=[studio,lab,plant]

// Furnish the long sides as working rooms. Full-height equipment bounds
// also provide a solid wall-run line alongside the carts below.
for(const [x,z] of [[-31.94,55],[-31.94,65],[-23.15,71],[-23.15,82],[-18.98,76],
  [-18.98,86],[-10.26,66],[-10.26,78],[-10.26,90],[-5.87,72],[-5.87,83],[3.59,65],[3.59,77],
  [3.59,91],[19.17,80],[19.17,94],[8.23,85],[8.23,94]]){
  studio.place('stock','prop',x,z,1.56,2.85,6.3)
}
for(const x of [9.16,18.37]){
  studio.place('switchRack','prop',x,62,.96,2.08,1.25)
}
// Keep the paths past the racks and the quality gate open.
for(const x of [8.58,19.83])studio.place('stock','prop',x,67.52,1.56,2.85,6.3)
for(const x of [-29.4,-22.37,1.4])studio.place('stock','prop',x,43.48,6.3,2.85,1.56)
studio.place('partition','wall',10.31,71.9,5.96,4.6,.19)
studio.place('partition','wall',7.34,65,.21,4.7,9)
studio.place('wallLine','wall',-.49,72,.18,4.7,12)
studio.memos.push([-1.07,2.51,73])
for(const [x,z] of [[50.2,-17],[50.2,-38],[50.2,-52],[58.78,-29],[58.78,-48],[58.78,-63],
  [65.19,-26],[72.72,-15],[74.25,-36],[74.25,-50],[79.74,-42],[88.6,-26],[88.6,-13]]){
  lab.place('workcell','prop',x,z,1.68,2.02,6.25)
}
for(const z of [-34,-48,-62]){
  lab.place('robotArm','prop',69,z,5,3.56,5)
  lab.place('robotArm','prop',88.18,z,2.46,3.56,3.8)
}
lab.place('wallLine','wall',52.94,-42,.18,4.6,11.5)
lab.memos.push([53.57,2.6,-43])
for(const x of [192.5,203.65,212.35,224]){
  for(const z of [71.5,82,92.5,103,113.5]){
    if(x===224&&z>107)continue
    plant.place('blower','prop',x,z,3.3,3.2,7.17)
  }
}
plant.place('wallLine','wall',219.02,110,.18,4.7,10)
plant.memos.push([218.43,2.6,110])

// The openings face either a ramp or an intentional drop with a roll lane.
for(const x of [-30.97,-25.03])studio.place('handrail','rail',x,88,.09,1,12,2.5)
studio.place('handrail','rail',-21.5,103.95,19,1,.09,2.5)
studio.place('handrail','rail',-20.27,94.06,9.37,1,.09,2.5)
for(const x of [81.04,86.96])lab.place('handrail','rail',x,-66.5,.09,1,7,2.6)
lab.place('handrail','rail',68.4,-70.07,24.7,1,.09,2.6)
lab.place('handrail','rail',69,-81,37,1,.09,2.6)
plant.place('handrail','rail',208.33,120.06,14.35,1,.09,2.6)
plant.place('handrail','rail',208,129.64,33.7,1,.09,2.6)
