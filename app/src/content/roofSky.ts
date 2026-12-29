import {
  BackSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SphereGeometry,
} from 'three'
import { SetBuilder, type UV } from './geometry'
import { canvas, sequence, tau, tex, type RoofPaint } from './roofFinishes'

// Hand-painted colour bands with scattered cirrus. The camera stays inside
// this shell over the full terrace, even at maximum zoom and in replay.
function dome(){
  const c=canvas(2048,512)
  const rand=sequence(26)
  const sky=c.createLinearGradient(0,30,0,316)
  sky.addColorStop(0,'#4d93c9')
  sky.addColorStop(.41,'#609fd9')
  sky.addColorStop(.71,'#a6d0ef')
  sky.addColorStop(.87,'#e9eff0')
  sky.addColorStop(1,'#bad2df')
  c.fillStyle=sky;c.fillRect(0,0,2048,512)
  for(let i=0;i<38;i++) {
    const x=rand()*2048,y=166+rand()*70
    const span=36+rand()*105,h=6+rand()*18
    for(let j=0;j<30;j++){
      const a=rand()*2-1
      const r=1-a*a
      c.fillStyle=j%3?'rgba(255,249,238,.125)':'rgba(251,250,242,.07)'
      c.beginPath();c.ellipse(x+a*span,y+r*h*(rand()-.8),4+rand()*span*.34,1+h*r*rand()*.91,-.05,0,tau)
      c.fill()
    }
  }
  const sun=c.createRadialGradient(789,145,0,789,145,188)
  sun.addColorStop(0,'#fffcf5dd');sun.addColorStop(.055,'#fff3cb80')
  sun.addColorStop(.35,'#fff2df49');sun.addColorStop(1,'#f7f5dc00')
  c.fillStyle=sun;c.fillRect(588,0,402,373)
  const material=new MeshBasicMaterial({map:tex(c),side:BackSide,depthWrite:false,fog:false})
  const globe=new Mesh(new SphereGeometry(104,64,28),material)
  globe.position.set(132.5,-1,-23)
  globe.renderOrder=-10
  globe.name='Morning cloudscape'
  return globe
}

// Three different curtain walls painted on one sheet. A window sometimes has
// a sunshade, a lit office or a reflection of the skyline opposite.
function curtainWalls() {
  const c=canvas(1536,1024), r=sequence(470)
  for(let i=0;i<3;i++){
    const x=512*i
    const facade=c.createLinearGradient(0,0,0,1024)
    facade.addColorStop(0,['#99bdd6','#6b8da8','#a4b5be'][i])
    facade.addColorStop(.45,['#c5d5df','#7b98ae','#c3c6c8'][i])
    facade.addColorStop(1,['#617890','#567387','#778386'][i])
    c.fillStyle=facade;c.fillRect(x,0,512,1024)
    for(let n=0;n<16;n++){
      const a=x+r()*462,b=420+350*r()
      c.fillStyle='rgba(54,80,109,.13)'
      c.fillRect(a,b,45,1024-b)
    }
    for(let row=0;row<16;row++){
      const b=row*64
      c.fillStyle=['#f2ebdd','#455d71','#d7c8b5'][i]; c.fillRect(x,b,512,[18,7,23][i])
      c.fillStyle='#3443568a';c.fillRect(x,b+[16,6,21][i],512,4)
      c.fillStyle='#fffff958';c.fillRect(x,b,512,1.7)
      for(let col=0;col<8;col++){
        const a=x+col*64
        const t=r()
        if(t<.065) {
          c.fillStyle='#ffeab8a8';c.fillRect(a,b+23,62,41)
        }else{
          c.fillStyle=r()<.4?'#d4ecff28':'#0d274323';c.fillRect(a,b+20,62,44)
        }
        if(t>.55) {
          c.fillStyle='#cdd1d446';c.fillRect(a,b+20,62,26*r())
        }
        c.fillStyle=['#c5c8c7','#566f83','#d7c9b9'][i];c.fillRect(a,b,i===2?12:4,64)
        c.fillStyle='#162e4955';c.fillRect(a+31,b+16,2,48)
        c.fillStyle='#243a4d73';c.fillRect(a,b+60,64,4)
      }
    }
  }
  return tex(c)
}

