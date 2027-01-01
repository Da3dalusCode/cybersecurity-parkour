import {MathUtils,type Bone} from 'three'
import {Figure,dye,mix,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

// Millimetres in the standing rig. +X is Logan's left. The jacket, its
// interfacing and the V of the waistcoat all use the same chest contour.
const wool='#d1dfeb',lapel='#edf3f8',edge='#78899f',plum='#563572',trousers='#57225b'
const gold='#eca52c',light='#ffda76',brass='#a66323',silk='#282536',leather='#191722'
const smooth=MathUtils.smoothstep
const soft=(x:number)=>Math.exp(-x*x)

const cut:Ring[]=[
  [-136,157,122,-13,0,.67],[-134,289,203,-10,0,.71],[-128,299,216,-8,0,.95],
  [-118,301,217,-8],[-32,298,218,-7],[35,299,223,-3],[79,302,226,2],
  [112,305,232,6],[136,308,234,8],[163,315,234,11],[187,319,234,11],
  [218,326,235,12],[251,331,235,12],[283,337,236,12],[314,343,236,11],
  [348,350,234,9],[376,354,232,6],[411,359,228,4],[448,361,223,0],
  [487,361,216,-3],[521,353,206,-4],[542,340,196,-5],[563,315,183,-5],
  [588,258,168,-3],[619,180,147,4],[646,141,126,16],[657,109,92,30],[660,1,1,37],
]

function front(x:number,y:number,extra=0):Point{
  const hi=Math.max(1,cut.findIndex(row=>row[0]>=y))
  const z=(i:number)=>{
    const [,w,d,c=0]=cut[i]
    return c+d*Math.sqrt(Math.max(0,1-(x/w)**2))
  }
  return [x,y,extra+MathUtils.lerp(z(hi-1),z(hi),(y-cut[hi-1][0])/(cut[hi][0]-cut[hi-1][0]))]
}

// A curved, folded panel between two traced edges. Sample across the chest
// too, so a wide lapel never cuts into the curved front of the coat.
function panel(f:Figure,side:number,rows:[number,number,number][],tint:string,raise:number,round:number){
  const grid=rows.map(([y,inner,outer])=>Array.from({length:7},(_,i)=>{
    const t=(side>0?i:6-i)/6
    return front(side*MathUtils.lerp(inner,outer,t),y,raise+round*Math.sin(Math.PI*t))
  }))
  f.panel(grid,tint,(c,_,i)=>c.multiplyScalar(.91+.12*Math.sin(Math.PI*i/6)))
}

// Roll each lapel over the chest in one continuous piece. The outer edge
// turns in to meet the collar at the notch, then returns to the shoulder.
function jacketFront(f:Figure,s:number){
  const rows=[
    [265,0,2],[282,8,14],[309,23,42],[344,44,87],[374,62,132],
    [404,78,183],[429,92,223],[444,100,246],[448,102,248],[453,104,245],
    [466,109,223],[478,114,202],[483,116,197],[487,117,199],[495,119,224],
    [499,120,226],[504,121,224],[520,123,211],[541,124,194],[562,123,177],
    [583,120,161],[603,116,149],[621,112,138],[637,110,127],[646,111,118],
  ]
  const grid=rows.map(([y,inner,outer])=>Array.from({length:13},(_,i)=>{
    const t=i/12
    const roll=soft((t-.23)/.31)*smooth(y,260,426)
    const tuck=soft((y-483-(t-1)*26)/4)
    const z=(21-15*t+12*roll-3*tuck)*(1-.89*smooth(y,602,646))
    return front(s*MathUtils.lerp(inner,outer,t),y,z)
  }))
  const outside=grid.map(row=>row[12])
  const inside=grid.map(row=>row[0])
  const under=(pts:Point[])=>pts.map(([x,y])=>front(x,y,-1))
  f.strip(outside,under(outside),edge)
  f.strip(inside,under(inside),'#9299ae')
  // Pressed edges separate the white lapel from the coat under the pink rim light.
  f.sweep(outside.map(([x,y,z],i)=>[x,y,z,i===0||i===outside.length-1?.6:1.9]),'#97a4b5',6,[0,0,1])
  if(s<0)grid.forEach(row=>row.reverse())
  f.panel(grid,lapel,(c,j,i)=>{
    const t=s<0?1-i/12:i/12
    const fold=soft((rows[j][0]-483-(t-1)*26)/8)
    c.multiplyScalar(.94+.17*soft((t-.26)/.28)-.31*t**8-.29*fold-.16*smooth(j,18,24))
  })

  // The shirt points fold down over the base of the collar.
  const points=[
    [509,78,80,224,224],[516,73,85,226,224],[544,55,104,224,206],
    [569,38,118,221,184],[588,22,122,211,165],[604,17,117,199,151],
    [617,32,111,189,139],[632,71,107,158,113],[642,101,105,102,97],
  ].map(([y,x1,x2,z1,z2])=>Array.from({length:9},(_,i):Point=>{
    const t=i/8
    return [s*MathUtils.lerp(x1,x2,t),y,MathUtils.lerp(z1,z2,t)+10*Math.sin(Math.PI*t)]
  }))
  for(const i of [0,8]){
    const line=points.map(row=>row[i])
    f.strip(line,line.map(([x,y,z])=>[x,y-4,z-23]),'#452966')
  }
  if(s<0)points.forEach(row=>row.reverse())
  f.panel(points,'#8661ad',(c,j,i)=>c.multiplyScalar(.79+.26*Math.sin(i*Math.PI/8)-.15*smooth(j,4,8)))
}

function coat(f:Figure,skin:string){
  // Densify only the band of wool gathered under each arm. Three folds
  // fan away from the shoulder as he leans on the cane.
  const pattern:Ring[]=[]
  for(const [i,r] of cut.entries()){
    pattern.push(r)
    if(r[0]<79||r[0]>314)continue
    const steps=r[0]>=136&&r[0]<=251?5:3
    for(let k=1;k<steps;k++){
      const t=k/steps
      const lerp=(j:number)=>MathUtils.lerp(r[j]!,cut[i+1][j]!,t)
      pattern.push([lerp(0),lerp(1),lerp(2),lerp(3)])
    }
  }
  f.loft(pattern,wool,80,(v,c,a,row)=>{
    const x=Math.abs(v.x),y=v.y
    const flank=smooth(x,134,284)*smooth(Math.abs(Math.cos(a)),.02,.4)
    const fold=(dy:number)=>soft((dy-13)/19)-soft((dy+8)/14)
    const d=305-x
    const pull=fold(y-276-d*.23)+fold(y-246+d*.19)+.88*fold(y-236+d*.74)
    const pinched=pull*flank*(v.x<0?1:.55)
    v.z+=9*pinched*Math.sign(Math.cos(a))
    c.multiplyScalar(1+.16*pinched-.24*flank*soft((y-334)/127)+.036*Math.sin(a*8))
    if(row<=3)v.y+=16*soft(v.x/21)-6*Math.cos(a)
  })
  // High, rolled collar with a substantial neck rising behind the chin.
  f.joint=1
  f.loft([[548,139,112,26,0,.85],[596,129,119,45,0,.82],[624,112,118,61,0,.9],
    [656,106,115,69,0,.85],[677,105,120,73,0,.72],[704,109,121,77,0,.68],[734,105,98,78,0,.63]],
    skin,28,(_v,_c,_a,j)=>{f.influence=[0,0,.02,.16,.31,.65,.85][j]})
  f.joint=0
  f.influence=1
  f.loft([[556,134,145,36],[598,128,141,42],[634,117,136,49],[646,109,131,53],
    [649,105,126,54],[641,101,119,55]],plum,48,(v,c,a,j)=>{
    v.y-=(j<2?16:43)*Math.max(0,Math.cos(a))**2
    c.multiplyScalar(j>3?.76:1)
  })
  for(const s of [-1,1]){
    panel(f,s,[[267,0,1],[288,0,13],[309,0,30],[337,0,51],[374,0,78],[413,0,101],[452,0,122],[483,0,137]],
      gold,8,3)
    panel(f,s,[[391,0,1],[421,0,43],[450,0,81],[485,0,119],[520,0,130],[553,0,128],[598,0,118],[619,0,94]],
      plum,11,4)
    jacketFront(f,s)
    f.sweep([[...front(0,390,16),3],[...front(49*s,418,17),4],[...front(83*s,447,17),4],
      [...front(121*s,481,16),2]],light,7,[0,0,1])
    for(const y of [18,149]){
      const [x,,z]=front(78*s,y,5)
      f.oval(x,y-3,z-2,13,14,5,edge,12)
      f.oval(x,y,z+3,12,12,6,'#aa7943',12)
      f.oval(x,y+1,z+6,10,10,5,'#ffdc94',12)
      for(const p of [-1,1])f.oval(x+p*3,y,z+11,1.5,1.6,1,brass,6)
    }
  }

  // Narrow blade tucked into a gold V, with the centre dimple under the knot.
  const blade:Ring[]=[390,423,455,485,511,536,563].map((y,i)=>
    [y,[1,29,45,42,37,31,26][i],7,front(0,y,26)[2]])
  f.loft(blade,'#353350',32,(v,c,a)=>{
    const pleat=soft(v.x/9)*smooth(v.y,484,555)*Math.max(0,Math.cos(a))
    v.z-=6*pleat
    c.multiplyScalar(.83+.33*Math.cos(a*3)-.53*pleat+.4*soft((a-.56)/.34))
  })
  f.loft([[545,19,8,226],[550,26,14,225],[572,38,17,218],[586,42,17,213],
    [597,39,16,208],[605,28,11,202],[609,8,5,199]],'#403a56',28,
    (_v,c,a,j)=>c.multiplyScalar(.78+.25*Math.cos(3*a+.28*j)+.28*soft((a-.34)/.31)))
  // A narrow gold tie bar follows the rounded blade.
  const bar:Sweep[]=[-40,-28,0,28,39].map(x=>[x,478+x*.045,front(0,478,37)[2]-6*(x/40)**2,4.4,2.6])
  f.sweep(bar,gold,8,[0,1,0])
  f.sweep(bar.map(([x,y,z])=>[x,y+2,z+2,1.4]),light,6,[0,1,0])
  f.oval(...front(0,362,16),9,10,5,brass,10)
  f.oval(...front(-2,364,20),6,6,3,light,10)
  // One overlap opens at the hem. The pocket square sits behind a narrow welt.
  f.sweep([[-19,-134,207,1],[-27,-110,211,2],[...front(-32,-36,1),2],
    [...front(-33,66,2),2],[...front(-26,154,2),2],[...front(0,265,3),1]],edge,6)
  for(let i=0;i<3;i++){
    const x=204+i*22
    f.strip([front(x,378,7),front(x+22,382,8)],[front(x+5,413+i*6,11),front(x+24,391,11)],i===1?'#965493':plum)
  }
  f.sweep([196,216,236,256,276].map(x=>[...front(x,378+(x-196)*.12,8),6,4]),dye(wool,.83),8,[0,1,0])
}

function sleeves(f:Figure,elbows:[Point,Point]){
  for(const s of [-1,1]){
    const caneSide=s===-1
    const elbow=elbows[caneSide?0:1]
    // The cut rolls out over the shoulder, down the upper arm and forward
    // around the elbow. Both forearms finish in front of the jacket.
    const rows:Sweep[]=[
      [s*193,457,-5,135,146],[s*231,441,-6,144,152],[s*257,431,-6,145,153],
      [s*279,421,-7,145,153],[s*299,409,-8,145,152],[s*318,394,-10,144,150],
      [s*335,376,-11,143,146],[s*350,354,-11,141,142],
      [s*363,331,-8,138,139],[s*375,304,-3,135,136],
      [s*389,273,5,132,131],[s*402,241,15,126,126],
      [s*413,206,31,120,120],[...elbow,115,115],
    ]
    if(caneSide)rows.push([-422,149,89,110,112],[-419,134,120,108,108],[-410,129,147,103,104],
      [-399,129,171,99,97],[-386,132,190,93,94],[-373,135,205,87,88],
      [-362,137,216,83,82],[-359,137,219,79,77],[-358,137,220,74,74],
      [-340,139,238,67,66],[-338,139,240,54,54])
    else rows.push([423,165,91,111,112],[420,156,125,105,108],[413,155,158,102,104],
      [401,160,186,98,97],[386,170,211,94,95],[370,180,235,89,88],
      [356,187,254,85,84],[354,188,257,80,79],[353,189,258,75,74],
      [331,202,282,68,67],[329,203,284,52,55])
    // Subdivide the cloth around the arm bend. The compressed inner
    // elbow gets less room for folds than the stretched outer surface.
    const section:Sweep[]=[]
    for(let i=0;i<rows.length;i++){
      section.push(rows[i])
      if(i>=20)continue
      const mid=(k:number)=>{
        const a=rows[Math.max(0,i-1)][k]!,b=rows[i][k]!,c=rows[i+1][k]!,d=rows[i+2][k]!
        return (b+c)*.5625-(a+d)*.0625
      }
      section.push([mid(0),mid(1),mid(2),mid(3),mid(4)])
    }
    f.joint=caneSide?2:3
    f.sweep(section,wool,36,[1,0,0],(v,c,a,index)=>{
      const j=index<40?index*.5:index-20
      f.influence=smooth(j,11,15)
      if(j>=22)c.set(plum)
      const outer=s*Math.sin(a)
      const drape=j-8.47-.72*Math.cos(a)-.97*outer
      const gather=(soft((drape-.74)/.88)-soft((drape+.34)/1.04))*smooth(outer,-.8,.14)*(caneSide?1:.72)
      const broad=soft((j-11.5)/2.5)*Math.cos(3*a+j*.36)
      const dart=j-12.1+1.5*outer
      const elbowFold=(soft((dart+.8)/.7)-soft(dart/.61)+.63*soft((dart-1)/.85))*smooth(-Math.cos(a),-.41,.8)
      v.x+=s*outer*(4*gather+4*broad+4*elbowFold)
      v.z-=Math.cos(a)*(11*gather+6*broad+7*elbowFold)
      v.y+=9*Math.sin(2*a+.4*j)*soft((j-9)/2)+4*elbowFold
      c.multiplyScalar(1+.13*gather+.06*broad+.12*elbowFold+.026*Math.sin(a*6)-.085*soft((j-12)/1.34)-(j===21?.27:0))
    })
    f.joint=0
    f.influence=1
    const seam:Sweep[]=[[282,559],[283,549],[285,533],[286,513],[284,489],
      [281,463],[279,436],[277,411],[275,385],[279,355],[284,330]].map(([x,y],i)=>
        [...front(s*x,y,1),i===10?.6:2.6])
    f.sweep(seam,dye(wool,.67),6,[0,0,1])
  }
}

// Both grips follow the same knuckle arc. The thick tumbler opens the
// fingers and shifts the thumb behind the glass. The cane sits deeper
// in the palm, leaving its polished head and collar visible.
function hand(f:Figure,skin:string,side:-1|1){
  const drink=side===1
  const center=drink?264:-226
  const h=drink?208:138,z=drink?344:304
  const radius=drink?61:23
  const x=(u:number)=>center+side*u
  const nail=mix(skin,'#f7d4bc',.43)
  f.joint=drink?3:2
  f.sweep([[x(drink?97:116),h-3,z-87,48,51],[x(drink?77:95),h,z-63,50,51],
    [x(65),h,z-35,58,54],[x(62),h,z-15,62,51],[x(65),h,z+12,60,47],
    [x(59),h+3,z+30,56,34],[x(54),h+7,z+40,29,19],[x(52),h+8,z+41,1]],
    skin,24,[0,1,0],(v,_c,_a,i)=>{if(drink)v.x+=19*smooth(i,1,5)})
  const back=z-radius
  f.sweep([[x(66),h+22,back-9,17],[x(37),h+33,back-9,26],[x(5),h+44,back-11,24],
    [x(-25),h+44,back-5,21],[x(-radius-9),h+37,z-radius*.47,19],
    [x(-radius-15),h+26,z-4,17],[x(-radius-11),h+21,z+6,8],[x(-radius-6),h+18,z+10,2]],
    skin,14,[0,1,0])
  for(let i=0;i<4;i++){
    const level=h+45-i*30-(i===3?1:0)
    const r=[17,18,17,15][i]
    const knuckle=radius+(drink?27:49)-i*2
    const tip=[-8,-21,-16,2][i]+(drink?11:0)
    const lip=z+radius
    f.sweep([[x(knuckle-8),level-3,z-12,r*.83],[x(knuckle+3),level,z+7,r*1.24],
      [x(knuckle-2),level+1,z+radius*.56,r*1.14],
      [x(knuckle-17),level,z+radius*.88+6,r],
      [x(knuckle-31),level-2,lip+10,r*.98],[x(knuckle-41),level-1,lip+13,r*1.07],
      [x(tip+15),level,lip+15,r*.91],[x(tip+2),level-3,lip+12,r*.88],
      [x(tip-6),level-7,lip+6,r*.64],[x(tip-8),level-10,lip+1,2]],
      skin,16,[0,1,0],(_v,c,a,j)=>c.multiplyScalar(.96+.067*Math.sin(a)-.13*soft((j-3)/.67)))
    f.oval(x(tip+8),level-3,lip+13+r*.8,10,7,3,nail,10)
  }
}

function cane(f:Figure,skin:string){
  hand(f,skin,-1)
  // Heavy gold watch at the edge of the sleeve, facing the player.
  f.sweep([[-340,139,238,55],[-337,140,242,64],[-334,140,245,65],
    [-311,139,267,64],[-308,139,270,64],[-305,139,273,56]],
    gold,40,[0,1,0],(_v,c,a,j)=>c.multiplyScalar(.84+.22*Math.cos(a*20)+(j===1||j===4?.28:0)))
  f.sweep([[-356,159,291,30],[-361,163,298,30],[-363,165,302,24]],light,24,[0,1,0])
  f.sweep([[-362,164,301,23],[-365,166,304,22],[-367,167,306,1]],silk,24,[0,1,0])
  f.sweep([[-375,174,304,2],[-368,167,309,2.4],[-356,174,315,2]],gold,7)

  // Anchor the cane to the floor. Its tip leans back just enough to clear
  // the rear lip of the table while the handle stays forward of the jacket.
  f.sweep([[-419,-834,-119,8],[-414,-803,-106,10],[-253,5,244,18],[-241,65,270,19],
    [-226,138,304,21],[-209,226,342,22]],leather,24,[0,0,1],
    (_v,c,a)=>c.multiplyScalar(1+6.3*soft((a-1.26)/.39)+2.7*soft((a-2.41)/.2)))
  f.sweep([[-419,-836,-119,4.6],[-418,-827,-116,11],[-414,-804,-106,11]],brass,16)
  f.offset.set(18,0,9)
  f.sweep([[-267,4,235,18],[-266,13,239,23],[-265,20,242,21],[-262,37,249,19],
    [-261,43,252,24],[-260,50,255,18]],gold,20)
  f.sweep([[-233,196,319,24],[-231,203,322,31],[-230,212,325,27],
    [-228,219,328,28],[-226,226,331,34]],brass,24)
  f.loft([[210,21,21,327,-229],[215,36,36,328,-228],[226,42,42,331,-226],
    [243,44,44,336,-224],[258,38,38,340,-222],[267,28,28,343,-220],
    [271,13,13,344,-219],[272,1,1,344,-219]],gold,32,(_v,c,a,j)=>{
    c.multiplyScalar(.79+.43*Math.cos(3*a)+.18*Math.cos(12*a)+.6*soft((j-4)/.67))
  })
  f.oval(-235,250,375,8,8,3,'#fff3be',12)
  f.offset.set(0,0,0)
}

// Faceted rocks glass. The unfilled band below the rim stays open except
// for glints on the crystal, so the suit is visible through the glass.
function tumbler(f:Figure,skin:string){
  hand(f,skin,1)
  const x=264,z=344,crystal='#b8dae8',spark='#fff6d9'
  f.loft([[116,1,1,z,x],[117,53,53,z,x],[121,58,58,z,x],[136,59,59,z,x],
    [142,58,58,z,x],[143,51,51,z,x]],crystal,40,(_v,c,a,j)=>{
    c.multiplyScalar(.73+.29*Math.cos(a*10)+(j===2||j===4?.39:0))
  })
  f.loft([[135,55,55,z,x],[142,58,58,z,x],[164,58,58,z,x],
    [223,60,60,z,x],[232,60,60,z,x],[236,57,57,z,x],[235,1,1,z,x]],'#bd590f',40,
    (_v,c,a,j)=>c.multiplyScalar(.82+.2*Math.cos(a*10)+1.1*soft((j-2)/.62)+.8*soft((j-5)/.38)))
  for(const [dx,dz,h,t] of [[-22,-4,236,.51],[19,-13,237,-.23],[-2,20,236,-.6]]){
    f.loft([[-21,22],[-17,27],[17,27],[21,22],[21,1]].map(([y,r])=>[h+y,r,r,z+dz,x+dx]),
      '#fad59a',4,(v,c,a,j)=>{
        const u=v.x-x-dx,w=v.z-z-dz
        v.x=x+dx+u*Math.cos(t)-w*Math.sin(t)
        v.z=z+dz+u*Math.sin(t)+w*Math.cos(t)
        v.y+=u*t*.53
        c.multiplyScalar(.64+.16*j+.25*Math.cos(a))
      })
  }
  for(let i=0;i<10;i++){
    const a=(i+.5)*Math.PI/5
    const line:Sweep[]=[[121,59,1],[140,60,1.6],[236,62,1],[276,64,.7],[280,64,1]]
      .map(([y,r,w])=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r,w])
    f.sweep(line,i%2?crystal:spark,6)
  }
  f.loft([[276,64,64,z,x],[282,65,65,z,x],[285,64,64,z,x],
    [285,59,59,z,x],[282,58,58,z,x],[276,59,59,z,x]],crystal,40,
    (_v,c,a,j)=>c.multiplyScalar(.82+.47*Math.cos(6*a)+(j===2?.56:0)))
}

