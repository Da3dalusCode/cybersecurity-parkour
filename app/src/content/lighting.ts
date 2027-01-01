import { Mesh, Vector3, type Group, Data3DTexture, DataTexture, LinearFilter, RedFormat, ShaderChunk, type Material } from 'three'
import type { Box } from '../game/types'
import { carpetWeave, type Art } from './finishes'
import { BOXES } from './layout'

// Local ambient occlusion at two distances. This is a low-resolution model of
// the static room, built once from the collision layout. A summed volume table
// makes each blur a constant eight reads. Two scales of occlusion plus sun
// and sky transmission fit in one 9.3 MB trilinear texture.
function lightVolume() {
  const w=192, h=36, d=336, slab=w*h
  const solid = new Uint8Array(slab*d)
  const cover = (n: number, limit: number) => Math.max(0,Math.min(limit,Math.round(n*6)))
  for (const b of BOXES) {
    if (b.x>22 || /glass/i.test(b.label??'') || b.label==='staff' || b.label==='microwaveWait' || b.ramp) continue
    const x0=cover(b.x+10-b.w*.5,w), x1=Math.min(w,Math.max(x0+1,cover(b.x+10+b.w*.5,w)))
    const z0=cover(b.z+14-b.d*.5,d), z1=Math.min(d,Math.max(z0+1,cover(b.z+14+b.d*.5,d)))
    const open = b.kind==='desk' || b.label==='boardSeat' || b.label==='seat' || b.label==='studentChair'
    const y1=cover(b.y+1/3+b.h*.5,h)
    const y0=open ? Math.max(0,y1-1) : cover(b.y+1/3-b.h*.5,h)
    for (let z=z0; z<z1; z++) for (let y=y0; y<y1; y++) {
      const i=slab*z+w*y
      solid.fill(1,i+x0,i+x1)
    }
  }
  const sum = new Uint32Array(solid.length)
  for (let z=0; z<d; z++) for (let y=0; y<h; y++) {
    const row=z*slab+y*w
    let line=0
    for (let x=0; x<w; x++) {
      const i=row+x
      line+=solid[i]
      sum[i]=line+(y?sum[i-w]:0)
    }
  }
  for (let i=slab; i<sum.length; i++) sum[i]+=sum[i-slab]
  const data = new Uint8Array(sum.length*4)
  for (let layer=0; layer<2; layer++) {
    const span=layer===0 ? 1 : 4
    const weight=255/((span*2+1)**3)
    for (let z=0; z<d; z++) {
      const lo=Math.max(0,z-span-1)*slab, hi=Math.min(d-1,z+span)*slab
      for (let y=0; y<h; y++) {
        const y0=Math.max(0,y-span-1)*w, y1=Math.min(h-1,y+span)*w
        const row=z*slab+y*w
        for (let x=0; x<w; x++) {
          const a=Math.max(0,x-span-1), b=Math.min(w-1,x+span)
          const density=sum[hi+y1+b]-sum[hi+y1+a]-sum[hi+y0+b]+sum[hi+y0+a]
            -sum[lo+y1+b]+sum[lo+y1+a]+sum[lo+y0+b]-sum[lo+y0+a]
          data[(row+x)*4+layer]=Math.round(weight*density)
        }
      }
    }
  }
  // Sweep from the windows on either side toward the centre aisle.
  // Each cell inherits light from the previous column, offset vertically
  // for the two angles of incidence. Occluders interrupt the beam.
  for(const direction of [1,-1]) {
    const start=direction===1 ? 6 : w-7
    for(let z=d-2;z>0;z--) {
      const south=z>=192
      const sill=south ? direction===1 ? 3.425 : 1.8 : .81
      const lintel=south ? 4.93 : 3.58
      for(let y=h-2;y>0;y--) {
        const row=z*slab+y*w
        const startIndex=(row+start)*4
        const height=(y-1.5)/6
        if(height>sill && height<lintel) data[startIndex+2]=data[startIndex+3]=255
        for(let i=1;i<90;i++) {
          const cell=row+start+i*direction
          if(solid[cell]) continue
          const prev=(cell-direction)*4
          const a=prev+2, b=prev+3
          data[cell*4+2]=Math.round(.415*data[a]+.24*data[a+w*4]+.345*data[a+slab*4])
          data[cell*4+3]=Math.round(.45*data[b]+.55*data[b+w*4])
        }
      }
    }
  }
  const map = new Data3DTexture(data,w,h,d)
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  return map
}


