import type { Box,Point } from '../game/types'
import type { Group } from 'three'
import { SetBuilder } from './geometry'
import { tau,type RoofPaint } from './roofFinishes'

const steel='#a6b1af', light='#dae0de', dark='#536264', iron='#334045'
const orange='#c15b34', lemon='#f9bd46', midnight='#202e37', pine='#2c5b5d'
const half=Math.PI*.5

function ring(m:SetBuilder,r:number,y:number,thick:number,shade:string){
  const nodes:Point[]=[]
  for(let i=0;i<=18;i++)nodes.push([r*Math.sin(tau*i/18),y,r*Math.cos(tau*i/18)])
  m.wire(nodes,thick,shade,24,4)
}

function fan(m:SetBuilder,r:number) {
  m.can(0,-.071,0,r,.089,dark,1,22)
  m.can(0,-.029,0,r*.978,.023,midnight,1,24)
  for(let i=0;i<6;i++){
    const a=m.at(0,-.015,0,i*tau/6)
    a.fold([-.07,0,.02],[0,.012,r*.92],[r*.42,0,r*.64],'#48575f')
    a.fold([-.07,0,.02],[r*.42,0,r*.64],[r*.34,-.002,.047],'#445362')
  }
  for(let i=0;i<4;i++)m.at(0,-.003,0,i*tau/8).block(0,0,0,r*1.94,.018,.014,steel,'trim')
  for(const s of [.41,.68,.92])ring(m,r*s,0,s===.92?.014:.008,s===.92?steel:'#77878e')
  m.can(0,-.0065,0,r*.17,.032,dark,1,13)
  m.can(0,.014,0,r*.116,.009,'#768283',1,13)
}

function grille(m:SetBuilder,width:number,height:number){
  m.block(0,0,0,width,height,.026,iron,'trim')
  const n=Math.ceil(height/.083)
  for(let i=0;i<n;i++){
    m.at(0,(i-(n-1)*.5)*height/n,.025,0,-.21).block(0,0,0,width-.029,height/n*.56,.025,'#809093','trim')
  }
  for(const x of [-1,1])m.block(width*.49*x,0,.03,.046,height+.014,.027,steel,'trim')
}

// All the machinery on the direct line through the cooling plant stays at
// or beneath the collision surface, including the fan cages.
function condenser(m:SetBuilder,b:Box,paint:RoofPaint){
  const {w,d,h}=b
  const large=b.label==='chiller'
  m.block(0,.095,0,w-.15,.134,d-.11,iron)
  m.bevel(0,.5*h,0,w-.035,h-.165,d-.035,.047,'#bdc3be')
  m.block(0,h-.118,0,w,.053,d,dark)
  m.block(0,h-.074,0,w,.072,d,light)
  for(const s of [-1,1]){
    const side=m.at(w*.5*s,h*.5,0,s*half)
    const face=m.at(0,h*.5,d*.5*s,s===1?0:Math.PI)
    grille(side,d-.363,h-.39)
    grille(face.at(-w*.136,0,0),w*.64,h-.372)
    const hatch=face.at(w*.345,0,0)
    hatch.block(0,0,0,.675,h-.333,.027,'#909e9e','trim')
    hatch.block(0,0,.021,.638,h-.363,.022,'#d3dad5','trim')
    hatch.label(0,.23*(h-.33),.035,.498,.135,paint.signs[12])
    hatch.block(-.217,-.062,.047,.042,.163,.035,dark,'trim')
    for(const k of [-1,1])face.block(k*(w*.5-.078),0,.003,.073,h-.22,.042,steel,'trim')
  }
  for(const sx of [-1,1]){
    const ax=m.at(w*.237*sx,h-.02,0)
    if(large)fan(ax,.677)
    else for(const sz of [-1,1])fan(ax.at(0,0,sz*d*.234),.65)
  }
  m.contact(0,0,0,w*1.3,d*1.28)
}

function cooler(m:SetBuilder,b:Box,paint:RoofPaint) {
  const {w,d,h}=b
  m.block(0,.049,0,w-.166,.093,d-.16,iron)
  m.bevel(0,h*.5,0,w-.035,h-.104,d-.046,.039,'#b7c2c0')
  m.block(0,h-.06,0,w,.048,d,dark)
  m.block(0,h-.028,0,w,.056,d,light)
  for(const sx of [-1,1]) {
    const side=m.at(0,h*.5,sx*d*.5,sx>0?0:Math.PI)
    grille(side.at(-w*.11,0,0),w*.674,h-.27)
    side.label(w*.321,0,-.011,w*.176,w*.053,paint.signs[12])
    side.block(w*.424,-.043,-.009,.036,.136,.043,dark)
    m.block(sx*(w*.5-.109),h-.01,0,.068,.022,d,orange,'trim')
    for(let j=0;j<4;j++)m.block((w*.5-.21)*sx,h-.007,(j-1.5)*.132,.031,.02,.067,dark,'trim')
  }
  m.contact(0,0,0,w*1.29,d*1.64)
}

