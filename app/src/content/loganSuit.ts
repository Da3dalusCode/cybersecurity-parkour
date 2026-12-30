import {MathUtils,type Bone} from 'three'
import {Figure,dye,mix,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

// Millimetres in the standing rig. +X is Logan's left. The jacket, its
// interfacing and the V of the waistcoat all use the same chest contour.
const wool='#ced9e4',lapel='#dae3ed',edge='#8d9cb2',plum='#664491',trousers='#57225b'
const gold='#eca52c',light='#ffda76',brass='#a66323',silk='#282536',leather='#191722'
const smooth=MathUtils.smoothstep
const soft=(x:number)=>Math.exp(-x*x)

const cut:Ring[]=[
  [-136,157,122,-13,0,.67],[-134,289,203,-10,0,.71],[-128,299,216,-8,0,.95],
  [-118,301,217,-8],[-32,298,218,-7],[35,299,223,-3],[79,302,226,2],
  [112,305,232,6],[136,308,234,8],[163,315,234,11],[187,319,234,11],
  [218,326,235,12],[251,331,235,12],[283,337,236,12],[314,343,236,11],
  [348,350,234,9],[376,354,232,6],[411,357,228,4],[448,358,223,0],
  [487,352,216,-3],[521,339,206,-4],[542,314,196,-5],[563,280,183,-5],
  [588,230,168,-3],[619,176,147,4],[646,141,126,16],[657,109,92,30],[660,1,1,37],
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
  if(s<0)grid.forEach(row=>row.reverse())
  f.panel(grid,lapel,(c,j,i)=>{
    const t=s<0?1-i/12:i/12
    const fold=soft((rows[j][0]-483-(t-1)*26)/8)
    c.multiplyScalar(.96+.14*soft((t-.26)/.28)-.27*t**8-.22*fold-.14*smooth(j,18,24))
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
  // fan away from the back shoulder as he reaches behind for the cane.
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
      f.oval(x,y,z+3,11,11,6,'#d6dadf',12)
      for(const p of [-1,1])f.oval(x+p*3,y,z+9,1.5,1.6,1,edge,6)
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
  f.oval(...front(0,362,16),9,10,5,brass,10)
  f.oval(...front(-2,364,20),6,6,3,light,10)
  // One overlap opens at the hem. The pocket square sits behind a narrow welt.
  f.sweep([[-19,-134,207,1],[-27,-110,211,2],[...front(-32,-36,1),2],
    [...front(-33,66,2),2],[...front(-26,154,2),2],[...front(0,265,3),1]],edge,6)
  for(let i=0;i<3;i++){
    const x=204+i*22
    f.strip([front(x,378,7),front(x+22,382,8)],[front(x+5,406+i*6,11),front(x+24,390,11)],plum)
  }
  f.sweep([196,216,236,256,276].map(x=>[...front(x,378+(x-196)*.12,8),6,4]),dye(wool,.83),8,[0,1,0])
}

function sleeves(f:Figure,elbows:[Point,Point]){
  for(const s of [-1,1]){
    const rear=s===-1
    const elbow=elbows[rear?0:1]
    // Sweep out from the clavicle before turning down around the biceps.
    // Following the slope of the shoulder keeps the sleeves and jacket
    // in a continuous silhouette, even with the cane arm drawn back.
    const rows:Sweep[]=[
      [s*193,445,-5,135,146],[s*231,426,-6,144,152],[s*257,412,-6,145,153],
      [s*279,399,-7,145,153],[s*299,385,-8,145,152],[s*318,370,-10,144,150],
      [s*335,351,-16,143,146],[s*349,331,rear?-22:-20,141,142],
      [s*358,309,rear?-28:-24,138,139],[s*366,285,rear?-37:-28,135,136],
      [rear?-376:382,252,rear?-55:-34,132,131],[rear?-385:400,215,rear?-81:-38,126,126],
      [rear?-395:412,182,rear?-111:-39,120,120],[...elbow,115,113],
    ]
    if(rear)rows.push([-402,124,-180,114,113],[-393,109,-215,110,109],[-366,98,-249,104,104],
      [-329,90,-277,96,94],[-284,87,-304,87,84],[-245,86,-322,76,71],
      [-221,89,-330,74,70],[-220,89,-330,68,63],[-219,89,-331,65,60],
      [-188,87,-342,62,53],[-183,87,-344,46,36])
    else rows.push([425,108,-30,114,112],[428,77,-21,109,109],[429,39,-8,106,104],
      [428,5,4,100,101],[426,-28,16,94,96],[423,-57,27,88,91],
      [420,-83,37,84,87],[420,-88,39,80,84],[419,-89,39,72,75],
      [415,-125,52,67,69],[415,-127,53,52,55])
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
    f.joint=rear?2:3
    f.sweep(section,wool,36,[1,0,0],(v,c,a,index)=>{
      const j=index<40?index*.5:index-20
      f.influence=smooth(j,11,15)
      if(j>=22)c.set(plum)
      const outer=s*Math.sin(a)
      const drape=j-8.47-.72*Math.cos(a)-.97*outer
      const gather=(soft((drape-.74)/.88)-soft((drape+.34)/1.04))*smooth(outer,-.8,.14)*(rear?1:.63)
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

function cane(f:Figure,skin:string){
  f.joint=2
  f.oval(-145,87,-348,80,60,52,skin,16)
  f.oval(-117,78,-318,33,31,35,skin,12)
  for(let i=0;i<4;i++){
    const x=-158+i*23
    f.sweep([[x,94,-369,16],[x,66,-375,16],[x,45,-361,14],[x,46,-336,13],[x,62,-321,8]],skin,10)
  }
  // A dark taper with a narrow specular edge, brass ferrule and gilt handle.
  f.joint=0
  f.sweep([[-255,-831,-429,5],[-250,-793,-425,9],[-144,48,-348,14],[-136,134,-343,13]],leather,14,
    [0,0,1],(_v,c,a)=>c.multiplyScalar(.81+5.4*soft((a-1.36)/.35)))
  f.sweep([[-255,-835,-429,3],[-254,-829,-429,10],[-250,-799,-426,10]],brass,10)
  f.sweep([[-147,22,-349,14],[-145,37,-348,17],[-142,69,-346,13]],gold,12)
  f.oval(-134,143,-342,36,32,37,gold,16)
  f.oval(-120,157,-324,16,10,13,light,10)
}

function restingHand(f:Figure,skin:string){
  f.joint=3
  // Heel of the hand against the trouser seam, thumb forward. The palm
  // broadens towards the knuckles as the wrist drops out of the cuff.
  f.loft([[-276,9,32,80,399],[-265,25,52,81,401],[-251,35,61,82,401],
    [-233,40,64,82,402],[-215,44,61,80,403],[-189,43,55,74,407],
    [-169,44,51,67,411],[-144,49,53,59,413],[-111,51,55,45,415]],
    skin,24,(v,c,a)=>{
      v.x-=.13*(v.z-80)
      c.multiplyScalar(.96+.045*Math.sin(6*a))
    })

  // The bracelet shares the fall of the sleeve. The dial faces out and
  // slightly forwards, set into a raised gilt bezel.
  f.sweep([[415,-126,52,51,55],[414,-131,54,58,61],[413,-136,56,61,63],
    [412,-161,65,60,62],[411,-166,67,57,59],[410,-169,68,49,53]],gold,40,
    [1,0,0],(_v,c,a,j)=>c.multiplyScalar(.84+.21*Math.cos(a*20)+(j===1||j===4?.28:0)))
  f.sweep([[444,-145,88,25],[451,-144,95,30],[457,-143,101,30]],brass,24,[0,1,0])
  f.sweep([[456,-143,100,30],[460,-143,104,28],[461,-143,105,22]],light,24,[0,1,0])
  f.sweep([[460,-143,104,22],[462,-143,106,22],[463,-143,107,1]],silk,24,[0,1,0])
  f.sweep([[456,-136,115,1.5],[464,-143,108,2.4],[466,-127,106,1.5]],gold,7)

  // Opposed thumb and four staggered fingers. The little finger curls
  // furthest towards the palm, the index stays the most extended.
  const nail=mix(skin,'#f3c8ac',.34)
  f.sweep([[406,-186,96,22],[397,-205,116,23],[384,-221,134,20],
    [368,-237,146,18],[357,-253,149,16],[354,-264,148,13],[354,-270,147,2]],
    skin,16,[0,0,1])
  f.oval(356,-256,164,9,10,3,nail,10)
  for(let i=0;i<4;i++){
    const x=396+i*5,y=[-249,-254,-250,-241][i],z=125-i*30
    const r=[17,17,16,14][i],h=[88,93,84,72][i]
    const hook=25+i*6
    f.sweep([[x,y+13,z,r],[x+3,y,z,r*1.1],[x+4,y-h*.23,z+2,r*.92],
      [x+2,y-h*.42,z+3,r],[x-hook*.18,y-h*.59,z+3,r*.89],
      [x-hook*.46,y-h*.78,z+3,r*.83],[x-hook*.72,y-h*.9,z+2,r*.8],
      [x-hook,y-h,z+1,r*.7],[x-hook-5,y-h-2,z,2]],skin,14,[0,0,1],
      (_v,c,a,j)=>c.multiplyScalar(.97+.064*Math.sin(a)-.087*soft((j-4)/.73)))
    f.sweep([[x-hook*.31+10,y-h*.79-4,z+2,1],
      [x-hook*.63+10,y-h*.89-6,z+2,7,1.6],
      [x-hook*.92+8,y-h-8,z+2,5,1.5]],nail,8,[0,0,1])
  }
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
  const elbows:[Point,Point]=[[-402,149,-143],[420,145,-36]]
  legs(f)
  coat(f,skin)
  sleeves(f,elbows)
  cane(f,skin)
  restingHand(f,skin)
  f.joint=0
  return elbows
}

export function loganArms(left:Bone,right:Bone,watching:number,react:number,win:boolean){
  // A small swing from the elbow keeps the loose hand beside the thigh.
  left.rotation.set(-.032*watching+(win?.07:-.066)*react,.045*watching-.024*react,
    .016*watching+(win?.035:-.017)*react,'YXZ')
  right.rotation.set(.031*watching,-.024*watching,.023*react)
}
