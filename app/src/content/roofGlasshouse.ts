import type {Box,Point} from '../game/types'
import {SetBuilder} from './geometry'
import {garden} from './roofGarden'
import {sequence,tau,type RoofPaint} from './roofFinishes'

const half=Math.PI/2
const mint='#9abdb1',iron='#204f4e',pine='#356859',sand='#d6c7ac'
const cream='#efe8d2',soil='#534131',pot='#b65e3d'
const leaves=['#46774b','#739348','#477958','#5e893d','#93af48','#7da156']
const blooms=['#e77c42','#ffbf41','#e76448','#d584a2','#c6a1d6','#f5ecc8']

// Cupped petals cost fewer triangles than two small spheres per flower.
export function bloom(m:SetBuilder,tone:string){
  for(let j=0;j<6;j++){
    const a=m.at(0,0,0,j*tau/6)
    a.fold([0,0,-.015],[-.057,.056,.093],[.057,.056,.093],tone)
  }
  m.fold([-.041,.044,.039],[.041,.044,.039],[0,.066,-.054],'#ffd569')
}

// A cluster of folded leaves costs two triangles per side. Distinct stem
// heights and bends avoid an even carpet of repeated nursery pots.
function rosette(m:SetBuilder,rand:()=>number,r:number,height:number){
  for(let i=0;i<8;i++){
    const a=m.at(0,0,0,i*2.4)
    const h=height*(.42+rand()*.8),d=r*(.44+rand()*.57)
    const tip:Point=[0,h,d],base:Point=[0,0,.02],joint:Point=[0,h*.79,d*.52]
    const left:Point=[-r*.34,h*.6,d*.53],right:Point=[r*.34,h*.6,d*.53]
    a.fold(base,left,joint,leaves[i%6])
    a.fold(base,joint,right,leaves[(i+3)%6])
    a.fold(tip,joint,left,leaves[(i+2)%6])
    a.fold(tip,right,joint,leaves[(i+1)%6])
  }
}

function greenhouse(m:SetBuilder,paint:RoofPaint){
  // Local origin at floor level. The roof ridge is high enough for both
  // the runner and the trailing camera to clear even on a running vault.
  const rise=1.45,r=4.44,len=Math.hypot(r,rise)
  for(const s of [-1,1]){
    const side=m.at(s*r,0,0,s*half)
    side.block(0,.29,0,19,.58,.168,iron)
    side.block(0,.572,0,19,.061,.188,mint)
    side.plane(0,2.137,0,19,3.1,'#62a8af','glass')
    side.block(0,2.177,0,19,.056,.091,pine)
    side.block(0,3.69,0,19,.16,.16,iron)
    const slope=m.at(s*r/2,3.76+rise*.5,0,-s*half,half-Math.atan2(rise,r))
    slope.plane(0,-.7,0,19,len-1.4,'#75b5bb','glass')
    slope.block(0,len/2-1.4,0,19,.09,.094,pine)
    const end=m.at(0,0,-s*9.5,s===1?Math.PI:0)
    for(const sign of [-1,1]){
      const bay=end.at(3.03*sign,0,0)
      bay.block(0,.29,0,2.78,.58,.149,pine)
      bay.plane(0,2.14,0,2.78,3.12,'#85b8ae','glass')
      for(const x of [-1.37,0,1.37])bay.block(x,1.856,0,.066,3.7,.077,iron)
      for(const y of [.58,2.177,3.712])bay.block(0,y,0,2.8,.073,.079,iron)
      const a=end.at(sign*1.572,0,0)
      a.block(0,1.77,0,.126,3.54,.159,iron)
      a.block(0,.428,0,.173,.857,.21,mint)
    }
    end.block(0,3.664,0,8.94,.164,.187,iron)
    end.block(0,3.24,0,3.28,.86,.141,iron)
    end.label(0,3.24,.074,3.16,.79,paint.signs[23])
    end.at(0,3.24,-.074,Math.PI).label(0,0,0,3.16,.79,paint.signs[s===1?27:24])
    for(let j=-4;j<=4;j++){
      const x=j*.87
      const height=1.39*(1-Math.abs(x)/4.44)
      end.block(x,3.73+height*.5,0,.063,height,.061,pine)
    }
  }
  m.block(0,5.22,0,.197,.112,19.28,iron)
  for(let j=0;j<=10;j++){
    const section=m.at(0,0,1.9*j-9.5)
    for(const s of [-1,1]){
      const x=r*s
      section.block(x,1.89,0,j%2?.058:.105,3.78,.092,iron)
      section.rod([x,3.727,0],[0,5.215,0],j%2?.062:.102,iron)
      if(j%2===0)section.rod([x,2.98,0],[s*3.26,3.743,0],.067,iron)
    }
    if(j%2===0){
      section.block(0,3.76,0,8.82,.073,.089,pine)
      section.rod([0,3.76,0],[0,5.22,0],.064,iron)
      if(j>0&&j<10){
        section.block(0,3.66,0,1.64,.12,.218,iron)
        section.block(0,3.587,0,1.52,.048,.166,'#fff1ca','light')
      }
    }
  }
}

