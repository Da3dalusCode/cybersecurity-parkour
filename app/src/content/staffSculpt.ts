import {
  Bone, BufferGeometry, Color, Float32BufferAttribute, Skeleton, SkinnedMesh,
  Uint16BufferAttribute, Vector2, Vector3, type Material,
} from 'three'
import type { Point } from '../game/types'

// Cross-sections are in millimetres, +Z towards the front of a seated employee.
// A loft station gives y, x/z radii, z/x centre and occlusion. A swept station
// gives a centre, radii along the transported frame and occlusion.
export type Ring = [number,number,number,number?,number?,number?]
export type Sweep = [number,number,number,number,number?,number?]
export type Pigment = string | Color
export const dye = (colour:Pigment,k:number) => new Color(colour).multiplyScalar(k)
export const mix = (a:Pigment,b:Pigment,t:number) => new Color(a).lerp(new Color(b),t)
const TAU = Math.PI*2
type Sculpt = (v:Vector3,c:Color,angle:number,row:number)=>void

// A shared shader program shades the eye inside its actual eyelids. Each actor
// owns only a separate aim uniform. Keep the room's light probes and shadowing.
function wardrobe(room:Material,glance:Vector2) {
  const skin=room.clone()
  skin.customProgramCacheKey=()=>room.customProgramCacheKey()+'-staff'
  skin.onBeforeCompile=(shader,renderer)=>{
    room.onBeforeCompile(shader,renderer)
    shader.uniforms.gaze={value:glance}
    shader.vertexShader='varying vec3 vLook;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLook=vec3(uv,skinIndex.x==1.0 ? .12 : .40);
    `)
    shader.fragmentShader='varying vec3 vLook; uniform vec2 gaze;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(vLook.y>2.0){
          vec2 delta=vLook.xy-vec2(0.,8.)-gaze;
          float r=length(delta);
          vec3 iris=mix(vec3(.013,.009,.015),vec3(.113,.052,.028),smoothstep(.49,.65,r));
          iris=mix(iris,vec3(.025,.013,.014),smoothstep(.78,.96,r));
          iris+=vec3(.87,.83,.76)*(1.-smoothstep(.09,.23,length(delta-vec2(-.32,.32))));
          diffuseColor.rgb=mix(iris,diffuseColor.rgb,smoothstep(.97,1.07,r));
        }
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 plane=cross(dFdx(vViewPosition),dFdy(vViewPosition));
        normal=normalize(mix(normal,plane*inversesqrt(max(1e-17,dot(plane,plane))),vLook.z));
      `)
  }
  return skin
}