// A small street grid below the rails closes the view all the way down
// to the sidewalk. Shadows and road markings are on one shared map.
function businessPark(env:SetBuilder) {
  const c=canvas(1024,1024),rand=sequence(72)
  const ground=env.at(132.5,-12,14)
  const scale=5
  c.translate(512,512)
  c.scale(scale,scale)
  c.fillStyle='#75855a'
  c.fillRect(-103,-103,206,206)
  for(let i=0;i<14000;i++){
    c.fillStyle=i%2?'#41563f22':'#c6c19320'
    c.fillRect(rand()*184-92,rand()*184-92,1.8,.92)
  }
  for(const half of [5.36,3.31]){
    c.fillStyle=half>4?'#b9b7ae':'#596371'
    for(const n of [-74,-52,-30,30,52,74]){
      c.fillRect(-102.4,n-half,204.8,half*2)
      c.fillRect(n-half,-102.4,half*2,204.8)
    }
  }
  for(const n of [-74,-52,-30,30,52,74]){
    for(let i=-100;i<100;i+=4.7){
      c.fillStyle='#f8d689'
      c.fillRect(i,n-.13,2.46,.26)
      c.fillRect(n-.13,i,.26,2.46)
    }
  }
  for(const n of [-30,30]){
    for(const k of [-30,30]){
      c.fillStyle='#596371'
      c.fillRect(n-4,k-4,8,8)
      c.fillStyle='#f7f3db'
      for(let i=0;i<8;i++)for(const s of [-1,1]){
        c.fillRect(n+s*4-.7,k-3.19+i*.851,1.54,.42)
        c.fillRect(k-3.19+i*.851,n+s*4-.7,.42,1.54)
      }
    }
  }
  for(const n of [-41,-21,0,21,41])for(const k of [-41,-21,0,21,41]) {
    if(Math.abs(n)+Math.abs(k)<40)continue
    c.fillStyle='#30303d30'
    c.fillRect(n-3,k-7,12.4,14)
  }
  for(let side=0;side<4;side++) {
    const m=ground.at(0,0,0,-Math.PI*side*.5)
    for(let i=-5;i<=5;i++){
      const x=i*4.36
      const a=m.at(x,0,25.56)
      const size=3+rand()*1.12
      a.block(0,1.685,0,.32,3.37,.31,'#745644','trim')
      for(let j=0;j<3;j++){
        const r=size*(.55+rand()*.32)
        a.ball(Math.sin(j*2.1)*.756,size-.183+rand()*.65,Math.cos(j*2.1)*.72,r,r*1.5,r,
          ['#67884e','#769051','#597b4b','#889a64'][Math.floor(rand()*4)],'trim')
      }
      c.fillStyle='#24302855'
      c.beginPath();c.ellipse(x+.71,25.35,2.15,1.76,0,0,tau);c.fill()
    }
    // Parked cars are simple silhouettes at this distance, with dark glazing.
    for(let i=0;i<7;i++)if(rand()<.69){
      const x=-20.5+i*6.8,z=32.19
      const car=m.at(x,0,z)
      const color=['#8b4138','#425c6a','#e4ddd2','#919fa2','#364052'][Math.floor(rand()*5)]
      car.block(0,.534,0,4.15,.854,1.76,color,'trim')
      car.block(.001,1.19,0,2.77,.52,1.594,'#334456','trim')
      car.block(-.14,1.454,0,1.86,.13,1.62,color,'trim')
      for(const s of [-1,1])car.block(s*2.069,.66,0,.07,.19,1.38,s<0?'#f3ecc9':'#b04641','trim')
      c.fillStyle='#161b28ab'
      c.fillRect(x-1.97,z-1.16,4.78,2.22)
    }
    c.rotate(Math.PI*.5)
  }
  const street=new MeshLambertMaterial({map:tex(c)})
  ground.at(0,0,0,0,-Math.PI*.5).plane(0,0,0,204.8,204.8,'#fff','print')
  ground.at(0,0,-204.8,0,-Math.PI*.5).plane(0,0,0,204.8,204.8,'#fff','print')
  return street
}