function nursery(m:SetBuilder,b:Box,paint:RoofPaint){
  const rand=sequence(Math.round((b.x+b.z)*1789))
  m.block(0,.616,0,1.05,.13,7.87,iron)
  m.block(0,.718,0,1.05,.084,7.86,sand,'oak')
  for(let j=-2;j<=2;j++){
    for(const x of [-.433,.433])m.block(x,.291,j*1.879,.086,.58,.086,pine)
    m.block(0,.228,j*1.88,.991,.066,.086,pine)
  }
  for(let i=0;i<13;i++){
    const p=m.at(Math.sin(i*1.5)*.133,.757,(i-6)*.585,i*1.22)
    p.can(0,.125,0,.143,.25,i%4?pot:'#cabf9f',1.32,9)
    p.can(0,.235,0,.196,.045,i%4?'#cb784f':cream,1,9)
    p.can(0,.261,0,.174,.021,soil,1,9,'trim')
    rosette(p.at(0,.267,0),rand,.289,.263+rand()*.272)
  }
  for(const s of [-1,1]){
    const a=m.at(.506*s,.616,0,half*s)
    a.label(0,0,.026,.45,.112,paint.signs[b.z<-45?28:29])
  }
}

function bed(m:SetBuilder,b:Box){
  const rand=sequence(Math.floor((b.x*4+b.z)*1963))
  const deep=b.label==='greenRoof'
  const {w,d}=b
  const height=deep?.38:.42
  m.block(0,.046,0,w-.042,.089,d-.042,iron)
  m.block(0,height*.51,0,w-.052,height,d-.052,deep?'#8e9788':'#a97445')
  m.block(0,height-.029,0,w,.072,d,deep?'#bbc3af':'#d9ac6d')
  m.block(0,height+.006,0,w-.178,.018,d-.178,soil,'trim')
  for(const s of [-1,1]){
    m.block(0,height*.52,s*(d*.5-.023),w-.09,.016,.037,iron,'trim')
    for(const x of [-.45,0,.45])m.block(x*w,height*.52,s*(d*.5-.015),.043,height-.037,.032,iron,'trim')
  }
  const n=deep?5:3
  for(let j=0;j<n;j++)for(let i=0;i<7;i++){
    const color=leaves[(i+j*3)%6],z=(j+.5-n/2)*(d-.22)/n
    const p=m.at((i-3)*(w-.18)/7,height,z,rand()*tau)
    const h=.29+rand()*.32
    p.ball(0,h*.28,0,deep?.914:.716,h,deep?.975:.691,color,'trim')
    if(deep){
      for(let k=0;k<5;k++){
        const a=p.at(0,0,0,k*tau/5)
        a.fold([0,.19,0],[.168,h*.66,.236],[.104,h*.92,.429],leaves[(j+k)%6])
      }
      continue
    }
    for(let k=0;k<4;k++){
      const a=p.at(0,0,0,k*2.1)
      const tone=blooms[(i+k+Math.floor(b.x)+j)%blooms.length]
      const top=h*(.83+rand()*.16)
      const leaf=leaves[(j+k+1)%6]
      a.fold([0,.074,0],[.145,h*.48,.21],[.078,h*.77,.338],leaf)
      a.fold([.102,.092,.041],[.137,.08,.051],[.103,top+.021,.138],leaf)
      if(k<3)bloom(a.at(.103,top,.138,0,.23+rand()*.6),tone)
    }
  }
}

export function cultivation(m:SetBuilder,b:Box,paint:RoofPaint){
  switch(b.label){
    case 'glassRoof':greenhouse(m.at(0,-4.38,0),paint);break
    case 'greenRoof':case 'flowers':bed(m,b);break
    case 'herbs':bed(m.at(0,0,0,half),{...b,w:b.d,d:b.w});break
    case 'plants':nursery(m,b,paint);break
    case 'bench':case 'potting':{
      const bench=b.label==='bench'
      const a=m.at(0,0,0,bench?half:0)
      garden(a,{...b,label:'railBench',w:bench?b.d:b.w,d:bench?b.w:b.d},paint)
      if(bench)break
      const s=b.z<-45?1:-1
      for(let i=0;i<3;i++){
        const jar=a.at(1.382*s,b.h,(i-1)*.211)
        jar.can(0,.102,0,.092,.204,pot,1.27,9)
        jar.can(0,.194,0,.121,.043,'#d27a54',1,9)
        if(i===1)rosette(jar.at(0,.212,0),sequence(65),.19,.207)
      }
      a.block(-1.265*s,b.h+.058,0,.394,.113,.41,'#d0c4a7')
      a.block(-1.265*s,b.h+.132,0,.398,.037,.417,pine)
      a.at(-1.265*s,b.h+.151,0,0,-tau/4).label(0,0,0,.357,.111,paint.signs[s>0?28:29])
      break
    }
  }
}
