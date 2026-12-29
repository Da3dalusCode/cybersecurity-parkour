import type {Box,Point} from '../game/types'
import {SetBuilder} from './geometry'
import {mechanical} from './roofMechanical'
import {tau,type RoofPaint} from './roofFinishes'

const half=Math.PI/2
const graphite='#354753',navy='#213743',zinc='#98a7ad',chalk='#e1e6e1',orange='#e77b42'
const green='#256159',red='#b8432d'

function tank(m:SetBuilder,paint:RoofPaint,right:boolean){
  m.can(0,.145,0,2.28,.29,graphite,1,24)
  m.can(0,2.69,0,2.14,4.92,'#447f78',1,32)
  for(let j=0;j<7;j++){
    const y=.35+j*.779
    m.can(0,y,0,2.18,.064,graphite,1,32,'trim')
    m.can(0,y+.039,0,2.18,.018,zinc,1,32,'trim')
  }
  m.can(0,5.17,0,2.18,.12,chalk,1,32)
  m.can(0,5.409,0,2.16,.38,'#aec0bb',.32,32)
  m.can(0,5.67,0,.71,.174,graphite,1,18)
  const side=m.at(0,3.2,0,right?1.32:0)
  side.block(0,0,2.149,2.5,.699,.117,graphite)
  side.label(0,0,2.211,2.44,.61,paint.signs[18])
  for(const s of [-1,1])side.rod([s*1.16,0,2.18],[s*.905,0,1.812],.094,zinc,'trim')
  if(right){
    m.wire([[1.98,1.2,.75],[2.1,.7,.75],[2.16,.154,.75],[3,.12,1.54],[4.12,.12,2]],.093,graphite,12,8)
    for(const y of [.8,2.19]){
      m.at(-3,y,0,0,0,half).can(0,0,0,.138,2.38,'#7e9c9a',1,9)
      m.at(-3,y,0,0,0,half).can(0,0,0,.168,.22,zinc,1,9)
    }
  }
  const level=m.at(0,0,0,.69)
  level.block(0,2.47,2.181,.24,4.15,.101,navy)
  level.block(0,1.983,2.239,.148,3.06,.019,'#8ae8e1','light')
  for(let j=0;j<=20;j++)level.block(-.06,.47+j*.2,2.252,j%5?.044:.09,.019,.012,chalk,'trim')
  const ladder=m.at(0,0,0,-.81)
  for(const s of [-1,1]){
    ladder.rod([s*.238,.4,2.209],[s*.238,5.56,2.209],.059,zinc)
    ladder.rod([s*.238,5.56,2.209],[s*.238,5.32,1.45],.05,zinc,'trim')
  }
  for(let j=0;j<16;j++)ladder.block(0,.55+j*.293,2.206,.48,.046,.055,chalk,'trim')
}

export function stationFacing(label:string){
  return label==='irrigation'?-half:label==='uplink'?-.57:label==='fanSwitch'?Math.PI-.48:.59
}

