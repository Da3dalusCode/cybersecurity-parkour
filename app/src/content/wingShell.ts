import type { Group } from 'three'
import type { Art } from './finishes'
import type { SetBuilder } from './geometry'
import { clock, courtyardMaterials, groundLift, noticeboard, tree, whiteboard } from './architecture'
import {WING_CEILING as ceiling,FREIGHT_SHAFT,FREIGHT_FACE,LIFT_REVEAL,OFFICE_SHAFT,NETWORK_BENCH_X} from './layout'

const half=Math.PI/2, graphite='#394047', steel='#8e9292'

export function directory(m: SetBuilder,art: Art,face: string,w: number) {
  m.block(0,0,0,w+.036,w/4+.036,.041,'#a8a9a6','trim')
  m.label(0,0,.022,w,w/4,art.signs[face])
}

export function vestibule(s: SetBuilder,art: Art) {
  // These fit the solid wall piers between the three open passageways.
  s.block(6,4.288,-.021,30,.132,.121,'#b9afa4','trim')
  s.block(6,4.219,.033,30,.022,.066,'#928376','trim')
  noticeboard(s.at(-6.103,2.493,.019),art,2.36)
  clock(s.at(-8.047,2.633,.048))
  const safety=s.at(9.998,1.305,.023)
  safety.block(0,0,0,.492,.866,.049,'#a6a39d','trim')
  safety.block(0,0,.029,.438,.81,.013,'#61584e','trim')
  safety.can(-.031,-.031,.071,.099,.517,'#bd4631',1,12,'trim')
  safety.can(-.031,.257,.071,.099,.067,'#cc4b34',.348,12,'trim')
  safety.block(-.031,.015,.166,.117,.162,.013,'#eceadb','trim')
  safety.block(-.031,.071,.173,.105,.021,.007,'#b54229','trim')
  safety.block(.034,.297,.071,.173,.038,.044,graphite,'trim')
  safety.wire([[.083,.303,.071],[.144,.264,.071],[.159,.121,.071],[.114,-.124,.092]],.014,graphite,9,6,'trim')
  safety.block(0,.771,.007,.099,.176,.062,'#ae4434','trim')
  safety.block(0,.77,.039,.072,.011,.003,'#ecd2b2','trim')
}

function outside(m: SetBuilder,scene: Group,art: Art, east:boolean) {
  const vista=m.part()
  // The west courtyard now fits between the studio and the loading
  // bridge. Its two end buildings would intersect those new rooms.
  const inset=east?0:1
  // Separate the tree line and office buildings from the window frame. This
  // preserves parallax while approaching the glass or crossing the balcony.
  for(let j=inset;j<4-inset;j++){
    const x=(j-1.5)*9.52, height=2.7+Math.sin(j*12.87+1.04)*1.27
    const building=vista.at(x,height,-12.6+Math.sin(j*12.36)*.41)
    building.block(0,-6,0,8.87,12,.5,'#b7babc','trim')
    building.block(0,.07,0,9.063,.27,.743,'#e4dfd5','trim')
    building.block(-1,.482,0,3.48,.956,.61,'#adb1b0','trim')
    for(let k=0;k<3;k++){
      building.block(0,-1.28-k*2.697,.308,8.471,1.426,.127,'#567690','trim')
      building.block(0,-2.05-k*2.697,.379,8.56,.089,.15,'#dbd6ce','trim')
    }
    for(let k=-3;k<=3;k++)building.block(k*1.18,-4.037,.372,.09,7.08,.123,'#babcb9','trim')
  }
  for(let j=inset;j<7-inset;j++) {
    const seed=j*5+(east?3:8)
    const y=.967+.621*Math.cos(seed)
    tree(vista.at(3.697*(j-3),y,-7.84-.882*Math.sin(seed)),seed,y)
  }
  scene.add(vista.finish(east?'Staging courtyard':'Service courtyard',courtyardMaterials(art)))
}

