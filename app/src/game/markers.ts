import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
  RingGeometry, SRGBColorSpace, Vector3, type PerspectiveCamera,
} from 'three'
import {WORLD as BOXES,floorAt} from '../content/building'
import {COFFEE,MEMOS} from './shift'
import type {Engine} from './engine'

// The approach zone is on the floor, while the pin points to the device
// or door beside it. Keep the robot's head visible from the approach.
const landmarks:Record<number,number[]> = {
  10:[69,3.04,10.3],11:[86.03,2.14,8],12:[84,3.5,35.15],13:[53.05,2.14,33],
  14:[55,2.68,9.8],15:[115.6,1.86,12.63],16:[116.54,4.76,33.68],
  17:[147.63,3.32,32.08],18:[147.48,2.15,-5.07],19:[118,2.48,-7.52]
}

function texture(size:number,paint:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  paint(canvas.getContext('2d')!)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  return map
}
function memoTexture(){
  return texture(128,c=>{
    c.beginPath()
    c.moveTo(3,2);c.lineTo(125,2);c.lineTo(125,95);c.lineTo(96,125);c.lineTo(3,125);c.closePath()
    const g=c.createLinearGradient(30,0,58,125)
    g.addColorStop(0,'#fac341');g.addColorStop(.25,'#ffdf77');g.addColorStop(1,'#fff6ab')
    c.fillStyle=g;c.fill()
    c.strokeStyle='#b27613';c.lineWidth=3;c.stroke()
    c.beginPath();c.moveTo(125,95);c.lineTo(96,95);c.lineTo(96,125);c.fillStyle='#d38619';c.fill()
    c.strokeStyle='#705328';c.lineWidth=5;c.lineCap='round'
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(26,42+19*i);c.lineTo(i===2?68:98,42+19*i);c.stroke()}
  })
}
function coffeeTexture(){
  return texture(256,c=>{
    c.fillStyle='#162239';c.strokeStyle='#ffb330';c.lineWidth=10
    c.beginPath();c.arc(128,128,116,0,Math.PI*2);c.fill();c.stroke()
    c.lineCap='round';c.strokeStyle='#ffdb86'
    for(const x of [94,121,148]){
      c.beginPath();c.moveTo(x,78);c.bezierCurveTo(x+13,67,x-13,60,x,49);c.stroke()
    }
    c.lineWidth=15;c.strokeStyle='#fffefa'
    c.beginPath();c.arc(176,133,27,0,Math.PI*2);c.stroke()
    c.fillStyle='#fffefa';c.beginPath();c.roundRect(68,98,107,89,[5,5,36,36]);c.fill()
    c.beginPath();c.moveTo(66,202);c.lineTo(185,202);c.stroke()
    c.fillStyle='#ef6432'
    c.beginPath();c.moveTo(131,102);c.lineTo(98,146);c.lineTo(120,146)
    c.lineTo(110,178);c.lineTo(147,133);c.lineTo(123,133);c.fill()
  })
}
function colliders(){
  const vertices:number[]=[]
  for (const b of BOXES) {
    if(b.label==='ceiling'||b.label==='floor')continue
    const v = Array.from({length:8},(_,i)=>{
      const x=(i&1) ? 1 : -1, z=(i&2) ? 1 : -1
      const high=!b.ramp||((b.ramp.endsWith('x')?x:z)*(b.ramp.startsWith('-')?-1:1)>0)
      return [b.x+x*b.w/2,b.y+((i&4)&&high?1:-1)*b.h/2,b.z+z*b.d/2]
    })
    for (const offset of [1,2,4]) for(let i=0;i<8;i++) if(!(i&offset))vertices.push(...v[i],...v[i+offset])
  }
  return new LineSegments(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vertices,3)),
    new LineBasicMaterial({color:'#ec8b38',transparent:true,opacity:.56,depthWrite:false}))
}
export function createMarkers(){
  const group=new Group()
  const memo=memoTexture()
  const coffee=coffeeTexture()
  const cups=new InstancedMesh(new PlaneGeometry(.49,.49),new MeshBasicMaterial({map:coffee,alphaTest:.5}),COFFEE.length)
  cups.frustumCulled=false
  const stack = new InstancedMesh(new PlaneGeometry(.207,.207),new MeshBasicMaterial({map:memo,side:DoubleSide,alphaTest:.55}),MEMOS.length)
  stack.frustumCulled=false
  const paper=new Object3D()
  const halo=new Mesh(new RingGeometry(.87,.94,64),new MeshBasicMaterial({color:'#ffd341',side:DoubleSide,depthWrite:false}))
  halo.rotation.x=-Math.PI/2
  const shadowMap=texture(96,c=>{
    const g=c.createRadialGradient(48,48,1,48,48,47)
    g.addColorStop(0,'rgba(22,14,9,.70)');g.addColorStop(.6,'rgba(26,18,11,.29)');g.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  })
  const shadow=new Mesh(new PlaneGeometry(1.16,.83),new MeshBasicMaterial({transparent:true,map:shadowMap,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  const contact=new InstancedMesh(new PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new MeshBasicMaterial({transparent:true,map:shadowMap,depthWrite:false,opacity:.86}),4)
  contact.frustumCulled=false
  const spot=new Object3D()
  const sites=['leftFoot','rightFoot','leftHand','rightHand']
  const edges=colliders()
  group.add(stack,cups,halo,shadow,contact,edges)
  const local=new Vector3()
  function update(game:Engine,camera:PerspectiveCamera,debug:boolean,replay:boolean,reduced:boolean){
    const {clock,frame:f,shift,lab}=game
    const p=game.avatar.root.position
    const floor=f.groundAt(p.x,p.z,p.y+.24)
    shadow.position.set(p.x,floor+.012,p.z)
    shadow.visible=Number.isFinite(floor)
    shadow.material.opacity=.72/(1+Math.max(0,p.y-floor))
    // Ground each shoe or palm individually. Their contact patches shrink with
    // distance to the surface, even in Performance mode with shadows off.
    let n=0
    for(let i=0;i<sites.length;i++){
      const limb=game.avatar.bones[sites[i]], shoe=i<2
      local.set(0,shoe?-.066:-.068,shoe?.048:0).applyMatrix4(limb.matrixWorld)
      const surface=f.groundAt(local.x,local.z,local.y+.065)
      const k=Math.max(0,1-Math.max(0,local.y-surface)/.26)
      if(k<.05)continue
      spot.position.set(local.x,surface+.007,local.z)
      spot.rotation.y=game.avatar.root.rotation.y
      spot.scale.set((shoe?.35:.24)*k,1,(shoe?.54:.31)*k)
      spot.updateMatrix()
      contact.setMatrixAt(n++,spot.matrix)
    }
    contact.count=n
    contact.instanceMatrix.needsUpdate=true
    const target=game.goal
    halo.position.set(target[0],shift.needsPapers?target[1]-.3:target[1]+.018,target[2])
    edges.visible=debug&&!replay
    stack.visible=!lab&&!replay&&!shift.interaction&&!shift.cutaway&&!shift.hurt&&!game.performing
    cups.visible=stack.visible
    halo.visible=stack.visible&&(!shift.roam||shift.waterRoute)&&!shift.stopped
    if(!stack.visible)return
    let index=0
    for(let i=0;i<MEMOS.length;i++) {
      if(shift.collected.has(i))continue
      const m=MEMOS[i]
      if(floorAt(m[0])!==floorAt(p.x))continue
      paper.position.fromArray(m)
      if(!reduced)paper.position.y+=.031*Math.sin(clock*3+i)
      paper.quaternion.copy(camera.quaternion)
      paper.rotateZ(.17*Math.cos(i*3.4))
      if(!reduced) paper.rotateY(.30*Math.sin(clock*2+i))
      paper.updateMatrix()
      stack.setMatrixAt(index++,paper.matrix)
    }
    stack.count=index
    stack.instanceMatrix.needsUpdate=true
    let drinks=0
    for(let i=0;i<COFFEE.length;i++){
      if(!shift.roam&&i===0||shift.coffees.has(i)||floorAt(COFFEE[i][0])!==floorAt(p.x))continue
      paper.position.fromArray(COFFEE[i])
      if(!reduced)paper.position.y+=.065*Math.sin(clock*3)
      paper.quaternion.copy(camera.quaternion)
      paper.updateMatrix()
      cups.setMatrixAt(drinks++,paper.matrix)
    }
    cups.count=drinks
    cups.visible=drinks>0
    cups.instanceMatrix.needsUpdate=true
    const el=document.getElementById('pin')
    if(el){
      el.hidden=shift.taskIndex===14&&Math.hypot(p.x-55,p.z-9.8)<3.35
      const feature=shift.waterRoute?undefined:landmarks[shift.taskIndex]
      if(feature)local.fromArray(feature)
      else local.set(target[0],target[1]+2.01,target[2])
      local.project(camera)
      const behind=local.z>1 || local.z< -1
      let x=local.x,y=local.y
      if(behind){x=x>0?-1.5:1.5;y=0}
      const off=behind||Math.abs(x)>.92
      const edge=x>0?'right':'left'
      el.dataset.dir=off?edge:'down'
      const toX=(Math.max(-.85,Math.min(.85,x))+1)*50
      const toY=(1-Math.max(-.52,Math.min(.48,y)))*50
      el.style.left=toX+'%';el.style.top=toY+'%'
    }
  }
  function dispose(){
    for(const part of [stack,cups,halo,shadow,edges,contact]){part.geometry.dispose();part.material.dispose()}
    stack.dispose();cups.dispose();contact.dispose();shadowMap.dispose();memo.dispose();coffee.dispose()
  }
  return {group,update,dispose}
}