function station(m:SetBuilder,paint:RoofPaint,b:Box){
  const valve=b.label==='irrigation'
  const reading=b.label==='gauge'
  const dish=b.label==='uplink'
  const tint=dish?'#32607b':green
  const a=m.at(0,0,0,stationFacing(b.label!))
  const w=valve?1.24:.69
  const h=b.h
  a.block(0,.064,0,w,.128,.61,graphite)
  a.block(0,h*.47,0,w-.051,h-.12,.508,tint)
  a.block(0,h-.032,0,w+.042,.059,.59,zinc)
  a.block(0,h-.383,.265,w-.085,.59,.039,'#c0cac6')
  if(valve){
    for(const x of [-.36,0,.36]){
      a.can(x,.36,.276,.034,.718,'#905a39',1,9)
      const wheel=a.at(x,h-.363,.359,0,half)
      wheel.can(0,0,0,.061,.181,graphite,1,11)
      for(let j=0;j<10;j++){
        const v=wheel.at(0,.09,0,tau*j/10)
        v.block(0,0,.131,.095,.027,.024,red)
        if(j%2===0)v.block(0,0,.071,.022,.024,.15,red)
      }
    }
  }else{
    const front=a.at(0,h-.248,.299)
    front.block(0,0,0,.526,.195,.071,navy)
    if(dish||reading)front.label(0,0,.039,.465,.116,paint.signs[dish?31:19])
    else for(let i=0;i<8;i++)front.block((i-3.5)*.054,0,.038,.044,.084,.024,i<5?'#8ac9a6':green,'light')
    for(let j=-1;j<=1;j++)front.at(.16*j,-.244,.01,0,half).can(0,0,0,.043,.039,
      j===0?'#63c587':j<0?'#eb6d40':navy,1,9)
    for(let j=0;j<5;j++)a.block(0,.243+j*.04,.258,.368,.017,.014,navy,'trim')
  }
  a.block(0,h+.127,-.19,.087,.3,.071,graphite)
  a.block(0,h+.339,-.19,1.72,.48,.077,graphite)
  a.label(0,h+.339,-.147,1.66,.415,paint.signs[valve?25:dish?20:reading?30:24])
  a.block(0,h+.071,-.186,1.636,.056,.085,navy)
  a.block(0,h+.589,-.163,1.72,.034,.149,zinc,'trim')
}

// Reflectors have a shallow spun bowl, rear ribs, three feed struts
// and a braced steel mount. Keep the dishes clear of the cable crossing.
function dish(m:SetBuilder){
  m.can(0,.124,0,1.76,.248,graphite,1,16)
  m.can(0,1.05,0,.533,1.96,zinc,.77,12)
  for(let j=0;j<6;j++){
    const p=m.at(0,0,0,j*tau/6)
    p.rod([0,.226,1.32],[0,1.55,.396],.127,graphite)
    p.block(0,.248,1.32,.34,.094,.36,'#667e87')
  }
  m.can(0,2.019,0,.574,.439,graphite,1,12)
  m.at(0,2.19,0,0,0,half).can(0,0,0,.392,1.49,'#ad4a33',1,12)
  const a=m.at(0,2.62,0,0,.87)
  a.can(0,-.178,0,.627,.331,zinc,.71,12)
  const pt=(angle:number,k:number,offset=0):Point=>[Math.sin(angle)*1.83*k,.57*k*k+offset,Math.cos(angle)*1.83*k]
  a.shell(32,6,(angle,j)=>pt(angle,j*.2,-.053),'#9eb5bc')
  a.shell(32,6,(angle,j)=>pt(angle,1-j*.2),chalk)
  for(let j=0;j<16;j++){
    const r=a.at(0,0,0,j*tau/16)
    r.rod([0,-.122,.21],[0,.5,1.819],.046,'#718089','trim')
    r.rod(pt(-tau/32,1),pt(tau/32,1),.048,'#bac7ca','trim')
  }
  for(let j=0;j<3;j++)a.rod(pt(j*tau/3,.8),[0,1.65,0],.038,graphite)
  a.can(0,1.649,0,.19,.441,orange,.59)
  a.can(0,1.879,0,.13,.059,navy)
}

function tower(a:SetBuilder,paint:RoofPaint){
  a.block(0,.32,0,1.36,.64,1.36,graphite)
  for(let i=0;i<4;i++){
    const p=a.at(0,0,0,i*half)
    for(let j=0;j<3;j++){
      const y=.65+j*.83,w=.574-j*.118
      const color=j%2?chalk:red
      p.rod([w,y,w],[w-.118,y+.83,w-.118],.107,color)
      p.rod([w,y,w],[.118-w,y+.83,w-.118],.065,color)
      p.rod([w,y,w],[-w,y,w],.063,color)
    }
  }
  a.can(0,3.17,0,.46,.172,red,1,12)
  a.can(0,3.43,0,.174,.483,graphite,1,12)
  a.can(0,3.69,0,.318,.084,zinc,1,12)
  a.can(0,3.944,0,.261,.438,'#ff6f49',.89,12,'light')
  for(let j=0;j<4;j++)a.can(0,3.807+j*.089,0,.265,.025,'#fbccb9',1,12,'light')
  a.can(0,4.17,0,.273,.099,red,.68,12)
  a.can(0,4.332,0,.028,.32,navy)
  const panel=a.at(.568,1.36,.124,1.29)
  panel.block(0,0,0,1.16,.729,.226,chalk)
  panel.label(0,.112,.115,1.102,.281,paint.signs[22])
  panel.at(0,-.151,.141,0,half).can(0,0,0,.083,.06,red,1,12)
}

