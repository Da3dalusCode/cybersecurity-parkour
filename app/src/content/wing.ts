import {furnish} from './departmentArt'
import {studio as soundstage} from './departments'
import { Mesh, PlaneGeometry, type Group } from 'three'
import type { Box } from '../game/types'
import { BOXES, WING_CEILING, WING_START } from './layout'
import { SetBuilder } from './geometry'
import { ground, sign, lobbyDoor } from './architecture'
import { fixture, officeChair, softSeat } from './furniture'
import { archive, flightCase, lectern, projection, seminarDesk, studio } from './training'
import { bistro, island, reception, signIn, waitingBench } from './reception'
import type { Art } from './finishes'
import { elevator } from './elevator'
import { acousticWall, directory, rearWall, rigging, vestibule, windows } from './wingShell'
import { freightRack, manifest, parcels, scanTable } from './dispatch'

const half=Math.PI/2
const ceiling=WING_CEILING
const metal='#4b555b', wall='#dcd6ce'
const wood='#cca071'

function shell(scene: Group, s: SetBuilder, art: Art) {
  ground(scene,art,-9,18,21,42,0,0)
  const roof=new Mesh(new PlaneGeometry(30,24),art.ceiling)
  roof.position.set(6,ceiling,30)
  roof.rotation.x=half
  scene.add(roof)
  s.block(6,(ceiling+4.25)*.5,18,30,ceiling-4.25,.15,wall,'trim')
  for(let i=0;i<9;i++) for(let j=0;j<8;j++) {
    const x=-9+(i+.5)*30/9,z=18+(j+.5)*3
    s.block(x,ceiling-.035,z,1.66,.067,.791,'#9e9b96','trim')
    s.block(x,ceiling-.071,z,1.581,.015,.717,'#fffcf8','light')
  }
  lobbyDoor(s.at(4.17,0,41.91,Math.PI),art)
  vestibule(s.at(0,0,18.152),art)
  elevator(s.at(10.93,0,27.36,-half),art)
  rigging(s,art)
}