function pipeBank(m:SetBuilder,b:Box,paint:RoofPaint){
  const a=m.at(0,0,0,b.d>b.w?half:0)
  // Two insulated runs across a steel utility carrier. The center below
  // the pipe is clear for a slide, bounded by separate stanchion boxes.
  for(const s of [-1,1]){
    const tube=a.at(0,.112,.268*s,0,0,half)
    const primary=s>0?'#bb5d35':'#c77841'
    tube.can(0,0,0,.098,3.408,primary,1,16)
    for(const i of [-1,1]) {
      tube.can(0,i*1.47,0,.12,.089,iron,1,14)
      tube.can(0,i*1.36,0,.114,.06,'#e6d8b6',1,14)
      tube.can(0,i*.85,0,.106,.09,steel,1,14)
      tube.can(0,i*1.681,0,.107,.033,steel,1,14)
    }
    tube.can(0,0,0,.106,.352,'#e9e0cc',1,14)
    const banner=a.at(0,.114,.369*s,s>0?0:Math.PI)
    banner.block(0,0,0,.853,.219,.047,iron)
    banner.label(0,0,.025,.797,.187,paint.signs[10])
    a.block(1.574*s,.095,0,.143,.164,.78,dark)
    a.block(1.574*s,.224,0,.182,.033,.777,steel)
    a.block(1.574*s,-.012,0,.153,.04,.806,lemon)
  }
}

function stanchion(m:SetBuilder){
  m.block(0,.535,0,.16,1.07,.16,iron)
  m.block(0,.083,0,.18,.141,.18,steel)
  for(let i=0;i<3;i++)m.block(0,.244+i*.284,0,.168,.128,.168,lemon,'trim')
}

function tower(m:SetBuilder,paint:RoofPaint){
  m.can(0,.134,0,.832,.251,iron,1,18)
  m.can(0,1.369,0,.838,2.349,steel,1,24)
  m.can(0,2.576,0,.839,.274,steel,.58,24)
  m.can(0,2.71,0,.518,.056,iron,1,18)
  for(let i=0;i<5;i++){
    m.can(0,.308+i*.544,0,.859,.049,i===3?orange:dark,1,24)
    m.can(0,.34+i*.544,0,.852,.021,light,1,24)
  }
  m.wire([[.834,.17,0],[.924,.308,0],[.928,.65,0],[.914,1.853,0],[.819,2,0]],.059,orange,10,9)
  const dial=m.at(0,1.522,0,Math.PI)
  dial.block(0,0,.84,.747,.218,.062,dark)
  dial.label(0,0,.875,.691,.172,paint.signs[4])
  m.contact(0,0,0,2.8,2.8)
}

export function weather(m:SetBuilder,paint:RoofPaint,room:Group,b:Box){
  const a=m.at(0,0,0,half)
  a.block(0,.129,0,.917,.235,.917,dark)
  a.bevel(0,.578,0,.735,.806,.705,.035,steel)
  a.label(0,.673,.357,.628,.164,paint.signs[3])
  for(const s of [-1,1])a.block(s*.301,.52,.361,.039,.093,.036,dark)
  a.can(0,2.023,0,.082,2.16,light,.76,12)
  a.can(0,1.043,0,.205,.166,dark)
  for(const h of [1.29,1.98,2.219,2.826])a.can(0,h,0,.093,.088,dark)
  a.can(0,3.156,0,.096,.128,dark)
  // Windsock tapers towards its open end and hangs a little below the mast.
  const moving=new SetBuilder()
  const wind=moving.at(.102,0,0,0,0,-half-.245)
  for(let i=0;i<5;i++){
    const r=.231-.025*i
    wind.can(0,.125+.245*i,0,r,.246,i%2?'#fff5e6':'#e6663d',(r-.025)/r,14)
  }
  const sock=moving.finish('Windsock',paint.mats)
  const y=b.y-b.h*.5
  sock.position.set(b.x,y+2.399,b.z)
  for(let j=0;j<3;j++){
    const cup=moving.at(0,0,0,j*tau/3)
    cup.rod([.025,0,0],[.384,0,0],.032,dark)
    cup.orb(.449,.001,0,.152,.152,.214,steel)
  }
  const cups=moving.finish('Anemometer rotor',paint.mats)
  cups.position.set(b.x,y+3.137,b.z)
  room.add(sock,cups)
  room.userData.update=(time:number)=>{
    const wind=1.24*time-.31*Math.sin(time*.84)
    cups.rotation.y=wind*1.938
    sock.rotation.set(0,half+.172+Math.sin(time*.84)*.19,
      -.04-.06*Math.cos(time*.84)+.042*Math.sin(wind*4.1),'YXZ')
  }
  room.userData.update(0)
}

