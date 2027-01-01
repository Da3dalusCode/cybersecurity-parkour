import {furnishClientOffices} from './clientOffices'
import {
  CanvasTexture,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,PlaneGeometry,
  RepeatWrapping,SRGBColorSpace
} from 'three'
import {SetBuilder} from './geometry'
import {furnishPrivateSuite} from './privateSuite'
import {BAYS,CAFE_TABLES,DIVIDERS,EXEC_BOXES,HEIGHT,PERIMETER,PLANTS,WEST} from './executiveLayout'
import {clock,noticeboard,whiteboard} from './architecture'
import {enclosedLift} from './elevator'
import {EXEC_LIFT} from './liftLayout'
import {lightExecutiveFloor} from './lighting'
import {mug,plant,potted,softSeat,stack} from './furniture'
import type {Art} from './finishes'

const pi=Math.PI, half=pi*.5
const walnut='#926048', dark='#402e29', brass='#e1bc7b', trim='#3a3c42', green='#234849'

function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,repeat=false){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d')!)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  if(repeat)map.wrapS=map.wrapT=RepeatWrapping
  return map
}

function surface(room:Group,mat:MeshLambertMaterial|MeshBasicMaterial,x:number,y:number,z:number,w:number,h:number,yaw=0,floor=false){
  const geo=new PlaneGeometry(w,h)
  if(floor){
    geo.rotateX(-half)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/3,uv.getY(i)*h/3)
  }
  const p=new Mesh(geo,mat)
  p.rotation.y=yaw;p.position.set(x,y,z)
  p.receiveShadow=true
  room.add(p)
  return p
}

function officeCabinet(m:SetBuilder,w:number,h:number,d:number){
  const n=Math.max(1,Math.round(w/1.28))
  m.block(0,h*.48,0,w-.035,h*.96,d-.03,'#464649')
  m.bevel(0,h-.031,0,w,.062,d,.012,walnut,'oak')
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const a=m.at((i+.5)*w/n-w/2,(j+.5)*(h-.12)/3+.05,d/2)
    a.bevel(0,0,0,w/n-.045,(h-.15)/3,.04,.009,'#cdc7b9')
    a.block(0,.04,.045,.223,.024,.046,trim)
    a.block(-.305,.008,.025,.15,.07,.008,'#fff8da')
    a.block(-.312,.014,.032,.108,.012,.006,'#695f57')
  }
}

function glazing(m:SetBuilder,w:number,h:number){
  m.block(0,h/2,0,w,h,.045,'#8caebb','glass')
  for(const y of [.12,h-.07])m.block(0,y,0,w,.13,.145,trim,'trim')
  const n=Math.ceil(w/2.33)
  for(let i=0;i<=n;i++)m.block(w*(i/n-.5),h/2,0,.054,h,.128,trim,'trim')
  for(const y of [1.15,1.229])m.block(0,y,0,w,.032,.048,'#e4edf1','glass')
  m.block(0,1.408,0,w,.248,.048,'#e4edf1','glass')
}

function landscape(frame:SetBuilder){
  frame.bevel(0,0,0,2.4,1.32,.08,.028,dark,'oak')
  frame.block(0,0,.046,2.28,1.2,.016,'#f5e9d7')
  frame.block(0,0,.06,2.08,1,.02,'#8db3ba')
  frame.at(.52,.18,.078,0,half).can(0,0,0,.19,.012,'#ffd596',1,32)
  for(let i=0;i<3;i++)for(let j=0;j<16;j++){
    const x=(j-7.5)*.13
    const h=.54-i*.14+.085*Math.sin(x*4+i*1.82)
    frame.block(x,(h-1)/2,.09+.014*i,.13,h,.012,['#698288','#486669','#28494b'][i])
  }
}

