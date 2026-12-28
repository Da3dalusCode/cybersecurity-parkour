import {
  Bone, BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial, SkinnedMesh,
  Sphere, Uint16BufferAttribute, Vector3,
} from 'three'

// Parts are drawn in centimetres in the neutral pose. Each rigid shell belongs
// to a joint. There is one material and one set of indices for the whole robot.
type Point=[number,number,number]
type Row=[y:number,rx:number,rz:number,z?:number,x?:number,shade?:number]
type Finish=[tint:number,gloss:number,metal:number,lamp?:number]
const enamel:Finish=[0xeaf0fa,.095,.04]
const pearl:Finish=[0xc9d4e0,.12,.10]
const carbon:Finish=[0x202632,.025,.36]
const gasket:Finish=[0x0d121b,.011,.05]
const titanium:Finish=[0x8695a7,.21,.6]
const steel:Finish=[0x435164,.16,.68]
const visor:Finish=[0x091724,.57,.15]
const led:Finish=[0x046271,.06,.19,1]
const full=2*Math.PI
const pow=(x:number,n:number)=>Math.sign(x)*Math.pow(Math.abs(x),n)
type Shape=(v:Point,t:number,i:number)=>void

function coating(beacon:{value:number}){
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.08})
  material.name='Porcelain, brushed metal and smoked glass'
  material.onBeforeCompile=shader=>{
    shader.uniforms.robotLight=beacon
    shader.vertexShader='attribute vec3 polish; varying vec3 vPolish;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vPolish=polish;')
    shader.fragmentShader='uniform float robotLight; varying vec3 vPolish;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.62 - 1.52*vPolish.r,.17,.64);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=vPolish.g;`)
      .replace('#include <opaque_fragment>',`
        // Analytic reflection of tall windows, the cool floor and a bank of
        // fluorescent ceiling panels. No cubemap captures or texture lookups.
        vec3 gaze=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-gaze,normal),viewMatrix);
        float rim=pow(1.0-clamp(dot(normal,gaze),0.,1.),3.);
        float skylight=smoothstep(-.52,1.,r.y);
        vec3 reflected=mix(vec3(.046,.055,.07),vec3(.22,.31,.42),skylight);
        reflected*=smoothstep(-.15,.21,r.y)*.88+.12;
        vec2 tile=abs(fract(r.xz / max(.28,r.y)*1.15 + .43)-.5);
        float panel=(1.-smoothstep(.18,.28,tile.y))*(1.-smoothstep(.08,.17,tile.x));
        float shadow=smoothstep(.51,.98,r.y);
        reflected+=vec3(.79,.85,.94)*shadow*panel;
        float strip=smoothstep(.77,.98,abs(r.x))*(1.-smoothstep(.21,.56,abs(r.y-.05)));
        reflected+=strip*vec3(.21,.32,.42);
        float glass=smoothstep(.27,.45,vPolish.r);
        reflected *= mix(.76, .34 + .32*rim, glass);
        outgoingLight += reflected*vPolish.r + vec3(.74,.92,1.)*rim*(.072 + .14*glass);
        outgoingLight += vPolish.b*robotLight*vec3(.035,.84,1.15);
        #include <opaque_fragment>
      `)
  }
  return material
}

class Machine {
  private xyz:number[]=[]
  private rgb:number[]=[]
  private polish:number[]=[]
  private index:number[]=[]
  private joint:number[]=[]
  private weights:number[]=[]
  private colors=new Map<Finish,Color>()
  private bone=0
  readonly bones:Bone[]=[]
  readonly beacon={value:1}
  private bind=new Map<Bone,Point>()

  pivot(parent:Bone|null,name:string,x:number,y:number,z=0){
    const joint=new Bone()
    joint.name=name
    const r=parent?this.bind.get(parent)!:[0,0,0]
    joint.position.set(x-r[0],y-r[1],z-r[2]).multiplyScalar(.01)
    if(parent)parent.add(joint)
    this.bind.set(joint,[x,y,z])
    this.bone=this.bones.push(joint)-1
    return joint
  }
  on(bone:Bone){this.bone=this.bones.indexOf(bone)}

