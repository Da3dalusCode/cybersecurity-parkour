import {Bone, Group, MathUtils, Skeleton, SkinnedMesh, Sphere, Vector2, Vector3, type Mesh} from 'three'
import {Tailor, blend, type Skin, type Point} from '../character/modelMesh'
import {reactionTrack,type Reaction} from './staffReactions'

// The front-row coworkers have individually skinned faces, hands and garments.
// The seated pose is their bind pose. Coordinates are centimetres relative to the chair.
// Local +X is anatomical left, +Z points toward the desk.
const tau = Math.PI*2
const clamp = (x:number)=>MathUtils.clamp(x,0,1)
const cm = (v:Point):Point=>[v[0]/100,v[1]/100,v[2]/100]
const sides=[-1,1]
const head='head',chest='chest',pelvis='hips'
const gold=0xeab54c, lip=0x813e3a, ink=0x251e24
type Pigment = number | ((i:number,j:number)=>number)
type Bind = Skin | ((i:number,j:number)=>Skin)
type Section = [y:number, width:number, depth:number, z:number, x?:number]

class Atelier {
  skin: number
  hair: number
  sheen: number
  base: number
  shadow: number
  coat: number
  lining: number
  get y(){return this.reader?109:112}
  get z(){return this.reader?7:8.8}
  constructor(public m:Tailor, public reader:boolean) {
    this.skin=reader?0xefb99b:0xe8ac87
    this.hair=reader?0x602e26:0x43241e
    this.sheen=reader?0x975038:0x7e472f
    this.base=reader?0x392329:0x302020
    this.shadow=reader?0xc47965:0xba6d4e
    this.coat=reader?0x327c81:0xb2cbe3
    this.lining=reader?0x1b4753:0x6886a9
  }

  face([x,y,z]:Point):Point{return [x,this.y+y,this.z+z]}

  surface(rows:Point[][], tint:Pigment, bind:Bind, reverse=false, close=false) {
    let prev:number[]=[]
    for(let j=0;j<rows.length;j++){
      const row=rows[j].map((p,i)=>this.m.point(cm(p),
        typeof tint==='function'?tint(i,j):tint,
        typeof bind==='function'?bind(i,j):bind))
      if(close)row.push(row[0])
      if(reverse)row.reverse()
      if(j)this.m.strip(prev,row)
      prev=row
    }
  }
  sections(rows:Section[], n:number, tint:Pigment, bind:Bind,
           modify?:(p:Point,t:number,j:number)=>void) {
    this.surface(rows.map(([y,w,d,z,x=0],j)=>Array.from({length:n},(_,i)=>{
      const t=i*tau/n
      const p:Point=[x+w*Math.sin(t),y,z+d*Math.cos(t)]
      modify?.(p,t,j)
      return p
    })),tint,bind,false,true)
  }
  tube(path:Point[],widths:number[]|number,tint:number,bind:Bind,n=6) {
    this.m.cord(path.map(cm),typeof widths==='number'?widths/100:widths.map(w=>w/100),
      tint,typeof bind==='function'?(_p,t,j)=>bind(t,j):bind,n)
  }
  lens(p:Point, scale:Point,tint:number,bind:Skin,n=10,j=5) {
    this.m.oval(cm(p),cm(scale),tint,bind,n,j)
  }
}

