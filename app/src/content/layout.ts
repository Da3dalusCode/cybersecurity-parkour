import type { Box, Point, Task } from '../game/types'

// Metres. The main loop is clockwise, starting on the sales floor looking north (-Z).
// Leave an ordinary walking aisle beside every obstacle. The stunts are Andrew's choice.
export const SPAWN: Point = [0, 0, 12.5]
export const CEILING = 4.25
export const DAIS = .64
export const WING_CEILING = 5.6
export const WING_SPAWN: Point = [6.25,0,17.1]
export const WING_TASKS: Task[] = [
  { title:'Pick up a dock pass',room:'Warehouse',point:[6.25,0,23.2],radius:1.24, fixtures:['reception'],
    done:'Dock pass issued',hint:'Vault the dispatch counter or go around.',camera:[9.44,3.56,19.32] },
  { title:'Start the PC rollout',room:'IT staging',point:[16.5,.64,23.2],radius:1.24, fixtures:['lectern','presentation'],
    done:'Imaging client PCs',hint:'Take the steps to the staging benches.',camera:[19.88,4.46,19.92] },
  { title:'Test the switches',room:'Network test',point:[16.5,1.28,35.5],radius:1.24, fixtures:['networkMat'],
    done:'All ports online',hint:'Vault the crates and slide under the roller bench.',camera:[20.08,5.05,35.71] },
  { title:'Scan the shipment',room:'Shipping',point:[-6.5,0,35.5],via:[[-6.5,0,46]],radius:1.24, fixtures:['scan'],
    done:'Shipment scanned',hint:'Carry the label through the loading door to the scanner.',camera:[-7.84,4.24,39.92] },
  { title:'Collect the manifest',room:'Receiving',point:[-6.5,0,23.2],radius:1.24, fixtures:['manifest'],
    done:'Manifest in hand',hint:'Slide under the sorting bench or run along the wall.',camera:[-8.56,4.29,21.81] },
  { title:'Confirm dispatch',room:'Warehouse',point:[6.25,0,23.2],radius:1.24, fixtures:['reception'],
    done:'Order dispatched',hint:'Chain the two vaults back to dispatch.',camera:[6.12,3.82,26.56] },
]
export const TASKS: Task[] = [
  {
    title: 'Pick up printout', room: 'Copy room', point: [0, 0, -11.6], radius: 1.35, fixtures:['printer'],
    hint: 'Sprint at the desks to vault, or take the aisle.',
    camera: [4.8, 3.65, -4.8],
  },
  {
    title: 'Grab a coffee', room: 'Break room', point: [16.5, 0, -11.6], radius: 1.35, fixtures:['counter'],
    hint: 'Jump beside the long wall to run over the bins.',
    camera: [18.8, 3.56, -6.55],
  },
  {
    title: 'Start the meeting', room: 'Conference room', point: [16.5, DAIS, 12.5], radius: 1.35, fixtures:['screen'],
    hint: 'Up the stairs. Jump onto the table and slide across.',
    camera: [20.65, 3.86, 13.7],
  },
  {
    title: 'Back to your desk', room: 'CTO office', point: [-6.53,0,12.5], radius: 1.04, fixtures:['ctoMain','ctoReturn'],
    hint: 'Go through the sliding door to Andrew’s office.',
    camera: [-4.65,3.42,10.04],
  },
]

// The art and the movement controller use this same inventory. Each box names
// the fixture it represents. Separate hulls preserve the gaps under furniture.
export const BOXES: Box[] = []
function box(label: string, kind: Box['kind'], x: number, bottom: number, z: number,
  w: number, h: number, d: number, ramp?: Box['ramp']) {
  const item: Box = { x, y: bottom + h * .5, z, w, h, d, kind, label, ramp }
  BOXES.push(item)
  return item
}
function wall(label: string, x1: number, z1: number, x2: number, z2: number) {
  box(label, 'wall', (x1 + x2) / 2, 0, (z1 + z2) / 2,
    Math.abs(x1 - x2) || .14, CEILING, Math.abs(z1 - z2) || .14)
}
function plant(x: number, z: number, y = 0) {
  box('planter', 'prop', x, y, z, .48, 1.24, .48)
}
function carton(x: number, z: number, count: number, floor = 0) {
  box('cartons', 'obstacle', x, floor, z, .55, .32 * count, .44)
}

