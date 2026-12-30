import {
  BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Group,
  MathUtils,Mesh,MeshStandardMaterial,PerspectiveCamera,Vector3,
} from 'three'
import {seatedAndrew,type Andrew} from '../character/model'
import {createMedic} from './medic'
import {treatmentRoom} from './treatmentRoom'

const smooth=MathUtils.smoothstep
const turns=3.5,segments=224
// Each turn of the ribbon overlaps the previous edge in shoe space.
// A blue selvedge makes the individual turns readable in close-up.
function gauze(){
  const root=new Group(),geometry=new BufferGeometry()
  const points:number[]=[],colors:number[]=[],index:number[]=[]
  const widths=[-.028,-.025,-.022,.022,.025,.028]
  const ink=['#c0ccc8','#fffae7','#fffdf0','#fffdf0','#64babb','#bdd2c8'].map(c=>new Color(c))
  const vertex=(progress:number,extra:number,w:number,out:Vector3)=>{
    const a=progress*turns*Math.PI*2-Math.PI/2
    const z=.144-progress*.104+w,rise=1-smooth(z,.045,.166)
    // Follow the broad flat sole and the tapered instep of the brogue.
    const curve=(x:number)=>Math.sign(x)*Math.abs(x)**.40
    const pad=.006*progress+extra
    return out.set(curve(Math.sin(a))*(.065+pad),
      -.046+.017*rise+curve(Math.cos(a))*(.042+.017*rise+pad),z)
  }
  const p=new Vector3()
  for(let i=0;i<=segments;i++)for(let j=0;j<widths.length;j++){
    const t=i/segments
    vertex(t,j===0?-.00045:0,widths[j],p)
    points.push(p.x,p.y,p.z)
    colors.push(...ink[j].toArray())
    if(i&&j){
      const a=colors.length/3-1,b=a-widths.length
      index.push(b-1,b,a,b-1,a,a-1)
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const textile=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.93})
  const wrap=new Mesh(geometry,textile)
  const roll=new Mesh(new CylinderGeometry(.042,.042,.061,24),new MeshStandardMaterial({color:'#fffbe7'}))
  roll.rotation.x=Math.PI/2
  const core=new Mesh(new CylinderGeometry(.017,.017,.062,20),new MeshStandardMaterial({color:'#ba945a'}))
  roll.add(core)
  root.add(wrap,roll)
  function wind(t:number){
    const progress=smooth(t,2.32,6.02)
    geometry.setDrawRange(0,Math.floor(progress*segments)*6*(widths.length-1))
    roll.visible=t>=2.26&&t<6.16
    const size=1-.51*progress
    roll.scale.set(size,1,size)
    vertex(progress,.04*size,0,roll.position)
    return vertex(progress,.045+.068*size,0,p)
  }
  return {root,wind,dispose(){
    for(const m of [roll,core,wrap]){m.geometry.dispose();m.material.dispose()}
  }}
}

export function createSurgery(avatar:Andrew){
  const room=treatmentRoom(),camera=new PerspectiveCamera(41,1,.038,24)
  const patient=seatedAndrew(avatar),b=patient.bones
  const near=createMedic(-1),far=createMedic(1),bandage=gauze()
  room.scene.add(patient.root,near.root,far.root)
  b.rightFoot.add(bandage.root)
  b.hips.position.set(0,.687,-.18)
  b.rightThigh.rotation.set(-1.90,-.078,0,'YXZ')
  b.rightShin.rotation.x=.425
  b.rightFoot.rotation.x=.23
  b.leftThigh.rotation.set(-1.84,.104,0,'YXZ')
  b.leftShin.rotation.x=.86
  b.leftFoot.rotation.x=.3
  for(const side of ['left','right']){
    const sign=side==='left'?1:-1
    b[side+'UpperArm'].rotation.set(.3,0,.13*sign)
    b[side+'Forearm'].rotation.x=-.66
    b[side+'Hand'].rotation.set(-.9,0,.44*sign)
  }
  const left=new Vector3(),right=new Vector3(),guide=new Vector3(),hold=new Vector3()
  function pose(t:number,aspect:number,reduced:boolean){
    if(reduced)t=6.18
    const jolt=smooth(t,2.47,2.61)-smooth(t,2.61,3.1)
    const check=smooth(t,6.01,6.6)
    const glance=smooth(t,.67,1.19)-smooth(t,1.52,2.22)
    b.spine.rotation.x=-.09+.1*check
    b.chest.rotation.x=.1-.17*jolt+.02*Math.cos(t*3.6)
    b.head.rotation.set(.47-.32*check-.43*glance-.26*jolt,-.17-.72*glance+.47*check,.08*jolt,'YXZ')
    b.jaw.rotation.x=.027+.14*jolt+.045*glance
    const blink=Math.max(jolt,1-Math.min(1,Math.abs(t-5.63)*11))
    b.rightLid.scale.y=b.leftLid.scale.y=1-.94*blink
    const roll=b.rightFoot.localToWorld(bandage.wind(t))
    // Pass the roll behind the heel and back to the closer hand on each turn.
    const front=smooth(roll.z,.635,.743)
    left.set(-.246,.782,.506).lerp(roll,1-front)
    right.set(-.277,.726,.786).lerp(roll,front)
    near.pose(t,left,right)
    far.pose(t,guide.set(.249,.705,.46),hold.set(.014,.843,.273))

    // Cut from the approach to the wrap, then back out for the all-clear.
    camera.aspect=aspect
    if(!reduced&&t>=2.85&&t<6.38){
      const u=smooth(t,2.85,6.38)
      camera.position.set(-.59+.45*u,1.25-.12*u,1.68)
      camera.lookAt(-.143,.814,.61)
      camera.fov=2*Math.atan(.266/Math.min(1,aspect*1.03))*180/Math.PI
    }else{
      const push=smooth(t,0,2.85)-smooth(t,6.3,8)
      camera.position.set(.22-.33*push,1.53-.21*push,3.61-.51*push)
      camera.lookAt(0,.85,.18)
      camera.fov=2*Math.atan(.36/Math.min(1,aspect*.72))*180/Math.PI
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {scene:room.scene,camera,pose,dispose(){
    room.dispose();near.dispose();far.dispose();bandage.dispose();patient.dispose()
  }}
}