function windows(m:SetBuilder,w:number,rand:()=>number){
  const n=Math.round(w/2.4),bay=w/n
  m.block(0,.37,0,w,.74,.2,'#e0dacf','trim')
  m.block(0,.765,.055,w,.065,.33,'#b38a64','oak')
  m.block(0,HEIGHT-.19,0,w,.38,.2,'#dcd6c9','trim')
  m.block(0,2.62,0,w,3.72,.035,'#8caebb','glass')
  for(let i=0;i<=n;i++){
    const frame=m.at(i*bay-w/2,0,0)
    frame.block(0,2.62,0,.068,3.71,.148,trim,'trim')
    if(i===n)break
    const section=frame.at(bay/2,0,.094)
    const drop=i%7===3?1.57:i%4===2?.88:.42
    for(let y=4.44;y>4.44-drop;y-=.113)
      section.at(0,y,0,0,.51).block(0,0,0,bay-.04,.097,.026,'#c8c5be','trim')
    section.block(0,4.37-drop,.01,bay-.04,.046,.06,'#8e9297','trim')
  }
  for(let i=0;i<w-3;i+=7.2){
    const h=rand()*13+1
    const building=m.at(i+3.5-w/2,0,-14-rand()*12)
    building.block(0,h-10,0,6.9,20,5,'#bdc6cf','trim')
    building.block(.35,h+.49,.38,3.63,1,2.2,'#9ca6af','trim')
    for(let y=h-1.3;y>-4;y-=2.14){
      building.block(0,y,2.54,6.73,1.26,.05,'#71899c','trim')
      for(const x of [-2.4,0,2.4])building.block(x,y,2.58,.075,1.28,.04,'#aeb7be','trim')
    }
  }
}

function ceilings(m:SetBuilder){
  const top=m.at(0,HEIGHT,0)
  for(const [x,z,w,d] of BAYS){
    top.block(x,.06,z,w,.12,d,'#d4d1cb','trim')
    for(let i=x-w/2+1.5;i<x+w/2;i+=1.5)top.block(i,-.012,z,.021,.031,d,'#a8a6a3','trim')
    for(let j=z-d/2+1;j<z+d/2;j++)top.block(x,-.014,j,w,.031,.022,'#aeaaa6','trim')
  }
  for(let x=3;x<82;x+=6)for(let z=2;z<(x<40?70:61);z+=4){
    if((z>55&&x<27)||(x<12&&z<14))continue
    const lamp=top.at(x,0,z)
    lamp.block(0,-.078,0,2.04,.13,.988,'#a6a5a2','trim')
    lamp.block(0,-.151,0,1.92,.025,.88,'#fffbf5','light')
  }
  // A canopy of timber slats breaks up the ceiling over the seating group.
  top.block(11,-.1,63,16,.2,12,dark,'trim')
  for(let i=-32;i<=32;i++)top.block(11+i*.24,-.245,63,.145,.15,11.96,'#bd885e','trim')
  for(const x of [5.5,16.5,25])for(const z of [60,65.5]){
    const lamp=top.at(x,0,z)
    lamp.can(0,-.48,0,.019,.96,trim)
    lamp.can(0,-.946,0,.077,.25,brass)
    lamp.can(0,-1.15,0,.5,.27,green,.47,28)
    lamp.can(0,-1.29,0,.48,.03,'#fff2ca',1,28,'light')
    lamp.can(0,-1.266,0,.505,.033,brass,1,28)
  }
}

// These signs sit on the lintels and read from both approaches. Leave the
// middle of each opening clear for the chase camera and the sight line ahead.
function entrance(room:Group,m:SetBuilder,x:number,z:number,yaw:number,w:number,name:string){
  const frame=m.at(x,0,z,yaw)
  const h=3.61
  frame.block(0,(HEIGHT+h)/2,0,w,HEIGHT-h,.22,'#e2dcd2','trim')
  for(const side of [-1,1])frame.block(side*(w/2-.031),h/2,0,.076,h,.225,walnut,'oak')
  frame.block(0,h-.02,0,w,.08,.234,walnut,'oak')
  const map=texture(768,160,c=>{
    c.fillStyle=green;c.fillRect(0,0,768,160)
    c.fillStyle=brass;c.fillRect(0,149,768,11)
    c.textAlign='center';c.fillStyle='#faf6e9'
    c.font='bold 76px Arial';c.fillText(name,384,102,704)
  })
  const mat=new MeshBasicMaterial({map})
  for(const side of [-1,1]){
    surface(room,mat,WEST+x+Math.sin(yaw)*side*.123,h+.433,z+Math.cos(yaw)*side*.123,
      2.61,.544,yaw+(side<0?pi:0))
  }
}

