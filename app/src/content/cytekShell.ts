import {SetBuilder,type UV} from './geometry'
import {CYTEK_BOXES} from './cytekLayout'
import {clock} from './architecture'
import {enclosedLift} from './elevator'
import {CYTEK_LIFT} from './liftLayout'
import {LIFT_REVEAL} from './layout'
import type {Art} from './finishes'

const half=Math.PI/2,pi=Math.PI
const bone='#e8e4db',ink='#243b40',oak='#bb8760',stone='#d3d2c9',brass='#c89b5e'

export function cytekFacade(m:SetBuilder,screens:SetBuilder,uv:Record<string,UV>,east:boolean){
  // Enclose the perimeter in recessed daylight glazing. The view beyond the
  // mullions sits on a separate plane so the skyline tracks the moving eye.
  function windows(x:number,z:number,yaw:number,w:number,n:number,skyOffset=0){
    const wall=m.at(x,0,z,yaw)
    const view=screens.at(x,0,z,yaw)
    view.label(skyOffset,2.6,-4,w+24,(w+24)*.3125,uv.city)
    wall.block(0,.32,0,w,.64,.17,bone,'trim')
    wall.block(0,.648,.042,w,.052,.3,stone,'trim')
    wall.block(0,.066,.083,w,.132,.095,ink,'trim')
    wall.block(0,5.23,0,w,1.14,.22,bone,'trim')
    wall.block(0,4.617,0,w,.129,.206,ink,'trim')
    wall.block(0,3.48,0,w,.074,.15,ink,'trim')
    wall.plane(0,2.64,-.08,w,4,'#d2eff4','glass')
    for(let i=0;i<=n;i++){
      const a=wall.at(w*(i/n-.5),0,0)
      a.block(0,2.67,.026,.10,4.02,.15,ink,'trim')
      if(i%3===0){
        a.block(0,2.9,.11,.34,5.8,.35,stone,'trim')
        a.block(0,2.9,.289,.153,5.8,.016,bone,'trim')
      }
      if(i<n){
        const shade=.23+.16*(1+Math.cos(i*2.3))
        a.block(w/n*.5,4.55-shade*.5,.06,w/n-.12,shade,.034,'#e8e3d9','fabric')
        a.block(w/n*.5,4.55-shade,.061,w/n-.12,.032,.047,'#9a9a8f','trim')
      }
    }
  }
  if(east){
    windows(349,19,-half,50,15)
    windows(319,-6,0,60,18,10)
    windows(319,44,pi,60,18,-12)
  }else{
    windows(251,19,half,50,15)
    windows(270,44,pi,38,12,12)
  }
}