const varying = `
varying vec3 vSetPosition;
varying vec3 vSetNormal;
`

// Analytic reflection of the ceiling troffers. A reflected ray meets the real
// panel grid. The image slides behind the glass without another scene render.
const panels = `
vec2 ceilingGrid(vec2 xz) {
  float south = step(18.,xz.y);
  return (xz + vec2(9.,mix(13.6,-18.,south))) / vec2(3.333333,mix(3.16,3.,south));
}
float panelReflection(vec3 p, vec3 r, float roughness) {
  if (p.x>42.) {
    if(p.x<369.8) return 0.;
    float distance = (4.70-p.y)/max(.01,r.y);
    vec2 hit = p.xz+r.xz*distance-vec2(373.,2.);
    vec2 tile = abs(fract(hit/vec2(6.,4.)+.5)-.5);
    float bulb = 1.-smoothstep(-roughness,roughness,max(tile.x-.16,tile.y-.114));
    float room = step(abs(hit.x-38.),41.)*step(abs(hit.y-33.),35.);
    return bulb*room*smoothstep(.06,.21,r.y)*(1.-smoothstep(11.,24.,distance));
  }
  float height = mix(4.25,5.6,step(18.,p.z));
  float t = (height-p.y) / max(.01,r.y);
  vec2 hit = p.xz + r.xz*t;
  vec2 grid = ceilingGrid(hit);
  vec2 tile = abs(fract(grid)-.5);
  float bevel = max(tile.x-.24,tile.y-.119);
  float bulb = 1.-smoothstep(-roughness,roughness,bevel);
  float falloff = 1.-smoothstep(9.,20.,t);
  float activePanel = step(18.,hit.y) + (1.-step(18.,hit.y))*step(.5,abs(mod(dot(floor(grid),vec2(1.)),4.)-1.));
  float room = step(-13.6,hit.y)*step(hit.y,42.)*step(-9.,hit.x)*step(hit.x,21.);
  return activePanel*bulb*falloff*room*smoothstep(.05,.17,r.y);
}
`

const glass = `
  vec3 n = normalize(vSetNormal);
  vec3 eye = normalize(cameraPosition-vSetPosition);
  vec3 r = reflect(-eye,n);
  float edge = 1.-abs(dot(eye,n));
  float fresnel = edge*edge*edge;
  float panel = panelReflection(vSetPosition,r,.025);
  // The pale etched strips on the partitions are a different finish.
  float etch = smoothstep(.64,.72,outgoingLight.r)*(1.-step(.9,outgoingLight.b));
  float fade = smoothstep(-.24,.42,r.y);
  vec3 reflection = mix(vec3(.158,.15,.191),vec3(.626,.701,.734),fade);
  float sideWall = mix(-9.,21.,step(0.,r.x));
  float dist = abs(sideWall-vSetPosition.x)/max(.001,abs(r.x));
  vec2 window = vSetPosition.zy+r.zy*dist;
  float slot = abs(fract((window.x+13.7)/2.65+.5)-.5);
  float sky = (1.-smoothstep(7.,16.,dist))*smoothstep(.0,.081,slot)*
    smoothstep(.65,.9,window.y)*(1.-smoothstep(2.21,3.68,window.y))*step(-13.6,window.x)*step(window.x,18.);
  reflection += vec3(.41,.475,.5)*sky;
  reflection += vec3(.082,.14,.15)*fresnel;
  outgoingLight = mix(reflection,vec3(1.,.975,.96),max(etch,panel));
  float pane = .158+.27*fresnel+.04*fade;
  if(vSetPosition.x>369.8) pane *= .55;
  diffuseColor.a = min(.87,pane+.545*panel+.12*etch+.08*sky);
`