function portrait(a:Atelier) {
  const {m,reader,skin,hair,shadow}=a
  const F=(v:Point)=>a.face(v)
  m.finishType='face'
  // Coordinates along the face, from the central profile to the ear.
  // The nose ridge, lower lid, cheeks and lip forms share the same surface.
  const rows = [
    [.5,.22, 4,4,4,4,4,4,4,4,4,4],
    [-.1,3.6, 9.1,9,8.9,8.7,8.5,7.9,7.3,6.7,5.8,4.6],
    [.15,4.5,11.2,11.2,11.2,11.1,10.9,10.6,10,9,7.3,3],
    [.98,6.2,11.9,11.9,11.9,11.8,11.6,11.3,10.8,9.8,7.1,1],
    [2.5,7.6,11.95,11.95,11.8,11.6,11.48,11.2,10.3,9,6,.2],
    [3.3,8.2,12.32,12.34,12.3,12.1,11.8,11.49,10.85,9,5.7,0],
    [4.3,8.9,12.44,12.42,12.37,12.29,12,11.67,11.1,9.3,6,0],
    [5.2,9.3,12.55,12.48,12.47,12.29,12.1,11.97,11.51,9.6,6.7,0],
    [6.17,9.91,12.63,12.59,12.55,12.37,12,11.95,11.52,9.92,7,0],
    [6.76,10.12,13.56,13.45,12.91,12.64,12.2,11.99,11.66,10.11,7.27,0],
    [7.47,10.44,14.91,14.75,13.72,13.24,12.41,12.16,11.69,10.32,7.52,0],
    [8.05,10.64,15.61,15.36,14.1,12.93,12.45,12.23,11.88,10.51,7.61,0],
    [9.51,10.89,14.71,14.41,13.24,12.43,12.16,11.92,11.59,10.52,7.24,0],
    [10.9,11,13.98,13.78,12.71,11.96,11.56,11.29,10.98,9.91,7.12,0],
    [12,10.9,13,12.82,12.08,11.39,10.83,10.33,10,9.4,6.6,0],
    [13.6,10.9,12.55,12.38,11.93,11.8,11.42,11.12,10.92,10.1,7.1,0],
    [14.8,11,12.3,12.29,12.22,12.12,11.99,11.8,11.25,10.29,7.7,0],
    [16.6,11.16,12.19,12.15,12.12,11.97,11.79,11.55,11,10.2,7.58,0],
    [19,11.3,11.47,11.45,11.4,11.3,11.2,11,10.4,9.5,6.85,0],
    [21.4,10.45,10,10,9.92,9.91,9.77,9.5,8.69,7.9,5.56,0],
    [24.4,7,5,5,5,5,4.9,4.6,4.35,3.8,2.67,0],
  ]
  const X=[0,.074,.132,.194,.272,.385,.514,.689,.872,1]
  const verts=rows.map(([y,w,...zs],j)=>{
    const line:Point[]=[]
    // Taper the scalp under the hair, including the occipital contour,
    // where the back of the skull is much narrower than the cheekbones.
    const crown=clamp((y-17.5)/6.5)
    const temple=w*(1-crown*.22)
    for(let k=-9;k<=9;k++){
      const x=X[Math.abs(k)]
      const A=reader?0:clamp((8-y)*.22)
      const B=reader?0:Math.max(0,1-Math.abs(y-8.13)/4.91)*Math.max(0,1-x*4)
      line.push(F([(temple+A*1.98)*x*Math.sign(k),y+clamp((6-y)/7)*x*x*(reader?2.67:1.65)-A*.61-B*.35,zs[Math.abs(k)]*(1-crown*crown*.14)+B*.91]))
    }
    // Low jaw and nape narrow into the back of the neck.
    for(let k=1;k<10;k++){
      const t=k*Math.PI/10
      line.push(F([Math.cos(t)*temple,y+Math.sin(t)*clamp((9-y)/9)*3.78,
        zs[9]-Math.sin(t)*Math.min(11.2,j*1.85+2)*(1-crown*.44)]))
    }
    return line
  })
  a.surface(verts,(i,row)=>{
    const q=Math.abs(i-9),j=row-1
    if(j>=18)return a.base
    if(j<1||q>9||j>=17)return shadow
    if(j===4&&q<=4)return reader?0xe5997d:0xdd9c75
    if(j===6&&q<=4)return 0xef9f85
    if(j===8&&q===2)return reader?0xe7a17e:0xd59673
    if(j===10&&q<2)return reader?0xf6be9c:0xeeb08e
    if((j===9||j===10||j===11)&&q>=6&&q<=7)return reader?0xef9b86:0xe79976
    if((j===13||j===14)&&q>=3&&q<=7)return reader?0xe59d82:0xde986e
    if(q>=9)return reader?0xe5987b:0xe09870
    return skin
  },head,false,true)
  for(const sign of sides) {
    const E=(x:number,y:number,z:number)=>F([x*sign,y,z])
    const side=sign<0?'r':'l'
    a.lens(E(11.18,9.7,0),[1.58,2.86,1.74],skin,head)
    a.lens(E(11.69,9.84,.97),[.88,1.91,.89],shadow,head)
    a.tube([E(11.22,8.1,1.78),E(11.26,9.3,2),E(11.92,10.41,1.86),E(11.99,11.25,1.6),E(11.43,11.5,1.48)],[.32,.27,.19,.15,.01],0xf4ae8c,head)
    if(reader){
      a.lens(E(11.5,7.81,1.48),[.53,.53,.5],gold,head,7,4)
      a.tube([E(11.5,7.53,1.48),E(11.48,6.98,1.48),E(11.39,5.69,1.51),E(11.38,5.5,1.51)],[.17,.59,.93,.15],gold,head,5)
    }
    a.tube([E(.94,7.12,13.68),E(1.32,7.23,13.65),E(1.79,7.21,13.19)],[.012,.078,.02],0xcb876a,head)
    // The edge of the lid and its soft fold share a blink deformation.
    const lid=side+'lid'
    const Xeye=[1.98,2.44,3.36,4.67,5.87,6.92,7.45]
    const Zeye=[12.1,12.24,12.31,12.11,11.64,10.83,10.27]
    // Keep a half-millimetre tear duct at the corners so each row
    // retains a surface normal when the upper lid comes down.
    const floor=[11.86,11.22,10.86,10.67,10.72,11.16,11.88]
    const top=[11.91,12.21,12.49,12.67,12.7,12.49,11.93]
    const at=(ys:number[],lift=0)=>Xeye.map((x,i)=>E(x,ys[i],Zeye[i]+lift))
    let prev:number[]=[]
    for(let j=0;j<=3;j++){
      const line=Xeye.map((x,i)=>{
        const y=MathUtils.lerp(floor[i],top[i],j/3)
        const z=Zeye[i]+Math.sin(j*Math.PI/3)*Math.sin(i*Math.PI/6)*.18
        return m.point(cm(E(x,y,z)),j===3?0xcbb3a2:0xfff7ee,lid,(x-4.67)*sign,y-4.11)
      })
      if(sign<0)line.reverse()
      if(j)m.strip(prev,line)
      prev=line
    }
    const bridge=at(top,.09)
    const fold=at([12.19,12.84,13.29,13.55,13.67,13.55,12.77],-.18)
    const crest=at([13.52,13.81,14.03,14.18,14.29,13.92,13.59],-.86)
    const socket=at([14.33,14.6,14.86,14.99,14.99,14.67,14.4],-1.2)
    a.surface([bridge,fold,crest,socket],(_,j)=>j===0?0xd19272:j===1?0xe3a382:j===2?0xd9906e:skin,(_,j)=>blend(lid,head,j*.5),sign<0)
    a.tube(at(floor),[.016,.055,.063,.074,.069,.065,.02],0x9f5b46,lid)
    const lash=at(top,.08)
    if(reader)lash.push(E(8.09,12.39,9.9))
    a.tube(lash,reader?[.02,.109,.154,.18,.21,.23,.18,.01]:[.01,.066,.096,.11,.11,.093,.014],ink,lid)
    const f=reader?(sign>0?.34:-.2):-.15
    a.tube([E(1.52,15.26+f,12.29),E(2.51,15.52+f,12.25),E(4.15,15.64+f,11.95),E(6.26,15.55+f,11.11),E(8.1,14.98+f,9.61),E(8.91,14.47+f,8.49)],
      reader?[.21,.47,.48,.45,.19,.015]:[.32,.65,.71,.57,.39,.11],hair,side+'brow',7)
  }
  const tilt=.41
  if(reader) {
  a.tube([F([-3.7,4.6+tilt,11.49]),F([-2.5,4.59,12.15]),F([-.83,4.73,12.57]),F([0,4.61,12.6]),F([.75,4.71,12.56]),F([2.52,4.6,12.2]),F([3.71,4.45+tilt,11.49])],[.05,.19,.27,.23,.28,.19,.03],reader?0xb34e4b:0xc5745f,head)
  a.tube([F([-2.65,4.35,12.03]),F([-.89,4.07,12.58]),F([1.02,4.07,12.58]),F([2.65,4.38,12.04])],[.04,.29,.29,.04],reader?0xe36a6b:0xe79471,head)
  a.tube([F([-3.7,4.6+tilt,11.5]),F([-2.5,4.46,12.32]),F([-.63,4.34,12.86]),F([.4,4.31,12.86]),F([2.4,4.42,12.39]),F([3.71,4.45+tilt,11.48])],[.02,.08,.145,.14,.1,.01],lip,head)
  }else{
    a.tube([F([-3.91,3.57,11.36]),F([-2.43,3.86,12.17]),F([-.5,4.01,12.47]),F([.72,3.98,12.46]),F([2.5,3.91,12.15]),F([3.84,3.6,11.51])],[.01,.15,.24,.23,.15,.01],0xc67358,head)
    a.tube([F([-3.91,3.48,11.44]),F([-2.38,3.67,12.28]),F([-.68,3.76,12.67]),F([.64,3.75,12.66]),F([2.41,3.74,12.27]),F([3.84,3.55,11.57])],[.04,.13,.14,.14,.12,.01],0x733e34,head)
    a.tube([F([-2.31,3.52,12.04]),F([-.66,3.52,12.48]),F([.55,3.51,12.48]),F([2.31,3.52,12.04])],[.01,.18,.18,.02],0xe09172,head)
  }
  const mouth=reader?4.39:3.78
  a.lens(F([0,mouth,12.85]),[2.25,1.73,.32],0x461e2a,'gasp',14,7)
  a.lens(F([0,mouth+.86,13.09]),[1.73,.39,.14],0xfff3e6,'gasp')
  coiffure(a)
}

