import {Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial} from 'three'
import {Figure,dye,mix,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

// Fadi's head uses the seated rig's millimetre coordinates and iris shader.
// These sections are height, half width, face plane, back plane and nose depth.
// Tighter spacing at the mouth and nose keeps the smile part of the silhouette.
const skull:Ring[]=[
  [-38,1,76,75],[-36,23,95,41],[-31,39,108,15],[-24,55,115,-11],
  [-16,70,119,-33],[-8,81,120,-49],[1,89,118,-62],[5,92,117,-69],[9,95,118,-73],
  [15,98,121,-81],[22,101,122,-87],[31,104,124,-91],[37,107,123,-93],
  [40,107,122,-94],[44,108,121,-96],[49,108,121,-97],[53,109,120,-98],[57,109,119,-100,2],[62,110,119,-102,13],
  [66,110,119,-104,25],[71,111,119,-106,28],[77,112,118,-108,28],
  [83,112,118,-110,25],[90,113,118,-112,20],[97,113,117,-114,16],
  [105,112,116,-116,13],[113,112,114,-119,11],[121,112,115,-120,8],
  [128,113,119,-121,8],[137,114,122,-122,2],[148,114,121,-123],
  [162,115,118,-123],[178,113,114,-121],[194,106,108,-117],
  [208,99,98,-108],[219,87,86,-96],[229,72,72,-82],[237,55,58,-69],
  [243,36,40,-52],[246,19,23,-35],[247,1,-4,-6],
]
const columns=[0,.046,.092,.138,.185,.23,.29,.357,.425,.495,.565,.64,.72,.81,.9,.97,1]
const soft=(n:number)=>Math.exp(-n*n)
const unit=(n:number)=>Math.max(0,Math.min(1,n))

function contour(row:number,x:number) {
  const [y,width,front,back=0,tip=0]=skull[row]
  const a=Math.abs(x)
  const curve=Math.pow(Math.max(0,1-(x/width)**2),.43)
  const bridge=tip*soft(a/(y<82?19:13))
  const nostril=17*soft((a-23)/8.7)*soft((y-69)/8.9)
  const socket=8*soft((a-46)/24)*soft((y-114)/15)
  const cheeks=11.5*soft((a-65)/28)*soft((y-82)/24)
  const crease=4.4*soft((a-52+.54*(y-39))/6.5)*soft((y-51)/23)
  return (front+back)*.5+(front-back)*.5*curve+bridge+nostril+cheeks-socket-crease
}

function depth(x:number,y:number) {
  const i=Math.max(1,skull.findIndex(row=>row[0]>=y))
  const t=(y-skull[i-1][0])/(skull[i][0]-skull[i-1][0])
  return contour(i-1,x)*(1-t)+contour(i,x)*t
}

export function fadiPortrait(f:Figure,skin:string,hair:string){
  f.scale.set(.896,1.012,.98)
  f.joint=1
  const warm=new Color('#da7959'),shade=new Color('#8d4831')
  const scalp=mix(skin,hair,.34)
  const uv:number[]=[],first=f.count
  f.loft(skull,skin,48,(v,c,theta,row)=>{
    const [y,width,front,back=0]=skull[row]
    const i=Math.round(theta*24/Math.PI),j=Math.min(i,48-i)
    if(j>16) {
      const a=Math.PI*(.5+(i-16)/16)
      v.x=width*Math.sin(a)
      v.z=(front+back)*.5+(front-back)*.5*Math.cos(a)
      c.lerp(scalp,unit((199-y)/45))
      // Run along the white rim behind each ear before crossing the seam.
      uv.push(i>24?.004:.996,j>18?0:(y+56)/256)
      return
    }
    const x=width*columns[j]
    v.x=i>24?-x:x
    v.z=contour(row,x)
    const u=j<12?x:width*.72+(j-12)*9
    uv.push(.5+(i>24?-u:u)/256,(y+56)/256)
    // Contact shading follows the cheek pads, bridge, sockets and laugh lines.
    c.multiplyScalar(1.14-.29*unit((y-196)/40))
    c.lerp(warm,.44*soft((x-67)/25)*soft((y-78)/20))
    c.lerp(shade,.59*soft((x-44)/31)*soft((y-119)/20))
    c.lerp(shade,.72*soft((x-52+.54*(y-39))/5.3)*soft((y-51)/25))
    c.lerp(shade,.31*soft((x-19)/9)*soft((y-107)/24))
    c.lerp(shade,.57*soft((x-30)/5)*soft((y-71)/9))
    c.lerp(shade,.42*soft((x-49)/23)*soft((y-101)/5))
    c.lerp(shade,.41*soft((x-72)/12)*soft((y-113+.25*(x-73))/4))
    c.lerp(shade,.31*soft((x-44)/11)*soft((y-33)/7))
    c.lerp(warm,.46*soft(x/29)*soft((y-68)/12))
    c.lerp(shade,.57*soft(x/30)*soft((y-63)/4))
  })
  for(const s of [-1,1]){
    ear(f,s,skin)
    eyes(f,s,skin,hair)
    const wing=(x:number,y:number,r:number):Sweep=>[s*x,y,depth(x,y)+.6,r]
    f.sweep([wing(9,64,.4),wing(14,64,1.6),wing(18,65,1.9),wing(22,66,.3)],'#7b4130',6,[0,1,0])
  }
  const teeth=smile(f,skin)
  f.joint=0
  return ({mesh,jaw,look}:ReturnType<Figure['finish']>)=>{
    // Blend the lower lip, cheeks and chin onto the jaw hinge. Teeth
    // remain anchored to the head, so a word opens the smile naturally.
    if(jaw){
      const hinge=mesh.skeleton.bones.indexOf(jaw)
      const {position:p,skinIndex:bones,skinWeight:weights}=mesh.geometry.attributes
      const head=look.getWorldPosition(f.offset)
      for(let i=first;i<teeth;i++){
        const y=(p.getY(i)-head.y)*1000,z=(p.getZ(i)-head.z)*1000
        const w=unit((34-y)/13)*unit((z-15)/80)*unit((92-Math.abs(p.getX(i)*1000))/58)
        if(!w)continue
        bones.setY(i,hinge)
        weights.setXY(i,1-w,w)
      }
    }
    if(!(mesh.material instanceof MeshLambertMaterial))return
    const attr=mesh.geometry.getAttribute('uv')
    for(let i=0;i<uv.length;i+=2)attr.setXY(first+i/2,uv[i],uv[i+1])
    const map=complexion()
    mesh.material.map=map
    mesh.material.addEventListener('dispose',()=>map.dispose())
  }
}

function ear(f:Figure,s:number,skin:string){
  const rim:Sweep[]=[
    [108*s,48,7,2],[112*s,55,9,9,8],[118*s,73,3,10,11],
    [122*s,94,0,11,13],[123*s,108,-3,9,10],[121*s,114,-4,2],
  ]
  f.sweep(rim,dye(skin,.94),10)
  f.oval(119*s,84,12,6.2,16,3,'#bd694c')
  f.sweep([[112*s,66,16,1],[120*s,76,14,2.5],[124*s,95,11,3],[119*s,101,6,1]],skin,6)
}

function eyes(f:Figure,s:number,skin:string,hair:string){
  const upper:Point[]=[],lower:Point[]=[],middle:Point[]=[]
  const top:Sweep[]=[],bottom:Sweep[]=[],crease:Sweep[]=[]
  for(let i=-5;i<=5;i++){
    const t=i/5,arc=Math.pow(1-t*t,.77),x=s*(46+24.2*t)
    const y=113+t*1.55+s*.56
    const hi=y+7.6*arc,lo=y-4.65*arc
    const z=depth(x,y)+1.6+arc*6.6
    upper.push([x,hi,z-.65*arc])
    lower.push([x,lo,z-.4*arc])
    middle.push([x,y,z])
    top.push([x,hi,z+.2,.42+1.24*arc])
    bottom.push([x,lo,z,.28+.73*arc])
    crease.push([x,hi+3.9*arc+1,depth(x,hi+4)+1.4,.2+.54*arc])
  }
  f.joint=4
  f.sclera=true
  f.strip(upper,middle,'#ecd3b6')
  f.strip(middle,lower,'#fce9cc')
  f.sclera=false
  f.sweep(top,'#512e23',5,[0,1,0])
  f.sweep(bottom,'#ae6752',5,[0,1,0])
  f.joint=1
  f.strip(upper,crease.map(([x,y,z])=>[x,y,z]),dye(skin,.76))
  f.sweep(crease,'#a55a40',5,[0,1,0])
  const brow:Sweep[]=[]
  for(const [x,y,r] of [[16,131,.3],[20,133,3.5],[27,135,4.6],[35,136,5.2],[49,137,4.1],[62,136,3.55],[74,132,2.15],[84,126,.35]]){
    const h=y+s*1.2
    brow.push([s*x,h,depth(x,h)+1.3,r,2.75])
  }
  f.sweep(brow,dye(hair,1.3),7,[0,1,0],(_v,c,angle,j)=>c.multiplyScalar(1+.3*Math.cos(angle*2)+.65*unit((j-4)/3)))
}

// A small mipmapped mask adds smile lines and stubble without thousands of
// individual hairs. The garment and iris UVs sample a clean white margin.
function complexion() {
  const data=new Uint8Array(256*256*4).fill(255)
  let seed=1971
  const roll=()=> (seed=(seed*16807)%2147483647)/2147483647
  for(let y=-39;y<156;y++) for(let x=-115;x<=115;x++) {
    const a=Math.abs(x),i=((y+56)*256+x+128)*4
    // Fine lines at the cheek, lower lid, and outside corner of the eye.
    const smile=.29*soft((a-51+.63*(y-45))/2.3)*soft((y-60)/17)
    const lower=.27*soft((y-101-.008*(a-44)**2)/1.4)*soft((a-49)/21)
    const outer=.36*soft((y-115-.16*(a-72))/1.25)*soft((a-70)/8)
    const crease=1-smile-lower-outer
    const jaw=unit((a-39)/45)*unit((a*.84-y-13+roll()*7)/41)
    const chin=unit((3-y+Math.max(0,a-17)*.26)/29)
    const patch=soft(a/30)*soft((y-5)/7.2)
    const lip=soft((y-50-.035*a)/9.8)*unit((58-a)/19)
    const corners=soft((a-50)/11)*soft((y-38)/17)
    const mask=Math.max(.77*jaw,1.18*chin,1.33*patch,1.23*lip,1.14*corners)
    const dark=unit(Math.pow(mask,.76)*(.72+.5*roll()))
    const k=roll()*.08+.89
    data[i]=255*crease*(1-dark*k)
    data[i+1]=255*crease*(1-dark*(k-.014))
    data[i+2]=255*crease*(1-dark*(k-.024))
  }
  const map=new DataTexture(data,256,256)
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

function smile(f:Figure,skin:string){
  const upper:Point[]=[],lower:Point[]=[],top:Sweep[]=[],bottom:Sweep[]=[]
  const curve=(x:number)=>{
    const u=x/45,arc=Math.pow(1-u*u,.69)
    const y=36.6-u*1.21
    const hi=y-2.55*arc+.88*soft(x/7)
    return {arc,hi,lo:y-13.1*arc,z:depth(x,hi)}
  }
  for(let i=-15;i<=15;i++){
    const x=3*i,{arc,hi,lo,z}=curve(x)
    upper.push([x,hi,z+4])
    lower.push([x,lo,z+3])
    top.push([x,hi+2.4*arc-.33,z+3.57,.26+2.92*arc,2.02])
    bottom.push([x,lo-3.61*arc,z+2.91,.25+4.1*arc,2.63])
  }
  f.strip(upper,lower,'#502824')
  f.sweep(top,mix(skin,'#8b3c25',.84),9,[0,1,0])
  f.sweep(bottom,mix(skin,'#b96549',.8),9,[0,1,0])

  // The upper teeth share one arch. A shallow groove suggests each edge
  // without a dark gap or a row of separate rectangular caps.
  const teeth=f.count
  const arch=Array.from({length:73},(_,i)=>{
    const x=i-36,a=Math.abs(x)/36,{hi,lo,z}=curve(x)
    const groove=Math.max(...[0,10,19,27,34].map(k=>soft((Math.abs(x)-k)/.84)))
    const base=lo+1.6+.62*groove+.65*soft((Math.abs(x)-14)/4)+1.22*a**2
    return {x,a,groove,base,hi,z}
  })
  const profile=[0,.16,.55,.84,1]
  f.panel(profile.map(t=>arch.map(({x,z,base,hi,groove}):Point=>
    [x,base+(hi+.48-base)*t,z+4.55+.46*Math.sin(t*Math.PI)-.08*groove])),
    '#ffeed0',(c,row,i)=>{
      const {a,groove}=arch[i]
      c.multiplyScalar([.77,.99,1,.88,.55][row]*(1-.12*groove)*(1-.54*a**3))
    })
  return teeth
}
