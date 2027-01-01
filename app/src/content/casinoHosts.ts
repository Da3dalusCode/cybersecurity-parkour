import {MathUtils,Vector3,type Material,type Scene} from 'three'
import {SPIN_TIME} from '../game/roulette'
import {Figure,type Sweep} from './staffSculpt'
import {casinoFace} from './casinoFaces'
import {loganSuit,loganArms} from './loganSuit'
import type {Point} from '../game/types'

const worsted='#202d49',lapel='#364b6a',silk='#fff9eb',tie='#b91c42'
const smooth=MathUtils.smoothstep

// Shirt, satin facing and waistcoat meet at the very same vertices. Separate
// flat panels here used to project past the neck and float above the chest.
function loaiVest(f:Figure,skin:string){
  // Height, width and depth radii, then the two seams in the pattern.
  const cut:[number,number,number,number,number][]=[
    [-166,172,107,0,0],[-122,190,131,0,0],[0,177,134,0,0],[88,165,135,0,0],
    [158,164,133,0,0],[203,170,132,0,0],[225,173,134,0,8],
    [260,178,139,12,34],[300,183,145,27,64],[340,191,150,43,92],
    [378,197,153,59,118],[414,202,152,75,139],[446,206,150,87,151],
    [471,208,146,96,158],[493,210,143,102,161],[512,212,140,106,161],
    [531,216,135,108,158],[546,217,130,106,152],[562,213,125,101,143],
    [577,200,119,94,131],[590,181,113,86,119],[601,156,108,80,108],
    [610,135,103,77,98],[619,110,99,77,90],[626,94,95,80,86],
    [632,86,91,85,86],[641,83,87,83,83],[648,78,81,78,78],
  ]
  const section=([y,w,d,l,r]:typeof cut[number])=>{
    const a=Math.asin(l/w),b=Math.asin(r/w)
    const point=(angle:number,rise=0):Point=>{
      const cos=Math.cos(angle),x=w*Math.sin(angle)
      const h=y-15*smooth(y,590,648)*Math.max(0,cos)**2
      return [x,h,(d+rise)*cos+5*smooth(y,560,641)]
    }
    const shirt=Array.from({length:33},(_,i)=>{
      const t=i/16-1
      const placket=Math.exp(-((Math.abs(w*Math.sin(t*a))-10)**2)/10)
      const crease=.8*Math.cos(t*22)*smooth(y,225,368)
      return point(t*a,(1-t*t)*(1.7*placket+crease))
    })
    const facing=Array.from({length:12},(_,i)=>{
      const t=i/11
      return point(MathUtils.lerp(a,b,t),7*Math.sin(t*Math.PI)*smooth(r-l,0,31))
    })
    const jacket=Array.from({length:29},(_,i)=>point(MathUtils.lerp(b,Math.PI,i/28)))
    return {shirt,facing,jacket}
  }
  const rows=cut.map(section)
  f.panel(rows.slice(6).map(row=>row.shirt),silk,(c,j,i)=>{
    const t=Math.abs(i-16)/16,y=cut[j+6][0]
    c.multiplyScalar((1-.16*t**4-.04*Math.cos(22*t))*(1-.21*Math.exp(-(((y-554)/40)**2))))
  })
  const mirror=([x,y,z]:Point):Point=>[-x,y,z]
  for(const s of [-1,1]){
    const panels=(key:'facing'|'jacket')=>rows.map(row=>s>0?row[key]:row[key].map(mirror).reverse())
    f.panel(panels('facing').slice(5),lapel,(c,_,i)=>{
      const t=(s>0?i:11-i)/11
      c.multiplyScalar(.65+.68*Math.sin(t*Math.PI))
      if(t===0)c.set('#682038')
    })
    f.panel(panels('jacket'),worsted,(c,j,i)=>{
      const u=s>0?i:28-i
      c.multiplyScalar(.94+.07*Math.cos(u*.6+j*.34)-.24*smooth(u,2,9))
    })
    // A narrow gold braid follows the actual front edge of the satin.
    const border:Sweep[]=rows.slice(6,23).map(({facing},i)=>{
      const [x,y,z]=facing[1]
      return [s*x,y,z+2,i===0||i===16?1:2.3]
    })
    f.sweep(border,'#dfab67',7,[0,0,1])
    // A folded wing collar sits behind the bow and curves around the neck.
    const fold:Point[]=[[s*16,587,121],[s*46,603,111],[s*72,622,72],[s*82,632,26]]
    const wing:Point[]=[[s*34,562,135],[s*68,534,126],[s*88,558,100],[s*92,602,35]]
    f.strip(fold,wing,'#fffaf0')
    f.sweep(wing.map(([x,y,z],i)=>[x,y-1,z-1,i===1?2.4:1.4]),'#baa8a2',6,[0,0,1])
    // Tailored waist pockets angle slightly upwards from the button row.
    const pocket:Sweep[]=[62,85,112,134,149].map(x=>
      [s*x,102+(x-62)*.21,135*Math.sqrt(1-(x/165)**2)+3,x===149||x===62?1:6,3])
    f.sweep(pocket,lapel,8,[0,1,0])
  }
  // Nest the neck inside the shirt. Only the top follows head turns.
  f.joint=1
  f.loft([[585,73,66,6],[627,72,74,6],[657,68,69,9],
    [688,70,74,18],[721,78,78,24]],skin,36,(_v,c,_a,j)=>{
    f.influence=[0,0,.06,.36,.77][j]
    c.multiplyScalar(.88)
  })
  f.joint=0
  f.influence=1
  for(const s of [-1,1]){
    // Tuck the pleats directly under the knot. Curve both wings back along
    // the shirt so the bow hugs the chest.
    f.sweep([[s*6,559,137,9,7],[s*23,560,139,17,10],[s*41,562,136,23,12],
      [s*58,564,131,30,13],[s*67,565,129,31,11],[s*71,565,126,26,7],
      [s*72,565,126,1]],tie,24,[0,1,0],(v,c,a,j)=>{
      const fold=Math.cos(6*a+.26*j)*Math.sin(Math.PI*j/6)
      v.z+=fold*3+.31*(562-v.y)
      c.multiplyScalar(.93+.48*fold+.15*Math.sin(a)+(j===4?.45:0))
    })
    for(const y of [158,88,18]){
      f.oval(s*41,y,129,9,9,5,'#c08234',12)
      f.oval(s*41,y+1,132,6.8,6.8,3,'#ffe0a1',10)
    }
  }
  f.sweep([[0,542,146,10,8],[0,545,146,17,11],[0,554,145,19,15],
    [0,570,141,18,14],[0,578,139,15,12],[0,580,138,6,6]],'#cc2342',16)
  for(const j of [8,10,12,14]){
    const [y,,z]=cut[j]
    f.oval(0,y,z+2,7,7,2,'#dba761',12)
    f.oval(0,y,z+4,5,5,3,'#251e32',12)
  }
  const elbows:[Point,Point]=[[-267,226,123],[254,215,61]]
  for(const s of [-1,1])loaiArm(f,skin,s,elbows[s<0?0:1])
  return elbows
}

