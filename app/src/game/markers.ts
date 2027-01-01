import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group,
  InstancedMesh, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry,
  RingGeometry, SRGBColorSpace, Vector3, type PerspectiveCamera,
} from 'three'
import {WORLD as BOXES,floorAt} from '../content/building'
import {DISPATCH_MEMOS,MEMOS} from './shift'
import {turnCue} from './guide'
import type {Engine} from './engine'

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
  const stack = new InstancedMesh(new PlaneGeometry(.207,.207),new MeshBasicMaterial({map:memo,side:DoubleSide,alphaTest:.55}),MEMOS.length)
  stack.frustumCulled=false
  const paper=new Object3D()
  // Draw after opaque paving. Depth testing still hides the far edge when
  // it meets a wall or a fixture, without the floor painting over the ring.
  const halo=new Mesh(new RingGeometry(.93,1,64),new MeshBasicMaterial({color:'#ffd341',transparent:true,depthWrite:false}))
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
  group.add(stack,halo,shadow,contact,edges)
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
    halo.scale.setScalar(game.goalRadius)
    edges.visible=debug&&!replay
    stack.visible=!lab&&!replay&&!shift.interaction&&!shift.cutaway&&!shift.hurt&&!game.performing
    halo.visible=stack.visible&&(!shift.roam||shift.waterRoute)&&!shift.stopped
    if(!stack.visible)return
    // The two bonus papers below Network Test look like a path down the
    // wrong ramp. Reveal them on entry to Dispatch, before pickup range.
    const onDeck=shift.wing&&(shift.taskIndex===6||shift.taskIndex===80)&&p.x>11
    let index=0
    for(let i=0;i<MEMOS.length;i++) {
      if(shift.collected.has(i))continue
      const m=MEMOS[i]
      if(floorAt(m[0])!==floorAt(p.x))continue
      if(onDeck&&DISPATCH_MEMOS.includes(m))continue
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
    const el=document.getElementById('pin')
    if(el){
      el.hidden=shift.stopped||game.canShutDown||game.casinoOffer
      local.set(target[0],target[1]+2.01,target[2])
      local.project(camera)
      const behind=local.z>1 || local.z< -1
      let x=local.x,y=local.y
      if(behind){x=x>0?-1.5:1.5;y=0}
      const off=behind||Math.abs(x)>.92
      // Leave the reveal unobstructed. If the player is looking away the
      // edge cue still offers a way to face the opening, including on touch.
      if(shift.visiting&&!off){el.hidden=true;return}
      const edge=x>0?'right':'left'
      el.dataset.dir=off?edge:'down'
      const cue=turnCue(f,game.chase.yaw,target,game.nextGoal,off)
      if(cue){
        el.dataset.turn=cue.turn
        el.dataset.when=cue.when
        el.toggleAttribute('data-still',reduced)
        if(cue.when==='now'){
          // A fixed side cue survives a camera compressed against the wall.
          // Keep it above the virtual stick and inside the reaction bubbles.
          el.style.left=cue.turn==='left'?'26%':cue.turn==='right'?'74%':'50%'
          el.style.top=cue.turn==='back'?(camera.aspect<1?'26%':'16%'):'52%'
          return
        }
      }else if(el.dataset.when){
        delete el.dataset.turn
        delete el.dataset.when
      }
      // Keep the distance badge off the robot during the introduction.
      if(shift.robot&&game.robot.mode==='idle'&&!off){
        local.set(game.robot.x,game.robot.y+1.5,game.robot.z).project(camera)
        const gap=MathUtils.clamp(.29/camera.aspect,.165,.39)
        if(Math.abs(local.z)<1&&Math.abs(local.x-x)<gap&&Math.abs(x)<.45)x+=gap
      }
      // The robot's head and a distant objective often line up exactly.
      // Set the distance badge beside it, leaving actual turn signs alone.
      if(shift.robot&&!off&&!cue&&game.robot.mode==='runaway'){
        const r=game.robot
        local.set(r.x,r.y+1.44,r.z).project(camera)
        if(Math.abs(local.z)<1){
          const gap=MathUtils.clamp(.26/camera.aspect,.14,.34)
          const distance=Math.hypot(target[0]-p.x,target[2]-p.z)
          x+=gap*MathUtils.smoothstep(distance,7,14)*(1-MathUtils.smoothstep(Math.abs(x),.04,.34))*
            (1-MathUtils.smoothstep(Math.abs(local.x-x),gap*.5,gap*2))
        }
      }
      const toX=(Math.max(-.85,Math.min(.85,x))+1)*50
      // A centered chase view can put the destination directly behind the
      // runner. Keep its arrow above his head while preserving the bearing.
      if(!off&&Math.abs(x)<.14){
        game.avatar.bones.head.getWorldPosition(local)
        local.y+=.24
        local.project(camera)
        y=Math.max(y,local.y+.07)
      }
      const toY=(1-Math.max(-.52,Math.min(.71,y)))*50
      // While turning, keep a side arrow clear of the note and score.
      // CSS handles viewport changes without a layout read each frame.
      const side=toX<30||toX>70
      const safe=side?'min(50%, calc(var(--edge) + 15em))':camera.aspect<1?'12em':cue?'16%':'min(18%, 7.8em)'
      el.style.left='clamp(2.2em,'+toX+'%,100% - 2.2em)'
      el.style.top='max('+safe+','+toY+'%)'
    }
  }
  function dispose(){
    for(const part of [stack,halo,shadow,edges,contact]){part.geometry.dispose();part.material.dispose()}
    stack.dispose();contact.dispose();shadowMap.dispose();memo.dispose()
  }
  return {group,update,dispose}
}