  private point(p:Point,finish:Finish,shade=1) {
    const i=this.xyz.length/3
    this.xyz.push(p[0]*.01,p[1]*.01,p[2]*.01)
    let c=this.colors.get(finish)
    if(!c)this.colors.set(finish,c=new Color(finish[0]))
    this.rgb.push(c.r*shade,c.g*shade,c.b*shade)
    this.polish.push(finish[1]*shade,finish[2],finish[3]??0)
    this.joint.push(this.bone,0,0,0)
    this.weights.push(1,0,0,0)
    return i
  }

  private connect(lo:number[],hi:number[]){
    const n=lo.length
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.index.push(lo[i],lo[j],hi[j],hi[j],hi[i],lo[i])
    }
  }
  private cap(row:number[],reverse:boolean){
    const n=row.length
    for(let i=2;i<n;i++){
      this.index.push(row[0],row[reverse?i:i-1],row[reverse?i-1:i])
    }
  }

  shell(finish:Finish|((a:number)=>Finish),rows:Row[],n=14,round=1,shape?:Shape){
    let last:number[]=[]
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z=0,x=0,shade=1]=rows[i]
      const current=[]
      for(let j=0;j<n;j++){
        const a=full*j/n
        const v:Point=[x+w*pow(Math.sin(a),round),y,z+d*pow(Math.cos(a),round)]
        shape?.(v,a,i)
        current.push(this.point(v,typeof finish==='function'?finish(a):finish,shade))
      }
      if(i)this.connect(last,current)
      else this.cap(current,true)
      last=current
    }
    this.cap(last,false)
  }

  oval(finish:Finish,[x,y,z]:Point,[w,h,d]:Point,n=12,m=6){
    const rows:Row[]=[]
    for(let i=0;i<=m;i++){
      const a=Math.PI*(i/m-.5)
      const scale=Math.max(.12,Math.cos(a))
      rows.push([y+h*Math.sin(a),w*scale,d*scale,z,x])
    }
    this.shell(finish,rows,n)
  }
  tube(finish:Finish,path:Point[],radius:number|number[],n=7){
    const axis=new Vector3(),u=new Vector3(),v=new Vector3()
    let last:number[]=[]
    for(let i=0;i<path.length;i++){
      const before=path[Math.max(0,i-1)], after=path[Math.min(path.length-1,i+1)]
      axis.set(after[0]-before[0],after[1]-before[1],after[2]-before[2]).normalize()
      if(!i)u.set(Math.abs(axis.x)<.85?1:0,Math.abs(axis.x)<.85?0:1,0)
      v.crossVectors(axis,u).normalize()
      u.crossVectors(v,axis).normalize()
      const current=[]
      const [x,y,z]=path[i]
      for(let j=0;j<n;j++){
        const a=full*j/n,r=typeof radius==='number'?radius:radius[i]
        const p=r*Math.cos(a),q=r*Math.sin(a)
        current.push(this.point([x+u.x*p+v.x*q,y+u.y*p+v.y*q,z+u.z*p+v.z*q],finish))
      }
      if(i)this.connect(last,current)
      else this.cap(current,true)
      last=current
    }
    this.cap(last,false)
  }
  axle(finish:Finish,x:number,y:number,z:number,width:number,r:number,n=14){
    const bevel=Math.min(.38,width*.15,r*.14)
    this.tube(finish,[[x-width*.5,y,z],[x-width*.5+bevel,y,z],[x+width*.5-bevel,y,z],[x+width*.5,y,z]],
      [r-bevel,r,r,r-bevel],n)
  }
  finish(){
    const geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new Float32BufferAttribute(this.rgb,3))
    geo.setAttribute('polish',new Float32BufferAttribute(this.polish,3))
    geo.setAttribute('skinIndex',new Uint16BufferAttribute(this.joint,4))
    geo.setAttribute('skinWeight',new Float32BufferAttribute(this.weights,4))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    const mesh=new SkinnedMesh(geo,coating(this.beacon))
    mesh.name='Animatronic'
    mesh.castShadow=mesh.receiveShadow=true
    mesh.boundingSphere=new Sphere(new Vector3(0,.91,0),1.55)
    return mesh
  }
}