function loaiArm(f:Figure,skin:string,s:number,elbow:Point){
  const offer=s>0
  const [ex,ey,ez]=elbow
  const x=offer?200:-323,y=offer?176:65,z=offer?384:339
  f.joint=offer?3:2
  // One continuous sleeve from the shoulder seam through the bend. Blend
  // into the elbow joint across the folds so the shirt moves with the wrist.
  const path:Sweep[]=[
    [s*152,550,-5,20,38],[s*190,535,-4,44,78],[s*207,521,-2,57,85],
    [s*215,491,4,65,89],[s*220,448,9,68,83],[s*229,381,ez*.34,60,73],
    [s*236,327,ez*.54,56,69],[s*248,291,ez*.74,56,62],
    [ex-s*9,ey+54,ez-20,57,64],[ex-s*5,ey+23,ez-8,58,62],
    [ex,ey+3,ez+9,59,60],[ex,ey-10,ez+29,59,59],[ex,ey-17,ez+51,57,58],
    [ex+(x-ex)*.24,ey+(y-ey)*.29,ez+81,57,58],
    [ex+(x-ex)*.46,ey+(y-ey)*.5,ez+(z-ez)*.5,54,54],
    [ex+(x-ex)*.84,ey+(y-ey)*.84,z-48,47,44],
    [x+s*4,y+(offer?3:11),z-22,47,44],[x+s*4,y+(offer?3:11),z-19,42,38],
  ]
  // Give the inside elbow enough length to bend without folding back on
  // itself. Smooth the wrist weights over the same arc as the sleeve.
  const sleeve:Sweep[]=[path[0]]
  for(let i=1;i<path.length-1;i++){
    const p=path[i]
    for(const near of [path[i-1],path[i+1]])
      sleeve.push(p.map((v,k)=>.75*v!+.25*near[k]!) as Sweep)
  }
  sleeve.push(path[path.length-1])
  f.sweep(sleeve,'#e6ebf1',28,[1,0,0],(v,c,a,index)=>{
    const j=index===0?0:(index+.5)*.5
    f.influence=smooth(j,6,14)
    const fold=Math.exp(-(((j-9.5)/2.9)**2))*Math.cos(a*2+j*2.61)*.65
    v.x+=4*fold*Math.sin(a)
    v.z+=5*fold*Math.cos(a)
    v.y+=5*fold*Math.sin(2*a)
    c.multiplyScalar(.94+.18*fold+.06*Math.cos(5*a+.5*j)+(index===sleeve.length-1?-.45:0))
  })
  f.influence=1
  f.sweep([[x,y+11,z-47,41,38],[x,y,z,42,37],[x,y,z+8,42,37],[x,y,z+10,35,31]],silk,24)
  f.oval(x+s*41,y,z-5,4,8,7,'#e7c77b',10)
  // Opposite palms. The near hand rests flat, the open hand presents the ball.
  const p=offer?1:-1
  const handY=offer?y:y-34
  f.sweep([[x,y,z-21,31,25],[x,y-3,z+11,32,26],[x+3,(y+handY)*.5,z+42,44,27],
    [x+4,handY,z+76,48,22],[x+3,handY,z+91,44,17],[x+4,handY,z+95,3,4]],skin,18)
  for(let j=0;j<4;j++){
    const px=x-31+j*23,len=[54,72,81,74][j],h=handY+j*2
    const end=px+(j-1)*(offer?8:4),rise=offer?26-j*3:-16
    const tip=z+82+len
    f.sweep([[px,h,z+69,9],[px,h,z+86,12],[px,h+(offer?3:-8),tip-39,11.6],
      [end,h+rise*.61,tip-18,10],[end,h+rise,tip-6,9],[end,h+rise,tip,5],
      [end,h+rise,tip+2,1]],skin,12)
    if(!offer)f.oval(end,h+rise+8,tip-10,6,1.5,8,'#fed1ba')
  }
  f.sweep([[x+25,y-4,z+17,5],[x+39,handY+p*4,z+47,19,17],
    [x+61,handY+p*12,z+67,16,15],[x+73,handY+p*18,z+89,13],
    [x+78,handY+p*20,z+101,10],[x+79,handY+p*21,z+106,2]],skin,14)
  f.joint=0
}