// The executive floor has its own lighting plan. Light from the east and
// west windows falls across the carpet, and pendants warm the oak alcove.
const executive = `
vec3 upperLighting(vec3 p,vec3 n) {
  if(p.x<369.8 || p.x>452.2) return vec3(1.);
  vec2 plan=p.xz-vec2(370.,0.);
  float south=mix(70.,61.,step(40.,plan.x));
  vec2 edge=min(plan,vec2(82.,south)-plan);
  float wall=min(edge.x,edge.y);
  vec2 side=step(vec2(41.,south*.5),plan)*2.-1.;
  float along=step(edge.y,edge.x);
  float facing=max(0.,dot(n,normalize(vec3(side.x*(1.-along),.44,side.y*along))));
  float height=p.y+wall*.46;
  float bay=abs(fract((mix(plan.y,plan.x,along)+wall*.34)/2.4)-.5);
  float pane=smoothstep(.69,.99,height)*(1.-smoothstep(3.38,4.68,height))*smoothstep(.012,.138,bay);
  float day=1.-smoothstep(.4,13.,wall);
  vec3 light=day*(vec3(.19,.36,.51)*(.54+facing)+vec3(1.52,1.11,.65)*pane*(.175+.79*facing));
  vec2 grid=fract((plan-vec2(3.,2.))/vec2(6.,4.)+.5)-.5;
  float panel=max(0.,1.-3.3*dot(grid,grid));
  vec3 warm=vec3(.56,.47,.35)*panel*panel;
  vec2 suite=abs(plan-vec2(6.,6.))-vec2(4.,2.);
  vec2 lounge=abs(plan-vec2(11.,63.))-vec2(5.,2.5);
  warm+=vec3(.89,.59,.32)/(1.+.23*min(dot(suite,suite),dot(lounge,lounge)));
  vec3 fill=mix(vec3(.39,.49,.62),vec3(.82,.87,.95),smoothstep(.01,1.45,p.y));
  fill*=1.-.26*smoothstep(3.8,4.85,p.y);
  return light+warm+fill;
}
`

const bounce = executive+`
uniform highp sampler3D roomDensity;
vec3 officeLighting(vec3 p, vec3 n) {
  vec3 extent = vec3(32., 6., 56.);
  vec3 uv = (p + vec3(10., 1./3., 14.)) / extent;
  vec4 contact = textureLod(roomDensity, uv + n * .258 / extent, 0.);
  vec4 ambient = textureLod(roomDensity, uv + n * .75 / extent, 0.);
  // Light bouncing from the floor softens deep recesses on vertical faces.
  float density = contact.r*1.54 + ambient.g*1.49;
  float ao = min(.69, density/(1.+density*(1.-abs(n.y))));

  // Diffuse skylight and a band of sun through the blind. Keep the slats
  // soft: the blind is a long way from the centre aisle.
  float south = step(18.,p.z);
  float west = 1.-step(6.,p.x);
  float dx = min(p.x+9.,21.-p.x);
  float day = 1.-smoothstep(1.5,14.5,dx);
  vec3 incidence = vec3(.922*(1.-2.*west),.22,.318);
  float facing = max(0.,dot(n,incidence));
  vec3 sky = vec3(.27,.51,.77) * day * (.44+1.413*facing) * (.525+.801*ambient.a);
  float pane = mix(2.65,3.,south);
  float lintel = mix(3.58,4.93,south);
  float windowHeight = p.y + dx*.24;
  float windowSlot = abs(fract((p.z+mix(13.7,-18.,south)+dx*.345)/pane+.5)-.5);
  float opening = smoothstep(.045,.108,windowSlot) * contact.b;
  float slat = smoothstep(.11,.43,abs(fract(windowHeight/.076)-.5));
  slat = mix(slat,.5,smoothstep(4.,11.,dx));
  float blind = mix(1.,.19+.28*slat,smoothstep(lintel-1.45,lintel-.62,windowHeight)*(1.-west*south));
  vec3 sunlight = vec3(1.,.714,.38)*opening*blind*(1.-smoothstep(7.2,14.4,dx))*(1.86+5.12*west)*min(.42,facing);

  // A broad pool under each troffer and an amber wash in the print alcove.
  vec2 grid = ceilingGrid(p.xz);
  vec2 tile = (fract(grid)-.5)*vec2(1.,1.12);
  float panel = max(0.,1.-2.9*dot(tile,tile));
  float ceiling = mix(4.25,5.6,south);
  float high = smoothstep(.15,ceiling-.75,p.y);
  vec3 warm = vec3(.85,.61,.41) * panel*panel * (.5+1.1*high);
  vec3 spot = (p-vec3(0.,1.73,-13.2))*vec3(.39,.45,.7);
  warm += vec3(1.01,.794,.594) * max(0.,1.-dot(spot,spot));
  vec3 fill = mix(vec3(.185,.259,.393),vec3(.645,.755,.842),smoothstep(.079,1.31,p.y));
  fill *= 1.-.54*smoothstep(ceiling-1.61,ceiling,p.y);
  vec3 ground=vec3(.94,.937,.947)+(1.-abs(n.y))*vec3(.174,.158,.143);
  return ground*(fill+sky+sunlight+warm) * (1.-ao*vec3(.97,.97,.922));
}
vec3 interiorLighting(vec3 p, vec3 n) {
  vec3 color=vec3(1.12, 1.17, 1.24);
  if(p.x>42.) color=upperLighting(p,n);
  else if(p.x>=-9.2 && p.x<=21.2) color=officeLighting(p,n);
  return color;
}
`

