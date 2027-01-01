import {Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial} from 'three'
import {Figure,dye,mix,type Ring,type Sweep} from './staffSculpt'
import type {Point} from '../game/types'

// Fadi's head uses the seated rig's millimetre coordinates and iris shader.
// These sections are height, half width, face plane, back plane and nose depth.
// Tighter spacing at the mouth and nose keeps the smile part of the silhouette.
const skull:Ring[]=[
  [-41,1,76,75],[-39,22,95,41],[-33,38,108,15],[-25,55,115,-11],
  [-16,69,119,-33],[-8,79,120,-49],[1,87,118,-62],[5,90,117,-69],[9,93,118,-73],
  [15,98,121,-81],[22,101,122,-87],[31,104,124,-91],[37,107,123,-93],
  [40,107,122,-94],[44,108,121,-96],[49,108,121,-97],[53,109,120,-98],[57,109,119,-100,2],[62,110,119,-102,13],
  [66,110,119,-104,25],[71,111,119,-106,28],[77,112,118,-108,28],
  [83,112,118,-110,25],[90,113,118,-112,20],[97,113,117,-114,16],
  [105,112,116,-116,13],[113,112,114,-119,11],[121,112,115,-120,8],
  [128,113,119,-121,8],[137,114,122,-122,2],[148,114,121,-123],
  [162,114,118,-123],[178,111,114,-121],[194,105,108,-117],
  [208,96,98,-108],[219,84,86,-96],[229,70,72,-82],[237,53,58,-69],
  [243,35,40,-52],[246,18,23,-35],[247,1,-4,-6],
]
const columns=[0,.046,.092,.138,.185,.23,.29,.357,.425,.495,.565,.64,.72,.81,.9,.97,1]
const soft=(n:number)=>Math.exp(-n*n)
const unit=(n:number)=>Math.max(0,Math.min(1,n))

function contour(row:number,x:number) {
  const [y,width,front,back=0,tip=0]=skull[row]
  const a=Math.abs(x)
  const curve=Math.pow(Math.max(0,1-(x/width)**2),.43)
  const bridge=tip*soft(a/(13+6*soft((y-72)/13)))
  const nostril=14*soft((a-21)/9.8)*soft((y-68)/8.9)
  const socket=6.2*soft((a-42)/22)*soft((y-114)/15)
  const cheeks=12.4*soft((a-62)/33)*soft((y-79)/24)
  const crease=5.1*soft((a-54+.60*(y-39))/7.5)*soft((y-52)/23)
  return (front+back)*.5+(front-back)*.5*curve+bridge+nostril+cheeks-socket-crease
}

function depth(x:number,y:number) {
  const i=Math.max(1,skull.findIndex(row=>row[0]>=y))
  const t=(y-skull[i-1][0])/(skull[i][0]-skull[i-1][0])
  return contour(i-1,x)*(1-t)+contour(i,x)*t
}

export function fadiPortrait(f:Figure,skin:string,hair:string){
  f.scale.set(.905,1.023,.98)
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
    c.multiplyScalar(1.12-.26*unit((y-196)/40))
    c.lerp(warm,.46*soft((x-67)/28)*soft((y-76)/21))
    c.lerp(shade,.37*soft((x-41)/28)*soft((y-119)/17))
    c.lerp(shade,.70*soft((x-54+.60*(y-39))/6)*soft((y-51)/25))
    c.lerp(shade,.31*soft((x-19)/9)*soft((y-107)/24))
    c.lerp(shade,.57*soft((x-30)/5)*soft((y-71)/9))
    c.lerp(shade,.42*soft((x-49)/23)*soft((y-101)/5))
    c.lerp(shade,.41*soft((x-72)/12)*soft((y-113+.25*(x-73))/4))
    c.lerp(shade,.31*soft((x-44)/11)*soft((y-33)/7))
    c.lerp(warm,.36*soft(x/29)*soft((y-68)/12))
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
    // The shared eye shader assumes a 46 mm half-spacing. Recenter Fadi's
    // irises on his narrower eyes while retaining the rig's blink and gaze.
    const p=mesh.geometry.getAttribute('position')
    for(let i=first+uv.length/2;i<teeth;i++)if(attr.getY(i)>2){
      const eye=Math.sign(p.getX(i))
      attr.setXY(i,attr.getX(i)+eye*4.2/10.7,attr.getY(i)-.048)
    }
    const map=complexion()
    mesh.material.map=map
    mesh.material.addEventListener('dispose',()=>map.dispose())
  }
}

function ear(f:Figure,s:number,skin:string){
  const rim:Sweep[]=[
    [106*s,45,7,2],[111*s,49,9,8,7],[113*s,55,9,10,8],[117*s,73,3,11,11],
    [120*s,94,0,12,13],[121*s,106,-3,11,11],[121*s,112,-4,8,8],[120*s,115,-4,3],
  ]
  f.sweep(rim,dye(skin,.94),10)
  f.oval(118*s,84,11,6.2,19,3,'#cc815e')
  f.sweep([[112*s,65,14,1],[119*s,75,14,2.5],[124*s,95,11,3],[119*s,101,6,1]],skin,6)
}