export function windows(m: SetBuilder, scene: Group, art: Art, east:boolean) {
  const low=east?1.8:3.425, high=east?4.855:5
  const mid=(high+low)*.5, h=high-low
  outside(m,scene,art,east)
  m.block(0,low*.5,0,24,low,.14,east?'#e5dbcd':'#c9c9bd','trim')
  m.block(0,(high+ceiling)/2,0,24,ceiling-high,.14,east?'#c7c2ba':'#a8b2b0','trim')
  m.block(0,low,.038,24,.064,.287,'#d9d7cd','trim')
  m.plane(0,mid,-.022,24,h,'#daeafc','glass')
  for(const y of [low+.041,high-.048])m.block(0,y,.016,24,.083,.164,graphite,'trim')
  for(let i=0;i<=8;i++){
    const x=-12+i*3
    m.block(x,mid,.037,.079,h,.103,graphite,'trim')
    m.block(x,mid,.092,.023,h,.021,steel,'trim')
    if(i===8)break
    const bay=m.at(x+1.5,high,.097)
    if(east){
      const slats=5+(i*7%10)
      bay.block(0,0,0,2.966,.164,.141,'#ede4d1','trim')
      for(let j=0;j<slats;j++){
        bay.at(0,-.101-j*.086,0,0,.46).block(0,0,0,2.932,.013,.113,'#e4ddd3','trim')
      }
      for(const dx of [-1.05,1.05])bay.block(dx,-slats*.043,.042,.011,slats*.086,.01,steel,'trim')
      bay.block(0,-slats*.086-.089,.002,2.917,.033,.123,'#b3ac9f','trim')
    } else {
      for(const dx of [-.495,.495])bay.block(dx,-h/2,-.061,.045,h,.058,graphite,'trim')
      bay.block(0,-h/2,-.062,3,.048,.051,graphite,'trim')
    }
  }
  if(east) {
    for(let j=0;j<8;j++)m.block(-10.5+j*3,1.05,.067,2.955,.174,.041,'#a7947d','trim')
  }else{
    // The landing zone below the clerestory stays flush for wall running.
    m.block(0,.438,.07,24,.876,.009,'#778489','trim')
    m.block(0,.917,.07,24,.079,.013,'#d59950','trim')
    m.block(0,.082,.078,24,.164,.027,'#50595b','trim')
    for(let i=0;i<9;i++)m.block(0,1.096+i*.266,.071,24,.008,.003,'#b2b4a9','trim')
    for(let i=0;i<6;i++){
      const panel=m.at((i-2.5)*4,2.71,.077)
      panel.block(0,0,0,1.09,.119,.029,'#838a83','trim')
      panel.block(0,-.026,.022,.894,.053,.019,'#f7ecdb','light')
    }
    directory(m.at(4.09,2.114,.078),art,'RECEIVING',1.773)
    directory(m.at(-5.312,2.116,.078),art,'DISPATCH',1.71)
  }
}

export function rearWall(m:SetBuilder,art:Art,w:number){
  m.block(0,ceiling*.5,0,w,ceiling,.14,'#d6cfc3','trim')
  m.block(0,.623,.074,w,1.246,.011,'#918f84','trim')
  m.block(0,1.284,.074,w,.074,.013,'#a99e90','trim')
  m.block(0,.066,.083,w,.132,.031,graphite,'trim')
  if(w<1)return
  for(let i=0;i<Math.floor(w/3);i++){
    const x=i*3-(Math.floor(w/3)-1)*1.5
    m.block(x,4.532,.085,2.92,.832,.036,'#b8bcc0','trim')
    m.block(x,4.532,.106,2.83,.748,.016,'#dae8ef','light')
  }
  if(w>10){
    directory(m.at(9.75,4.88,.098),art,'LOADING  BAY',2.66)
    const racks=m.at(-9.625,0,.098)
    directory(racks.at(0,5.077,0),art,'RACK ASSEMBLY',3.39)
    for(const side of [-1,1]){
      racks.block(side*1.952,2.94,0,.154,3.32,.141,'#24534e','trim')
      racks.block(side*1.952,2.94,.072,.05,3.32,.014,'#97ffdf','light')
    }
    racks.block(0,4.64,0,4.05,.079,.15,'#97ffdf','light')
  }
}