const reflectance = `
vec3 n = normalize(vSetNormal);
vec3 roomLight = interiorLighting(vSetPosition,n);
vec3 eye = normalize(cameraPosition-vSetPosition);
vec3 r = reflect(-eye,n);
float edge = 1.-abs(clamp(dot(eye,n),-1.,1.));
float fresnel = edge*edge*edge;
float sheen = max(0.,dot(n,vec3(-.46,.75,.2)));
// Horizontal surfaces see less of the ambient hemisphere. Shift that
// energy to the direct beam and leave the fill on faces and eye sockets.
if(vSetPosition.x<22.) {
  float high=max(0.,n.y);
  outgoingLight += high*high*(.25*reflectedLight.directDiffuse-.45*reflectedLight.indirectDiffuse);
}
outgoingLight *= roomLight;
#ifdef CARPET
  vec2 p=vSetPosition.xz;
  vec3 grain = texture2D(carpetYarn,p/5.04).rgb;
  float kitchen = step(6.6,p.x)*step(p.y,-6.);
  float concrete = max(step(p.y,42.)*step(33.1,p.y)*step(p.x,11.),step(p.x,-1.39)*step(25.1,p.y));
  float rug = step(2.39,p.x)*step(p.x,5.82)*step(25.69,p.y)*step(p.y,30.06);
  float hard = max(kitchen,(1.-rug)*step(18.,p.y)*step(p.x,11.));
  float fibers = mix(.12+1.72*grain.r,.83+.34*grain.g,hard);
  float gloss = hard*mix(.234,.095,concrete);
  outgoingLight *= fibers;
  outgoingLight += roomLight*gloss*(.13+fresnel)*panelReflection(vSetPosition,r,.14);
#elif defined(FELT)
  outgoingLight += vec3(.082,.059,.05)*roomLight*sheen*fresnel;
#else
  // Soft-box highlights separate the curved edges of metal, wood and plastic.
  float softbox = max(0.,dot(r,vec3(-.86,.48,.147)));
  float glint = pow(softbox,10.);
  float ceiling = smoothstep(-.12,.53,r.y);
  float finish = mix(.91,.28,smoothstep(.17,.6,diffuseColor.g));
  float inside=1.-step(42.,vSetPosition.x);
  #ifdef LACQUER
    finish=.94;
    if(vSetPosition.x<42.) {
      // The varnish catches a broad reflection of the nearer exterior wall.
      float sideDist=min(vSetPosition.x+9.,21.-vSetPosition.x);
      vec2 glancing=r.zy*sideDist/max(abs(r.x),.009);
      float band=1.-smoothstep(.05,.24,abs(fract((vSetPosition.z+glancing.x+13.7)/2.65+.5)-.5));
      float pane=(1.-.48*band)*(1.-smoothstep(1.,3.,abs(glancing.y+vSetPosition.y-2.4)));
      pane*=smoothstep(.14,.48,abs(r.x))*(1.-smoothstep(5.,13.,sideDist));
      outgoingLight+=roomLight*vec3(.125,.146,.177)*pane*(.23+.77*fresnel)*max(0.,n.y);
    }
    outgoingLight *= mix(vec3(1.29,1.336,1.34),mix(vec3(.807,.832,.88),vec3(.729,.753,.799),inside),max(0.,n.y));
    float haze = panelReflection(vSetPosition,r,.38);
    outgoingLight += roomLight*mix(vec3(.141,.124,.11),vec3(.055,.052,.044),inside)*haze;
  #endif
  vec3 reflected = vec3(.21,.237,.271)*glint + mix(vec3(.028,.028,.039),vec3(.013,.013,.018),inside)*ceiling;
  reflected += mix(vec3(.246,.203,.205),vec3(.159,.133,.131),inside)*fresnel*ceiling;
  outgoingLight += roomLight*finish*reflected;
#endif
vec3 spill=max(vec3(0.),outgoingLight-.707);
outgoingLight+=spill/(vec3(1.)+spill*3.35)-spill;
`