function commons(m:SetBuilder,art:Art){
  softSeat(m.at(17,0,64,-half))
  softSeat(m.at(15.02,0,66.58,pi))
  const table=m.at(17,0,66.58)
  table.can(0,.261,0,.27,.522,walnut,.88,24,'oak')
  table.can(0,.532,0,.48,.056,'#f3dfbd',1,32)
  plant(table.at(.12,.56,.11))
  mug(table.at(-.25,.56,-.16),green)
  for(const x of CAFE_TABLES){
    const cafe=m.at(x,0,52.6)
    cafe.can(0,.028,0,.434,.05,trim,1,24)
    cafe.can(0,.398,0,.083,.71,trim)
    cafe.can(0,.735,0,.82,.07,'#c8986b',1,36,'oak')
    for(const side of [-1,1]){
      const chair=cafe.at(0,0,side*1.24,side>0?pi:0)
      chair.bevel(0,.458,0,.58,.09,.51,.042,green,'fabric')
      chair.bevel(0,.816,-.231,.58,.574,.085,.036,green,'fabric')
      for(const a of [-1,1])for(const b of [-1,1])chair.can(a*.22,.22,b*.18,.027,.44,walnut)
      mug(cafe.at(side*.192,.77,side*.557),side>0?'#f6f2db':green)
    }
    plant(cafe.at(0,.77,0))
  }
  // The kitchen forms a back wall to the commons. The long end of the
  // island has a clear overhang, keeping the first two vaults readable.
  const island=m.at(25,0,62.38,-half)
  island.block(0,.434,0,6.06,.862,.79,walnut,'oak')
  for(let i=-23;i<=23;i++)island.block(i*.128,.444,.416,.073,.846,.058,'#bd8860','oak')
  island.bevel(0,.898,0,6.24,.078,1.1,.024,'#f3ead4')
  plant(island.at(-2.69,.937,0))
  for(const u of [-2.42,-.95]){
    const seat=island.at(u,0,1.02)
    seat.can(0,.034,0,.253,.065,trim,1,20)
    seat.can(0,.36,0,.04,.65,brass)
    seat.can(0,.673,0,.25,.11,green,1,24)
    mug(island.at(u,.937,.24),'#fff9dc')
  }
  stack(island.at(-.42,.937,-.11,.21),art,.043)
  officeCabinet(m.at(22,0,50.1),5.16,1.41,1.46)
  const kitchen=m.at(21.08,0,47.58)
  officeCabinet(kitchen.at(.61,0,0),7.88,.94,.98)
  for(let i=-3;i<=4;i++){
    const unit=kitchen.at(.13+i*.98,2.13,-.19)
    unit.block(0,0,0,.967,.94,.54,walnut,'oak')
    unit.block(-.385,-.24,.3,.036,.28,.046,brass)
    unit.block(0,-.475,.22,.91,.021,.056,'#fff6d7','light')
  }
  kitchen.bevel(-3.96,1.12,0,1.17,2.24,.98,.032,'#a4b1b6')
  for(const side of [-1,1]){
    kitchen.block(-3.96+side*.079,1.3,.54,.034,.61,.065,trim)
    kitchen.block(-3.96+side*.83,.96,0,.028,.035,.81,trim)
  }
  kitchen.block(-3.96,1.12,.495,.015,2.17,.011,trim)
  kitchen.bevel(-1.8,1.184,0,.79,.488,.58,.034,'#727878')
  kitchen.block(-1.88,1.176,.303,.54,.327,.022,'#242931')
  kitchen.block(-1.5,1.28,.303,.111,.064,.024,'#cce7de','light')
  for(const u of [.18,.4,.62])mug(kitchen.at(u,.94,.18),'#f8f4e6')
  plant(kitchen.at(3.9,.94,.14))
  landscape(m.at(26.88,2.21,54.3,-half))
}

