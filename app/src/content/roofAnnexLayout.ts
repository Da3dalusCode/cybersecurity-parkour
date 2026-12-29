import type {Box,Point,Task} from '../game/types'

// The two buildings share a skybridge. The service walk is on the west
// side and the garden walk leads back to the original lift on the east.
export const ROOF_ROUTE:number[]=[15,16,17,18,60,61,62,63,64,19]
export const TERRACE_TASKS:Task[]=[
  {room:'Rainwater tanks',title:'Check the water level',point:[146,0,-38],radius:1.3,
    fixtures:['gauge'],camera:[152,4,-41],done:'Tank checked',
    hint:'Cross the service bridge and read the gauge by the tank.'},
  {room:'Antenna deck',title:'Test the uplink',point:[146,2.8,-76],radius:1.3,
    fixtures:['uplink'],camera:[151,7,-78],done:'Uplink online',
    hint:'Climb the stairs and slide under the cable tray.'},
  {room:'West tower',title:'Test the warning light',point:[116,2.8,-76],radius:1.3,
    fixtures:['beacon'],camera:[111,8,-72],done:'Light checked',
    hint:'Vault the ducts on the way to the red beacon.'},
  {room:'Glasshouse',title:'Open the roof vents',point:[116,0,-31],radius:1.3,
    fixtures:['fanSwitch'],camera:[122,4,-27],done:'Vents open',
    hint:'Roll off the deck or take the side stairs. Cross the potting benches.'},
  {room:'Roof garden',title:'Start the sprinklers',point:[151,0,-31],radius:1.3,
    fixtures:['irrigation'],camera:[154,4,-26],done:'Sprinklers on',
    hint:'Head past the flower beds to the irrigation valves.'},
]
export const TERRACE_MEMOS:Point[]=[
  [146,1.26,-21],[146,1.48,-44],[146,3.88,-59],[146,3.34,-67],
  [136,4.29,-76],[124.5,4.29,-76],[116,1.08,-58],
  [116,1.5,-48.5],[116,1.5,-40.8],[126,1.43,-31],[151,1.18,-17],
]

export const ANNEX:Box[]=[]
function add(label:string,kind:Box['kind'],x:number,z:number,w:number,h:number,d:number,base=0,ramp?:Box['ramp']){
  ANNEX.push({label,kind,x,z,w,h,d,y:base+h*.5,ramp})
}
function parapet(x:number,z:number,w:number,d:number,base=0){
  add('roofFence','wall',x,z,w,5.9,d,base)
}
// No collision surface over the street except the two walks.
add('skywalk','floor',148.5,-17,11,.42,14,-.42)
for(const x of [142.9,154.1])parapet(x,-17,.2,14.1)
parapet(148.5,-17,1.25,14)
add('northRoof','floor',132.5,-54,45,.35,60,-.35)
parapet(126.5,-23.9,33,.2)
parapet(154.5,-23.9,1,.2)
for(const x of [109.9,155.1]){
  parapet(x,-44,.2,40)
  parapet(x,-74,.2,20,2.8)
}
parapet(132.5,-84.1,45.4,.2,2.8)

// The terrace behind the tanks is one continuous upper roof. Sprint down
// its west edge onto the lawn, or take the sheltered stairs at the rail.
add('upperRoof','floor',132.5,-74,45,2.8,20)
add('upperRoof','floor',146,-60.5,4.8,2.8,7)
for(let i=0;i<16;i++){
  add('upperStep','stair',146,-50-(i+.5)*.4375,4.8,(i+1)*.175,.4375)
  add('upperStep','stair',111.55,-57-(i+.5)*.4375,3.1,(i+1)*.175,.4375)
}
add('accessRamp','ramp',152,-57,4,2.8,14,0,'-z')
add('deckRail','rail',131,-64.15,25,.99,.14,2.8)
for(const x of [143.67,148.33])add('deckRail','rail',x,-60.5,.14,.99,7,2.8)
add('cableTray','low',146,-67,3.42,.25,.84,2.8+1.07)
for(const x of [144.42,147.58])add('pipeLeg','prop',x,-67,.18,1.07,.18,2.8)
for(const x of [143.42,148.58])add('junction','prop',x,-67,1.78,1.93,1.28,2.8)
for(const x of [136,124.5])add('duct','desk',x,-76,.94,.79,3.64,2.8)
add('duct','desk',146,-44,3.1,.77,.94)

// A working rainwater collection plant, antenna pads and inspection stations.
for(const x of [134,140])add('tank','prop',x,-40,4.6,5.8,4.6)
add('gauge','prop',144.18,-38,.67,1.53,.88)
add('uplink','prop',148.24,-76.4,.85,1.66,1.42,2.8)
add('beacon','prop',113.69,-76.5,1.45,4.5,1.45,2.8)
add('fanSwitch','prop',114.16,-31.4,.69,1.66,1.02)
add('irrigation','prop',152.8,-31.4,.76,1.25,1.62)
for(const [x,z] of [[146,-81],[131,-81],[121,-70]])add('dish','prop',x,z,3.84,4.7,3.84,2.8)
for(const x of [129.4,136.6])add('transmitter','prop',x,-68,4.3,2.12,2.1,2.8)

// Counters have a clear vault zone with a walkable aisle at each end.
for(const x of [111.6,120.4])add('glassWall','wall',x,-44.5,.13,3.76,19)
for(const z of [-54,-35])for(const x of [112.96,119.04])add('glassWall','wall',x,z,2.75,3.76,.13)
add('glassRoof','wall',116,-44.5,8.94,.1,19,4.38)
for(const z of [-48.5,-40.8])add('potting','desk',116,z,3.25,.83,.94)
for(const x of [112.28,119.72])for(const z of [-49.1,-39.9])add('plants','prop',x,z,1.06,1.23,7.9)
for(const x of [124,129,134,139]){
  for(const z of [-27,-34.8])add('flowers','obstacle',x,z,3.95,.76,1.85)
}
// A clean roll can connect both potting benches to the garden benches.
for(const x of [126,138])add('bench','desk',x,-31,.86,.69,2.75)
for(const x of [148.48,153.22])add('herbs','obstacle',x,-26.89,1.09,.91,4.59)
for(const x of [124.5,130,135.5])for(const z of [-58.9,-53.1,-47.3])
  add('greenRoof','obstacle',x,z,4.44,.74,4.8)
