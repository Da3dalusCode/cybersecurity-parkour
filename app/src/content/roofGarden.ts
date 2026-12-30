import {SetBuilder} from './geometry'
import {vaultMat} from './furniture'
import {sequence,tau,type RoofPaint} from './roofFinishes'
import type {Box, Point} from '../game/types'

const walnut='#955a3c', bronze='#484342', cream='#f1e3cc', spruce='#2a615f'
const timber=['#ad6b40','#c48550','#b97a49','#c38758','#ac6f46']
const leaf=['#43744e','#648946','#7b9846','#547e49','#98aa54','#6b914b']
const pottery=['#ad6247','#d5c9b3','#36716d','#c67a55']

function pot(m:SetBuilder,r:number,h:number,c:string){
  m.can(0,.054,0,r*.72,.103,'#5f5448',1,16)
  m.can(0,h*.5,0,r*.76,h,c,1.32,16)
  m.can(0,h-.083,0,r*1.012,.1,c,1,16)
  m.can(0,h-.028,0,r*1.02,.058,'#ede2c9',1,16)
  m.can(0,h+.007,0,r*.93,.02,'#4c3c34',1,16)
}

function flowers(m:SetBuilder, seed:number, r=.34, count=24) {
  const rand=sequence(seed)
  for(let j=0;j<count;j++) {
    const a=j*2.399963
    const d=.87*r*Math.sqrt(rand())
    const b=m.at(d*Math.sin(a),0,d*Math.cos(a),a)
    const h=.18+rand()*.26
    const k=.21+rand()*.094
    const p:Point=[0,h+.08,k],q:Point=[-.054,h*.8,.05],t:Point=[.058,h*.79,.05],s:Point=[.005,h*.82,.09]
    const color=leaf[j%leaf.length]
    b.fold([0,0,0],q,s,color)
    b.fold([0,0,0],s,t,leaf[(j+1)%leaf.length])
    b.fold(p,s,q,leaf[(j+2)%leaf.length])
    b.fold(p,t,s,color)
    if(j%4===0) {
      b.limb([0,h*.36,.02],[.16,h+.144,.113],.009,.004,leaf[0])
      b.ball(.16,h+.145,.113,.157,.108,.132,seed%2?'#ed9952':'#e9c9ac')
      b.ball(.18,h+.188,.122,.086,.062,.086,'#e99c42')
    }
  }
}

function sapling(m:SetBuilder,seed:number) {
  pot(m,.648,.775,pottery[seed%4])
  m.can(0,.821,0,.126,.92,'#6b5142',.74)
  const rand=sequence(seed)
  // Open branches are visible underneath the crown. Folded blades along its
  // rim catch the light and break the outline at eye height.
  for(let j=0;j<5;j++){
    const b=m.at(0,0,0,j*2.4+rand()*.41)
    const z=.36+.62*rand(),h=2.27+rand()*1.4
    b.limb([0,1.21,0],[0,1.85,z*.6],.055,.048,'#80604b')
    b.limb([0,1.82,z*.6],[.02,h+.078,z],.052,.021,'#715444')
    b.limb([0,h*.7,z*.73],[.36,h+.014,z],.023,.012,'#654e3e')
    for(let i=0;i<6;i++){
      const offset=i*2.39
      const x=.43*Math.cos(offset),y=.35*Math.sin(offset)
      const radius=.72+rand()*.54
      const crown=b.at(x,h+y,z+.54*Math.sin(offset))
      crown.ball(0,0,0,radius*1.24,radius*.82,radius,
        leaf[(seed+j+i)%leaf.length])
      // Every spray starts inside the crown. Keep the tips close enough to
      // break up the silhouette without stray triangles in the sky.
      for(let l=0;l<4;l++){
        const sprig=crown.at(0,.066,0,l*1.57+i,-.22+rand()*.59)
        const p:Point=[0,.171,radius*.65],r:Point=[.02,.09,radius*.58]
        sprig.fold([0,0,.117],[-.121,.02,radius*.521],p,leaf[(l+j)%6])
        sprig.fold([.021,0,.09],[.081,.04,radius*.518],r,leaf[(l+j+1)%6])
      }
    }
  }
  flowers(m.at(0,.789,0),seed,.52,20)
  m.contact(.14,.002,0,3,2.5)
}

function mug(m:SetBuilder,c:string){
  m.can(0,.057,0,.045,.11,c,1.03,12)
  m.can(0,.115,0,.039,.002,'#412919',1,12)
  m.wire([[.033,.026,0],[.075,.026,0],[.082,.062,0],[.066,.086,0],[.039,.085,0]],.007,c,8,4)
}