function host(scene:Scene,material:Material,boss:boolean){
  const f=new Figure(),skin=boss?'#f1cfb9':'#dfae8a'
  const elbows=boss?loganSuit(f,skin):loaiVest(f,skin)
  const height=boss?683:693
  const head:Point=[0,height,boss?92:30]
  f.offset.set(...head)
  f.scale.set(boss?1.17:1.05,boss?1.03:1.097,1.1)
  const finishSkin=casinoFace(f,boss,skin)
  const {mesh,look,left,right,lids,glance}=f.finish(material,head,elbows,boss?17:16)
  finishSkin(mesh.geometry,mesh.material)
  mesh.name=boss?'Logan':'Loai'
  // Ground the taller figure by the soles so the planted cane reaches the
  // same floor in the walk-in room and in the close shot.
  if(boss)mesh.scale.set(1.048,1.078,1)
  mesh.position.set(boss?.802:-.752,boss?.838*mesh.scale.y:.806,boss?-.83:-.779)
  scene.add(mesh)
  const palm=new Vector3()
  return (elapsed:number,t:number,win:boolean,reduced:boolean)=>{
    const clock=reduced?0:elapsed
    if(reduced&&t>=0)t=t<SPIN_TIME?1:4.2
    const watching=smooth(t,0,.57)-smooth(t,2.76,3.65)
    const toss=smooth(t,0,.17)-smooth(t,.17,.69)
    const react=smooth(t,3.04,3.78)
    const nod=Math.sin(smooth(t,3.27,4.02)*Math.PI*2)
    const sign=boss?-1:1
    mesh.rotation.y=boss?.069:.297+.051*watching+.013*Math.sin(clock)
    mesh.rotation.x=boss?0:-.018+.01*Math.sin(clock*2.6)
    look.rotation.set((boss?-.017+.44*watching:-.019+.59*watching)+.018*Math.sin(clock*1.77)+nod*(boss?.067:.117),
      (boss?-.195-.26*watching:.097+.31*watching)+.042*Math.sin(clock*1.16),(boss?-.008:-.044)+react*(win?.094:-.107),'YXZ')
    glance.set((boss?-.21:-.31)+.65*sign*watching,(boss?-.12:.09)-.52*watching)
    const blink=((clock%3.23)-1.859)/.065
    lids.scale.y=1-.97*Math.exp(-blink*blink)
    if(boss){
      loganArms(left,right,watching,react,win)
    }else{
      left.rotation.x=-.091-.035*Math.sin(clock*1.55)-.115*toss+.046*watching-(win?.399:.106)*react
      left.rotation.y=.048+.195*toss+.09*react
      right.rotation.y=.654
      right.rotation.x=-.018-.005*Math.sin(clock*1.55)-.21*react
      // Track the centre of the ball in the moving hand before release.
      if(t<.28&&!reduced)return left.localToWorld(palm.set(-.05,.015,.395))
    }
  }
}
export function casinoHosts(scene:Scene,material:Material){
  const loai=host(scene,material,false),logan=host(scene,material,true)
  return (elapsed:number,t:number,win:boolean,reduced:boolean)=>{
    logan(elapsed,t,win,reduced)
    return loai(elapsed,t,win,reduced)
  }
}