box('floor', 'floor', 6, -.2, 2.2, 30, .2, 31.6)
box('ceiling', 'prop', 6, CEILING, 2.2, 30, .1, 31.6)
// The former west windows look into the studio. Two glazed passages
// connect the copy room and Support to the same floor in both directions.
for(const [from,to] of [[-13.7,-13.16],[-9.26,.36],[4.26,18.1]]){
  wall('glass',-9.07,from,-9.07,to)
}
wall('windows', 21.07, -13.7, 21.07, 18.1)
wall('north', -9, -13.67, 21, -13.67)
for (const [from,to] of [[-9,-3.65],[-.35,3.55],[8.95,11],[14.25,21]]) wall('south',from,18.07,to,18.07)

// Clear sightline from the starting position through the copy room doors.
wall('copy', -9, -6, -1.75, -6)
wall('copy', 1.75, -6, 6.6, -6)
for(const side of [-1,1]) box('door', 'prop', side*1.68, 0, -6.792, .15,3.3,1.56)
box('lintel','prop',0,3.34,-6,3.5,CEILING-3.34,.19)
wall('kitchen', 6.6, -6, 13.6, -6)
wall('kitchen', 19.4, -6, 21, -6)
wall('glass', 6.6, -9.15, 6.6, -6)
wall('glass', 7.5, -6, 7.5, -2.8)
wall('glass', 7.5, 1.4, 7.5, 3)
wall('glass', 7.5, 3, 13.6, 3)
wall('glass', 19.4, 3, 21, 3)
wall('glass', 11, 3, 11, 9.5)
wall('glass', 11, 15.5, 11, 18)
wall('glass', -5.25, -6, -5.25, 1)
wall('glass', -5.25, 4.25, -5.25, 9.65)
wall('glass', -9, 9.65, -4.10, 9.65)
wall('glass', -4.10, 9.65, -4.10, 11.18)
wall('glass', -4.10, 13.82, -4.10, 18)
box('officeTrack','prop',-4.10,3.285,12.5,.17,CEILING-3.285,2.64)

// Three clear hand plants, with the paper trays and monitors off to the sides.
export const VAULTS = [8, 3.3, -1.4]
for (const [i, z] of VAULTS.entries()) {
  const side = i === 1 ? -1 : 1
  const margin = i===0 ? .4 : 0
  box('desk', 'desk', (.18+margin*.5)*side, 0, z, 2.32+margin, .78, .90)
  if (i===0) box('monitor', 'prop', 1.477, .78, z - .163, .542, .5, .408)
}
export const STAFF = [
  // X, Z, direction facing along X, appearance
  [-2.31, 10.42, 1, 0], [2.41, 10.14, -1, 1],
  [-3.94, 5.38, 1, 2], [3.28, 4.68, 1, 3],
  [-3.23, -1.16, 1, 4], [3.08, -1.73, -1, 5],
  [-7.68, -3.3, 1, 11], [-7.65, 6.7, 1, 12],
  [6.65, 3.18, -1, 13],
] as const
export function partitionHeight(id: number) {
  return [1.18,1.24,1.104,1.29,1.215][id%5]
}
for (const [x, z, sign, id] of STAFF) {
  box('staff', 'prop', x, 0, z, .70, 1.45, .74)
  box('worktop', 'desk', x + sign * .77, 0, z, .92, .76, 2.06)
  box('display', 'prop', x + sign * .98, .76, z + sign * (id===0 ? -.645 : id===1 ? .3 : -.46), .23, .52, .64)
  box('divider', 'prop', x + sign * .35, 0, z - 1.06, 1.89, partitionHeight(id), .065)
}
plant(-4.44, -4.95)
plant(5.92, -4.96)
plant(-8.47, 10.153)
plant(7.05, 9.04)
box('files', 'obstacle', -8.46, 0, -1.02, .74, 1.06, 2.6)
box('files', 'obstacle', 5.94, 0, 8.12, .74, 1.06, 2.4)
carton(-6.04, 8.94, 2)
carton(-6.68, 8.94, 1)

// Reprographics and the long break room wall. A strip of uninterrupted wall
// remains clear above the bins so the outside line works in both directions.
box('printer', 'prop', 0, 0, -12.955, 1.43, 1.29, .97)
box('supply', 'prop', -6, 0, -12.95, 4.4, 2.15, .74)
for (const [x, z, count] of [[-2.25,-12.96,3],[-1.67,-12.96,2],[-2.28,-12.48,1],[3.1,-6.53,2],[3.7,-6.53,1]]) {
  carton(x, z, count)
}
box('sorter', 'desk', -5.76, 0, -9.72, 3.1, .88, 1.2)
for (const x of [8.5, 9, 9.5]) box('bin', 'obstacle', x, 0, -13.38, .47, .74, .40)
box('counter', 'obstacle', 17.42, 0, -13.19, 4.16, .925, .82)
box('uppers', 'prop', 17.42, 1.65, -13.41, 4.16, .87, .38)
box('fridge', 'prop', 20.12, 0, -13.09, .97, 2.06, .94)
box('microwaveWait', 'prop', 18.97, 0, -12.14, .57, 1.71, .49)
box('lunch', 'desk', 10.56, 0, -8.42, 2.3, .79, 1.16)
for (const x of [9.92, 11.2]) {
  for (const z of [-9.33, -7.51]) box('seat', 'obstacle', x, 0, z, .51, .93, .56)
}
plant(7.15, -6.68)
plant(20.03, -6.63)

