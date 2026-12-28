import type { Group } from 'three'
import type { Art } from './finishes'
import type { SetBuilder } from './geometry'
import { clock, courtyardMaterials, noticeboard, tree, whiteboard } from './architecture'
import { WING_CEILING as ceiling } from './layout'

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
  const panel=s.at(1.601,0,0)
  panel.block(0,2.057,.004,3.758,4.114,.029,'#876c58','trim')
  for(let j=-12;j<=12;j++){
    panel.block(j*.15,2.057,.038,.121,4.114,.046,
      ['#cba17c','#ba9572','#c29972','#b98d68'][(j+12)%4],'trim')
  }
  const screen=panel.at(0,2.209,.09)
  screen.bevel(0,0,0,2.089,.856,.061,.023,graphite,'trim')
  screen.label(0,0,.032,2.023,.787,art.signs.timetable)
  screen.block(.943,-.41,.032,.038,.007,.004,'#9ad994','light')
  for(const side of [-1,1])panel.block(side*1.86,2.055,.069,.059,4.112,.025,'#b5996d','trim')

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
  // Separate the tree line and office buildings from the window frame. This
  // preserves parallax while approaching the glass or crossing the balcony.
  for(let j=0;j<4;j++){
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
  for(let j=0;j<7;j++) {
    const seed=j*5+(east?3:8)
    const y=.967+.621*Math.cos(seed)
    tree(vista.at(3.697*(j-3),y,-7.84-.882*Math.sin(seed)),seed,y)
  }
  scene.add(vista.finish(east?'Training courtyard':'Service courtyard',courtyardMaterials(art)))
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

function rollDoor(m: SetBuilder,art: Art) {
  m.block(0,1.936,0,5.11,3.839,.046,'#676d70','trim')
  for(let i=0;i<22;i++) {
    const slat=m.at(0,.122+i*.167,.046)
    slat.block(0,0,0,4.738,.164,.038,i%2 ? '#979da0' : '#a2a7a7','trim')
    slat.block(0,.071,.019,4.728,.009,.012,'#c4c8c6','trim')
  }
  m.block(0,3.852,.01,5.159,.34,.151,graphite,'trim')
  m.block(0,.051,.04,4.89,.101,.08,'#47494a','trim')
  for(const side of [-1,1]){
    const guide=m.at(2.453*side,0,.046)
    guide.block(0,1.883,0,.162,3.766,.071,graphite,'trim')
    guide.block(0,.681,.036,.162,1.362,.009,'#dc9f48','trim')
    for(let j=0;j<7;j++)guide.at(0,.115+j*.184,.042,0,0,.416*side).block(0,0,0,.156,.082,.008,graphite,'trim')
  }
  for(const x of [-1.479,-.496,.496,1.479]){
    m.bevel(x,1.788,.056,.767,.377,.031,.015,graphite,'trim')
    m.block(x,1.788,.075,.711,.325,.006,'#657b88','trim')
    m.block(x,1.888,.08,.699,.08,.008,'#bbced5','trim')
  }
  directory(m.at(0,3.836,.102),art,'LOADING  BAY',1.86)
  m.label(-3.042,2.766,.031,.637,.637,art.signs.bay)
  m.block(-2.933,1.267,.033,.19,.417,.067,steel,'trim')
  for(const y of [1.19,1.346]) m.at(-2.933,y,.078,0,half).can(0,0,0,.046,.036,y>1.2?'#628863':'#b55235',1,8,'trim')
}

export function rearWall(m: SetBuilder,art: Art) {
  m.block(0,ceiling*.5,0,30,ceiling,.14,'#d6cfc3','trim')
  m.block(0,.623,.074,30,1.246,.011,'#918f84','trim')
  m.block(0,1.284,.074,30,.074,.013,'#a99e90','trim')
  m.block(0,.066,.083,30,.132,.031,graphite,'trim')
  for (let j=0;j<6;j++) {
    const band=m.at(-13.5+j*5,4.528,.085)
    band.block(0,0,0,4.663,.947,.036,'#b8bcc0','trim')
    for(let k=0;k<4;k++){
      band.block(-1.708+1.14*k,0,.022,1.108,.85,.019,'#dae8ef','light')
    }
  }
  rollDoor(m.at(11.147,0,.097),art)
  directory(m.at(-10.171,3.737,.098),art,'AV  EQUIPMENT',1.808)
}

export function acousticWall(m: SetBuilder,art: Art) {
  m.block(0,ceiling*.5,0,.137,ceiling,7.8,'#8e7866','trim')
  const hall=m.at(-.072,0,0,-half)
  hall.block(0,2.211,0,7.779,4.422,.007,'#527273','trim')
  hall.block(0,.073,.023,7.795,.146,.031,graphite,'trim')
  hall.block(0,3.984,.02,7.81,.112,.081,'#b9aa90','trim')
  directory(hall.at(-1.84,3.363,.032),art,'lift',1.737)
  directory(hall.at(1.117,1.69,.026),art,'RECYCLING',1.684)
  hall.label(2.852,1.716,.014,.571,.732,art.signs.poster)
  const side=m.at(.083,0,0,half)
  for(let i=0;i<47;i++) {
    const x=(i-23)*.165
    side.block(x,3.157,0,.124,4.729,.036,i%3 ? '#b68862' : '#ad8259','oak')
  }
  for(let i=0;i<4;i++)side.block((i-1.5)*1.79,4.61,.048,1.573,.758,.072,'#78736e','fabric')
  whiteboard(side.at(.118,2.381,.061),art)
  clock(side.at(-2.61,3.116,.085))
}

export function rigging(s: SetBuilder,art: Art) {
  // Exposed ventilation in shipping, suspended timber baffles in the lobby,
  // and a short-throw projector over the unobstructed center of the lecture hall.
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
    s.block(-.128+.637*j,5.113,23.212,.139,.367,9.734,'#ad835e','trim')
  }
  for(const z of [19.408,22.51,26.981]){
    s.block(4.338,5.361,z,9.668,.152,.097,graphite,'trim')
  }
  for(const x of [2.608,5.445,8.473]){
    const pendant=s.at(x,4.247,27.896)
    pendant.can(0,.785,0,.014,1.197,graphite,1,6,'trim')
    pendant.can(0,.127,0,.337,.243,'#426366',.55,16,'trim')
    pendant.can(0,.007,0,.311,.018,'#fff3d1',1,16,'light')
  }
  const projector=s.at(16.496,4.941,23.741,Math.PI)
  projector.can(0,.342,0,.047,.731,graphite,1,10,'trim')
  projector.bevel(0,0,0,.734,.215,.451,.04,'#ece9e2','trim')
  projector.at(.221,0,.218,0,half).can(0,0,0,.087,.079,graphite,1,16,'trim')
  projector.at(.221,0,.262,0,half).can(0,0,0,.065,.012,'#e6f2ff',1,16,'light')
  for(let j=0;j<7;j++)projector.block(-.108,j*.018-.054,.228,.309,.009,.009,graphite,'trim')
  for(let j=0;j<6;j++){
    const panel=s.at(16.026,5.347,20.473+j*3.361)
    panel.block(0,0,0,9.91,.142,.159,'#877c72','trim')
    panel.block(0,-.059,0,8.664,.056,.113,'#fff7e9','light')
  }
  const board=s.at(5.79,4.108,25.67,Math.PI)
  board.block(0,0,0,4.834,.519,.092,'#4b4d4e','trim')
  for(const x of [-1.974,1.974])board.block(x,.844,0,.024,1.398,.024,graphite,'trim')
  for(const [i,label] of ['←  TRAINING','lifts','SHIPPING  →'].entries()) {
    board.label((i-1)*1.586,0,.048,1.561,.403,art.signs[label])
  }
}