function legs(f:Figure){
  for(const s of [-1,1]){
    const x=s*151
    const leg:Ring[]=[
      [-734,83,96,10,x+s*4,.67],[-730,97,114,11,x+s*4,.86],[-708,104,123,16,x],
      [-687,99,102,2,x],[-672,111,118,-2,x],[-642,106,109,-17,x],
      [-612,104,110,-20,x],[-553,110,119,-24,x],[-523,112,123,-25,x],
      [-493,110,124,-16,x],[-441,109,120,1,x],[-413,111,116,4,x+s*5],
      [-385,113,117,7,x+s*9],[-340,119,126,12,x+s*5],
      [-277,132,141,2,x],[-211,140,156,-4,x],[-155,141,151,-11,x],
      [-119,133,132,-20,x-s*17],[-92,132,132,-26,x-s*17],[-71,22,33,-29,x-s*17],
    ]
    f.loft(leg,trousers,32,(v,c,a,j)=>{
      const knee=soft((v.y+388)/118)
      v.x+=s*21*(1-smooth(v.y,-641,-213))
      v.z+=knee*(s>0?18:6)
      v.z+=(s<0?29:-27)*(1-smooth(v.y,-213,-140))
      const ripple=soft((v.y+677)/49)
      v.y+=ripple*22*Math.cos(2*a+.6*j)+(6+11*knee)*Math.sin(a+j)
      const ridge=Math.max(0,Math.cos(a+.18*s))
      v.z+=13*ridge**34
      c.multiplyScalar(.89+.19*Math.sin(5*a+.19*j)+.43*ridge**12+.17*Math.cos(a+j)*(ripple+knee))
    })
    // Polished black shoes, stacked heel, welt, vamp, quarters and laces.
    const toe=(v:{x:number,z:number})=>{
      const ax=v.x,az=v.z,turn=.26*s
      v.x=x+s*21+ax*Math.cos(turn)+az*Math.sin(turn)
      v.z=(s<0?29:-27)+az*Math.cos(turn)-ax*Math.sin(turn)
    }
    f.loft([[-838,73,66,-31],[-829,81,72,-30],[-802,83,74,-30]],'#100f15',20,toe)
    f.loft([[-837,63,112,125],[-831,89,169,85],[-824,94,187,72],
      [-809,95,189,72],[-805,90,184,72]],'#15131c',28,toe)
    f.loft([[-808,94,187,72],[-802,97,187,72],[-799,91,181,72]],'#493b3f',28,toe)
    f.loft([[-799,94,182,72],[-780,94,181,72],[-765,93,173,66],[-751,89,158,51],
      [-743,88,133,27],[-719,85,111,11],[-686,82,96,1],[-670,12,12]],
      leather,28,(v,c,a,j)=>{
        toe(v)
        c.multiplyScalar(1+2.1*soft((a-.93)/.34)+3.3*soft((a-5.7)/.31)*soft((j-3)/.91))
      })
    for(let j=0;j<4;j++){
      const lace:Sweep[]=[]
      for(let i=-1;i<=1;i++){
        const v={x:i*38,z:121+14*j}
        toe(v)
        lace.push([v.x,-722-j*7-i*i*3,v.z,3])
      }
      f.sweep(lace,'#34303d',6,[0,1,0])
    }
  }
}

export function loganSuit(f:Figure,skin:string):[Point,Point]{
  const elbows:[Point,Point]=[[-418,174,58],[421,183,59]]
  legs(f)
  coat(f,skin)
  sleeves(f,elbows)
  cane(f,skin)
  tumbler(f,skin)
  f.joint=0
  return elbows
}

export function loganArms(left:Bone,right:Bone,watching:number,react:number,win:boolean){
  // The cane supports his weight. The other hand raises the glass slightly.
  left.rotation.set(-.024*watching-(win?.048:.145)*react,-.032*watching-.044*react,-.02*react)
  right.rotation.set(0,0,0)
}