export function createExecutive(art:Art){
  const room=new Group()
  room.name='02 · Executive floor'
  const shell=new SetBuilder(), furniture=new SetBuilder()
  let seed=3871
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const carpet=texture(512,512,c=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.save();c.translate(i*64+32,j*64+32)
      c.fillStyle=['#7d868b','#81898d','#7b8387','#7c8488'][(i+j*3)%4]
      c.fillRect(-32,-32,64,64)
      if((i+j)%2)c.rotate(half)
      for(let k=-32;k<32;k++){
        c.fillStyle=rand()<.5?'#f0e3d915':'#222b3b22';c.fillRect(k,-32,1,64)
      }
      c.restore()
    }
    const p=c.getImageData(0,0,512,512)
    for(let i=0;i<p.data.length;i+=4){
      const n=27*(rand()-.5);p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n
    }
    c.putImageData(p,0,0)
  },true)
  const rug=new MeshLambertMaterial({map:carpet,color:'#e1dde2'})
  lightExecutiveFloor(rug,EXEC_BOXES)
  for(const [x,z,w,d] of BAYS)surface(room,rug,WEST+x,0,z,w,d,0,true)
  const m=shell.at(WEST,0,0)
  for(const [x,z,w,yaw] of PERIMETER)windows(m.at(x,0,z,yaw),w,rand)
  for(const {x,z,w,d,label} of DIVIDERS){
    const section=shell.at(x,0,z,d>w?half:0)
    const width=Math.max(w,d)
    if(label==='partition')glazing(section,width,HEIGHT)
    else{
      section.block(0,HEIGHT/2,0,width,HEIGHT,.14,'#e0dacf','trim')
      section.block(0,.086,0,width,.172,.19,trim,'trim')
      section.block(0,HEIGHT-.11,0,width,.22,.18,'#c6beb3','trim')
    }
  }
  // Staff boards face the working aisles. A clock and the whiteboard
  // distinguish the front of the classroom from the rows in Support.
  const support=m.at(21.9,2.05,46.88,pi)
  noticeboard(support.at(-3.64,0,0),art,3.63)
  whiteboard(support.at(.24,0,0),art)
  clock(support.at(2.15,.36,0))
  landscape(support.at(5,.12,0))
  const classroom=m.at(50.14,2.08,13.86,half)
  classroom.block(0,0,-.034,9.81,3.9,.058,'#597e87','fabric')
  whiteboard(classroom.at(-3.14,0,.03),art)
  whiteboard(classroom.at(3.14,0,.03),art)
  classroom.bevel(0,0,.046,3.37,1.96,.09,.039,trim)
  classroom.print(0,0,.095,3.23,1.82,art.map.meeting)
  clock(classroom.at(0,1.45,.04))
  noticeboard(m.at(41,2.05,46.88,pi),art,2.72)
  noticeboard(m.at(26.88,2.13,50.34,-half),art,2.86)
  clock(m.at(26.88,2.26,57.02,-half))
  landscape(m.at(40.13,2.19,55.4,half))
  ceilings(m)
  entrance(room,m,27,63.5,half,7,'Print room')
  entrance(room,m,34,47,0,10,'Support')
  entrance(room,m,59,24,0,6,'Training')
  entrance(room,m,75.75,12,0,5.5,'Sales')
  entrance(room,m,71,54,half,5.1,'Boardroom')
  entrance(room,m,53,54,half,5.1,'Boardroom')
  enclosedLift(shell,art,EXEC_LIFT,2,green,brass)
  const common=furniture.at(WEST,0,0)
  for(const [x,z] of PLANTS)potted(common.at(x,0,z))
  commons(common,art)
  const panel=m.at(77.17,0,45,-half)
  panel.block(0,HEIGHT/2,0,10,HEIGHT,.14,green,'trim')
  panel.block(0,.62,0,10,1.24,.16,walnut,'oak')
  panel.block(0,1.272,0,10,.064,.18,brass,'trim')
  for(let i=-4.5;i<5;i+=.79)
    panel.at(i,1.84,.08,0,0,-.42).block(0,0,0,.19,.52,.03,'#fed76d','trim')
  landscape(m.at(77.27,2.24,45,half))
  softSeat(common.at(80.86,0,45,-half))
  for(const z of [41.85,48.15])potted(common.at(80.68,0,z))
  const coffee=common.at(79.32,0,45)
  coffee.block(0,.24,0,.65,.48,1.49,green)
  coffee.bevel(0,.50,0,.83,.06,1.68,.024,walnut,'oak')
  stack(coffee.at(.11,.53,-.43,.19),art)
  mug(coffee.at(0,.53,.42),green)
  room.add(shell.finish('Office shell',art.materials),furniture.finish('Commons',art.materials))
  furnishClientOffices(room,art)
  furnishPrivateSuite(room,art)
  return room
}
