import type {Group} from 'three'
import type {Box} from '../game/types'
import {SetBuilder} from './geometry'
import {ANNEX} from './roofAnnexLayout'
import type {RoofPaint} from './roofFinishes'
import {northPaving} from './roofAnnexSurface'
import {communications} from './roofCommunications'
import {roofActivity} from './roofActivity'
import {bloom,cultivation} from './roofGlasshouse'

const navy='#224558', blue='#356275', zinc='#b8c2c2', cream='#dfdfd5', bronze='#494942'
const half=Math.PI/2

// Steel posts bear on the central planter and on the outer parapets.
// Keep two independent sightlines toward the inspection walk and the lift.
function skybridge(m:SetBuilder,paint:RoofPaint){
  m.block(0,-.34,0,11,.64,14,navy)
  m.block(0,.41,0,1.23,.82,14,cream)
  m.block(0,.78,0,1.27,.09,14,zinc)
  m.block(0,.821,0,1.06,.044,13.9,'#4a4037')
  for(let j=0;j<36;j++){
    const z=(j-17.5)*.384
    for(const x of [-.22,.22]){
      const h=.431+.057*Math.sin(j*2.154+x*6)
      m.ball(x,.928,z,.65,h,.656,j%3?'#638845':'#8eac4e','trim')
      for(let i=0;i<5;i++){
        const a=m.at(x,1,z,1.26*i+j*1.65)
        a.fold([0,0,0],[.087,.12,.134],[.019,.209,.242],i%2?'#56804b':'#96ae52')
      }
      if(j%3)bloom(m.at(x,.942+h*.45,z,j*1.125,.32),x>0?'#e57c4a':'#fff4d8')
    }
  }
  for(const x of [-5.48,0,5.48]){
    const a=m.at(x,0,0)
    a.block(0,4.16,0,.16,.3,14.3,navy)
    for(const y of [3.999,4.32])a.block(0,y,0,.29,.034,14.34,zinc)
    for(let i=-2;i<=2;i++){
      const b=a.at(0,0,i*3.44)
      b.block(0,2,0,.16,4,.166,blue)
      b.block(0,.86,0,.25,1.72,.28,navy)
      b.block(0,1.705,0,.243,.038,.29,cream)
      b.block(0,3.75,0,.27,.54,.32,navy)
      for(const s of [-1,1])if(s*x<=0)b.rod([0,3.49,0],[s*.89,4.03,0],.104,navy)
    }
    for(let j=-2;j<2;j++){
      const b=a.at(0,0,(j+.5)*3.44)
      for(const s of [-1,1])b.rod([0,1.35,s*1.64],[0,4,-s*1.64],.065,blue,'trim')
    }
  }
  for(let i=-2;i<=2;i++){
    const a=m.at(0,0,i*3.44)
    a.block(0,4.12,0,11.28,.23,.17,blue)
    a.block(0,4.26,0,11.28,.042,.27,zinc)
    for(const x of [-2.65,2.65])a.block(x,3.989,0,1.58,.037,.104,'#fff5db','light')
  }
  for(const s of [-1,1]){
    const a=m.at(-s*2.64,3.49,s*6.89,s===1?0:Math.PI)
    a.block(0,0,0,2.91,.79,.11,navy)
    a.label(0,0,.058,2.81,.71,paint.signs[s>0?16:17])
  }
}

function steelRail(a:SetBuilder,len:number){
  a.block(0,.96,0,len,.068,.076,'#edb14b')
  a.block(0,.46,0,len,.048,.05,bronze)
  a.block(0,.06,0,len,.12,.07,blue)
  const count=Math.ceil(len/1.84)
  for(let i=0;i<=count;i++){
    const x=len*(i/count-.5)
    a.block(x,.48,0,.055,.963,.064,bronze)
    a.block(x,.054,0,.12,.101,.14,zinc)
  }
}

function plinth(a:SetBuilder,b:Box){
  const {w,d,h}=b
  a.block(0,h*.48,0,w,h*.96,d,'#9c9e99')
  a.block(0,h-.083,0,w,.15,d,navy)
  for(let i=0;i<4;i++){
    const width=i%2?d:w
    const m=a.at(0,0,0,i*half).at(0,0,(i%2?w:d)*.5)
    const n=Math.ceil(width/1.5)
    for(let j=0;j<n;j++)m.block(((j+.5)/n-.5)*width,1.37,0,width/n-.03,2.48,.04,j%3?'#ceccc1':'#d5d4cd','trim')
    m.block(0,.11,.013,width,.216,.054,navy)
    m.block(0,2.64,.013,width,.082,.057,zinc)
  }
}

type Shape=(m:SetBuilder,b:Box)=>void
export function northTerrace(room:Group,paint:RoofPaint,steps:Shape,ramp:Shape){
  northPaving(room,paint)
  const details=new SetBuilder()
  const shell=details.part({shareDetails:true}),upper=details.part({shareDetails:true})
  const east=details.part({shareDetails:true}),west=details.part({shareDetails:true})
  skybridge(shell.at(148.5,0,-17),paint)
  roofActivity(details,paint,room)
  for(const b of ANNEX){
    const {x,z,y,h,w,d}=b
    const base=y-h*.5
    const a=shell.at(x,base,z)
    switch(b.label){
      case 'upperStep':steps(a.at(0,0,0,Math.PI),b);break
      case 'accessRamp':ramp(a.at(0,0,0,Math.PI),b);break
      case 'upperRoof':plinth(a,b);break
      case 'deckRail':steelRail(a.at(0,0,0,w<d?half:0),Math.max(w,d));break
      default:{
        const batch=z<=-64?upper:x>141||b.label==='tank'?east:west
        const shape=batch.at(x,base,z)
        if(!communications(shape,b,paint))cultivation(shape,b,paint)
      }
    }
  }
  room.add(shell.finish('Skywalk and north building',paint.mats),
    east.finish('Rainwater recovery',paint.mats),west.finish('Conservatory and roof garden',paint.mats),
    upper.finish('Antenna array',paint.mats),details.finish('Terrace signs and indicators',paint.mats))
}