function trunk(m:Machine){
  const hips=m.pivot(null,'pelvis',0,91)
  m.shell(carbon,[
    [84.5,4.95,6,0,0,.55],[86,8.5,7.9],[90,12.7,9.3],[94,14.6,9.9],[96.9,13.9,9.5],
    [97.9,11.5,8.7],[98.3,8.55,7.55,0,0,.52]
  ],18,.87)
  m.shell(steel,[[94,14.49,9.85],[94.55,14.61,9.94],[95,14.54,9.87]],18,.87)
  m.shell(gasket,[[87,4.2,3.56,5.12],[90,5.1,4.83,5.08],[95,4.78,4.9,5.23],[96,3.4,3.4,5.92]],12,.73)
  const waist=m.pivot(hips,'lumbar',0,99)
  m.shell(gasket,[[95,6.3,5.8],[98.4,7.55,6.9],[105.7,7.54,7.1],[109,7,6]],14)
  for(let i=0;i<3;i++){
    const y=98.6+i*2.1
    m.shell(steel,[[y,7.35,6.7],[y+.3,7.84,7.4],[y+.75,7.87,7.38],[y+1.03,7.4,6.89]])
  }
  for(const s of [-1,1]){
    m.tube(steel,[[s*9.5,96,2.1],[s*9,99,3],[s*8.64,105,4.7]],[1.35,1.24,.97])
    m.tube(gasket,[[s*11,96,-3.7],[s*9.78,99,-4.4],[s*9,105,-5.2]],1.3)
    m.tube(titanium,[[s*5,95,7],[s*6.45,98,7.15],[s*7,105,6.27]],.62,6)
  }
  const chest=m.pivot(waist,'chest',0,104)
  m.shell(steel,[[103,8.1,7.74],[104,10,8.52],[107,11.3,8.7],[110,10,8.44]],18)
  // The breastplate curves upward into the shoulder sockets, leaving a
  // continuous, scalloped seam under the dark shoulder yoke.
  const scoop:Shape=(p,a,i)=>{
    const c=Math.cos(a)
    p[1]+=Math.min(1,Math.max(0,(i-4)/3))*-4.9*c*c
    if(i<4)p[1]+=(1-i/4)*1.45*(1-c*c)
  }
  m.shell(enamel,[
    [103.98,8.82,8.15,0,0,.54],[104.3,9.92,8.84,0,0,.72],[105.4,10.88,9.37,0,0,.87],
    [110,12.73,10.39,.29],[117.7,14.46,11.14,.54],[124.7,16.51,11.89,.96],[132,17.83,12.22,1.13],
    [139,18.43,11.88,.85],[139.54,18.27,11.67,.85,0,.88],[139.78,17.72,11.31,.81,0,.69]
  ],24,.89,scoop)
  const collar:Shape=(p,a,i)=>{p[1]-=(4.9-Math.max(0,i-2)*1.1)*Math.cos(a)**2}
  m.shell(gasket,[[138.9,17.97,11.54,.84],[139.8,18.24,11.59,.83],[140.1,17.9,11.37,.79]],24,.89,collar)
  m.shell(carbon,[
    [139.72,17.92,11.26,.84],[140.4,18.21,11.55,.74],[143.5,18.93,11.34,.32],
    [146,18.55,10.65,-.12],[147.9,16.54,9.7,-.5],[149.5,11.05,8.39,-.55],[150,8.37,7.17,-.52]
  ],24,.86,collar)
  // Sensor wells, status bar, charging port and service spine.
  for(let i=-2;i<=2;i++){
    const x=i*3.5,z=13.29-.0178*x*x
    m.oval(steel,[x,125.3+.047*x*x,z],[.53,.57,.36],8,4)
    m.oval(i===0?led:gasket,[x,125.32+.047*x*x,z+.24],[.29,.315,.16],8,4)
  }
  m.shell(pearl,[[107,5.5,1.72,-8.12],[112.8,7.22,2.31,-8.81],[129.2,8.44,2.1,-9.59],
    [134.61,6.51,1.44,-9.66]],16,.78)
  m.shell(steel,[[109,3.5,1.12,-9.33],[110,4.74,1.62,-9.71],[113,4.93,1.65,-9.92],
    [126,4.93,1.84,-10.5],[128,3.8,1.36,-10.65]],12,.68)
  m.shell(gasket,[[110.04,3.5,1.12,-10.53],[111,4.18,1.6,-10.45],
    [125,4.18,1.61,-11],[126.93,3.2,1.19,-11.34]],12,.58)
  for(let i=0;i<6;i++)m.tube(steel,[[-3.36,112+i*1.92,-12.02-i*.09],[3.36,112+i*1.92,-12.02-i*.09]],.43,6)
  m.tube(led,[[-2.9,125.1,-12.6],[2.9,125.1,-12.6]],.3)
  for(const s of [-1,1]){
    m.tube(steel,[[s*13.55,134.16,-7.65],[s*13.2,126.5,-7.44],[s*11.53,117,-7.13]],.21,5)
    for(const y of [114,128])m.oval(steel,[s*5.61,y,y===114?-10.35:-11.04],[.36,.36,.38],7,3)
  }
  const neck=m.pivot(chest,'neck',0,148)
  m.shell(gasket,[[145,5.2,5.7],[147.8,6.1,6.32],[152.6,6.11,6.05],[156,5.57,5.69]])
  m.shell(titanium,[[149.5,6.11,6.36],[150,6.4,6.62],[150.64,6.43,6.62],[151,6,6.04]],18)
  const head=m.pivot(neck,'head',0,154,.24)
  m.shell(carbon,[[150,5.42,6.31,.83],[151.7,7.24,7.75,1.11],[154,7.99,8.7,1.12],[156,7.9,8.49,1.3]],22)
  m.shell(led,[[151.05,6.89,7.64,1.34],[151.44,7.28,8.12,1.23],[152.1,7.75,8.52,1.26],
    [152.52,7.74,8.57,1.3]],26,.96)
  // One continuous curve across the glass and the matte rear cowl. This
  // avoids seams or intersections along the temple when viewed in profile.
  m.shell(a=>Math.cos(a)<-.31?carbon:visor,[
    [151.92,7.41,8.14,1.27],[152.58,7.93,8.83,1.27],[154.28,8.6,9.54,1.24],
    [158.41,9.47,10.47,.82],[164.35,10.27,11.26,.72],[170.84,10.16,11.12,.98],
    [174.74,9.48,10.37,1.05],[178.1,7.61,8.72,.93],[180.51,4.88,5.94,.75],[181.65,1.9,2.84,.57],
    [181.94,.52,.63,.44]
  ],32,.913,(p,a,i)=>{p[2]+=Math.min(0,Math.cos(a))*Math.min(i*.62,2.1,(10-i)*.85)})
  for(const s of [-1,1]){
    m.axle(gasket,s*9.3,163.9,-3.14,1.4,2.44,16)
    m.axle(steel,s*10.07,163.9,-3.14,.29,1.71,16)
    m.axle(carbon,s*10.24,163.9,-3.14,.25,1.37,16)
  }
  m.tube(steel,[[-3.15,162.02,-12.13],[3.15,162.02,-12.13]],.51,8)
  m.tube(led,[[-2.5,162.02,-12.53],[2.5,162.02,-12.53]],.23,6)
  return {hips,waist,chest,neck,head}
}