function props(scene: Group, s: SetBuilder, art: Art, b: Box) {
  const {x,z,w,h,d}=b, y=b.y-h/2
  const m=s.at(x,y,z)
  switch(b.label){
    case 'arch':
      m.block(0,h/2,0,w,h,d,wall,'trim')
      m.block(0,0,0,w,.072,.178,metal,'trim')
      for(const side of [-1,1]) m.block(side*(w/2-.01),-y/2,0,.074,y,.209,metal,'trim')
      directory(m.at(0,.346,-.099,Math.PI),art,
        x<0 ? 'SHIPPING' : x>11 ? 'TRAINING ROOM' : 'SOUTH WING',1.96)
      sign(m.at(0,.346,.099),art,x>11 ? 'CONFERENCE' : 'FRONT OFFICE',1.96)
      break
    case 'wingWest': case 'wingEast':
      windows(m.at(0,0,0,x>0?-half:half),scene,art,x>0)
      break
    case 'wingSouth':
      rearWall(m.at(0,0,0,Math.PI),art,w)
      if(x===3.25)s.block(6,5.1,42.07,30,1,.16,wall,'trim')
      break
    case 'trainingWall':
      acousticWall(m,art)
      break
    case 'shippingWall':
      m.block(0,h/2,0,w,h,d,'#b4b8b5','trim')
      directory(m.at(0,2.262,-.098,Math.PI),art,'SHIPPING',1.963)
      directory(m.at(0,2.262,.098),art,'KEEP CLEAR',1.644)
      break
    case 'trainingGlass': case 'shippingGlass':
      m.at(0,0,0,half).plane(0,h/2,0,d,h,'#99b9c2','glass')
      for (const p of [-1,0,1]) m.block(0,h/2,p*d/2,.12,h,.066,metal,'trim')
      for(const k of [.081,1.27,4.43])m.block(0,k,0,.12,.06,d,metal,'trim')
      break
    case 'tier':
      m.block(0,h/2-.018,0,w,h,d,'#79777e','trim')
      ground(scene,art,x-w/2,z-d/2,x+w/2,z+d/2,h,h)
      m.block(0,h-.024,-d/2,w,.048,.061,'#a88d6a','trim')
      break
    case 'wingStep':
      m.block(0,h/2,0,w,h,d,'#84776c','trim')
      m.block(0,h-.017,0,w,.034,d,'#777579','trim')
      m.block(-.17,h-.005,0,.061,.014,d,'#dbb68c','trim')
      break
    case 'wingRamp':
      ground(scene,art,x-w/2,z-d/2,x+w/2,z+d/2,0,h)
      for (const side of [-1,1]) {
        const edge=m.at(0,h*.5,side*(d/2-.035),0,0,Math.atan(.2))
        edge.block(0,0,0,6.524,.013,.087,'#d3b578','trim')
        edge.block(0,-.65,0,6.51,1.29,.026,metal,'trim')
      }
      break
    case 'balustrade':
      m.plane(0,h/2,0,w,h,'#8b9ba4','glass')
      m.block(0,h-.029,0,w,.058,.087,wood,'oak')
      for(const dx of [-1,0,1]) m.block(dx*(w/2-.03),h/2,0,.045,h,.061,metal)
      break
    case 'returnBin': {
      const bx=8.5+z-29.55
      fixture(s.at(x,0,z,-half).at(-bx,0,-z),{...b,x:bx,w:d,d:w,label:'bin'},art)
      break
    }
    case 'avStand': case 'avLeg': case 'dispatchCart':
      fixture(s.at(x,0,z,half).at(-x,0,-z), {...b,w:d,d:w,
        label:{avStand:'standing',avLeg:'leg',dispatchCart:'cart'}[b.label]!},art)
      break
    case 'cart': case 'leg': case 'supply': case 'planter': case 'sideTable':
      fixture(s,b,art); break
    case 'sofa':
      softSeat(m.at(0,0,0,z>29 ? Math.PI : 0)); break
    case 'trainingDesk': case 'rowDesk': seminarDesk(m,b,art); break
    case 'studentChair':
      officeChair(m.at(0,0,0,Math.PI),'#4a6472',false); break
    case 'studio': studio(m,b,art); break
    case 'console': case 'tracking': break
    case 'presentation': projection(m,b,art); break
    case 'reception': reception(m,b,art); break
    case 'guestBook': signIn(m,b,art); break
    case 'manifest': manifest(m,b,art); break
    case 'island': island(m,b,art); break
    case 'scan': scanTable(m,b,art); break
    case 'bistro': bistro(m,b,art); break
    case 'lectern': lectern(m,b,art); break
    case 'bench': waitingBench(m,b); break
    case 'freightPallet': fixture(s,{...b,label:'pallet'},art); break
    case 'parcel': parcels(m,b,art); break
    case 'avCase': flightCase(m,b,art); break
    case 'freightRack': freightRack(m,b,art); break
    case 'books': archive(m.at(0,0,0,Math.PI),b,art); break
  }
}

export function southWing(scene: Group, art: Art) {
  const architecture=new SetBuilder()
  const areas=Array.from({length:6},()=>architecture.part({shareDetails:true}))
  shell(scene,architecture,art)
  for(const b of BOXES.slice(WING_START)) {
    const col=b.x<-1.4 ? 0 : b.x>11 ? 2 : 1
    const row=b.z<30 ? 0 : 1
    const region=b.kind==='wall' || b.label==='arch' ? architecture : areas[row*3+col]
    props(scene,region,art,b)
  }
  furnish(scene,art,soundstage)
  scene.add(architecture.finish('South wing',art.materials))
  areas.forEach((s,i)=>scene.add(s.finish('South zone '+i,art.materials)))
}