// A parallel route through goods receiving with uneven loading pallets and
// parcels. The stairwell, like the ramp, also works as a gait / IK test lane.
for (const [i, count] of [1, 2, 3, 2, 3, 4].entries()) {
  box('pallet', 'stair', 11.1, 0, -3.7 + i * 1.08, 1.6, .155 * count, 1.08)
}
for (const [x, z, count] of [[8.5,-4.8,2],[8.5,-4.34,1],[12.6,-3.7,3],[12.6,-3.24,2],[8.55,1.8,2]]) {
  carton(x, z, count)
}
box('cart', 'desk', 16.5, 0, -2.15, 1.6, .88, .79)
for (let i = 0; i < 4; i++) {
  box('step', 'stair', 16.5, 0, 1.6 + i * .4, 5.8, DAIS / 4 * (i + 1), .4)
  for (const x of [13.588,19.412]) {
    box('guard', 'prop', x, 0, 1.6+i*.4, .085, .97+DAIS/4*(i+.5), .4)
  }
}
box('stage', 'floor', 16, 0, 10.5, 10, DAIS, 15)
box('slope', 'ramp', 9.5, 0, 12.5, 3, DAIS, 6, 'x')
box('table', 'desk', 16.5, DAIS, 8, 1.88, .76, 4.28)
export const MEETING = [
  [15.18,6.49,1,6], [15.18,8.53,1,7],
  [17.82,7.51,-1,8], [17.82,9.55,-1,9],
] as const
for (const x of [15.18, 17.82]) {
  for (const z of [6.49, 7.51, 8.53, 9.55]) {
    const occupied = MEETING.some(([px,pz]) => x===px && z===pz)
    box('boardSeat', occupied ? 'prop' : 'obstacle', x, DAIS, z, .65, occupied ? 1.45 : 1.1, .70)
  }
}
box('screen', 'prop', 16.5, DAIS, 14.09, 3.66, 2.57, .36)
plant(11.93, 4.21, DAIS)
plant(19.75, 15.06, DAIS)
box('standing', 'low', 5, 1.06, 12.5, .96, .105, 2.8)
for (const z of [11.27, 13.73]) box('leg', 'prop', 5, 0, z, .84, 1.06, .11)
box('shared', 'desk', 0, 0, 14.62, 2.5, .78, .96)
box('sharedScreen', 'prop', -.65, .78, 14.82, .7, .51, .23)
plant(9.4, 16.93)

// The CTO's corner office. Both leaves of the height-adjustable desk are
// supported by individual columns so a slide can travel underneath.
box('ctoMain','low',-7.76,1.077,12.54,.92,.091,3.74)
box('ctoReturn','low',-6.32,1.077,13.95,1.96,.091,.92)
for (const z of [10.851,14.229]) box('ctoLeg','prop',-7.76,0,z,.814,1.077,.118)
box('ctoEnd','prop',-5.526,0,13.95,.118,1.077,.812)
box('ctoScreens','prop',-7.842,1.168,12.5,.427,.589,2.01)
box('ctoFiles','prop',-6.674,0,17.577,3.484,.861,.683)
box('ctoSeat','obstacle',-8.13,0,15.722,.823,.946,.822)
plant(-4.779,17.325)
plant(-4.791,10.273)

// The warehouse shares its collision inventory with the original office.
// All three doorways are usable in either direction, including in free roam.
export const WING_START = BOXES.length
export const WING_ENTRIES = [[-3.65,-.35],[3.55,8.95],[11,14.25]] as const
for(const [x1,x2] of WING_ENTRIES) box('arch','prop',(x1+x2)/2,3.56,18,x2-x1,WING_CEILING-3.56,.16)
box('floor','floor',6,-.2,30,30,.2,24)
box('ceiling','prop',6,WING_CEILING,30,30,.1,24)
for(const [x,w] of [[-8.75,.5],[3.25,15.5],[17.875,6.25]])box('wingSouth','wall',x,0,42.07,w,WING_CEILING,.14)
box('wingEast','wall',21.07,0,30,.14,WING_CEILING,24)
box('wingWest','wall',-9.07,0,30,.14,WING_CEILING,24)