function coiffure(a:Atelier) {
  const {reader,hair,sheen,base,m}=a
  const F=(v:Point)=>a.face(v)
  const milky=reader?0x8b5948:0x784e3b
  const lock=(path:Point[],widths:number[],tint:number,n=8)=>{
    // Bevel broad tresses without rounding off each pointed end.
    const guides:Point[]=[path[0]]
    const widths2=[widths[0]]
    for(let i=1;i<path.length-1;i++) {
      const p=path[i]
      for(const j of [i-1,i+1]){
        guides.push(p.map((v,k)=>MathUtils.lerp(v,path[j][k],.23)) as Point)
        widths2.push(MathUtils.lerp(widths[i],widths[j],.17))
      }
    }
    guides.push(path[path.length-1])
    widths2.push(widths[widths.length-1])
    a.tube(guides.map(F),widths2,tint,head,n-1)
  }
  m.finishType='hair'
  // A full cap with an asymmetric hairline, tightly combed around the ear.
  const cap:Point[][]=[]
  for(let j=0;j<=7;j++) {
    const row:Point[]=[]
    for(let i=0;i<32;i++){
      const t=i*tau/32
      const front=Math.cos(t),side=Math.sin(t)
      const y0=4.5+clamp(.82+front*1.12)*6.7+clamp(front*1.9)*8.83+.43*Math.sin(t*4)
      const lat=MathUtils.lerp(Math.asin((y0-15)*.08),1.566,j/7)
      const r=Math.cos(lat)
      row.push(F([r*side*(12.08+.19*Math.cos(6*t)),15+Math.sin(lat)*(reader?12.4:11.9),r*front*(front<0?15.61:13.35)-.4]))
    }
    cap.push(row)
  }
  a.surface(cap,(i,j)=>j<2?base:((i*23+j)%6===0?sheen:hair),head,false,true)
  // The lobes of the tied bun converge on a pin. The temple waves sit outside the cap.
  if(reader){
    a.lens(F([-.7,16,-16.6]),[8.49,8.12,7.1],hair,head,13,7)
    for(let i=0;i<8;i++){
      const t=i*tau/8
      const h=(r:number,d:number,ang:number):Point=>[-.7+r*Math.cos(t+ang),16+r*Math.sin(t+ang),d]
      lock([h(3,-11.7,0),h(6,-14,.19),h(6.2,-18.5,.43),h(4.4,-21.2,.64),h(.67,-22.53,1.19)],
        [1.2,3.31,3.67,2.86,1.14],i%3===1?sheen:hair,7)
    }
    for(const s of sides) {
      lock([[s*9.3,13.7,6.9],[s*10.54,11.25,5.3],[s*10.6,8.13,3.56],[s*10.45,6.06,4.51]], [1.37,1.27,.75,.06],hair)
      lock([[s*9.42,12.74,4.68],[s*10.6,13.94,-1],[s*8.61,10.61,-7.79],[s*5.43,11.82,-12.81],[s*2.36,15.72,-13.62]],[1.48,2.84,3.2,3.16,.71],hair)
      lock([[s*8.8,19.52,2.42],[s*10.09,18.3,-3.75],[s*9.71,16.26,-8.58],[s*7.9,16.42,-10.19],[s*5.46,16.3,-12.34]],[2.5,3.72,3.17,2.66,.08],sheen)
      lock([[s*6.7,21.63,2],[s*8.9,21.19,-4.56],[s*7.7,19.91,-9.23],[s*3.67,17.95,-13.14]],[2,3.74,3.54,.39],hair)
    }
    lock([[4.7,20.55,10.98],[2.85,22.5,8.78],[-2,21.7,10.39],[-7.23,18.78,9.93],[-10.25,16.63,7.4],[-12.1,15.9,2.19],[-10.53,16.43,-3.6]], [1.05,4.43,4.05,3.53,3.57,2.89,.51],hair,10)
    lock([[4.6,21.7,11.89],[1.9,23.36,10.41],[-1.2,23.9,9.53],[-6.99,22.19,8.08],[-10.44,20.6,5.7],[-11.6,19.16,2.52]], [.54,1.43,3.21,4.13,2.74,.4],sheen)
    lock([[4.15,20.49,11.5],[5.6,21.9,10.98],[9.96,19.7,8.44],[11.79,16.88,4.74],[12.6,16.78,.71],[11.6,16.72,-4.37]], [.56,3.44,3.55,3.2,2.52,.29],hair,9)
    lock([[5.11,22.04,12.9],[6.8,22.11,11.82],[9.47,20.5,10.43],[11.84,18.29,7.71]], [.17,1.91,1.54,.23],sheen,6)
    lock([[3.7,20.34,12.46],[.88,20.21,13.09],[-4.05,18.71,12.4],[-8.83,16.67,9.77],[-10.48,13.36,6.52]],[.01,.57,.58,.75,.04],hair,6)
    lock([[3.27,23.92,12.4],[-.85,25.39,11.91],[-6.74,23.41,10.94],[-10.62,21.36,8.16]],[.01,.49,.6,.01],milky,6)
    lock([[4.46,20.3,11.59],[3.93,21.14,12.73],[2.81,21.93,13.23],[.27,21.67,14.31],[-2.64,20.8,14.65],[-4.69,19.78,14.46]],[.01,.76,1.09,.66,.47,.01],sheen,8)
    lock([[4.56,20.38,11.68],[5.96,20.67,13.42],[7.47,20.56,13.43],[10.25,18.56,12.02]],[.22,.96,.8,.04],hair)
    lock([[-8.91,17.7,9.6],[-11.02,15.96,8.19],[-11.56,13.73,6.15],[-10.76,11.4,5.37],[-10.23,9.64,6.61]],[.34,1.03,.66,.26,.02],sheen,7)
    lock([[-9.69,19.78,10.33],[-11.66,17.67,8.29],[-13.05,16.72,5.19],[-13.49,15.83,2.61],[-13.47,14.93,-1.42]],[.01,.56,.81,.59,.03],sheen,7)
  } else {
    for(const s of sides){
      lock([[s*9,19.36,7],[s*10.55,16.3,4.93],[s*10.75,13.1,4.42],[s*10.64,9.56,4.11]],[2.11,1.84,1.43,.22],hair)
      lock([[s*8.3,14.24,-6.53],[s*8.59,10.43,-7.1],[s*6,7.47,-9.17],[s*5.85,6.39,-8.78]],[1.7,1.87,1.34,.06],base)
      lock([[s*7,21.68,6],[s*10.8,20.41,1.2],[s*10.3,17.3,-4.92],[s*9,16.05,-8.49],[s*6.75,14.2,-11.95]],[2.5,3.06,2.76,2.01,.08],hair)
    }
    lock([[-6.46,20.75,7.3],[-2.4,20.96,10.33],[2.98,21.51,10.5],[7.16,22.65,8.91],[10.55,21.43,5.8],[11.47,19.05,4.34]], [2.37,3.85,4.47,4.11,2.44,.37],hair)
    lock([[-7.87,23.17,5.64],[-3.21,24.61,7.77],[3.47,24.81,8.04],[7.79,24.65,6.8],[11.33,23.04,4.45]], [1.26,3.72,3.99,3.23,.08],sheen)
    lock([[-4.57,21.89,9.41],[-.26,20.43,12.38],[4.05,20.17,13.6],[8.63,21.01,11.7],[11.81,24.34,11.19]],[2.24,2.05,2.19,2.12,.01],hair)
    lock([[-5.1,20.83,9.27],[-2.18,20.43,12.1],[3.13,19.4,13.71],[6.17,18.4,12.43],[8.26,17.14,10.31]],[1.65,1.3,1.78,1.03,.07],hair,7)
    lock([[-6.97,23.8,7.52],[-9.29,22.08,7.56],[-10.78,19.51,6.32],[-11.14,17.3,4.31],[-11.81,15.58,.69]],[.44,2.58,2.42,1.7,.09],sheen)
    lock([[-4.99,25.78,9.67],[-2.26,26.95,10.59],[3.06,27.03,11.28],[7.77,26.42,9.45],[10.46,24.36,6.95]],[.01,.42,.52,.38,.01],milky,6)
    lock([[1.48,20.79,11.71],[4.24,20.68,12.92],[7.67,20.32,11.27],[9.13,18.46,8.41],[9.86,16.61,7.24]],[.01,1.63,2.58,1.37,.06],hair)
    lock([[6.24,23.82,9.29],[8.37,22.67,9.43],[10.46,21.39,7.21],[11.52,19.77,3.62],[12.17,18.76,1.69]],[.07,1.73,2.19,1.47,.08],sheen)
    lock([[-1.97,19.16,12.94],[1.8,18.2,14.15],[4.71,18.61,14.86],[8.61,20.03,14.54]],[.01,.64,.56,.04],hair,7)
    lock([[-1.56,21.52,13.34],[3.8,21.91,15.21],[8.93,22.39,13.75],[10.26,23.23,12.53]],[.04,.87,1.16,.01],sheen)
  }
}