function tabletop(m:SetBuilder,w:number,h:number,d:number){
  const pieces=Math.round(d/.15)
  for(let i=0;i<pieces;i++){
    const z=d*((i+.5)/pieces-.5)
    m.block(0,h-.035,z,w,.07,d/pieces-.007,timber[(i+2)%5],'oak')
    for(const x of [-1,1])m.can(x*(w*.5-.19),h-.002,z,.009,.006,'#78675b',1,6)
  }
  for (const s of [-1,1]){
    const a=m.at(s*(w*.5-.193),0,0)
    a.block(0,h-.113,0,.108,.093,d-.05,bronze)
    a.block(0,.058,0,.14,.074,d-.042,bronze)
    for(const z of [-1,1])a.rod([0,.06,z*(d*.5-.107)],[0,h-.096,z*(d*.5-.17)],.089,bronze)
  }
  m.block(0,h*.44,0,w-.42,.085,.08,'#61564a')
  m.contact(0,0,0,w*1.39,d*2.3)
}

function papers(m:SetBuilder) {
  m.block(0,.01,0,.288,.02,.204,'#d09c4a')
  m.block(.009,.023,.002,.29,.005,.216,'#f7f3e4')
  for(let j=0;j<5;j++)m.block(-.017,.026,(j-3)*.019,.173,.002,.005,'#9aa2a0')
  m.at(.076,.035,.024,.41,0).rod([-.062,0,0],[.062,0,0],.011,'#476784')
}

// A gently tapered seatback and separate piping keep the silhouettes soft.
function seat(m:SetBuilder,reverse:boolean) {
  const wicker='#84654d'
  const upholstery=reverse?'#92acaa':'#e1cab3'
  for(const x of [-.56,.56])for(const z of [-.94,.94])m.can(x,.14,z,.043,.28,bronze,.88,8)
  m.bevel(0,.297,0,1.29,.233,2.38,.057,wicker)
  for(let i=0;i<4;i++)m.block(0,.22+i*.049,0,1.299,.017,2.34,'#9f805d','oak')
  m.bevel(-.565,.538,0,.166,.575,2.36,.064,wicker)
  for(const z of [-1,1]){
    m.bevel(0,.502,z*1.119,1.27,.362,.144,.041,wicker)
    m.bevel(.087,.498,z*.516,1.022,.17,1.026,.062,upholstery,'fabric')
    m.at(-.376,.692,z*.516,0,0,.13).bevel(0,0,0,.183,.388,1.026,.07,upholstery,'fabric')
  }
  const pad=m.at(-.13,.745,reverse?.63:-.63,.23,.23,.36)
  pad.bevel(0,0,0,.213,.466,.426,.098,reverse?'#ba6543':spruce,'fabric')
  pad.orb(.092,0,0,.02,.052,.052,bronze)
  m.contact(0,0,0,2.55,3.54)
}

function chair(m:SetBuilder){
  // Slung molded seat on a splayed steel base.
  for(const x of [-1,1])for(const z of [-1,1]){
    m.rod([x*.233,.017,z*.224],[x*.137,.436,z*.136],.036,bronze)
    m.can(x*.233,.017,z*.224,.029,.032,'#373337',1,7)
  }
  m.bevel(0,.45,0,.525,.109,.46,.048,'#deb067')
  m.at(0,.456,-.172,0,-.204).bevel(0,.22,-.031,.53,.481,.077,.036,'#ce9457')
  for(let i=0;i<4;i++)m.at(0,.456,-.172,0,-.204).block(0,.184+.05*i,.009,.324,.011,.004,'#885539')
  m.contact(0,0,0,1.12,.95)
}

