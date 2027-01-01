import { Group } from 'three'
import type { Art } from './finishes'
import type { Box } from '../game/types'
import { SetBuilder } from './geometry'
import { elevator } from './elevator'
import { ROOF_BOXES } from './roofLayout'
import { ANNEX } from './roofAnnexLayout'
import { northTerrace } from './roofAnnex'
import { roofFinishes,type RoofPaint } from './roofFinishes'
import { garden } from './roofGarden'
import { mechanical,weather } from './roofMechanical'
import { skyline } from './roofSky'

export { ROOF_BOXES,ROOF_SPAWN,ROOF_TASKS } from './roofLayout'

const iron='#3c464b', aluminium='#a8b0ad', limestone='#cdc8bb', dark='#314a58', amber='#f9c050'
const half=Math.PI*.5

function lift(m:SetBuilder,art:Art,paint:RoofPaint,room:Group){
  m.block(0,2,0,8.089,4,2.22,'#888681')
  m.block(0,.121,0,8.183,.226,2.362,iron)
  for(const s of [-1,1]){
    const side=m.at(4.05*s,0,0,s*half)
    for(let i=0;i<5;i++){
      side.block(0,.56+.75*i,0,2.351,.738,.059,limestone)
    }
    const front=m.at(s*3.457,0,1.138)
    front.block(0,2,0,1.128,3.75,.055,iron)
    for(let j=0;j<8;j++)
      front.block((j-3.5)*.14,2,.053,.077,3.75,.103,j%2?'#a36342':'#b47750','oak')
    const lamp=m.at(2.388*s,2.024,1.216)
    lamp.bevel(0,0,0,.183,.763,.133,.027,iron)
    lamp.block(0,0,.046,.142,.594,.104,'#fff3ce','light')
    for(const h of [-.281,.281])lamp.block(0,h,.077,.151,.03,.071,iron)
  }
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    m.block((j-1)*1.914,.567+.746*i,1.145,1.907,.733,.09,limestone)
  }
  const door=m.part()
  elevator(door.at(0,0,1.194),art,3)
  room.add(door.finish('Rooftop lift directory',{...paint.mats,signage:art.materials.signage}))
  m.block(0,3.423,1.192,5.784,.826,.108,dark)
  m.label(0,3.384,1.25,3.92,.663,paint.signs[6])
  m.block(0,3.858,1.137,5.888,.124,.533,iron)
  m.block(0,3.778,1.327,4.735,.039,.055,'#fff9dc','light')
  m.block(0,4.01,0,8.24,.222,2.465,dark)
  m.block(0,4.084,0,8.268,.04,2.496,aluminium)
}

function guard(m:SetBuilder,length:number,h:number){
  const rail=h+1.35
  m.block(0,h*.5+.206,0,length,h+.412,.202,limestone)
  m.block(0,h+.421,0,length,.079,.251,aluminium)
  m.block(0,h+.048,0,length,.096,.225,iron)
  m.block(0,rail,0,length,.077,.089,iron)
  m.block(0,rail+.044,0,length,.017,.093,aluminium)
  const count=Math.ceil(length/1.831)
  for(let j=0;j<count;j++){
    const x=(j/count-.5)*length
    const pane=m.at(x+length/count*.5,0,0)
    pane.plane(0,h+.891,0,length/count-.04,.849,'#6094a5','glass')
    pane.block(0,h+.506,0,length/count-.04,.036,.028,'#8fa5ad','trim')
    m.block(x,h+.881,0,.053,.892,.054,iron,'trim')
    m.block(x,h+.464,0,.121,.086,.115,iron,'trim')
  }
  m.block(length*.5,h+.881,0,.053,.892,.054,iron,'trim')
}

// The portions of the parapet backing the raised landing must also rise
// 1.44 m. Keep the east side low to preserve the view over the solar field.
function perimeter(m:SetBuilder){
  guard(m.at(126.5,0,-10.053),33,0)
  guard(m.at(154.5,0,-10.053),1,0)
  for(const b of ANNEX){
    if(b.label!=='roofFence'||b.w===1.25)continue
    guard(m.at(b.x,0,b.z,b.w<b.d?half:0),Math.max(b.w,b.d),b.y-b.h*.5)
  }
  guard(m.at(129.98,0,38.055),40.04,1.44)
  guard(m.at(152.5,0,38.055),5,0)
  guard(m.at(155.059,0,14,half),48,0)
  guard(m.at(109.946,0,8.8,half),37.6,0)
  guard(m.at(109.946,0,32.8,half),10.4,1.44)
  m.block(109.946,1.623,27.636,.062,2.269,.06,iron,'trim')
  m.block(150,1.623,38.055,.059,2.269,.063,iron,'trim')
}