function suit(a:Atelier){
  const {m,coat,lining,skin,reader,shadow}=a
  const shirt=reader?0xffcc99:coat
  const pants=reader?0x393342:0x4e4240
  const tint=reader?0x58374f:lining
  m.finishType='face'
  a.sections([
    [97,6.77,6.1,3.61],[101,6.54,5.71,3.74],[103.61,5.24,5.18,4.42],
    [107.52,4.79,5.33,5.94],[111.6,5.21,5.51,6.49],[115.08,6.73,6.18,6.65],
    [117.11,5.7,6.23,7.31],
  ],16,(_,j)=>j===6||j===5?shadow:skin,(_,j)=>blend(chest,head,clamp((j-1)*.23)),p=>{
    if(!reader){p[0]*=1.08;p[1]+=1.3;p[2]+=1.47}
  })
  m.finishType='twill'
  a.sections([
    [51.1,9.62,9,-3.8],[52.5,16.8,14.8,-2.39],[56,18.29,14.1,-3.95],
    [62.52,18.1,14.28,-4.8],[67.31,17,13.12,-4.37],[70.23,14.3,10.9,-3.86]
  ],16,pants,pelvis)

  // Cross sections of the tailored surface. Sleeve heads continue the slope of the clavicle.
  const trunk:Section[] = reader?[
    [57.47,17.06,14.3,-2.95],[60.9,17.1,14.99,-1.87],[66.8,16.46,14,-1.75],
    [69.4,15.1,13.57,-.8],[73.85,13.14,11.62,.41],[76.83,12.87,11.79,1.55],
    [80.77,13.6,12.86,2],[85.1,14.62,14.63,2.82],[89.23,15.32,14.96,3.2],
    [92.85,15.62,13.38,3.81],[96.29,15.94,11.06,4.16],[98.91,16.9,9.87,4.38],
    [102.36,16.34,8.91,4.76],[103.69,12.13,7.56,4.8],[104.34,8.1,6.1,4.82],
    [104.42,5.02,4.96,5.44]
  ]:[
    [59,17.17,14.72,-3.2],[64.7,17.73,15.68,-2.86],[68.22,17.24,14.95,-2.16],
    [71.24,16.89,15.19,-1.77],[72.9,17.23,15.77,-1.21],[76.2,17.61,15.41,-.66],
    [80.7,16.9,14.54,.55],[86.18,17.32,14.47,1.94],[90.6,17.89,14.16,2.88],
    [94.8,18.54,13.66,4.27],[98.81,18.94,12.61,5.15],[101.39,19.26,11.36,5.72],
    [103.97,18.93,10.27,6.13],[105.09,13.44,9.08,6.52],[106.8,9.03,7.14,6.58],
    [107.43,5.35,5.61,6.72]
  ]
  const skinning=(_:number,j:number)=>blend(pelvis,chest,clamp((j-2)*.14))
  const front=(t:number)=>Math.cos(t)
  function drape(p:Point,t:number,j:number,extra:number) {
    const curve=Math.min(1,Math.abs(Math.sin(t))*2)
    const crease=Math.sin(t*11+(j<8?-.31:.14)*j)*(.12+.17*curve)
    const roll=.48*Math.cos(t*3.3+j*.68)
    if(j>=10)p[1]-=Math.sin(t)**2*.45
    if(!reader&&j>=11&&j<=14&&front(t)>.33)p[2]-=.61
    if(j<8)p[1]+=roll
    p[2]+=front(t)*(crease+extra)
    p[0]+=Math.sin(t)*(crease+extra)
    if(reader&&!extra&&j>=10&&front(t)>.52)p[2]-=clamp((front(t)-.52)*2.72)*1.52
    if(reader&&j>=7&&j<=10)p[2]+=(1-Math.cos(6*t))*.23*clamp(front(t))
  }
  a.sections(trunk,26,(i,j)=>j<=2&&!reader?pants:i>6&&i<20&&j<5?tint:reader&&j>=13?skin:shirt,skinning,(p,t,j)=>drape(p,t,j,0))
  if(reader){
    // Two full panels run around the back and fold onto themselves along the lapels.
    for (const sign of sides) {
      const outer=trunk.map(([y,w,d,z],j)=>{
        const edge=[.019,.068,.14,.18,.21,.243,.28,.32,.36,.41,.47,.52,.651,.78,.92,1.11][j]
        const pts:Point[]=[]
        for(let i=0;i<=15;i++){
          const t=(edge+(Math.PI-edge)*i/15)*sign
          const p:Point=[w*Math.sin(t),y,z+d*Math.cos(t)]
          drape(p,t,j,i===0?1.26:1)
          if(j<3){p[0]*=1.06;p[2]+=Math.cos(t)*1.02-.69}
          pts.push(p)
        }
        return pts
      })
      a.surface(outer,(i,j)=>i===0||i>=10&&j<6||j===0||j===4&&i>=6?lining:coat,skinning,sign<0)
      const fold:Point[][]=[
        [[3.03,74.1,13.2],[3.18,74.21,13.6],[3.36,74.26,13.4]],
        [[4.1,80.64,16.04],[5.5,80.53,16.7],[6.5,80.62,15.27]],
        [[5.05,85.06,18.45],[6.99,85.2,18.58],[8.56,85.54,17.05]],
        [[5.61,89.1,19.1],[7.99,89.19,19.38],[11.61,90.76,15.39]],
        [[6.29,93.41,17.39],[8.03,93.07,18.17],[12.02,93.8,14.05]],
        [[6.8,96.67,15.43],[8.44,96.5,15.57],[10.65,96.4,13.92]],
        [[7.2,99.33,13.78],[9.02,99.3,14.21],[11.87,99.26,11.76]],
        [[6.81,102.68,12.35],[8.38,102.66,12.76],[9.44,103.2,10.82]],
        [[5.56,104.97,9.46],[6.66,105.88,9.47],[7.31,105.79,7.2]],
        [[5.39,105.78,4.73],[6.24,105.71,3.88],[6.84,105.48,3.82]]
      ]
      a.surface(fold.map(line=>line.map(([x,y,z])=>[sign*x,y,z])),i=>i===1?0x65afb0:coat,chest,sign<0)
      a.tube(fold.slice(0,8).map(line=>[sign*line[0][0],line[0][1],line[0][2]+.04]),.118,lining,chest,4)
      a.tube([[6.5*sign,104.53,9.69],[6.31*sign,101,13.12],[5.52*sign,97.2,15.91],[4.18*sign,93.49,18.47],[3.59*sign,89.25,19.75],[2.58*sign,85.05,19.67],[1.6*sign,80.1,18.18],[0,75.62,16.78]],.34,0x3d2f40,chest,5)
    }
    a.surface([[[-.04,95.6,15.71],[0,95.6,15.71],[.04,95.6,15.71]],
      [[-2.19,98.6,14.67],[0,98.6,14.92],[2.19,98.6,14.67]],
      [[-4.81,101.74,13.38],[0,101.87,13.8],[4.81,101.74,13.38]],
      [[-5.94,104.47,10.34],[0,104.47,11.5],[5.94,104.47,10.34]],
      [[-4.49,106.61,7.12],[0,106.61,11.07],[4.49,106.61,7.12]]],skin,chest)
    a.lens([0,75.8,16.6],[.71,.93,.46],gold,chest,6)
    a.surface([[[-4.14,69.06,14.73],[4.14,69.06,14.73]],[[-4.14,74.34,16.46],[4.14,74.34,16.46]]],0xece6de,chest)
    a.surface([[[-4.14,73.29,16.32],[4.14,73.29,16.32]],[[-4.14,74.36,16.61],[4.14,74.36,16.61]]],0x354360,chest)
  } else {
    for(const s of sides) {
      const side=(x:number,y:number,z:number):Point=>[x*s,y,z]
      a.surface([[side(5,97.2,18.57),side(5.1,97.3,18.6),side(5.2,97.4,18.57)],
        [side(1.17,102.29,18.41),side(4.79,100.52,19.05),side(8.84,101.33,16.53)],
        [side(3.96,105.44,16.22),side(6.73,105.24,16.17),side(9.82,105.18,13.51)],
        [side(5.95,107.69,10.39),side(7.31,107.82,10.62),side(9.46,105.19,9.75)],
        [side(5.61,108.12,3),side(7.67,108.21,4.2),side(9.64,105.58,4.3)],
        [side(2.51,108.11,-1.33),side(4.16,107.88,-1.5),side(5.76,105.74,-1.46)],
        [side(0,108.08,-1.5),side(0,107.81,-1.59),side(0,105.84,-1.6)]],i=>i===2?lining:coat,chest,s<0)
      a.tube([side(19.14,99.31,5.62),side(16.04,99.72,-1.44),side(11.08,98.34,-5.36),side(5.35,98.19,-7.17),side(0,98.12,-7.84)],.12,lining,chest,4)
    }
    a.sections([[71,.28,.35,15.3],[74.81,3.47,.59,15.42],[88.62,2.24,.67,17.89],
      [93.56,1.75,.57,18.31],[99.1,1.39,.71,18.87],[101.14,2.17,1.05,18.76],[102.55,2.46,1.18,18.32],[103.49,2.12,1.31,18.08],[103.71,1.96,1.39,17.93],[103.73,1.32,.05,16.83]],
    7,(i,j)=>j===4?0x722137:i===0?0xe05c41:0xb63338,chest)
  }
  const base=reader?102.8:105.15
  const back=reader?5.29:6.73
  const w=reader?6.91:8.51
  a.sections([[base-.93,w+1.41,w+1.65,back],[base+.54,w+1.4,w+1.55,back],[base+1.87,w+.83,w+1.18,back],
    [base+3.23,w+.58,w+.52,back],[base+3.29,w-.31,w-.17,back],[base+2.79,w-.84,w-.66,back],[base-.32,w-1.1,w-.84,back]],
  22,(_,j)=>j>=4?lining:coat,chest,(p,t,j)=>{
    const n=clamp(Math.cos(t)*1.18)
    p[1]-=n*n*(reader?5.47:4.83)
    p[2]+=n*(j>=4?.48:.14)
    if(reader&&n>.91){p[1]-=1.61;p[2]-=2.77}
  })
  a.m.finishType='twill'
  for(const sign of sides){
    const x=sign*(reader?8.75:10.23)
    const knee=x+sign*(reader?.46:2.71)
    const foot=knee+sign*1.38
    a.tube([[x,58.4,-3.5],[x,58.5,6],[x,58.94,18.27],[knee,59.66,32.88],[knee,58.21,40.81],[knee,54.9,42.73],[knee,49.9,43.83],[foot,34.72,44.02],[foot,19.08,45.06],[foot,12.68,44.85],[foot,11.1,44.82],[foot,10.32,45.06]],
      [8.37,8.64,8.35,7.45,7.63,7.03,6.43,6.65,5.6,6.12,5.93,5.75],pants,pelvis,10)
    a.lens([foot,10.08,45.1],[4.04,5.18,4.6],0x302936,pelvis)
    m.finishType='leather'
    a.sections([[.23,5.47,12.36,50.25,foot],[1.79,5.96,12.76,50.25,foot],
      [2.47,5.92,12.49,50.25,foot],[4.87,5.56,11.72,49.27,foot],[7.82,5.13,8.17,46.74,foot],[9.16,4.8,5.17,44.95,foot]],
    10,(_,j)=>j<2?0x282127:reader?0x4a3438:0x6f4735,pelvis)
    sleeves(a,sign)
  }
}