function consoleUnit(m:SetBuilder,paint:RoofPaint,meter:boolean){
  const a=m.at(0,0,0,-half), w=meter?.665:1.247, d=meter?.91:.823, h=meter?1.86:1.65
  const inset=a.at(0,0,.5*d)
  a.block(0,.106,0,w-.097,.2,d-.114,dark)
  a.bevel(0,h*.5+.068,0,w,h-.189,d,.045,'#c5cecb')
  a.block(0,h-.041,0,w+.04,.082,d+.072,meter?pine:orange)
  inset.block(0,.966,0,w-.113,1.137,.046,dark)
  inset.label(0,1.389,.028,w-.141,.181,paint.signs[meter?5:4])
  inset.block(0,.983,.035,w-.142,.467,.088,'#e4e7da')
  inset.label(0,1.075,.082,w-.217,.16,paint.signs[meter?14:8])
  for(let i=0;i<3;i++){
    inset.at((i-1)*.135,.866,.086,0,half).can(0,.009,0,.045,.041,[orange,lemon,'#b7ea92'][i],1,11,i===2?'light':'trim')
  }
  grille(inset.at(0,.561,.024),w-.243,.224)
  const tube=a.at(0,.067,-.26)
  tube.can(0,0,0,.079,.134,dark)
}

function glassLight(m:SetBuilder,b:Box){
  const {w,h,d}=b
  m.block(0,h*.44,0,w-.082,h*.88,d-.105,dark)
  m.block(0,h-.082,0,w,.133,d,steel)
  m.block(0,h-.047,0,w-.124,.049,d-.113,'#7393a4')
  for(const s of [-1,1]){
    m.block((w*.5-.042)*s,h-.037,0,.053,.073,d,light)
    for(const j of [-1.48,-.5,.5,1.48])
      m.block(0,h-.035,j,w-.071,.066,.057,light,'trim')
    m.block((w*.5-.071)*s,h-.292,0,.084,.183,d*.947,'#507084')
  }
  m.contact(0,0,0,w*1.62,d*1.24)
}

function panels(m:SetBuilder,b:Box){
  const {w,h,d}=b
  const pitch=Math.atan2(h,d)
  const a=m.at(0,.5*h,0,0,pitch)
  const length=Math.hypot(d,h)
  for(const s of [-1,1]){
    const x=(w*.5-.184)*s
    m.block(x,.406,-d*.41,.085,.825,.091,dark)
    m.block(x,.056,-.196,.086,.086,d*.734,steel)
    m.rod([x,.761,-1.067],[x,.059,-.332],.057,dark)
  }
  a.block(0,-.072,0,w,.092,length,iron)
  const count=3
  for(let i=0;i<count;i++){
    const x=((i+.5)/count-.5)*w
    const p=a.at(x,0,0)
    p.block(0,-.037,0,w/count-.009,.062,length,light)
    p.block(0,-.024,0,w/count-.072,.044,length-.086,'#244169','trim')
    for(let j=0;j<6;j++)p.block((j-2.5)*.197,-.002,0,.017,.004,length-.094,'#668ca8','trim')
    for(let j=0;j<12;j++)p.block(0,-.002,(j-5.5)*.226,w/count-.072,.004,.013,'#8fabbd','trim')
  }
  for(const s of [-1,1])a.block(0,-.071,length*.5*s,w,.109,.031,steel)
}

export function mechanical(m:SetBuilder,b:Box,paint:RoofPaint){
  switch(b.label){
    case 'chiller':case 'exchanger':condenser(m,b,paint);break
    case 'vent':cooler(m,b,paint);break
    case 'coolant':pipeBank(m,b,paint);break
    case 'stanchion':stanchion(m);break
    case 'collector':tower(m,paint);break
    case 'panel':case 'meter':consoleUnit(m,paint,b.label==='meter');break
    case 'skyLight':glassLight(m,b);break
    case 'photovoltaic':panels(m,b);break
    case 'ductStep':{
      const {h,w,d}=b
      m.block(0,h*.5,0,w-.023,h-.038,d-.026,steel)
      m.block(0,h-.033,0,w,.066,d,dark)
      m.block(0,h-.023,-.32,w,.049,.106,lemon)
      for(let j=-1;j<=1;j++)m.block(0,h-.018,j*.117,w-.131,.038,.089,'#788887')
      break
    }
    default:return false
  }
  return true
}