function arm(m:Machine,parent:Bone,s:number) {
  const id=s===1?'left':'right'
  const x=23.4*s
  const collar=m.pivot(parent,id+'Clavicle',s*10,143)
  m.axle(gasket,s*19.1,142,0,6.85,5.52)
  m.axle(gasket,s*16.9,142,0,4.2,6.92)
  m.axle(steel,s*19.4,142,0,2.15,7.17)
  m.axle(titanium,s*20.3,142,0,.66,6.87)
  const shoulder=m.pivot(collar,id+'UpperArm',x,142)
  m.oval(gasket,[x,142,0],[5.8,5.84,5.92],14)
  m.shell(pearl,[[135.84,5.51,5.77,0,x],[137,6.24,6.06,0,x],[141,6.92,6.12,0,x],
    [145.61,6.1,5.94,0,x],[147.8,4.86,4.75,0,x],[149.28,2.49,2.21,0,x]],16)
  m.shell(enamel,[[136.95,6.44,5.96,0,x+s*.42,.58],[138.3,6.84,6.35,0,x+s*.42,.82],
    [142.73,7.17,6.53,0,x+s*.37],[146.54,6.1,5.87,0,x+s*.34],
    [148.69,4.17,3.75,0,x+s*.15],[149.69,2.46,1.87,0,x]],16,.95,
    (p,a,i)=>{p[1]+=Math.max(0,2-.53*i)*(1-s*Math.sin(a))})
  m.shell(carbon,[[112.66,3.05,3.88,0,x],[118,3.84,3.49,0,x],[132,4.86,4.73,0,x],[139.38,5.12,5.24,0,x]],14)
  m.shell(enamel,[
    [118.16,3.74,4.03,.31,x,.44],[118.9,4.31,4.81,.26,x,.7],
    [125.34,5.6,5.61,.35,x],[132.73,6.14,6.11,.5,x],
    [136.06,5.94,5.83,.51,x,.89],[136.51,5.47,5.59,.48,x,.56]
  ],16,.83,(p,a,i)=>{p[1]+=Math.max(0,1.5-.52*i)*Math.cos(a)})
  m.tube(steel,[[x,115,-2.81],[x,120,-4.77],[x,131,-5.69],[x,134,-5.11]],.46)
  m.axle(gasket,x,112,0,8.4,4.64)
  m.axle(steel,x+s*4.27,112,0,.77,3.74)
  m.axle(carbon,x+s*4.72,112,0,.56,3.16)
  m.axle(titanium,x+s*5.02,112,0,.38,1.1,8)
  const elbow=m.pivot(shoulder,id+'Forearm',x,112)
  m.shell(carbon,[[87,2.73,2.55,0,x],[92,2.62,2.16,0,x],[100.2,3.42,3.69,.27,x],[108.3,3.88,3.76,.23,x],
    [112.01,3.77,3.48,0,x]],14)
  m.shell(enamel,[
    [89.65,2.66,2.53,.17,x,.65],[90.42,3.33,2.94,.25,x,.86],
    [97.88,4.37,4.42,.27,x],[103.96,4.96,4.79,.41,x],[107,4.69,4.37,.27,x,.91],
    [108.01,4.3,4.13,.23,x,.66]
  ],14,.8,(p,a,i)=>{p[1]-=Math.max(0,i-2)*.46*Math.cos(a)})
  m.shell(steel,[[91.24,1.16,1.63,0,x+s*2.57],[93,1.22,2.03,0,x+s*2.92],[102.1,1.28,2.73,.03,x+s*4.1],
    [105.26,1.16,2.55,0,x+s*4.05],[105.73,1.12,2,0,x+s*3.86]],10,.68)
  m.shell(carbon,[[92.1,.83,1.23,0,x+s*3],[103.62,1.04,1.94,0,x+s*4.63],[105,.92,1.67,0,x+s*4.47]],9,.63)
  m.axle(titanium,x+s*5.35,102.23,0,.67,.47,7)
  for(let i=0;i<3;i++)m.tube(steel,[[x+s*(4.37+i*.21),94.7+1.6*i,-1.22],[x+s*(4.37+i*.21),94.7+1.6*i,1.22]],.23,6)
  m.shell(titanium,[[88.47,2.77,2.71,0,x],[88.8,3.16,3.04,0,x],[89.53,3.12,3.04,0,x],[89.74,2.67,2.91,0,x]],12)
  const wrist=m.pivot(elbow,id+'Wrist',x,86)
  m.oval(gasket,[x,86,0],[2.98,3.33,3.07])
  m.shell(carbon,[[76.4,1.57,3.92,0,x],[78.3,2.26,4.44,0,x],[83.05,2.18,3.51,0,x],[85.67,1.39,2.69,0,x]],12,.77)
  m.shell(pearl,[[76.9,.67,3.61,0,x+1.36*s,.72],[77.63,1.03,4.12,0,x+1.64*s],
    [82.85,1.17,3.53,0,x+1.33*s],[84.72,.62,2.6,0,x+s]],12,.7)
  for(const j of [-1,1])m.axle(steel,x+2.35*s,80.3,j*2.48,.52,.42,7)
  const fingers=[]
  for(let i=0;i<5;i++){
    const thumb=i===4,offset=thumb?x-1.48*s:x
    const z=thumb?3.12:(1.5-i)*2.01
    const base=thumb?82.6:76.96-(i===1?.52:0)+(i===3?.66:0)
    const sizes=thumb?[2.83,2.14,2.19]:[3.16,2.41,1.93].map(v=>v*[.97,1.07,.985,.82][i])
    const w=thumb?1.14:i===3?.85:.945
    const chain:Bone[]=[]
    let y=base
    for(let j=0;j<3;j++){
      const part=m.pivot(chain[j-1]??wrist,id+(thumb?'Thumb':'Finger'+i)+'-'+j,offset,y,z)
      chain.push(part)
      m.axle(gasket,offset,y,z,w*1.45,w*.81,7)
      y-=sizes[j]
      m.shell(enamel,[[y+.049,w*.87,w*.86,z,offset,.72],[y+.34,w,w,z,offset],
        [y+sizes[j]-.29,w,w,z,offset],[y+sizes[j]-.038,w*.91,w*.89,z,offset,.8]],8,.76)
    }
    fingers.push(chain)
  }
  return {collar,shoulder,elbow,wrist,fingers}
}