function partition(label: string,x: number,z1: number,z2: number) {
  box(label,'wall',x,0,(z1+z2)/2,.137,WING_CEILING,z2-z1)
}
function standing(x: number, y: number, z: number) {
  box('avStand','low',x,y+1.06,z,2.8,.105,.96)
  for (const dx of [-1.23,1.23]) box('avLeg','prop',x+dx,y,z,.11,1.06,.84)
}
function parcel(x: number,z: number,height: number,width=.74,depth=.66,y=0) {
  box('parcel','obstacle',x,y,z,width,height,depth)
}

// Warehouse entrance. The dispatch counter and staging area share the
// original office collision IDs for consistent replay and vaulting.
box('reception','desk',6.25,0,20.6,3.52,.94,.876)
box('guestBook','desk',-2.5,0,23.2,.866,.799,2.03)
box('bench','desk',2,0,23.2,.809,.719,2.37)
// The office doors face north. The shaft behind them fills the pier
// between the office aisles and continues up through the Warehouse ceiling.
export const OFFICE_SHAFT=box('officeShaft','wall',1.6,0,19.61,3.84,WING_CEILING,2.94)
export const OFFICE_DOOR={x:1.36,z:18}
export const LIFT_REVEAL=.38, LIFT_OPENING=2.38, LIFT_HEADER=2.96
for(const side of [-1,1]){
  // The legacy landing is slightly off centre between two open aisles.
  const edge=OFFICE_SHAFT.x+side*OFFICE_SHAFT.w/2
  const jamb=OFFICE_DOOR.x+side*LIFT_OPENING/2
  box('liftJamb','wall',(edge+jamb)/2,0,OFFICE_DOOR.z-LIFT_REVEAL/2,Math.abs(edge-jamb),CEILING,LIFT_REVEAL)
}
box('liftHeader','wall',OFFICE_DOOR.x,LIFT_HEADER,OFFICE_DOOR.z-LIFT_REVEAL/2,LIFT_OPENING,CEILING-LIFT_HEADER,LIFT_REVEAL)
plant(9.345,18.941)
box('supply','prop',-6.55,0,18.64,3.33,1.575,.756)
box('manifest','desk',-8.43,0,23.2,.946,.986,2.36)
box('tracking','prop',-8.43,.986,23.2,.184,.493,.658)
box('sofa','obstacle',4.11,0,26.445,2.82,.83,.96)
box('sofa','obstacle',4.11,0,29.344,2.82,.83,.96)
box('sideTable','obstacle',4.11,0,27.898,1.58,.46,.68)
box('island','desk',.71,0,28.26,1.153,.886,3.24)
box('bistro','prop',1.114,0,31.824,4.758,1.015,.748)
plant(7.98,25.736)
plant(7.947,31.975)
for(const z of [30.12,30.62,31.12]) box('returnBin','obstacle',10.708,0,z,.405,.742,.468)

// IT staging. The four tiers have an open center aisle, a chair row on
// each side, and a network test bench with a ramp out to the dispatch floor.
partition('trainingGlass',11,18,21.1)
// The freight car occupies the first bay behind the closed sliding doors.
// Model the deep jambs and lintel separately so the threshold is walkable.
export const FREIGHT_SHAFT=box('freightShaft','wall',12.39,0,27.36,2.92,WING_CEILING,4.12)
export const FREIGHT_FACE=FREIGHT_SHAFT.x-FREIGHT_SHAFT.w/2
const end=FREIGHT_SHAFT.z+FREIGHT_SHAFT.d/2
const jamb=(FREIGHT_SHAFT.d-LIFT_OPENING)/2
for(const side of [-1,1])box('liftJamb','wall',FREIGHT_FACE-LIFT_REVEAL/2,0,
  FREIGHT_SHAFT.z+side*(LIFT_OPENING+jamb)/2,LIFT_REVEAL,WING_CEILING,jamb)