function shade(m:SetBuilder,second:boolean) {
  const half=3.865, edge=4.966
  const beam='#a86842'
  for(const x of [-1,1]){
    m.block(3.6*x,-.101,0,.184,.218,10,beam,'oak')
    m.block(3.6*x,-.232,0,.087,.038,9.65,'#5d4534')
    for(const z of [-1,1])m.rod([3.6*x,-.8,4.72*z],[3.6*x,0,3.95*z],.128,'#855332')
  }
  for(const z of [-1,0,1])m.block(0,.053,edge*z,7.76,.205,.15,walnut,'oak')
  // Canvas bays, each edge hemmed and slightly lower between battens.
  const count=12
  for(let i=0;i<count;i++){
    const x0=half*(2*i/count-1),x1=half*(2*(i+1)/count-1)
    const c=i%2?cream:second?'#bb5c3f':'#3e7e82'
    function corner(x:number,k:number):Point{
      return [x,.108-.264*Math.abs(Math.sin(k*tau/6)),edge*(k/6-1)]
    }
    for(let k=0;k<12;k++){
      const a=corner(x0,k),b=corner(x1,k),p=corner(x0,k+1),q=corner(x1,k+1)
      m.fold(a,b,p,c);m.fold(p,b,q,c)
    }
    for(const s of [-1,1]){
      const z=s*(edge+.094)
      m.block((x0+x1)*.5,-.134,z,x1-x0,.26,.035,c)
      m.block((x0+x1)*.5,-.236,z,x1-x0,.016,.041,cream)
    }
    if(i%2===0)m.block(x0,-.016,0,.054,.068,9.98,walnut)
  }
  for(let s=-1;s<=1;s++){
    const z=s*3.86
    const arch=(x:number):Point=>[x,2.969-3.6+.043*x*x,z]
    const knots=Array.from({length:9},(_,k)=>arch((k-4)*.89))
    m.wire(knots,.012,'#343533',16,4)
    for(let j=-4;j<=4;j++){
      const [x,y]=arch(j*.74)
      m.can(x,y-.05,z,.03,.102,bronze,1,6)
      m.orb(x,y-.138,z,.093,.12,.093,'#fff1be','light')
    }
  }
}

function menu(m:SetBuilder,paint:RoofPaint) {
  const face=m.at(0,0,0,Math.PI)
  for(const sx of [-1,1])for(const sz of [-1,1])face.rod([sx*.473,0,sz*.167],[sx*.473,1.627,0],.06,walnut)
  face.block(0,.99,0,.937,1.29,.105,spruce)
  face.block(0,1.655,0,1.129,.077,.114,'#875035')
  for(const z of [-1,1]){
    const sign=face.at(0,0,0,z===1?0:Math.PI)
    sign.label(0,.996,.056,.908,1.199,paint.signs[9])
  }
}

export function garden(m:SetBuilder,b:Box,paint:RoofPaint){
  const {x,z,w,d,h}=b
  const seed=Math.floor(x*5+z*11)
  switch(b.label){
    case 'tree': sapling(m,seed); break
    case 'urn':
      pot(m,.383,.79,pottery[seed%4])
      flowers(m.at(0,.807,0),seed,.37,32)
      break
    case 'hedge':
      m.block(0,.418,0,w,.835,d,'#986243','oak')
      m.block(0,.826,0,w+.025,.042,d+.025,bronze)
      for(let i=0;i<26;i++){
        const x=i%2?.257:-.28,z=(i/2-6.25)*.472
        const r=.712+.092*Math.sin(i*4)
        m.ball(x,.962+.056*Math.sin(i),z,r,.611,r,leaf[(i*7+seed)%6])
        m.ball(x*.36,1.083,z+.036,.617,.427,.62,leaf[(i+seed+3)%6])
      }
      break
    case 'railBench':tabletop(m,w,h,d);break
    case 'picnic':
      tabletop(m,w,h,d)
      vaultMat(m.at(0,h,0),d)
      papers(m.at(1.093,h,.09,.186))
      mug(m.at(1.21,h,-.212),spruce)
      mug(m.at(-1.078,h,.09),cream)
      m.can(-1.237,h+.074,-.184,.042,.148,'#da684b',1,10)
      m.can(-1.237,h+.149,-.184,.041,.006,'#d2d1c8',1,10)
      break
    case 'lunchBar':
      tabletop(m,w,h,d)
      for(let i=0;i<9;i++)m.block(0,.112+i*.091,.436,3.05,.08,.039,timber[i%5],'oak')
      for(let j=0;j<3;j++)mug(m.at(1.32-j*.17,h,.206,j*2.2),j?cream:spruce)
      papers(m.at(-1.121,h,.12))
      break
    case 'menu':menu(m,paint);break
    case 'pergola':
      m.block(0,1.8,0,.184,3.61,.184,walnut,'oak')
      m.block(0,.182,0,.221,.369,.221,bronze)
      m.block(0,.39,0,.218,.027,.216,'#b79563')
      break
    case 'pergolaTop':shade(m,z>10);break
    case 'cushion':seat(m.at(0,0,0,x<118?0:Math.PI),z<4);break
    case 'bistro':chair(m.at(0,0,0,z<10.5||z>12&&z<16.3?0:Math.PI));break
    case 'cafe':
      m.can(0,.053,0,.333,.071,bronze,1,13)
      m.can(0,.373,0,.047,.679,bronze)
      m.can(0,.697,0,.601,.104,walnut,1,22,'oak')
      m.can(0,.736,0,.605,.032,'#d9a877',1,22,'oak')
      mug(m.at(.319,.754,.2,.74),cream)
      papers(m.at(-.17,.75,-.012,.366))
      m.contact(0,0,0,1.7,1.7)
      break
  }
}