function leg(m:Machine,parent:Bone,s:number){
  const id=s===1?'left':'right'
  const x=9.66*s
  m.on(parent)
  m.axle(carbon,x,91,0,11.92,6.37,17)
  m.axle(gasket,x+s*5.1,91,0,2.44,5.68)
  m.axle(steel,x+s*6.08,91,0,1.67,4.94)
  m.axle(titanium,x+s*6.78,91,0,.56,3.72)
  m.axle(carbon,x+s*7.11,91,0,.38,3.17)
  m.axle(steel,x+s*7.29,91,0,.32,.98,8)
  const hip=m.pivot(parent,id+'Thigh',x,91)
  m.shell(carbon,[[50.33,3.5,4.38,.4,x],[58,4.33,4.79,.56,x],[73,5.44,5.68,.38,x],
    [83.86,5.82,5.91,.21,x],[91.01,4.86,5.51,0,x]],16,.92)
  m.shell(enamel,[
    [53.88,4.48,4.85,1.26,x,.56],[54.68,4.96,5.49,1.31,x,.75],[58.53,5.92,6.39,1.23,x],
    [68.52,6.94,7.23,1.08,x],[77.71,7.25,7.59,.84,x],[82.38,7.06,7.18,.67,x,.96],
    [84.76,6.54,6.66,.69,x,.8],[85.38,6.17,6.19,.57,x,.42]
  ],18,.82,(p,t,i)=>{
    const c=Math.cos(t)
    p[1]-=Math.max(0,1-i*.41)*2.96*c
    p[1]+=Math.max(0,(i-4)*.7)*(1.54*c-.25*s*Math.sin(t))
  })
  // Black hamstring channel and steel rail behind the thigh.
  m.shell(steel,[[57.2,2,2,-4.17,x],[74.38,3.51,2.8,-4.94,x],[80.12,3.11,2.69,-4.76,x]],12,.83)
  m.shell(gasket,[[57.89,1.56,1.33,-5.23,x],[62.52,2.17,1.69,-5.58,x],
    [75.56,2.57,2.33,-5.89,x],[79.57,2.43,1.96,-5.39,x]],12,.82)
  m.tube(titanium,[[x,58.45,-6.68],[x,63,-7.54],[x,76.57,-8.33]],.35,5)
  m.tube(steel,[[x+s*4.99,54.86,-.14],[x+s*5.96,58.66,.15],[x+s*7.03,68.43,0],
    [x+s*7.35,77.36,0],[x+s*7.04,83,0]],.23,6)
  m.axle(gasket,x,50,0,9.58,5.08,16)
  m.axle(steel,x+s*4.62,50,0,1.88,4.49,16)
  m.axle(titanium,x+s*5.54,50,0,.62,3.71,16)
  m.axle(carbon,x+s*5.89,50,0,.47,3.33,16)
  m.axle(steel,x+s*6.19,50,0,.44,1.22,8)
  m.axle(gasket,x+s*6.43,50,0,.19,.61,6)
  for(let i=0;i<5;i++){
    const a=full*i/5
    m.axle(steel,x+s*6.15,50+2.5*Math.cos(a),2.5*Math.sin(a),.18,.37,7)
  }
  const knee=m.pivot(hip,id+'Shin',x,50)
  m.shell(carbon,[[8.2,2.08,2.48,0,x],[16.78,2.54,3.04,.42,x],
    [34.58,3.84,4.71,-.89,x],[44.4,4.18,4.53,-.22,x],[50,4.01,4.12,0,x]],14,.81)
  m.shell(pearl,[[42.46,3.87,2.39,2.78,x,.62],[47.16,4.47,3.56,2.99,x],[50.25,4.79,3.23,2.94,x],
    [53.29,4.14,2.4,2.74,x],[54.39,3.07,1.58,2.84,x]],12,.82)
  m.shell(enamel,[
    [12.64,2.77,2.5,1.32,x,.55],[14.7,3.12,3.31,.86,x,.76],[25.3,4.38,4.75,.45,x],
    [34.72,5.26,6.02,-.32,x],[40.46,5.17,6.21,-.41,x],[43.57,4.97,5.55,.07,x],
    [44.3,4.72,5,.26,x,.76]
  ],16,.86,(p,t,i)=>{
    p[1]-=Math.max(0,2-i)*1.43*Math.cos(t)
    p[1]+=Math.max(0,i-4)*.7*Math.cos(t)
  })
  // Vented side flange and the exposed Achilles drive.
  m.shell(steel,[[13.08,.94,1.75,-.4,x+2.15*s],[15.64,1.11,2.02,-.75,x+2.5*s],
    [25.8,1.23,3.13,-.97,x+3.76*s],[36.53,1.25,3.07,-1.65,x+4.16*s],
    [38.01,.82,1.84,-1.9,x+4.05*s]],10,.78)
  m.shell(carbon,[[14.7,.49,1.29,-.34,x+3.17*s],[28.15,.72,2.28,-.88,x+4.42*s],
    [36,.66,2.11,-1.44,x+4.8*s],[37.2,.29,1.29,-1.52,x+4.82*s]],10,.66)
  m.tube(titanium,[[x,8.77,-2.67],[x,25.26,-5.1]],1,8)
  m.tube(gasket,[[x,23.93,-4.28],[x,25.36,-4.41],[x,39.34,-5.82]],[1.86,2.11,1.96],9)
  for(let i=0;i<3;i++)m.tube(steel,[[x-1.68,30.23+2*i,-6.69-i*.2],[x+1.68,30.23+2*i,-6.69-i*.2]],.31,6)
  m.axle(gasket,x,9,0,6,3.43)
  m.axle(steel,x+s*2.98,9,0,.81,2.42)
  m.axle(titanium,x+s*3.38,9,0,.48,1.26,8)
  const ankle=m.pivot(knee,id+'Foot',x,9)
  m.shell(gasket,[[0,4.39,8.66,1.23,x],[.33,4.84,8.94,1.23,x],[1.43,4.98,9.19,1.38,x],
    [2.12,4.79,9.02,1.24,x]],14,.57)
  m.shell(titanium,[[1.54,4.84,9.1,1.17,x,.53],[2,4.92,9.08,1.17,x,.93],[4.06,4.73,8.97,1.3,x],
    [5.19,4.57,8.81,1.29,x],[6.6,4.15,6.68,.49,x],[7.29,3.84,5.8,-.07,x]],16,.66)
  m.shell(steel,[[5.25,3.74,6.44,1.75,x],[6.11,3.99,5.2,1.21,x],[8.6,3.16,3.53,-.42,x]],12,.76)
  const toe=m.pivot(ankle,id+'Toe',x,2.14,10.27)
  m.shell(gasket,[[0,4.56,4.64,14.44,x],[.34,5.08,5.33,14.45,x],[1.45,5.14,5.45,14.46,x],
    [2.31,4.86,5.3,14.43,x]],16,.59)
  m.shell(titanium,[[1.64,4.91,5.4,14.5,x,.59],[2.26,5.08,5.39,14.51,x],[3.8,4.97,5.12,14.41,x],
    [4.98,4.62,4.61,14.31,x],[5.55,3.72,3.72,13.78,x]],16,.68)
  return {hip,knee,ankle,toe}
}

export function machineParts(){
  const m=new Machine()
  const body=trunk(m)
  const sides=[-1,1].map(s=>({...leg(m,body.hips,s),...arm(m,body.chest,s),s}))
  return {body,sides,bones:m.bones,mesh:m.finish(),beacon:m.beacon}
}