function sleeves(a:Atelier,s:number){
  const {m,skin,reader,coat,lining}=a
  const side=s<0?'r':'l'
  const elbow=side+'elbow', wrist=reader?'memo':side+'wrist', shoulder=side+'shoulder'
  // Each section is oriented through the changing normal of the elbow.
  // The ellipse below the deltoid flattens at the inside of the bend.
  type Cut = [x:number,y:number,z:number,w:number,h:number,angle:number]
  const sleeve:Cut[]=reader?[
    [11.6,102.79,3.72,.27,.71,0],[13.41,102.48,3.88,2.87,4.89,0],
    [14.6,101.66,4.09,4.62,6.49,0],[15.8,100.07,4.52,5.64,7.73,0],
    [16.72,96.72,5.36,6.13,7.67,.09],[18.01,92.01,6.51,5.84,6.51,.19],
    [19.44,86.03,8.98,5.12,5.84,.38],[20.21,82.53,10.79,5.39,5.88,.49],
    [20.67,79.76,12.4,5.03,5.27,.72],[21.13,78.09,14.2,5.18,5.41,1.25],
    [21.29,77.48,16.28,5.02,5.35,1.49],[21.09,77.75,18.86,4.74,5.02,1.86],
    [20.41,79.4,21.48,4.58,4.81,2.11],[19.81,80.58,23.17,4.96,4.74,2.13],
    [19.77,80.94,23.51,5.24,5.13,2.14],[19.44,81.64,24.36,5.52,5.59,2.18],
    [18.65,84.13,26.74,5.36,5.24,2.27],[18.48,84.54,27.22,4.99,5.12,2.33],
    [18.47,84.46,27.21,3.42,3.12,2.33]
  ]:[
    [14.41,104.28,6,.11,.3,.03],[16.67,104.16,6.46,3.19,5.83,.03],
    [18.24,102.98,6.87,4.84,7.02,.07],[19.36,100.75,7.41,6.17,8.54,.09],
    [20.46,97.21,8.36,6.83,8.37,.18],[21.51,92.57,9.72,6.68,7.54,.26],
    [22.67,86.72,11.62,6.34,6.67,.31],[23.33,82.1,13.33,6.02,6.86,.48],
    [23.92,79.79,14.95,6.31,6.37,.72],[24.41,77.84,16.91,6.18,6.64,1.03],
    [24.19,77.16,18.95,6.13,6.43,1.34],[23.22,77.88,21.19,5.84,6.47,1.79],
    [21.76,79.44,24.05,5.66,6.05,1.87],[19.66,81.03,27.36,5.83,5.63,1.86],
    [18.55,81.69,28.84,5.46,5.42,1.77],[16.93,82.14,30.91,5.35,5.11,1.62],
    [15.34,81.96,32.62,4.71,4.52,1.48],[14.51,81.55,34.7,4.02,4.11,1.48],
    [14.44,80.72,35,4.38,4.39,1.63],[12.56,81.37,38.39,4.01,4.26,1.57],
    [12.37,81.38,38.59,3.76,4.05,1.57],[12.41,81.38,38.52,2.27,2.46,1.57],
  ]
  m.finishType='twill'
  const rows=sleeve.map(([x,y,z,w,h,ang],j)=>Array.from({length:13},(_,i):Point=>{
    const t=i*tau/13
    const ease=clamp((j-3)*.26)*clamp((16-j)*.51)
    const roll=Math.sin(t*4+j*.85)*ease
    const width=w+roll*.37
    const depth=h+roll*.49
    return [(x+width*Math.sin(t))*s,y+depth*Math.cos(t)*Math.sin(ang)+roll*.61,z+depth*Math.cos(t)*Math.cos(ang)+roll*.33]
  }))
  a.surface(rows,(i,j)=>j===sleeve.length-1||j===sleeve.length-5||j===11||j===8&&i<=4||i>=6&&i<=10&&j<6?lining:
      reader&&j>=15?0x84b9b1:coat,
    (_,j)=>j<5?blend(chest,shoulder,j*.22):j<12?blend(shoulder,elbow,clamp((j-6)/5)):
      blend(elbow,wrist,clamp((j-13)/(reader?11:8))),s>0,true)
  if(!reader){
    a.lens([s*17.51,81.9,36.46],[.59,.59,.52],0xb9a291,wrist,7,4)
    // Elbow seam.
    a.tube(rows.slice(3,10).map(v=>v[3]),.142,lining,(_,j)=>blend(shoulder,elbow,clamp((j-2)/5)),4)
  }
  m.finishType='face'
  const E=(x:number,y:number,z:number):Point=>[x*s,y,z]
  if(reader) {
    // Carry the two wrist tendons through the base of the thumb without
    // a visible seam between the palmar surface and the forearm.
    const arm:Cut[]=[
      [19.23,82.63,25.39,3.47,3.53,.78],[18.23,84.37,26.93,3.74,3.86,.79],
      [16.59,87.26,29.58,3.33,3.56,.81],[14.97,90.18,32.59,2.86,3.11,.84],
      [13.79,92.15,34.38,2.46,2.94,.83],[13.14,93.06,35.51,2.28,2.87,.77],
      [12.77,94.37,36.72,2.31,2.89,.7],[12.54,95.66,37.92,2.25,3.11,.62],
      [12.58,97.34,39.14,2.05,3.16,.48],[12.39,99.56,40.52,1.87,2.49,.34],
      [12.16,100.76,40.94,1.55,2.03,.32],[11.91,101.69,41.17,1.11,1.42,.23],
      [11.81,102.12,41.26,.16,.38,.2],
    ]
    const wristRows=arm.map(([x,y,z,w,d,ang])=>Array.from({length:12},(_,k)=>{
      const t=k*tau/12
      return E(x+w*Math.cos(t),y-d*Math.sin(ang)*Math.sin(t),z+d*Math.cos(ang)*Math.sin(t))
    }))
    a.surface(wristRows,skin,(_,j)=>blend(elbow,wrist,clamp(.5+j*.084)),s>0,true)
    for(let k=0;k<4;k++){
      const y=95.64+k*1.67,z=39.48+(y-94)*.34
      const x=[7.72,6.91,5.84,6.41][k],d=[1.75,1.91,2.1,2.01][k]
      a.tube([E(12.6,y,z),E(11.77,y+.14,z+1.2),E(10.31,y+.21,z+1.67),E(x+1.09,y+.61,z+d+.19),E(x,y+.82,z+d),E(x-.39,y+.81,z+d-.11)],
        [.92,.91,.83,.78,.59,.21],skin,wrist,7)
      a.lens(E(x+.35,y+.72,z+d+.63),[.51,.39,.129],0xffd1b8,wrist,6,4)
    }
    a.tube([E(12.46,95.13,36.98),E(11.46,98.24,38.16),E(10.44,99.95,40.35),E(8.21,101.59,41.65),E(7.4,102.01,41.84),E(7.11,102.11,41.97)],
      [1.49,1.6,1.29,1.06,.83,.15],skin,wrist,8)
    a.lens(E(8.18,101.56,40.92),[.86,.48,.29],0xffd0bc,wrist,7)
  } else {
    a.tube([E(13,81.73,37.64),E(12.05,81.54,39.28),E(10.15,81.93,42.59),E(9.83,81.94,44.84)],
      [2.03,2.46,2.27,1.67],skin,wrist,10)
    a.sections([[79.43,.48,.28,43.55,10*s],[80.11,3.35,4.48,43.41,10.48*s],[81.34,4.48,4.97,43.38,10.18*s],
      [82.97,4.09,4.43,43.72,10.35*s],[83.84,2.22,2.83,44.14,10.51*s],[84.19,.21,.22,44.21,10.26*s]],10,skin,wrist)
    for(let k=0;k<4;k++) {
      const x=7.25+k*1.99,z=[51.73,52.48,51.36,50.36][k]
      const tendon=side+'digit'+k
      a.tube([E(x,81.61,45.58),E(x-.19,82.47,47.14),E(x-.5,81.88,z-1.44),E(x-.81,80.1,z-.5),E(x-.94,78.76,z),E(x-.96,78.2,z)],
        [1.05,1.08,.89,.81,.71,.46],skin,(_,j)=>blend(wrist,tendon,clamp((j-1)*.33)),7)
    }
    a.tube([E(8.1,81.34,41.84),E(5.87,80.75,42.74),E(4.71,80.51,44.77),E(3.87,79.53,46.61),E(3.55,79.38,47.24)],
      [1.72,1.36,1.01,.97,.23],skin,wrist,8)
  }
}