function eyes(f:Figure,s:number,skin:string,hair:string){
  const upper:Point[]=[],lower:Point[]=[],middle:Point[]=[]
  const top:Sweep[]=[],bottom:Sweep[]=[],crease:Sweep[]=[]
  for(let i=-5;i<=5;i++){
    const t=i/5,arc=Math.pow(1-t*t,.84),x=s*(42+22*t)
    const y=113+t*2.1+s*.58
    const hi=y+(7.55-t)*arc,lo=y-(4.2+.93*t)*arc
    const z=depth(x,y)+1.6+arc*6.6
    upper.push([x,hi,z-.65*arc])
    lower.push([x,lo,z-.4*arc])
    middle.push([x,y,z])
    top.push([x,hi,z+.2,.48+1.43*arc])
    bottom.push([x,lo,z,.26+.88*arc])
    crease.push([x,hi+3.3*arc+1,depth(x,hi+4)+1.4,.2+.65*arc])
  }
  f.joint=4
  f.sclera=true
  f.strip(upper,middle,'#c6ae96')
  f.strip(middle,lower,'#f5d7b3')
  f.sclera=false
  f.sweep(top,'#422219',5,[0,1,0])
  f.sweep(bottom,'#ae6752',5,[0,1,0])
  f.joint=1
  f.strip(upper,crease.map(([x,y,z])=>[x,y,z]),dye(skin,.76))
  f.sweep(crease,'#a55a40',5,[0,1,0])
  const brow:Sweep[]=[]
  for(const [x,y,r] of [[14,129,.4],[18,132,3.7],[24,134,5.4],[32,136,5.55],[42,137,5.2],[54,138,4.25],[62,137,3.42],[71,134,2.3],[81,127,.3]]){
    const h=y+s*1.2
    brow.push([s*x,h,depth(x,h)+.62,r*.92,2.27])
  }
  f.sweep(brow,mix(hair,'#7b4229',.2),8,[0,1,0],(_v,c,angle,j)=>c.multiplyScalar(1+.21*Math.cos(angle*2)+1.35*unit((j-4)/4)))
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
    const smile=.42*soft((a-55+.65*(y-39))/2.7)*soft((y-55)/19)
    const lower=.34*soft((y-101-.008*(a-42)**2)/1.85)*soft((a-47)/20)
    const outer=.35*soft((y-115-.16*(a-64))/1.45)*soft((a-66)/10)
    const fan=.23*soft((y-111+.22*(a-63))/1.4)*soft((a-67)/12)
    const brow=.46*soft((y-136+.007*(a-42)**2)/5.8)*soft((a-42)/34)
    const crease=1-smile-lower-outer-fan-brow
    // Short beard. Keep the area on either side of the chin much lighter
    // than the jawline. Two separate swept lobes follow the upper lip.
    const jaw=unit((a-31)/44)*unit((a*.86-y-5+roll()*7)/39)
    const chin=unit((-6-y+Math.max(0,a-17)*.27)/25)
    const patch=soft(a/25)*soft((y-5)/6.3)
    const lip=soft((y-49-1.8*soft((a-19)/13)+.25*Math.max(0,a-32))/8.9)*unit((56-a)/13)
    const corners=soft((a-51)/9)*soft((y-38)/14)
    const mask=Math.max(.76*jaw,1.2*chin,1.26*patch,(1.23-.27*soft(a/4))*lip,1.04*corners)
    const dark=unit(Math.pow(mask,.83)*(.62+.69*roll()))
    const k=roll()*.08+.875
    data[i]=255*crease*(1-dark*k)
    data[i+1]=255*crease*(1-dark*(k+.009))
    data[i+2]=255*crease*(1-dark*(k+.017))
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
    const u=x/45,arc=Math.pow(1-u*u,.48)
    const y=35.7-u*1.52
    const hi=y-.95*arc+.78*soft(x/7)
    return {arc,hi,lo:y-(11.8+2.2*arc)*arc,z:depth(x,hi)}
  }
  for(let i=-15;i<=15;i++){
    const x=3*i,{arc,hi,lo,z}=curve(x)
    upper.push([x,hi,z+1.5+1.7*arc])
    lower.push([x,lo,z+1.4+1.5*arc])
    top.push([x,hi+2.6*arc-.26,z+.7+2.48*arc,.49+3.47*arc,1+1.91*arc])
    bottom.push([x,lo-3.25*arc,z+.58+1.6*arc,.44+4.2*arc,1+2.04*arc])
  }
  f.strip(upper,lower,'#502824')
  f.sweep(top,mix(skin,'#a6462e',.77),9,[0,1,0])
  f.sweep(bottom,mix(skin,'#c65c48',.71),9,[0,1,0])

  // The upper teeth share one arch. A shallow groove suggests each edge
  // without a dark gap or a row of separate rectangular caps.
  const teeth=f.count
  const arch=Array.from({length:73},(_,i)=>{
    const x=i-36,a=Math.abs(x)/36,{hi,lo,z}=curve(x)
    const groove=Math.max(...[0,10,19,27,34].map(k=>soft((Math.abs(x)-k)/.84)))
    const base=lo+.76+1.12*groove+.86*soft((Math.abs(x)-14)/4)+1.68*a**2
    return {x,a,groove,base,hi,z}
  })
  const profile=[0,.16,.55,.84,1]
  f.panel(profile.map(t=>arch.map(({x,z,base,hi,groove}):Point=>
    [x,base+(hi+.48-base)*t,z+3.95+.48*Math.sin(t*Math.PI)-.10*groove])),
    '#ffeed0',(c,row,i)=>{
      const {a,groove}=arch[i]
      c.multiplyScalar([.77,1.06,1.09,.94,.51][row]*(1-.21*groove)*(1-.61*a**3))
    })
  return teeth
}
