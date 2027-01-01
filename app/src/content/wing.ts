import {furnish} from './departmentArt'
import {studio as warehouse} from './departments'
import { Mesh, PlaneGeometry, type Group } from 'three'
import type { Box } from '../game/types'
import { BOXES, FREIGHT_SHAFT, OFFICE_SHAFT, WING_CEILING, WING_START } from './layout'
import { SetBuilder } from './geometry'
import { ground, sign, lobbyDoor } from './architecture'
import { fixture, officeChair } from './furniture'
import { stockRoom, imagingCart, fleetBoard, stagingBench, networkBench } from './staging'
import { bistro, reception, signIn } from './reception'
import { conveyor, shipment } from './warehouse'
import type { Art } from './finishes'
import { acousticWall, directory, liftCores, rearWall, rigging, vestibule, windows } from './wingShell'
import { freightRack, manifest, parcels, scanTable } from './dispatch'

const half=Math.PI/2
const ceiling=WING_CEILING
const metal='#4b555b', wall='#dcd6ce'
const yellow='#ffaf37'

function shell(scene: Group, s: SetBuilder, art: Art) {
  ground(scene,art,-9,18,21,42,0,0)
  for(const k of [-1,1]){
    s.block(5.82,.004,23.2+k*1.421,6.79,.005,.071,yellow,'trim')
    s.block(-6.51+k*1.642,.004,33.551,.071,.005,16.86,yellow,'trim')
  }
  const roof=new Mesh(new PlaneGeometry(30,24),art.ceiling)
  roof.position.set(6,ceiling,30)
  roof.rotation.x=half
  scene.add(roof)
  s.block(6,(ceiling+4.25)*.5,18,30,ceiling-4.25,.15,wall,'trim')
  for(let i=0;i<9;i++) for(let j=0;j<8;j++) {
    const x=-9+(i+.5)*30/9,z=18+(j+.5)*3
    if([OFFICE_SHAFT,FREIGHT_SHAFT].some(b=>Math.abs(x-b.x)<b.w/2+.83&&Math.abs(z-b.z)<b.d/2+.4))continue
    s.block(x,ceiling-.035,z,1.66,.067,.791,'#9e9b96','trim')
    s.block(x,ceiling-.071,z,1.581,.015,.717,'#fffcf8','light')
  }
  lobbyDoor(s.at(4.17,0,41.91,Math.PI),art)
  vestibule(s.at(0,0,18.152),art)
  liftCores(s,art)
  rigging(s,art)
}

function props(scene: Group, s: SetBuilder, art: Art, b: Box) {
  const {x,z,w,h,d}=b, y=b.y-h/2
  const m=s.at(x,y,z)
  switch(b.label){
    case 'liftJamb': case 'liftHeader':
      m.block(0,h/2,0,w,h,d,'#273e4b','trim')
      break
    case 'arch':
      m.block(0,h/2,0,w,h,d,wall,'trim')
      m.block(0,0,0,w,.072,.178,metal,'trim')
      for(const side of [-1,1]) m.block(side*(w/2-.01),-y/2,0,.074,y,.209,metal,'trim')
      directory(m.at(0,.346,-.099,Math.PI),art,
        x<0 ? 'SHIPPING' : x>11 ? 'IT STAGING' : 'WAREHOUSE',1.96)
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
      acousticWall(m,art,d)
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
      // The shaft splits two level strips. Only mark actual changes in height.
      if(Math.abs(Math.abs(z-d/2-FREIGHT_SHAFT.z)-FREIGHT_SHAFT.d/2)>.001)
        m.block(0,h-.021,-d/2,w,.054,.061,yellow,'trim')
      if(h===1.28){
        // Follow the upper deck past the bench and into the green doorway.
        // The ramp to the right is a separate route back to Dispatch.
        const lane=s.at(16.5,h+.006,35.5,Math.atan2(-3.65,6.5))
        for(const k of [-1,1]){
          s.block(16.5+k*1.457,h+.004,34.3,.072,.003,2.4,yellow,'trim')
          for(const offset of [2.28,4.35,6.42]){
            lane.at(k*.253,0,offset,-k*.96).block(0,0,0,.137,.004,.68,yellow,'trim')
          }
        }
      }else for(const k of [-1,1])m.block(16.5-x+k*1.457,h+.004,0,.072,.003,d,yellow,'trim')
      break
    case 'wingStep':
      m.block(0,(h-.034)/2,0,w,h-.034,d,'#84776c','trim')
      m.block(.03,h-.017,0,w-.06,.034,d,'#777579','trim')
      m.block(-w/2+.03,h-.017,0,.06,.034,d,'#dbb68c','trim')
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
      m.block(0,h-.029,0,w,.058,.087,yellow,'trim')
      for(const dx of [-1,0,1]) m.block(dx*(w/2-.03),(h-.058)/2,0,.045,h-.058,.061,metal)
      break
    case 'returnBin': {
      const bx=8.5+z-30.12
      fixture(s.at(x,0,z,-half).at(-bx,0,-z),{...b,x:bx,w:d,d:w,label:'bin'},art)
      break
    }
    case 'avStand': conveyor(m,w,d,h);break
    case 'avLeg': m.block(0,h/2,0,w,h,d,metal);break
    case 'cart': case 'leg': case 'supply': case 'planter': case 'sideTable':
      fixture(s,b,art); break
    case 'sofa':case 'trainingDesk':case 'avCase':
      shipment(m,art,w,d,h,Math.round(z));break
    case 'rowDesk': stagingBench(m,b,art);break
    case 'studentChair':
      officeChair(m.at(0,0,0,Math.PI),'#4a6472',false); break
    case 'networkMat':
      m.block(0,h,0,w,.004,d,'#35494c','trim')
      for(const side of [-1,1])m.block(0,h+.003,side*(d/2-.035),w-.05,.001,.036,'#75c4b3','trim')
      break
    case 'studio': networkBench(m,b,art);break
    case 'console': case 'tracking': break
    case 'presentation': fleetBoard(m,b,art);break
    case 'reception': reception(m,b,art); break
    case 'guestBook': signIn(m,b,art); break
    case 'manifest': manifest(m,b,art); break
    case 'island':case 'bench':case 'dispatchCart':
      conveyor(m.at(0,0,0,half),d,w,h,true);break
    case 'scan': scanTable(m,b,art); break
    case 'bistro': bistro(m,b,art); break
    case 'lectern': imagingCart(m,b,art); break
    case 'freightPallet': fixture(s,{...b,label:'pallet'},art); break
    case 'parcel': parcels(m,b,art); break
    case 'freightRack': freightRack(m,b,art); break
    case 'books': stockRoom(m.at(0,0,0,Math.PI),b,art);break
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
  furnish(scene,art,warehouse)
  scene.add(architecture.finish('Warehouse',art.materials))
  areas.forEach((s,i)=>scene.add(s.finish('Warehouse zone '+i,art.materials)))
}