// Fade the local shadow map across its outer two metres. The baked occlusion
// remains visible all the way down the aisle, including in Performance mode.
const lights = ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity,',
  'directionalLightShadow.shadowIntensity*(1.-smoothstep(.34,.49,max(abs(vDirectionalShadowCoord[i].x-.5), abs(vDirectionalShadowCoord[i].y-.5)))),'
)

export function fadeShadows(material:Material) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
  }
  material.customProgramCacheKey = () => 'soft-boundary'
}

// A 12 samples/m contact map keeps distant furniture grounded, even when
// live shadows are disabled. It costs less than 1 MB for the whole floor.
export function lightExecutiveFloor(material:Material,boxes:readonly Box[]) {
  const scale=12, w=82*scale, h=70*scale
  const data=new Uint8Array(w*h).fill(255)
  for(const b of boxes) {
    if(b.kind==='floor'||b.ramp||b.y-b.h/2>1.38)continue
    const radius=b.label==='plant' ? .141 : .5
    const x0=b.x-b.w*radius, x1=b.x+b.w*radius, z0=b.z-b.d*radius, z1=b.z+b.d*radius
    const strength=b.kind==='desk' ? .36 : b.label==='partition' ? .237 : .58
    const falloff=b.kind==='desk' ? 4 : b.label==='plant' ? 32 : 11
    const startZ=Math.max(0,Math.floor((z0-1)*scale)), endZ=Math.min(h,(z1+1)*scale)
    const startX=Math.max(0,Math.floor((x0-371)*scale)), endX=Math.min(w,(x1-369)*scale)
    for(let j=startZ;j<endZ;j++)for(let i=startX;i<endX;i++) {
      const x=370+(i+.5)/scale, z=(j+.5)/scale
      const dx=Math.max(0,x0-x,x-x1), dz=Math.max(0,z0-z,z-z1)
      const ao=1.-strength*Math.exp(-falloff*(dx*dx+dz*dz))
      data[w*j+i]=Math.min(data[w*j+i],Math.round(ao*255))
    }
  }
  const map=new DataTexture(data,w,h,RedFormat)
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  material.addEventListener('dispose',()=>map.dispose())
  material.customProgramCacheKey=()=> 'upper-carpet'
  material.onBeforeCompile=shader=>{
    shader.uniforms.groundContact={value:map}
    shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vGround = (modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 vGround; uniform sampler2D groundContact;\n'+executive+
      shader.fragmentShader.replace('#include <lights_fragment_begin>',lights).replace('#include <opaque_fragment>', `
        vec2 plan=vGround.xz-vec2(370.,0.);
        float ambient=texture2D(groundContact,plan/vec2(82.,70.)).r;
        vec3 dye=vec3(.84,.96,1.07);
        if(plan.x<50. && plan.y<25.) dye=vec3(1.39,1.15,.92);
        if(abs(plan.x-62.)<9. && plan.y>49.) dye=vec3(.61,.81,.87);
        if(plan.x<27. && plan.y>47.) {
          // Staggered oak boards around a woven seating area. Both use
          // the same ground plane so a distant edge cannot flicker.
          float row=floor(plan.y*4.);
          float grain=fract(sin(row*8.37)*491.);
          vec2 tile=fract(vec2(plan.x/2.6+grain,plan.y*4.));
          vec2 edge=min(tile,1.-tile)*vec2(2.6,.25);
          float seam=smoothstep(.0,.012,min(edge.x,edge.y));
          dye=vec3(2.15,1.55,.95)*(.86+.27*grain)*(.86+.14*seam);
          vec2 q=abs(plan-vec2(11.,63.))-vec2(7.7,5.6);
          float rim=max(q.x,q.y);
          if(rim<0.) dye=mix(vec3(.49,.91,.94),vec3(1.85,1.7,1.37),1.-smoothstep(.03,.058,abs(rim+.22)));
        }
        outgoingLight *= dye*upperLighting(vGround,vec3(0.,1.,0.))*ambient;
        #include <opaque_fragment>
      `)
  }
}

const paper = `
  vec3 p = vSetPosition;
  if (p.x>=-9.1 && p.x<=21.1) {
    vec3 ray = normalize(cameraPosition-p);
    vec3 n = normalize(vSetNormal);
    vec3 r = reflect(-ray,n);
    float gloss = pow(1.-clamp(abs(dot(ray,n)),0.,1.),2.);
    float angle = clamp(r.y*.36+.44,.0,1.);
    outgoingLight *= mix(vec3(.74,.73,.726),vec3(.964,.95,.937),angle);
    outgoingLight += vec3(.178,.207,.245)*gloss*(.46+angle);
  }
`

const acoustic = `
  vec3 p = vSetPosition;
  if(p.x<22.) {
    vec3 extent = vec3(32.,6.,56.);
    vec3 uv = (p+vec3(10.,.08,14.))/extent;
    float ao = texture(roomDensity,uv).r;
    vec2 grid = ceilingGrid(p.xz);
    vec2 tile = (fract(grid)-.5)*vec2(.74,1.45);
    float bulb = max(0.,1.-5.4*dot(tile,tile));
    outgoingLight*=vec3(.97,.985,1.02)*(1.-min(.41,1.26*ao));
    outgoingLight+=vec3(.19,.164,.144)*bulb*bulb;
  }
`

// Bake two contact distances from the actual low triangles of the room.
// Thin chair feet get short shadows. Desktops occlude a much wider cone.
// Paint the result into the floor atlas once, including for Performance mode.
export function groundFurniture(equipment: Group, floor:Art['floor']) {
  if(!floor.map) return
  const scale=24, w=30*scale, h=32*scale
  const near=new Uint8Array(w*h), far=new Uint8Array(w*h)
  equipment.updateMatrixWorld(true)
  equipment.traverse(mesh=>{
    if(!(mesh instanceof Mesh) || !mesh.castShadow) return
    const {index,attributes:{position:p}}=mesh.geometry
    if(!index) return
    const a=new Vector3(),b=new Vector3(),c=new Vector3()
    for(let i=0;i<index.count;i+=3) {
      a.fromBufferAttribute(p,index.getX(i)).applyMatrix4(mesh.matrixWorld)
      if(a.y>.93 || a.y<-.02 || a.z>18.2) continue
      b.fromBufferAttribute(p,index.getX(i+1)).applyMatrix4(mesh.matrixWorld)
      c.fromBufferAttribute(p,index.getX(i+2)).applyMatrix4(mesh.matrixWorld)
      const height=Math.max(a.y,b.y,c.y)
      if(height>.93 || height<.003)continue
      const x0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)+9)*scale))
      const z0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)+14)*scale))
      const x1=Math.min(w,Math.ceil((Math.max(a.x,b.x,c.x)+9)*scale))
      const z1=Math.min(h,Math.ceil((Math.max(a.z,b.z,c.z)+14)*scale))
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z
      const det=bx*cz-bz*cx
      if(Math.abs(det)<1e-7) continue
      for(let j=z0;j<z1;j++) for(let k=x0;k<x1;k++) {
        const x=(k+.5)/scale-9-a.x,z=(j+.5)/scale-14-a.z
        const u=(x*cz-z*cx)/det, v=(z*bx-x*bz)/det
        if(u<0 || v<0 || u+v>1) continue
        far[j*w+k]=255
        if(height<.12)near[j*w+k]=255
      }
    }
  })
  function diffuse(data:Uint8Array,weight:number) {
    for(let z=0;z<h;z++) {
      const row=z*w
      for(let i=row+1;i<row+w;i++)data[i]+=weight*(data[i-1]-data[i])
      for(let i=row+w-2;i>=row;i--)data[i]+=weight*(data[i+1]-data[i])
    }
    for(let i=w;i<data.length;i++)data[i]+=weight*(data[i-w]-data[i])
    for(let i=data.length-w-1;i>=0;i--)data[i]+=weight*(data[i+w]-data[i])
  }
  diffuse(near,.56)
  diffuse(far,.854)
  const matte=document.createElement('canvas')
  matte.width=w
  matte.height=h
  const brush=matte.getContext('2d')!
  const pixels=brush.createImageData(w,h)
  for(let i=0;i<near.length;i++) pixels.data[i*4+3]=.43*near[i]+.198*far[i]
  brush.putImageData(pixels,0,0)
  const atlas=floor.map.image as HTMLCanvasElement
  const c=atlas.getContext('2d')!
  c.save()
  // World Z starts at -14 in this mask and -13.6 in the floor UVs.
  c.setTransform(atlas.width/30,0,0,atlas.height/55.6,0,-.4*atlas.height/55.6)
  c.drawImage(matte,0,0,30,32)
  c.restore()
  floor.map.needsUpdate=true
}

