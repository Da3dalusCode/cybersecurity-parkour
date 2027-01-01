import { Bone, Group, Skeleton, SkinnedMesh, Sphere, Vector2, Vector3 } from 'three'
import { Tailor, type Point, type Skin, type Ring } from '../character/modelMesh'

// The original jacket and portrait use centimetres from the old seat datum.
// The standing pattern raises those pieces while retaining their exact fit.
export const standingLift = 38
// +Z is forward and the character's right hand is on negative X.
export const m = (a:Point):Point => [a[0]/100,a[1]/100,a[2]/100]
export const sides = [-1,1]
export const shoulderX=22.7, shoulderY=100, armZ=4.8, elbowY=69, wristZ=32.8
// Hand measurements are expressed relative to the wrist crease.
export function handPoint(s:number,x:number,y:number,z:number):Point {
  return [s*(shoulderX+(x-20)*.91),elbowY+(y-87.5)*.91,wristZ+(z-44)*.91]
}
// A set of evenly spaced garment rings rounds the corner of the bent arm.
// The sweep stays tangent to both fixed-length bones, even while straightening.
export const creaseSteps=6
export const bendLength=10.8
export function elbowArc(turn:number,index:number) {
  const angle=turn*index/creaseSteps
  const r=bendLength/Math.tan(turn*.5)
  return [bendLength-r*Math.sin(angle),r*(1-Math.cos(angle))]
}
const circle = Math.PI*2
type Pigment = number | ((i:number,j:number)=>number)
type Weight = Skin | ((i:number,j:number)=>Skin)
export class SamPattern {
  readonly joints:Record<string,Bone> = {}
  readonly aim = {value:new Vector2(0,0)}
  readonly mesh:Tailor
  constructor() {
    const body:Record<string,Vector3> = {}
    const bone=(id:string,parent:string,place:Point)=>{
      const joint = new Bone()
      joint.name=id
      this.joints[id]=joint
      body[id] = new Vector3(...m(place))
      joint.position.copy(body[id])
      if (parent) {
        joint.position.sub(body[parent])
        this.joints[parent].add(joint)
      }
    }
    bone('seat','',[0,54,0])
    bone('chest','seat',[0,73,0])
    bone('head','chest',[0,115,7])
    bone('jaw','head',[0,124,7])
    for (const s of sides) {
      const stagger=s>0?4:-5
      bone('hip'+s,'seat',[10.5*s,92-standingLift,0])
      bone('knee'+s,'hip'+s,[13.6*s,51-standingLift,3.5+.73*stagger])
      bone('ankle'+s,'knee'+s,[15*s,9-standingLift,stagger])
      bone('lid'+s,'head',[s*4.9,127.35,19.63])
      bone('brow'+s,'head',[s*5,130.8,19.9])
      // Standing, with elbows at ninety degrees in bind space. The cap
      // supports the cloth over the deltoid without inheriting humeral twist.
      const top:Point=[s*shoulderX,shoulderY,armZ]
      const end:Point=[s*shoulderX,elbowY,armZ]
      const hand:Point=[s*shoulderX,elbowY,wristZ]
      bone('cap'+s,'chest',top)
      bone('shoulder'+s,'chest',top)
      bone('biceps'+s,'chest',top)
      for(let i=0;i<=creaseSteps;i++){
        const [y,z]=elbowArc(Math.PI*.5,i)
        bone('fold'+s+'_'+i,'shoulder'+s,[end[0],end[1]+y,end[2]+z])
      }
      bone('elbow'+s,'shoulder'+s,end)
      bone('near'+s,'elbow'+s,hand)
      bone('far'+s,'elbow'+s,hand)
      bone('cuff'+s,'elbow'+s,hand)
      bone('wrist'+s,'cuff'+s,hand)
      bone('thumb'+s,'wrist'+s,handPoint(s,16.32,86.26,47.17))
      for (let i=0;i<4;i++) {
        const digit='digit'+s+'_'+i,x=15.25+i*2.14
        bone(digit,'wrist'+s,handPoint(s,x,87.2,52.6))
        bone(digit+'Tip',digit,handPoint(s,x,86,55.74))
      }
    }
    this.mesh=new Tailor(Object.values(this.joints))
  }
  surface(grid:Point[][],paint:Pigment,bind:Weight,closed=false,flip=false) {
    let prior:number[]=[]
    grid.forEach((points,j)=>{
      const row=points.map((p,i)=>this.mesh.point(m(p),
        typeof paint==='function'?paint(i,j):paint,
        typeof bind==='function'?bind(i,j):bind))
      if(closed) row.push(row[0])
      if(flip) row.reverse()
      if(j) this.mesh.strip(prior,row)
      prior=row
    })
  }
  loft(rings:Ring[],n:number,paint:Pigment,bind:Weight,cut?:(p:Point,theta:number,j:number)=>void) {
    this.surface(rings.map(([y,w,d,z=0,x=0],j)=>Array.from({length:n},(_,i)=>{
      const theta=i*circle/n
      const p:Point=[x+w*Math.sin(theta),y,z+d*Math.cos(theta)]
      cut?.(p,theta,j)
      return p
    })),paint,bind,true)
  }
  // Elliptical sections, parallel transported down a bent sleeve or a hair lock.
  sweep(path:Point[],widths:number[],depths:number[],paint:Pigment,bind:Weight,
        axis:Point=[1,0,0],n=12) {
    const u=new Vector3(...axis), v=new Vector3(), tangent=new Vector3()
    const points=path.map(p=>new Vector3(...p))
    this.surface(points.map((center,j)=>{
      tangent.subVectors(points[Math.min(j+1,path.length-1)],points[Math.max(j-1,0)]).normalize()
      v.crossVectors(tangent,u).normalize()
      u.crossVectors(v,tangent).normalize()
      return Array.from({length:n},(_,i)=>{
        const t=i*circle/n
        return center.clone().addScaledVector(u,widths[j]*Math.cos(t))
          .addScaledVector(v,depths[j]*Math.sin(t)).toArray()
      })
    }),paint,bind,true)
  }
  cord(path:Point[],radius:number[]|number,tint:number,bind:Skin,n=6) {
    this.mesh.cord(path.map(m),typeof radius==='number'?radius/100:radius.map(v=>v/100),tint,bind,n)
  }
  oval(center:Point,size:Point,tint:number,bind:Skin,n=12,bands=6) {
    this.mesh.oval(m(center),m(size),tint,bind,n,bands)
  }
  finish() {
    const tailored=this.mesh.finish()
    const [plain,cloth,lit]=tailored.material
    plain.dispose()
    cloth.map?.dispose()
    cloth.dispose()
    const mesh:SkinnedMesh=tailored
    mesh.material=lit
    mesh.geometry.clearGroups()
    mesh.name='Sam • executive'
    mesh.geometry.translate(0,standingLift/100,0)
    this.joints.seat.position.y+=standingLift/100
    mesh.boundingSphere=new Sphere(new Vector3(0,.96,.12),1.14)
    // The two irises share one gaze uniform in eyelid coordinates. The lid
    // geometry clips the whites and pupils as the brows lift and eyes blink.
    const windowLight=lit.onBeforeCompile
    lit.onBeforeCompile=(shader,renderer)=>{
      windowLight.call(lit,shader,renderer)
      shader.uniforms.samAim=this.aim
      shader.vertexShader='varying vec2 socket;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n socket=uv;')
      shader.fragmentShader='varying vec2 socket; uniform vec2 samAim;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          if (socket.y>1.) {
            vec2 p=socket-vec2(0.,8.)-samAim;
            float r=length(p)*.82;
            vec3 iris=mix(vec3(.014,.008,.012),vec3(.25,.099,.029),smoothstep(.46,.68,r));
            iris=mix(iris,vec3(.031,.015,.012),smoothstep(.76,1.,r));
            iris+=vec3(.95,.91,.85)*(1.-smoothstep(.105,.27,length(p-vec2(-.33,.36))));
            diffuseColor.rgb=mix(iris,diffuseColor.rgb,smoothstep(1.,1.1,r));
          }`)
        .replace('#include <opaque_fragment>',`
          vec3 hot=max(vec3(0.),outgoingLight-.66);
          outgoingLight+=hot/(vec3(1.)+hot*2.6)-hot;
          #include <opaque_fragment>`)
    }
    const root=new Group()
    root.add(this.joints.seat,mesh)
    root.updateMatrixWorld(true)
    const skeleton=new Skeleton(Object.values(this.joints))
    mesh.bind(skeleton)
    mesh.geometry.addEventListener('dispose',()=>skeleton.dispose())
    return root
  }
}