function deck(m:SetBuilder,surface:SetBuilder,b:Box) {
  const {w,h,d}=b
  m.block(0,h*.5-.026,0,w,h-.052,d,'#888a85')
  m.block(0,h-.043,0,w,.074,d,aluminium)
  surface.at(b.x,h,b.z,0,-half).plane(0,0,0,w,d,'#ffffff','trim',
    [(b.x-w*.5-110)/45,1-(b.z+d*.5+10)/48,w/45,d/48])
  for(let j=0;j<4;j++){
    const len=j%2?d:w
    if(len<1)continue
    const a=m.at(0,0,0,j*half).at(0,0,(j%2?w:d)*.5)
    const section=Math.ceil(len/2)
    for(let i=0;i<section;i++) {
      const x=((i+.5)/section-.5)*len
      a.block(x,.705,0,len/section-.017,1.138,.028,limestone,'trim')
      a.block(x,1.295,0,len/section-.015,.082,.036,iron,'trim')
      for(const s of [-1,1]){
        a.block(x+s*(len/section*.5-.132),1.168,.016,.048,.044,.012,'#837e79','trim')
      }
    }
    a.block(0,.078,.002,len,.156,.042,iron)
  }
}

function ramp(m:SetBuilder,b:Box){
  const {w,h,d}=b
  const len=Math.hypot(h,d)
  const track=m.at(0,h*.5,0,0,-Math.atan2(h,d))
  track.block(0,-.048,0,w,.096,len,iron)
  for(let i=0;i<18;i++) {
    const z=((i+.5)/18-.5)*len
    track.block(0,-.013,z,w-.189,.024,len/18-.009,i%2?'#90928f':'#939490','trim')
    track.block(0,-.01,z-.164,w-.712,.021,.048,'#727874','trim')
  }
  for(const s of [-1,1]){
    const x=w*.5*s
    track.block(x-.139*s,-.013,0,.108,.03,len,amber,'trim')
    m.fold([x,0,-d*.5],[x,0,d*.5],[x,h,d*.5],'#737c7f')
  }
}

function steps(m:SetBuilder,b:Box){
  const {w,h,d}=b
  m.block(0,(h-.062)*.5,0,w,h-.062,d,'#9c9f99')
  m.block(0,h-.031,.03,w,.062,d-.06,'#cbcbbc')
  m.block(0,h-.031,-d*.5+.025,w,.062,.07,iron)
  m.block(0,h+.002,-d*.5+.087,w,.004,.053,'#8d887d','trim')
  for(const s of [-1,1])m.block(s*(w*.5-.219),h-.02,-d*.5+.022,.358,.05,.076,amber,'trim')
}

export function createRoof(art:Art):Group {
  const room=new Group(),paint=roofFinishes(art)
  room.name='Xceltek | Roof terrace'
  const gardenSet=new SetBuilder(),service=new SetBuilder(),structure=new SetBuilder(),surface=new SetBuilder()
  const planting=[new SetBuilder(),new SetBuilder(),new SetBuilder(),new SetBuilder()]
  surface.at(132.5,0,14,0,-half).plane(0,0,0,45,48,'#ffffff','trim',[0,0,1,1])
  room.add(surface.finish('Paving and ipe boardwalk',{...paint.mats,trim:paint.paving}))
  perimeter(structure)
  const north=new Set(ANNEX)
  for(const b of ROOF_BOXES){
    if(north.has(b))continue
    const x=b.x,y=b.y-b.h*.5,z=b.z
    switch(b.label){
      case 'roofFence':case 'floor':break
      case 'lift':lift(structure.at(x,y,z),art,paint,room);break
      case 'serviceDeck':case 'bridge':case 'landing':deck(structure.at(x,y,z),surface,b);break
      case 'serviceRamp':ramp(structure.at(x,y,z),b);break
      case 'roofStep':steps(structure.at(x,y,z),b);break
      case 'weather':weather(service.at(x,y,z),paint,room,b);break
      case 'tree':case 'urn':case 'hedge':{
        const region=(x>133?1:0)+(z>13?2:0)
        garden(planting[region].at(x,y,z),b,paint)
        break
      }
      default:
        if(!mechanical(service.at(x,y,z),b,paint))garden(gardenSet.at(x,y,z),b,paint)
    }
  }
  for(const group of planting)room.add(group.finish('Terrace planters',paint.mats))
  const entry=structure.at(124.61,0,27.149,Math.PI)
  entry.block(0,.72,0,3.248,.843,.075,iron)
  entry.label(0,.72,.042,3.184,.781,paint.signs[2])
  room.add(
    surface.finish('Service deck surface',{...paint.mats,trim:paint.deck}),
    structure.finish('Lift and parapets',paint.mats),
    service.finish('Utility equipment',paint.mats),
    gardenSet.finish('Roof garden and lunch patio',paint.mats),
  )
  northTerrace(room,paint,steps,ramp)
  skyline(room,paint)
  return room
}