// The two shafts run from the warehouse floor up to the high bay ceiling.
const ink='#273e4b',amber='#ffad36'
function shaft(s:SetBuilder,width:number,depth:number){
  s.block(0,ceiling/2,0,width,ceiling,depth,'#617782','trim')
  for(const side of [-1,1]){
    const wall=s.at(side*width/2,0,0,side*half)
    const panel=depth/3
    for(let j=-1;j<=1;j++){
      const leaf=wall.at(j*panel,0,.006)
      leaf.block(0,2.972,0,panel-.017,4.946,.019,j?'#516a76':'#597582','trim')
      for(const y of [1.544,4.082])leaf.block(0,y,.01,panel-.033,.029,.016,ink,'trim')
    }
    for(const end of [-1,1])wall.block(end*(depth/2-.054),ceiling/2,.016,.108,ceiling,.062,ink,'trim')
    wall.block(0,.181,.032,depth,.362,.066,ink,'trim')
    wall.block(0,1.13,.023,depth-.215,.112,.043,amber,'trim')
    wall.block(0,4.74,.026,depth-.123,.566,.038,ink,'trim')
    for(let k=-3;k<=3;k++)wall.block(0,4.74+k*.073,.048,depth-.202,.034,.021,'#7f8e92','trim')
  }
}

export function liftCores(s:SetBuilder,art:Art){
  const freight=FREIGHT_SHAFT,office=OFFICE_SHAFT
  shaft(s.at(office.x,0,office.z,Math.PI),office.w,office.d)
  // The office doors are on the opposite side. Fit the outbound schedule
  // to the back of that shaft, keeping the passageways on both sides open.
  const notice=s.at(office.x,0,office.z+office.d/2)
  notice.block(0,.173,.014,office.w,.346,.044,graphite,'trim')
  notice.block(0,1.13,.014,office.w-.224,.112,.044,amber,'trim')
  notice.block(0,3.688,.013,office.w,.074,.033,ink,'trim')
  for(const dx of [-1,1]){
    notice.block(dx*1.863,ceiling/2,.018,.11,ceiling,.055,ink,'trim')
    notice.block(dx*1.863,.6,.049,.11,1.2,.052,amber,'trim')
  }
  notice.bevel(0,2.254,.035,2.371,.938,.07,.023,graphite,'trim')
  notice.label(0,2.254,.072,2.308,.877,art.signs.timetable)
  notice.block(0,3.518,.106,2.477,.083,.242,ink,'trim')
  notice.block(0,3.473,.173,2.3,.015,.089,'#fff1ce','light')

  shaft(s.at(freight.x,0,freight.z,-half),freight.d,freight.w)
  const door=s.at(FREIGHT_FACE,0,freight.z,-half)
  groundLift(door,art,amber)
  for(const side of [-1,1]){
    door.block(side*(freight.d/2-.04),ceiling/2,LIFT_REVEAL+.016,.084,ceiling,.047,graphite,'trim')
    door.block(side*(freight.d/2-.04),.6,LIFT_REVEAL+.033,.082,1.2,.045,amber,'trim')
    for(const y of [.42,.61,.8])door.block(side*.535,y,.073,.992,.059,.013,'#767e7d','trim')
  }
  const front=door.at(0,0,LIFT_REVEAL)
  directory(front.at(0,3.623,.026),art,'lift',2.346)
  for(const y of [4.159,5.456])front.block(0,y,.018,freight.d,.057,.041,steel,'trim')
  for(const side of [-1,1])front.block(side*1.466,4.809,.013,.081,1.26,.038,steel,'trim')
  const landing=s.at(freight.x,0,freight.z-freight.d/2,Math.PI)
  directory(landing.at(0,2.788,.035),art,'ELEVATOR  →',2.372)
  const rear=s.at(freight.x+freight.w/2,0,freight.z,half)
  rear.block(0,1.13,.017,freight.d-.017,.112,.04,amber,'trim')
  rear.block(0,3.818,.018,freight.d,.061,.042,ink,'trim')
  whiteboard(rear.at(0,2.442,.044),art)
  clock(rear.at(0,4.439,.045))
}