export function skyline(set:Group, paint:RoofPaint) {
  set.add(dome())
  const env=new SetBuilder(),signs=new SetBuilder(),rng=sequence(131)
  const trim=['#d6d3ca','#718ca0','#ccc0b4']
  const walls=new MeshLambertMaterial({map:curtainWalls(),vertexColors:true})
  const styles={...paint.mats,signage:walls,print:businessPark(env)}
  // The roof walks look straight down between the two office blocks.
  for(const [z,d] of [[14,48],[-54,60]]){
    for(let j=0;j<4;j++){
      const w=j%2?d:45
      const edge=env.at(132.5,0,z,j*tau/4).at(0,0,j%2?22.5:d/2)
      for(let i=0;i<4;i++){
        edge.plane((i-1.5)*w/4,-6,0,w/4,12,'#fff','signage',[.334,0,.33,.28])
        edge.block((i-2)*w/4,-6,.05,.23,12,.2,'#827f78','trim')
      }
      edge.block(0,-.26,.01,w,.51,.19,'#cbc4b5','trim')
    }
  }
  function tower(x:number,z:number,w:number,d:number,top:number,kind:number){
    const b=env.at(x,top,z)
    const frame=trim[kind]
    const height=Math.ceil((top+12.03)/2.9)*2.9
    b.block(0,-height/2,0,w-.16,height,d-.16,frame,'trim')
    for(let j=0;j<4;j++){
      const width=j%2 ? d:w
      const side=b.at(0,0,0,j*tau/4)
      const area:UV=[kind/3+.001,1-Math.min(.997,height/46.4),Math.min(.331,width/42),Math.min(.997,height/46.4)]
      side.plane(0,-height/2,j%2?w/2:d/2,width,height,'#ffffff','signage',area)
      side.block(width/2-.08,-height/2,j%2?w/2:d/2,.34,height,.35,frame,'trim')
    }
    b.block(0,-.32,0,w+.24,.53,d+.24,frame,'trim')
    b.block(0,.05,0,w,.13,d,'#79838a','trim')
    b.block(0,.53,0,w*.38,1.18,d*.43,'#99a1a3','trim')
    b.block(0,1.16,0,w*.4,.18,d*.45,frame,'trim')
    if(rng()<.48){
      b.block(-1,3,0,.12,6,.12,'#5c6167','trim')
      b.block(-1,4.5,0,1.6,.09,.09,'#d1d5d3','trim')
      b.block(-1,5.8,0,.77,.09,.09,'#49525b','trim')
    }
    if(kind===1)b.block(0,top>8?2:1.5,0,w*.29,top>8?2:1.13,d*.31,'#8098a7','trim')
  }
  const offsets=[-85,-63,-41,-20,0,20,41,63,85]
  for(const u of offsets)for(const v of offsets) {
    const radius=Math.max(Math.abs(u),Math.abs(v))
    if(radius<40||Math.hypot(u,v)>96)continue
    if(u===20&&v===41 || u===-41&&v===-20)continue
    const x=132.5+u,z=14+v
    if(z<-10&&Math.abs(u)<32)continue
    const top=radius<50?Math.pow(rng(),1.5)*16-5:Math.pow(rng(),1.42)*34-2
    const w=8+rng()*6.5,d=8+rng()*6
    tower(x,z,w,d,top,Math.floor(rng()*3))
    if(radius===63&&top>14) tower(x,z,w*.69,d*.63,top+4+rng()*7,1)
    else if(u===41&&v===0) {
      const sign=signs.at(x,top-1.46,z,Math.atan2(-u,-v))
      const front=w*.5
      sign.block(0,0,front+.095,6.582,1.791,.123,'#555858','trim')
      sign.label(0,0,front+.16,6.45,1.664,paint.signs[7])
    }
  }
  // Continue the grid behind the joined buildings. Leave a street on all
  // sides so even the nearest towers clear the parapet and replay cameras.
  for(const z of [-94,-116,-138])for(const u of offsets){
    if(z===-94&&Math.abs(u)<35||rng()<.2)continue
    const x=132.5+u
    const w=9+rng()*6,d=10+rng()*4
    const top=Math.pow(rng(),1.6)*(z===-94?17:31)-4
    tower(x,z,w,d,top,Math.floor(rng()*3))
    if(top>12)tower(x,z,w*.68,d*.69,top+3+rng()*7,1)
  }
  // Two visible water towers break the skyline behind the cooling plant.
  for(const [x,z,y] of [[152.5,55,2],[91.5,-6,4]]){
    tower(x,z,10,9,y-3,2)
    const a=env.at(x,y,z)
    for(let j=0;j<6;j++){
      const m=a.at(0,0,0,j*tau/6)
      m.rod([1.54,-6,0],[1.2,4,0],.14,'#484541')
      m.rod([1.53,.2,0],[.67,3.98,-1.1],.075,'#645953')
    }
    a.can(0,6.14,0,1.94,4.5,'#a98466',1,24)
    for(let j=0;j<5;j++)a.can(0,4.23+j*.93,0,1.98,.08,'#545357',1,24)
    a.can(0,8.95,0,2.26,1.36,'#605f5f',.03,24)
    a.can(0,9.86,0,.04,.87,'#74818a',1,8)
  }
  const buildings=env.finish('Neighbouring offices',styles)
  buildings.add(signs.finish('Office park signage',paint.mats))
  buildings.traverse(mesh=>{ mesh.castShadow=false;mesh.receiveShadow=false })
  set.add(buildings)
}