export class Figure {
  private positions:number[] = []
  private look:number[]=[]
  private typing:{arm:number,origin:Point}[]=[]
  finger(arm:number,origin:Point){
    this.typing.push({arm,origin})
    this.joint=5+this.typing.length
  }
  gasp(){
    this.joint=6+this.typing.length
    this.oval(0,39,123,21,16,3.2,'#4c1f26',12)
    this.oval(0,47,125,16,4,1.6,'#fff1dd',10)
    this.joint=1
  }
  sclera=false
  private colours:number[] = []
  private faces:number[] = []
  private distant:number[] = []
  private joints:number[] = []
  private weights:number[] = []
  readonly offset = new Vector3()
  readonly scale = new Vector3(1,1,1)
  joint = 0
  influence = 1
  private colour = new Color()
  private v = new Vector3()
  get count() { return this.positions.length/3 }
  private push(v:Vector3,c:Color) {
    this.positions.push((v.x*this.scale.x+this.offset.x)*.001,(v.y*this.scale.y+this.offset.y)*.001,(v.z*this.scale.z+this.offset.z)*.001)
    this.colours.push(c.r,c.g,c.b)
    if(this.sclera)this.look.push((v.x-Math.sign(v.x)*46)/10.7,(v.y-113)/10.7+8)
    else this.look.push(0,0)
    // Keep the hips on the chair and the forearms on the work surface. Blend the
    // fabric over the ribs and the upper sleeves into the independently moving spine.
    const rib=Math.min(1,Math.max(0,(v.y-743)/196))
    const base=this.joint===0?0:this.influence
    const upper=this.joint===1||this.joint===4?1:rib
    this.joints.push(this.joint,this.joint===4?1:5,0,0)
    this.weights.push(base,(1-base)*upper,(1-base)*(1-upper),0)
  }
  private connect(sides:number) {
    const start=this.count-2*sides
    for(let i=0;i<sides;i++) {
      const a=start+i,b=start+(i+1)%sides
      this.faces.push(a,b,b+sides,b+sides,a+sides,a)
    }
  }
  // Both index ranges share the same skinned positions and vertex colours.
  // At distance, connect every other station and leave out tiny garment details.
  private reduce(rows:number,sides:number) {
    const start=this.count-rows*sides
    const segments=sides===30?16:sides===20?20:sides>12?8:sides>8?6:4
    const skip=rows>=5&&sides!==20?2:1
    for(let row=0;row<rows-1;row+=skip) {
      const offset=start+row*sides
      const delta=Math.min(skip,rows-1-row)*sides
      for(let i=0;i<segments;i++) {
        const a=offset+Math.round(i*sides/segments)
        const b=offset+Math.round((i+1)*sides/segments)%sides
        this.distant.push(a,b,b+delta,b+delta,a+delta,a)
      }
    }
  }
  loft(rows:Ring[],colour:Pigment,sides=12,form?:Sculpt) {
    const base=new Color(colour)
    for(let j=0;j<rows.length;j++) {
      const [y,w,d,z=0,x=0,k=1]=rows[j]
      for(let i=0;i<sides;i++) {
        const theta=TAU*i/sides
        this.v.set(x+w*Math.sin(theta),y,z+d*Math.cos(theta))
        const c=this.colour.copy(base).multiplyScalar(k)
        if(form)form(this.v,c,theta,j)
        this.push(this.v,c)
      }
      if(j)this.connect(sides)
    }
    if(form||rows.some(row=>row[1]>=3.5))this.reduce(rows.length,sides)
  }
  sweep(rows:Sweep[],colour:Pigment,sides=8,horizontal:Point=[1,0,0],form?:Sculpt) {
    const base=new Color(colour)
    const forward = new Vector3(),across=new Vector3(...horizontal),tangent=new Vector3()
    for(let j=0;j<rows.length;j++) {
      const [x,y,z,w,d=w,k=1]=rows[j]
      const a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)]
      tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(Math.abs(across.dot(tangent))>.999)across.set(0,Math.abs(tangent.y)>.95?0:1,Math.abs(tangent.y)>.95?1:0)
      forward.crossVectors(across,tangent).normalize()
      across.crossVectors(tangent,forward)
      for(let i=0;i<sides;i++) {
        const theta=TAU*i/sides
        this.v.set(x,y,z).addScaledVector(across,w*Math.sin(theta)).addScaledVector(forward,d*Math.cos(theta))
        const c=this.colour.copy(base).multiplyScalar(k)
        if(form)form(this.v,c,theta,j)
        this.push(this.v,c)
      }
      if(j)this.connect(sides)
    }
    if(rows.some(row=>row[3]>=2.4))this.reduce(rows.length,sides)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,colour:Pigment,sides=8) {
    this.loft([[-h,.01,.01],[-h*.72,w*.72,d*.72],[0,w,d],[h*.72,w*.72,d*.72],[h,.01,.01]]
      .map(([dy,rx,rz])=>[y+dy,rx,rz,z,x]),colour,sides)
  }
  // A continuous surface shares normals across rows. Reverse the columns
  // when mirroring a panel so the visible side still faces outwards.
  panel(rows:Point[][],colour:Pigment,shade?:(c:Color,row:number,i:number)=>void){
    const start=this.count,n=rows[0].length
    for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
      const c=this.colour.set(colour)
      shade?.(c,j,i)
      this.push(this.v.set(...rows[j][i]),c)
    }
    const grid=(out:number[],step:number)=>{
      for(let j=0;j<rows.length-1;j+=step)for(let i=0;i<n-1;i+=step){
        const a=start+j*n+i,b=a+Math.min(step,n-1-i)
        const dy=Math.min(step,rows.length-1-j)*n
        out.push(a,b,a+dy,b,b+dy,a+dy)
      }
    }
    grid(this.faces,1)
    grid(this.distant,2)
  }
  // Double-sided curved strips for fabric edges and eyelids.
  strip(a:Point[],b:Point[],colour:Pigment) {
    const c=new Color(colour)
    const start=this.faces.length
    let size=0
    for(const face of [1,-1]){
      let left=0,right=0
      for(let i=0;i<a.length;i++){
        let nextLeft=this.count
        this.push(this.v.set(...a[i]),c)
        const width=Math.abs(a[i][0]-b[i][0])+Math.abs(a[i][1]-b[i][1])+Math.abs(a[i][2]-b[i][2])
        size=Math.max(size,width)
        let nextRight=width>.01?this.count:nextLeft
        if(nextRight!==nextLeft)this.push(this.v.set(...b[i]),c)
        if(face<0) [nextRight,nextLeft]=[nextLeft,nextRight]
        if(i>0){
          if(left!==right)this.faces.push(left,right,nextLeft)
          if(nextLeft!==nextRight)this.faces.push(nextLeft,right,nextRight)
        }
        left=nextLeft
        right=nextRight
      }
    }
    if(size>4)for(let i=start;i<this.faces.length;i++)this.distant.push(this.faces[i])
  }
  finish(material:Material,head:Point,elbows:[Point,Point],id:number) {
    const data=new BufferGeometry()
    data.setAttribute('position',new Float32BufferAttribute(this.positions,3))
    data.setAttribute('color',new Float32BufferAttribute(this.colours,3))
    data.setAttribute('uv',new Float32BufferAttribute(this.look,2))
    data.setAttribute('skinIndex',new Uint16BufferAttribute(this.joints,4))
    data.setAttribute('skinWeight',new Float32BufferAttribute(this.weights,4))
    const count=this.faces.length,low=this.distant.length
    data.setIndex(this.faces)
    data.computeVertexNormals()
    data.setIndex(this.faces.concat(this.distant))
    data.setDrawRange(0,count)
    data.computeBoundingSphere()
    const glance=new Vector2()
    const mesh=new SkinnedMesh(data,wardrobe(material,glance))
    mesh.name='Coworker '+(id+1)
    mesh.castShadow=true
    mesh.receiveShadow=true
    mesh.boundingSphere=data.boundingSphere!.clone()
    mesh.boundingSphere.radius+=.16
    const make=(name:string,point:Point,parent?:Bone)=>{
      const b=new Bone()
      b.name=name
      b.position.set(...point).multiplyScalar(.001)
      ;(parent??mesh).add(b)
      return b
    }
    const root=make('seat',[0,0,0])
    const spine=make('spine',[0,763,0],root)
    const look=make('head',[head[0],head[1]-763,head[2]],spine)
    const right=make('right forearm',elbows[0],root)
    const left=make('left forearm',elbows[1],root)
    const lids=make('blink',[0,114*this.scale.y,123*this.scale.z],look)
    const fingers=this.typing.map(({arm,origin},i)=>{
      const p=elbows[arm-2]
      return make('finger '+i,[origin[0]-p[0],origin[1]-p[1],origin[2]-p[2]],arm===2?right:left)
    })
    mesh.updateMatrixWorld(true)
    const bones=[root,look,right,left,lids,spine,...fingers]
    const jaw=id===14?make('jaw',[0,64,15],look):undefined
    const gasp=id!==14?make('gasp',[0,39*this.scale.y,123*this.scale.z],look):undefined
    if(jaw)bones.push(jaw)
    if(gasp)bones.push(gasp)
    const skeleton=new Skeleton(bones)
    mesh.bind(skeleton)
    if(gasp)gasp.scale.y=.001
    data.addEventListener('dispose',()=>skeleton.dispose())
    function detail(distance2:number){
      if(distance2>32)data.setDrawRange(count,low)
      else if(distance2<27)data.setDrawRange(0,count)
    }
    return {mesh,look,left,right,lids,glance,spine,fingers,detail,jaw,gasp}
  }
}