export function acousticWall(m:SetBuilder,art:Art,width:number) {
  m.block(0,ceiling/2,0,.137,ceiling,width,'#71888e','trim')
  const hall=m.at(-.072,0,0,-half)
  hall.block(0,.073,.023,width,.146,.031,graphite,'trim')
  hall.block(0,3.984,.02,width,.112,.081,'#b9aa90','trim')
  directory(hall.at(-.64,1.69,.026),art,'RECYCLING',1.684)
  hall.label(.852,1.716,.014,.571,.732,art.signs.poster)
  const side=m.at(.083,0,0,half)
  for(let i=0;i<22;i++)side.block((i-10.5)*.165,3.157,0,.124,4.729,.036,i%3?'#6e828a':'#81969b','trim')
}

export function rigging(s: SetBuilder,art: Art) {
  // Exposed ventilation, overhead trusses and staging area work lights.
  for(const x of [-7.191,-2.741]) {
    const duct=s.at(x,5.031,33.491,0,half)
    duct.can(0,0,0,.192,16.744,'#adb3b3',1,12,'trim')
    for(let j=-4;j<=4;j++){
      duct.can(0,j*1.868,0,.207,.062,'#697476',1,12,'trim')
      duct.block(0,j*1.868,-.349,.066,.077,.44,'#646e73','trim')
    }
  }
  for(let j=0;j<6;j++){
    const z=25.49+j*2.89
    s.block(-4.83,5.301,z,8.296,.139,.133,'#525a5c','trim')
    s.block(-4.83,4.697,z,4.381,.106,.271,'#838988','trim')
    s.block(-4.83,4.632,z,4.279,.032,.198,'#fcfcf7','light')
    for(const x of [-6.612,-3.053])s.block(x,5.016,z,.017,.584,.017,graphite,'trim')
  }
  for(let j=0;j<15;j++) {
    const x=-.128+.637*j
    const start=x<OFFICE_SHAFT.x+OFFICE_SHAFT.w/2?OFFICE_SHAFT.z+OFFICE_SHAFT.d/2:18.345
    s.block(x,5.113,(start+28.079)/2,.139,.367,28.079-start,'#64737c','trim')
  }
  for(const z of [19.408,22.51,26.981]){
    const start=z<OFFICE_SHAFT.z+OFFICE_SHAFT.d/2?OFFICE_SHAFT.x+OFFICE_SHAFT.w/2:-.496
    s.block((start+9.172)/2,5.361,z,9.172-start,.152,.097,graphite,'trim')
  }
  for(const x of [2.608,5.445,8.473]){
    const pendant=s.at(x,4.247,27.896)
    pendant.can(0,.785,0,.014,1.197,graphite,1,6,'trim')
    pendant.can(0,.127,0,.337,.243,'#426366',.55,16,'trim')
    pendant.can(0,.007,0,.311,.018,'#fff3d1',1,16,'light')
  }
  const sign=s.at(NETWORK_BENCH_X,4.601,37.94,Math.PI)
  directory(sign,art,'NETWORK TEST',2.999)
  for(const side of [-1,1])sign.block(side*1.09,.628,0,.039,.738,.04,graphite,'trim')
  for(let j=0;j<6;j++){
    const z=20.473+j*3.361
    const left=Math.abs(z-FREIGHT_SHAFT.z)<FREIGHT_SHAFT.d/2?FREIGHT_SHAFT.x+FREIGHT_SHAFT.w/2:11.071
    const width=20.981-left
    const panel=s.at(left+width/2,5.347,z)
    panel.block(0,0,0,width,.142,.159,'#877c72','trim')
    panel.block(0,-.059,0,width-1.246,.056,.113,'#fff7e9','light')
  }
  const board=s.at(5.79,4.108,25.67,Math.PI)
  board.block(0,0,0,4.834,.519,.092,'#4b4d4e','trim')
  for(const x of [-1.974,1.974])board.block(x,.844,0,.024,1.398,.024,graphite,'trim')
  for(const [i,label] of ['←  STAGING','lifts','SHIPPING  →'].entries()) {
    board.label((i-1)*1.586,0,.048,1.561,.403,art.signs[label])
  }
}