export function lightInterior({materials, floor, ceiling}: Art) {
  const field = lightVolume()
  const yarn = carpetWeave()
  function apply(material:Material, surface:string) {
    material.customProgramCacheKey = () => surface
    material.onBeforeCompile = shader => {
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vSetPosition = (modelMatrix * vec4(transformed,1.)).xyz;
        #ifdef USE_SKINNING
          vSetNormal = mat3(modelMatrix) * objectNormal;
        #else
          vSetNormal = mat3(modelMatrix) * normal;
        #endif
      `)
      shader.uniforms.roomDensity = { value:field }
      if (material===materials.glass || material===materials.print || material===ceiling) {
        const finish=material===materials.glass ? glass : material===ceiling ? acoustic : paper
        shader.fragmentShader=varying+panels+'uniform highp sampler3D roomDensity;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
        return
      }
      if(material===floor) shader.uniforms.carpetYarn={value:yarn}
      shader.fragmentShader = '#define '+surface+'\nuniform sampler2D carpetYarn;\n'+varying+panels+bounce+
        shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
          .replace('#include <opaque_fragment>',reflectance+'\n#include <opaque_fragment>')
    }
  }
  apply(materials.body,'PLASTIC')
  apply(materials.trim,'PLASTIC')
  apply(materials.oak,'LACQUER')
  apply(materials.fabric,'FELT')
  apply(materials.glass,'GLAZING')
  apply(materials.print,'PAPER')
  apply(ceiling,'ACOUSTIC')
  apply(floor,'CARPET')
  return { dispose(){ field.dispose(); yarn.dispose() } }
}