box('liftHeader','wall',FREIGHT_FACE-LIFT_REVEAL/2,LIFT_HEADER,FREIGHT_SHAFT.z,LIFT_REVEAL,WING_CEILING-LIFT_HEADER,LIFT_OPENING)
partition('trainingWall',11,end,33.1)
partition('trainingGlass',11,37.9,42)
for(let i=0;i<4;i++) box('wingStep','stair',9.6+i*.4,0,23.2,.4,(i+1)*.16,4.2)
box('tier','floor',16,0,21.25,10,.64,6.5)
const rear=FREIGHT_SHAFT.x+FREIGHT_SHAFT.w/2
for(const [a,b,h,left] of [[24.5,25.3,.8,11],[25.3,28.1,.8,rear],[28.1,end,.96,rear],
  [end,32.1,.96,11],[32.1,33.1,1.12,11],[33.1,42,1.28,11]]) {
  box('tier','stair',(left+21)/2,0,(a+b)/2,21-left,h,b-a)
}
box('presentation','prop',16.744,.64,18.254,4.62,2.805,.421)
box('lectern','desk',16.49,.64,20.909,1.464,.967,.748)
box('trainingDesk','desk',16.5,.8,26.2,2.502,.78,.85)
standing(16.5,.96,30.8)
// Move the entire near bench, including the technician, to the window bay.
export const ATTENDEES = [[12.72,.64,20.899,7],[19.90,.96,30.557,9]] as const
for(const [center,width] of [[13.3,3.16],[19.32,2.44]]) {
  for(const [z,y] of [center<16?[20.18,.64]:[25.964,.8],[29.838,.96]]) {
    box('rowDesk','desk',center,y,z,width,.76,.678)
    for(const delta of [-.58,.58]) {
      const occupied=ATTENDEES.some(([px,py])=>Math.abs(px-center-delta)<.01 && Math.abs(py-y)<.01)
      box('studentChair',occupied?'prop':'obstacle',center+delta,y,z+.719,.584,occupied?1.45:1.07,.586)
    }
  }
}
for(const [x,w] of [[13.07,4.14],[19.45,3.1]]) box('balustrade','prop',x,1.28,33.22,w,.982,.087)
// Keep the diagonal from Network Test to the assembly door open.
export const NETWORK_BENCH_X=18.5
// The anti-static mat keeps the original check-in footprint under the
// switch end of the bench. Its top is flush with the staging deck.
box('networkMat','floor',16.5,1.26,37.743,3.182,.02,1.085)
box('studio','desk',NETWORK_BENCH_X,1.28,37.743,3.182,.944,1.085)
box('console','prop',NETWORK_BENCH_X,2.224,37.971,1.411,.556,.235)
plant(19.997,19.274,.64)
plant(20.026,40.927,1.28)
box('wingRamp','ramp',7.8,0,35.5,6.4,1.28,4.8,'x')
for(const [x,z] of [[17.66,39.416],[19.24,39.535]]) box('avCase','desk',x,1.28,z,1.42,.89,.772)
box('books','prop',17.96,1.28,41.547,5.67,1.641,.656)

// Dispatch. The clear wall lane bypasses the sorting table. Shelves, freight
// pallets and uneven parcels support more exploratory lines beyond the lap.
box('shippingWall','wall',-3.66,0,25.101,2.88,WING_CEILING,.148)
partition('shippingGlass',-1.39,25.101,29.342)
partition('shippingGlass',-1.39,31.366,33.004)
box('cart','desk',-6.5,0,25.95,1.6,.88,.79)
standing(-6.5,0,30.1)
for(const z of [28.52,29.08,29.64,30.2]) parcel(-8.765,z,.676,.408,.545)
box('freightRack','prop',-4.031,0,29.387,1.275,2.748,6.072)
box('scan','desk',-7.85,0,36.94,1.93,.942,.838)
box('dispatchCart','desk',1.8,0,35.5,.79,.88,1.6)
for(const [i,count] of [1,2,3,4,3,1].entries()) {
  box('freightPallet','stair',-2.31,0,26.133+i*1.113,1.49,.155*count,1.113)
}
box('freightRack','prop',.292,0,40.959,5.766,2.748,1.255)
box('freightRack','prop',7.858,0,41.008,5.377,2.748,1.255)
for(const [i,h] of [1.154,.87,.627].entries()) parcel(-4.23+i*1.08,39.095,h,1.059,1.21)
for(const [x,z,h] of [[-4.24,33.552,.61],[-3.35,33.616,.946],[-2.545,33.583,.452],
  [-.452,37.629,.649],[.356,37.61,1.038],[1.174,37.634,.789],[2.956,38.323,.49],[3.76,38.339,.878],
  [4.562,38.372,1.064],[5.36,38.353,.868],[7.288,39.645,1.332],[8.119,39.647,.944],[8.938,39.69,.555]]) {
  parcel(x,z,h)
}