function memo(a:Atelier) {
  const sheet=(x:number,y:number,offset=0):Point=>[x,y,39.61+(y-94)*.34+(1-(x/10.72)**2)*1.56+offset]
  a.m.finishType='twill'
  const cols=[-10.72,-7.11,-3.67,0,3.67,7.11,10.72]
  a.surface([89,96,107,115.55].map(y=>cols.map(x=>sheet(x,y))),i=>i<2?0xf0eadf:0xfffdf7,'memo')
  for(let j=0;j<14;j++) {
    const y=112-j*1.31
    const w=j%5===4?4.1:8.58
    for(const f of [-1,1]){
      const points=[-w,-.66*w,-.33*w,0,.33*w,.66*w,w].map(x=>sheet(x,y,.12*f))
      a.surface([points,points.map(([x,y,z])=>[x,y+(j===0?.42:.18),z])],f>0?0xd3cec6:j===0?0x726f75:0xa19e9e,'memo')
    }
  }
}

export function deskActor(scene:Group, x:number, y:number,z:number, rest:number, id:number,mark:Mesh) {
  const reader=id===0
  const bones:Record<string,Bone>={}
  const positions:Record<string,Point>={}
  function bone(name:string, parent:string|null, where:Point){
    const b=new Bone()
    b.name=name
    b.position.fromArray(cm(where))
    if(parent){
      b.position.sub(new Vector3().fromArray(positions[parent]))
      bones[parent].add(b)
    }
    bones[name]=b
    positions[name]=cm(where)
    return b
  }
  bone(pelvis,null,[0,56,-2])
  bone(chest,pelvis,[0,73,0])
  const pivot=bone(head,chest,[0,reader?111:114,reader?7:8.8])
  const gasp=bone('gasp',head,[0,reader?113.39:115.78,reader?19.85:21.65])
  pivot.rotation.order='YXZ'
  if(reader)bone('memo',pelvis,[0,78,16])
  for(const s of sides){
    const side=s<0?'r':'l'
    bone(side+'lid',head,[4.72*s,reader?120.85:123.85,reader?19.1:20.9])
    bone(side+'brow',head,[4.77*s,reader?124.48:127.48,reader?18.91:20.71])
    bone(side+'shoulder',chest,[s*(reader?16:19),reader?96.7:98.6,6.2])
    // The desk supports elbows independently while the shoulders slouch forward.
    bone(side+'elbow',pelvis,[s*(reader?21:24),77.54,reader?16.24:18.97])
    if(!reader) {
      bone(side+'wrist',side+'elbow',[12.41*s,81.41,38.81])
      for(let k=0;k<4;k++)bone(side+'digit'+k,side+'wrist',[(7.25+k*1.99)*s,81.61,45.58])
    }
  }
  const joints=Object.values(bones)
  const a=new Atelier(new Tailor(joints),reader)
  portrait(a)
  suit(a)
  if(reader)memo(a)
  const tailored=a.m.finish()
  // Consolidate skin, apparel and hair to one lit, softly faceted draw call.
  const [flat,cloth,lit]=tailored.material
  // Draw irises in eye-local coordinates so lids occlude the pupils from every angle.
  const look={value:new Vector2()}
  const lighting=lit.onBeforeCompile
  lit.onBeforeCompile=(shader,renderer)=>{
    lighting.call(lit,shader,renderer)
    shader.uniforms.eyeAim=look
    shader.vertexShader='varying vec2 vSocket;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSocket=uv;')
    shader.fragmentShader='uniform vec2 eyeAim; varying vec2 vSocket;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vSocket.y>1.0){
        vec2 dp=vSocket-vec2(0.,8.)-eyeAim;
        float r=length(dp)*.87;
        vec3 iris=mix(vec3(.014,.009,.012),vec3(.14,.061,.036),smoothstep(.61,.78,r));
        iris=mix(iris,vec3(.017,.009,.008),smoothstep(.88,1.02,r));
        iris+=vec3(.94,.91,.86)*(1.-smoothstep(.1,.26,length(dp-vec2(-.31,.33))));
        diffuseColor.rgb=mix(iris,diffuseColor.rgb,smoothstep(1.00,1.11,r));
      }`).replace('#include <opaque_fragment>',`
        // Keep the face readable in window shade without bleaching the sunlit side.
        float face=step(.18,vEdgeTint.r)*(1.-step(.24,vEdgeTint.r));
        outgoingLight=mix(.956*outgoingLight,.83*outgoingLight+.17*diffuseColor.rgb,face);
        vec3 top=max(vec3(0.),outgoingLight-.65);
        outgoingLight+=top/(vec3(1.)+top*2.86)-top;
        #include <opaque_fragment>
      `)
  }
  cloth.map?.dispose()
  flat.dispose()
  cloth.dispose()
  const mesh:SkinnedMesh=tailored
  mesh.material=lit
  const geo=mesh.geometry
  geo.clearGroups()
  mesh.name=reader?'Reading a memo':'Typing'
  mesh.boundingSphere = new Sphere(new Vector3(0,.78,.16),.93)
  const root=new Group()
  root.add(bones.hips,mesh,mark)
  root.updateMatrixWorld(true)
  const skeleton=new Skeleton(joints)
  mesh.bind(skeleton)
  geo.addEventListener('dispose',()=>skeleton.dispose())
  root.position.set(x,y,z)
  root.rotation.y=rest
  scene.add(root)
  let follow=0
  let gaze=reader?-.095:-.31
  const response=reactionTrack({x,y,z,id,facing:rest})
  function react(target:Vector3,clock:number,dt:number,reaction?:Reaction,reduced=false){
    const time=reduced?0:clock
    const dx=target.x-x,dz=target.z-z
    const delta=Math.atan2(dx,dz)-rest
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
    const pose=response(turn,clock,reaction,reduced)
    mark.visible=!!pose?.mark
    if(mark.visible)mark.scale.setScalar(pose!.mark)
    // Fold the teeth away in depth too, so they never glint through closed lips.
    const opening=.001+(pose?.gasp??0),width=Math.min(1,opening*6)
    gasp.scale.set(width,opening,width)
    const focus=pose?.focus??0,jolt=pose?.jolt??0
    const yaw=pose?.yaw??0,tilt=pose?.tilt??0,lean=pose?.lean??0
    // She glances up from the memo when he reaches the cubicle. The typist
    // stays on his keyboard and reacts with a delayed sidelong look.
    const weight=clamp((13.7-dx*dx-dz*dz)/5.4)*clamp((2.41-Math.abs(turn))/.79)*(reader?1:.81)
    const alpha=1-Math.exp(-Math.min(.08,dt)*4.3)
    follow+=(weight-follow)*alpha
    const watch=MathUtils.lerp(reader?-.095:-.31,MathUtils.clamp(turn,-.88,.88),follow)
    const alert=focus>0?1-Math.exp(-Math.min(.08,dt)*(4.3+25*focus)):alpha
    gaze+=(MathUtils.lerp(watch,yaw*.86,focus)-gaze)*alert
    const phase=time+(reader?0:1.73)
    const inhale=Math.sin(phase*2.36)
    const blink=clamp(Math.abs(((phase+.34)%3.66)-2.71)*13)
    const nod=.012*inhale+.015*Math.sin(phase*1.62)
    bones.chest.rotation.x=(reader?.037:.101)+inhale*.006-(reader?.042:.017)*follow-lean
    bones.chest.rotation.y=.053*gaze+.14*yaw*focus
    bones.chest.rotation.z=tilt*.33
    const pitch=(reader?.292:.082)-(reader?.315:.136)*follow+nod
    pivot.rotation.set(MathUtils.lerp(pitch,pose?.pitch??0,focus)+lean*.66,
      gaze-.03*Math.sin(phase*1.1),(reader?.032-.094*follow:-.019)+tilt,'YXZ')
    // The memo and both hands share a pivot on the line between the elbows.
    // Bring the whole page up as a shield, then peek over the top edge.
    const paper=reader?.084*follow+.023*Math.sin(phase*1.4)-.39*jolt-.2*(pose?.raise??0):0
    if(reader)bones.memo.rotation.x=paper
    const scan=reader?.19*Math.sin(phase*3.71):.1*Math.sin(phase*1.87)
    const idle=scan*(1-follow)+1.26*MathUtils.clamp(turn-gaze,-1,1)*follow
    look.value.set(MathUtils.lerp(idle,MathUtils.clamp(yaw-gaze,-.88,.88),focus),
      MathUtils.lerp(follow*.58-(reader?.51:.19),-(pose?.pitch??0),focus))
    for(const side of ['r','l']){
      const s=side==='r'?-1:1
      const lift=pose&&(pose.spread||s===pose.side)?pose.raise:0
      bones[side+'lid'].scale.y=.072+(.71+.16*follow+.15*focus+.39*(pose?.gasp??0))*Math.min(blink,1-(pose?.blink??0))
      bones[side+'brow'].position.y=.1348+(s<0?.005:.001)*follow+.013*jolt+focus*(s<0?.008:.005)
      const elbow=bones[side+'elbow']
      if(reader)elbow.rotation.x=paper
      if(!reader) {
        const tap=phase*14.32+s*6.4
        elbow.rotation.set(-.001+.002*inhale-.12*jolt-lift,s*.14*lift,
          -s*(pose?.spread??0)+(lift&&pose?pose.wave:0),'ZXY')
        bones[side+'wrist'].rotation.set(.003-.004*Math.sin(tap)-.24*lift,s*.15*lift,
          lift&&pose?pose.wave*.55:0)
        for(let j=0;j<4;j++){
          const curl=-.137*(1-focus)*(1+Math.sin(tap+j*2.38))
          bones[side+'digit'+j].rotation.set(curl-.42*lift,s*(j-1.5)*.055*lift,0)
        }
      }
    }
  }
  // Also pose the desk workers when office movement is reduced at boot.
  react(new Vector3(0,0,12.5),0,0)
  return react
}
