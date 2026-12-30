import type { Box } from '../game/types'
import type { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { keyboard, monitor, pencils, worktop } from './furniture'

const half=Math.PI/2, iron='#424649', steel='#afb2b3'
const cartons=['#c9976a','#b78d5d','#cfa477','#b88253','#d5b389']
const straps=['#ddbf96','#cfa16e','#ae8253','#d9b682']

function carton(m:SetBuilder,art:Art,w:number,h:number,d:number,id:number) {
  const colour=cartons[id%5], tape=straps[(id+1)%4]
  m.block(0,h*.5,0,w,h-.006,d,colour)
  // Flush tape and stickers have only one exposed face. Keep the cartons
  // solid for silhouettes and shadows, including when seen from the bridge.
  m.at(0,h-.001,0,0,-half).plane(0,0,0,.069,d,tape,'body')
  for(const side of [-1,1]){
    const face=m.at(0,0,side*d/2,side>0?0:Math.PI)
    face.plane(0,h*.852,.0015,.07,h*.289,tape,'body')
    face.plane(0,h*.076,.0015,.07,h*.146,tape,'body')
    const size=Math.min(h*.58,w*.336,.169)
    face.label(-w*.242,h*.545,.002,size,size,art.signs.barcode)
    if(id%3===0)face.label(w*.236,h*.516,.002,size*.877,size*.877,art.signs.up)
    if(id%3===1)face.label(w*.228,h*.515,.002,size*1.214,size*.303,art.signs.FRAGILE)
  }
}

export function parcels(s:SetBuilder,b:Box,art:Art) {
  const {w,d,h}=b
  const stack=Math.max(1,Math.round(h/.53))
  for(let i=0;i<stack;i++){
    const id=Math.round((Math.abs(b.x*9.3)+b.z*21.7+i*2))
    const m=s.at(0,i*h/stack,0,Math.sin(id)*.015)
    carton(m,art,w-.014-i*.013,h/stack,d-.014-i*.012,id)
    if(w<.47){
      m.at(w/2-.004,h*.48/stack,0,half).label(0,0,0,.155,.155,art.signs.up)
    } else {
      m.at(-w*.25,h/stack+.001,-d*.13,.171,-half).label(0,0,0,.191,.19,art.signs.barcode)
    }
  }
}

function crate(m:SetBuilder,art:Art,w:number,h:number,d:number,id:number) {
  const tint=['#516972','#567c76','#68737c','#886d5a'][id%4]
  m.block(0,h*.475,0,w-.021,h*.949,d-.025,tint)
  m.block(0,h-.039,0,w,.078,d,'#394753')
  for(const side of [-1,1]){
    const face=m.at(0,0,side*d*.5,side>0?0:Math.PI)
    face.plane(0,h*.71,-.004,.247,.051,'#222e36','body')
    face.label(0,h*.333,-.009,.228,.056,art.signs.SUPPLIES)
    for(const dx of [-.39,-.337,.337,.39]){
      face.block(w*dx,h*.48,-.009,.021,h-.139,.019,'#839091')
    }
  }
}

/** Beams, cross braces and parcels are one static batch per part of the bay. */
export function freightRack(s:SetBuilder,b:Box,art:Art,mobile=false) {
  const m=s.at(0,0,0,mobile?0:b.d>b.w?-half:Math.PI)
  const w=Math.max(b.w,b.d), d=Math.min(b.w,b.d)
  const index=b.x<0 ? 1 : b.x<2 ? 2 : 3
  for(const x of [-w*.5+.063,0,w*.5-.063]){
    for(const z of [-d*.5+.056,d*.5-.056]){
      m.block(x,b.h/2,z,.102,b.h,.094,'#425969')
      m.block(x,.058,z,.128,.116,.121,'#394044')
      m.block(x,.338,z,.123,.486,.116,'#c3893f')
    }
    for(let j=0;j<3;j++){
      const dz=(j%2?.416:-.416)*d, y=.167+j*.831
      m.rod([x,y,dz],[x,y+.821,-dz],.041,'#60737e')
    }
  }
  for(let j=0;j<4;j++){
    const tray=m.at(0,.138+j*.836,0)
    tray.block(0,0,0,w-.038,.055,d-.19,'#9f896b','oak')
    for(const dz of [-1,1]){
      const face=tray.at(0,0,dz*(d*.5-.097),dz<0?Math.PI:0)
      face.block(0,0,0,w-.137,.092,.083,'#bd6534')
      face.plane(0,.036,.045,w-.158,.009,'#e8a260','body')
      for(const x of [-.339,.199,.353])face.plane(x*w,0,.047,.158,.047,'#dadcd2','body')
    }
    if(j===3)break
    const count=mobile?4:8
    for(let k=0;k<count;k++){
      const seed=j*13+k*11+index*3
      if((seed%9===4 || seed%11===3) && j>0)continue
      const range=w/count, x=(k-(count-1)*.5)*range
      const item=tray.at(x,.029,.036*Math.sin(seed),.045*Math.cos(seed))
      const width=range-.119, h=.34+(seed%5)*.061, depth=.766+.072*Math.sin(seed*9)
      if(seed%4===0)crate(item,art,width,h,depth,seed)
      else carton(item,art,width,h,depth,seed)
      if(seed%7===3 && h<.47){
        carton(item.at(0,h,0,-.046),art,width*.91,.194,depth*.73,seed+1)
      }
    }
  }
  const frame=m.at(0,2.542,d/2+.009)
  frame.block(0,0,0,.791,.211,.025,steel)
  frame.label(0,0,.014,.759,.186,art.signs[mobile?'RACK  07':'RACK  0'+index])
}

export function scanTable(s:SetBuilder,b:Box,art:Art) {
  const m=s.at(0,0,0,Math.PI)
  const {w,h,d}=b
  m.bevel(0,h-.039,0,w,.078,d,.014,'#d6af80','oak')
  for(const x of [-.872,.872])for(const z of [-.309,.309]){
    m.block(x,.439,z,.081,.881,.08,'#586e73')
    m.block(x,.041,z,.122,.081,.117,iron)
  }
  for(const y of [.174,.797]){
    m.block(0,y,0,w-.143,.081,d-.124,'#4c666c')
    m.block(0,y-.018,d/2-.061,w-.167,.021,.013,'#839092')
  }
  for(const x of [-.386,.386])crate(m.at(x,.215,0),art,.655,.456,.523,x<0?0:1)
  m.label(0,h-.112,d/2-.052,.596,.149,art.signs['SCAN HERE'])
  carton(m.at(.712,h,-.083,.041),art,.433,.279,.381,8)
  m.bevel(-.816,h+.017,-.072,.185,.034,.188,.012,iron)
  m.at(-.696,h+.002,.216,.289,-half).label(0,0,0,.237,.226,art.signs.shippingForm)
}

export function manifest(s:SetBuilder,b:Box,art:Art) {
  const m=s.at(0,0,0,half)
  worktop(m,b.d,b.w,b.h,1)
  const top=m.at(0,b.h,0)
  monitor(top,art,2)
  keyboard(top.at(0,0,.265),art)
  pencils(top.at(.921,0,-.211))
  const clip=top.at(.774,0,.104,-.129)
  clip.block(0,.011,0,.276,.021,.341,'#775443','oak')
  clip.at(0,.024,0,0,-half).label(0,0,0,.241,.286,art.signs.shippingForm)
  clip.block(0,.026,-.141,.086,.009,.034,steel)
  const index=top.at(-.816,0,-.033,.051)
  for(let i=0;i<3;i++){
    const tray=index.at(0,.098*i,0)
    tray.block(0,.022,0,.477,.021,.326,steel)
    for(const x of [-.229,.229]) tray.block(x,.058,0,.016,.097,.326,iron)
    tray.block(0,.052,0,.413,.048,.291,'#d7b277')
  }
  index.label(0,.165,.153,.32,.08,art.signs.MANIFEST)
}