export function cytekShell(m:SetBuilder,screens:SetBuilder,uv:Record<string,UV>,art:Art){
  cytekFacade(m,screens,uv,false)
  const lobby=m.at(270,0,-6)
  lobby.block(0,2.9,-.11,38,5.8,.22,bone,'trim')
  lobby.block(0,.07,.035,38,.14,.07,ink,'trim')
  for(let i=-18;i<19;i+=2)lobby.block(i,2.9,.003,.015,5.8,.006,'#bebbb4','trim')
  lobby.block(-11,2.21,.06,6.65,4.42,.11,'#af977f','oak')
  lobby.block(-11,4.43,.17,6.69,.093,.37,ink)
  enclosedLift(m,art,CYTEK_LIFT,5,stone,brass)
  screens.label(CYTEK_LIFT.shaft.x,3.52,CYTEK_LIFT.face+LIFT_REVEAL+.023,3.01,.75,uv.brand)
  screens.label(263.88,1.68,-5.95,2.71,.84,uv.directory)
  for(const x of [270,282]){
    lobby.block(x-270,2.12,.036,9.23,1.55,.082,oak,'oak')
    screens.label(x,2.12,-5.914,9.13,1.43,uv.landscape)
  }
  // Acoustic ceiling panels. Each larger space has its own suspended canopy.
  m.block(270,5.9,19,38,.2,50,'#d2d3cc','trim')
  for(let z=-6;z<=44;z+=2)m.block(270,5.785,z,38,.03,.018,'#afb1ac','trim')
  for(let x=251;x<=289;x+=2)m.block(x,5.785,19,.018,.03,50,'#afb1ac','trim')
  for(let z=-4;z<=42;z+=4)for(let x=254;x<289;x+=5){
    m.block(x,5.728,z,2.81,.1,.45,'#b1b3ad','trim')
    m.block(x,5.669,z,2.68,.022,.361,'#fffdf0','light')
  }
  function canopy(x:number,z:number,y:number,w:number,d:number){
    const a=m.at(x,y,z)
    a.block(0,.1,0,w,.16,d,ink,'trim')
    for(let i=0;i<d-.08;i+=.154){
      a.block(0,0,i-d*.5+.072,w,.126,.085,oak,'oak')
    }
    for(const s of [-1,1]){
      a.block(0,-.068,s*d*.31,w*.89,.054,.095,'#fff2cd','light')
      for(const t of [-1,1])a.block(w*.42*t,(5.8-y)*.5,s*d*.36,.044,5.8-y,.044,ink,'trim')
    }
  }
  canopy(259,4,4.22,8.25,4.75)
  canopy(270,20.72,4.42,11,4)
  canopy(274.4,31,4.16,8.7,4.12)
  canopy(281,16.8,4.03,5.3,3.1)
  for(const z of [18,24])for(const x of [254,259]){
    const a=m.at(x,3.84,z)
    for(const s of [-1,1])a.block(1.35*s,.96,0,.016,1.92,.016,ink,'trim')
    a.block(0,0,0,3.44,.117,.177,ink,'trim')
    a.block(0,-.065,0,3.38,.016,.147,'#ffffea','light')
  }
  for(const b of CYTEK_BOXES){
    const {x,z,h,w,d}=b
    if(b.label==='glass'){
      const size=Math.max(w,d)
      const a=m.at(x,0,z,w>d?0:half)
      a.plane(0,h/2,0,size,h,'#b9d7d8','glass')
      for(const level of [1.08,1.18])a.block(0,level,0,size,.033,.01,'#b6c9c8','trim')
      for(const level of [.058,h-.058,3.26])a.block(0,level,0,size,.116,.15,ink,'trim')
      const n=Math.ceil(size/2.16)
      for(let j=0;j<=n;j++)a.block((j/n-.5)*size,h/2,0,.074,h,.137,ink,'trim')
      for(const s of [-1,1])a.block((size/2-.041)*s,h/2,0,.095,h,.163,oak,'oak')
    }
  }
  // Continuous oak lining on the public face of the executive office.
  const lining=m.at(263.93,0,8,-half)
  lining.block(0,2.3,0,14,4.6,.14,ink,'trim')
  for(let i=-42;i<=42;i++)lining.block(i*.164,2.3,.091,.123,4.57,.081,i%3?oak:'#c99868','oak')
  const brand=lining.at(-3,2.23,.16)
  brand.block(0,0,0,5.23,1.38,.099,brass)
  screens.at(263.93,0,8,-half).label(-3,2.23,.218,5.16,1.29,uv.brand)
  lining.block(0,.11,.14,14,.22,.085,ink)
  m.block(270,4.65,8,12.36,.12,14.38,'#e8dfcd','trim')
  for(const z of [4,8,12])m.block(270,4.58,z,4,.04,.47,'#ffebc7','light')
  m.at(276.09,0,5.61,half).label(0,1.6,.016,.81,.311,art.signs.fadi)

  function plaque(x:number,y:number,z:number,angle:number,room:number,w=1.92){
    const a=m.at(x,y,z,angle)
    a.block(0,0,0,w+.038,w/4+.038,.086,brass)
    screens.at(x,y,z,angle).label(0,0,.048,w,w*.25,uv['room'+room])
  }
  plaque(259,3.83,3,pi,0,2.75)
  m.block(259,4.02,3,.11,.35,.09,ink)
  plaque(276.1,2.19,5.09,half,4)
  plaque(256.9,1.77,36.54,-half,7,1.63)
  plaque(269.25,2.19,26.92,-half,2,1.23)
  plaque(278,2.35,19.95,0,3)
  plaque(263.9,2.2,21.16,-half,6)
  plaque(272.5,2.05,36.53,pi,5)
  plaque(257.09,2.025,32.58,pi,1,1.94)
  m.block(257.09,1.26,32.64,2.08,2.52,.1,oak,'oak')

  // SOC displays and the large client presentation share the display atlas.
  const wall=m.at(270,0,15.24)
  wall.block(0,2.265,0,11.84,4.53,.36,'#77634f','oak')
  for(let i=-38;i<=38;i++)wall.block(i*.153,2.25,.201,.098,4.46,.07,oak,'oak')
  wall.block(0,2.52,.26,6.46,3.68,.135,'#1f2a2d')
  screens.label(270,2.52,15.58,6.32,3.55,uv.network)
  for(const s of [-1,1]){
    wall.block(4.55*s,2.24,.26,2.08,1.21,.1,ink)
    wall.print(4.55*s,2.24,.315,2,1.13,art.map[s<0?'screen1':'screen2'])
    wall.block(s*5.78,2.33,.238,.051,4.06,.052,'#fff1cb','light')
  }
  const stage=m.at(274.18,0,26.1)
  stage.block(0,2.3,0,9.8,4.6,.16,'#cba580','oak')
  for(let j=-4;j<=4;j++)stage.block(j,2.3,0,.017,4.6,.181,'#856851','trim')
  stage.block(0,2.37,.17,5.58,3.17,.15,ink)
  screens.label(274.18,2.37,26.36,5.48,3.08,uv.review)
  stage.block(0,2.3,-.13,7.21,1.2,.101,ink)
  screens.at(274.18,2.3,25.9,pi).label(0,0,0,7.11,1.11,uv.landscape)
  for(const s of [-1,1]){
    stage.bevel(s*3.24,2.3,.17,.22,1.45,.21,.035,ink)
    stage.block(s*4.43,2.25,.121,.05,3.93,.06,'#fff3d9','light')
  }
  clock(stage.at(-3.85,3.3,.116))
}