function carrier(a:SetBuilder,paint:RoofPaint){
  for(const side of [-1,1]){
    const face=a.at(0,.118,.368*side,side===1?0:Math.PI)
    face.block(0,0,0,3.42,.219,.084,graphite)
    face.label(0,0,.047,.845,.208,paint.signs[26])
    for(let k=0;k<6;k++)for(const s of [-1,1]){
      face.at((.62+k*.175)*s,0,.043,0,0,-.42).block(0,0,0,.075,.18,.012,'#ffce55','trim')
    }
  }
  for(let i=-2;i<=2;i++){
    a.at(0,.146,i*.107,0,0,half).can(0,0,0,.052,3.4,i%2?orange:navy,1,7)
  }
  for(let j=-4;j<=4;j++)a.block(j*.383,.045,0,.078,.071,.76,zinc)
}

export function communications(m:SetBuilder,b:Box,paint:RoofPaint){
  switch(b.label){
    case 'tank':tank(m,paint,b.x>138);break
    case 'uplink':case 'gauge':case 'fanSwitch':case 'irrigation':station(m,paint,b);break
    case 'dish':dish(m.at(0,0,0,b.x>140?-.51:b.x<126?2.36:.59));break
    case 'beacon':tower(m,paint);break
    case 'cableTray':carrier(m,paint);break
    case 'pipeLeg':mechanical(m,{...b,label:'stanchion'},paint);break
    case 'junction':{
      m.block(0,.105,0,1.78,.21,1.28,graphite)
      m.block(0,1.024,0,1.725,1.67,1.209,'#87999c')
      m.block(0,1.88,0,1.779,.098,1.279,graphite)
      for(const s of [-1,1]){
        const front=m.at(0,.984,s*.604,s>0?0:Math.PI)
        for(const x of [-.42,.42]){
          front.block(x,.034,0,.802,1.592,.049,'#ced2ce')
          front.block(x*.3,.12,.041,.048,.228,.067,graphite)
          for(let j=0;j<6;j++)front.block(x,j*.045-.613,.03,.603,.018,.024,graphite,'trim')
          front.block(x,.528,.031,.331,.135,.028,navy)
          front.block(x,.528,.05,.19,.044,.018,'#86ecc7','light')
        }
      }
      for(let j=-1;j<=1;j++){
        const s=b.x<146?1:-1
        m.wire([[-.299,.096,-.666],[-.299,.096,-.827],[-.087,.08,-1.294],[s*.211,.079,-1.778],[s*.211,.079,-3.919]]
          .map(([x,y,z]):Point=>[x+.136*j,y,z]),.053,j?navy:orange,8,7)
      }
      break
    }
    case 'duct':{
      const turned=b.w<b.d
      mechanical(m.at(0,0,0,turned?half:0),{...b,label:'vent',w:Math.max(b.d,b.w),d:Math.min(b.w,b.d)},paint)
      break
    }
    case 'transmitter':{
      m.block(0,1.02,0,4.24,2.04,2.03,'#ced3cc')
      for(const s of [-1,1]){
        const side=m.at(0,1,s*1.021,s===1?0:Math.PI)
        side.block(0,0,0,3.99,1.81,.037,zinc)
        side.label(-1.012,.358,.021,1.56,.39,paint.signs[b.x<130?27:20])
        side.block(.93,0,0,1.74,1.68,.058,navy)
        for(let j=0;j<16;j++)side.block(.93,.735-j*.096,.061,1.69,.041,.068,graphite,'trim')
      }
      m.block(0,2.067,0,4.3,.106,2.1,graphite)
      break
    }
    default:return false
  }
  return true
}
