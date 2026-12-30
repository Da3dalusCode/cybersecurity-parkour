import { CanvasTexture, SRGBColorSpace, MeshLambertMaterial, ShaderChunk } from 'three'
import { DATA_BOXES, DATA_TASKS, DATA_SPAWN } from './dataLayout'
import type { UV } from './geometry'

const atlasSize = 2048
export const rackLights=['#58deff','#61ffdd','#ffbb57']

function canvas(w:number,h:number) {
  const surface=document.createElement('canvas')
  surface.width=w
  surface.height=h
  return surface.getContext('2d')!
}

function image(c:CanvasRenderingContext2D) {
  const map=new CanvasTexture(c.canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

// Separate faceplates for storage, patching and compute. Pack every port,
// asset label, vent, wire and punched metal grille into one shared texture.
export function hallArt() {
  const c=canvas(atlasSize,atlasSize)
  let seed=31
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function crop(x:number,y:number,w:number,h:number):UV {
    return [(x+1)/atlasSize,1-(y+h-1)/atlasSize,(w-2)/atlasSize,(h-2)/atlasSize]
  }
  function rect(x:number,y:number,w:number,h:number,color:string|CanvasGradient|CanvasPattern) {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function letters(x:number,y:number,txt:string,size:number,color:string,center=false) {
    c.font='bold '+size+'px Arial, sans-serif'
    c.fillStyle=color
    c.textAlign=center?'center':'left'
    c.fillText(txt,x,y)
  }
  function metal(y:number,h:number,start:string,end:string){
    const gradient=c.createLinearGradient(0,y,0,y+h)
    gradient.addColorStop(0,start)
    gradient.addColorStop(1,end)
    return gradient
  }
  const holes=canvas(10,9)
  for(const [x,y] of [[3,2],[8,7]]) {
    holes.fillStyle='#050b12dc'
    holes.beginPath()
    holes.arc(x,y,2.1,0,Math.PI*2)
    holes.fill()
    holes.fillStyle='#b9d9f230'
    holes.fillRect(x-1,y+2,2,.65)
  }
  const mesh=c.createPattern(holes.canvas,'repeat')!
  function led(x:number,y:number){
    const color=rand()<.15?'#ffb54e':rand()<.13?'#4fcfff':'#66ff9a'
    rect(x-3,y-3,11,10,color+'29')
    rect(x,y,5,4,color)
    rect(x+1,y,3,2,'#ecfff4')
  }
  const panels:UV[]=[]
  for(let mode=0;mode<6;mode++){
    const start=mode*341
    panels.push(crop(start,0,340,1024))
    c.save()
    c.translate(start,0)
    rect(0,0,340,1024,'#090e14')
    for(const x of [2,312]){
      rect(x,0,26,1024,'#303945')
      for(let y=9;y<1024;y+=12)rect(x+9,y,8,7,'#12181f')
      rect(x+3,0,2,1024,'#495764')
    }
    for(let i=0;i<14;i++){
      const y=4+i*73
      const patch=mode%3===1 ? i%4<2 : mode===2 || mode===5 ? i<4 : i===1 || i===2
      const drives=!patch&&(mode%3===0 ? i<11 : rand()<.32)
      rect(21,y,298,70,metal(y,70,'#454f5a','#262d36'))
      rect(24,y+2,292,2,'#687381')
      rect(36,y+8,265,56,drives?'#060d13':'#242c34')
      if(!drives)rect(36,y+8,265,56,mesh)
      for(const x of [24,305]) {
        rect(x,y+24,10,20,'#181f26')
        rect(x+2,y+30,5,7,'#798086')
        rect(x+4,y+31,1,5,'#151f2b')
      }
      if(patch) {
        rect(38,y+9,264,29,'#89929d')
        rect(37,y+39,266,4,'#161f24')
        for(let k=0;k<16;k++) {
          const x=41+k*16+(k>=8?4:0)
          rect(x,y+16,13,15,'#060d11')
          rect(x+3,y+18,7,2,'#97744d')
          if(rand()<.66)led(x+4,y+32)
        }
        letters(42,y+56,'SW   '+(i+1),10,'#b9c2cd')
        for(let k=0;k<6;k++)rect(144+k*18,y+49,11,6,'#10151a')
        rect(247,y+46,48,13,'#ced3ce')
      }else if(drives){
        for(let k=0;k<8;k++){
          const x=39+k*33
          rect(x,y+10,30,53,metal(y+10,53,'#303946','#141e26'))
          rect(x+4,y+14,21,16,'#070e13')
          rect(x+6,y+16,17,11,mesh)
          rect(x+3,y+33,23,15,'#525f6e')
          rect(x+7,y+37,15,6,'#161b22')
          if(rand()<.65)led(x+9,y+52)
        }
      }else{
        rect(102,y+20,116,36,'#222932')
        rect(110,y+25,61,25,'#111922')
        rect(115,y+29,50,16,'#324f69')
        rect(120,y+33,30,3,'#94d7f1')
        rect(120,y+39,39,2,'#94d7f1')
        for(let j=0;j<3;j++)led(180+j*12,y+36)
      }
      if(!patch||i%2!==1)continue
      const tones=['#1583c7','#2491c8','#e19729','#307cad','#d45537','#47b8ba','#8471a8']
      const color=tones[(i+mode)%tones.length]
      for(let k=0;k<10;k++){
        const x=47+16*k+(k>7?4:0)
        const b=294-k*16-(k>7?4:0)
        const h=y-50
        const ink=(k<8?color:tones[mode])
        for(const [w,shade,shift] of [[9,'#10131caf',3],[6,ink,0],[1.4,'#e4f7ff5a',-1.2]] as const) {
          c.beginPath()
          c.moveTo(x,h)
          c.bezierCurveTo(x,h+61+shift,32+k*9,h+39+shift,46+k*7,h+75+shift)
          c.bezierCurveTo(60+k*5,h+122-k*3+shift,b,h+158-k*4+shift,b,h+73)
          c.lineWidth=w
          c.strokeStyle=shade
          c.stroke()
        }
        for(const [px,py] of [[x,h],[b,h+73]]){
          rect(px-5,py-3,10,10,'#adb4b9')
          rect(px-4,py,8,12,ink)
          rect(px-3,py+17,6,6,'#dbd5bc')
        }
      }
    }
    if(mode>2) {
      rect(0,0,340,1024,'#0c14218a')
      rect(0,0,340,1024,mesh)
      rect(0,0,340,1024,metal(0,1024,'#adc6dd15','#040b14a3'))
    }
    c.restore()
  }
  const vent=crop(0,1024,512,512)
  rect(0,1024,512,512,'#18232c')
  for(let y=1028;y<1534;y+=14)rect(2,y,508,8,metal(y,8,'#64717d','#2f3a44'))
  for(const x of [4,168,332,499])rect(x,1025,8,512,'#262f36')
  const flank=crop(512,1024,512,992)
  rect(512,1024,512,992,metal(1024,992,'#364351','#1d2733'))
  for(const y of [1054,1820]) {
    rect(553,y,431,151,'#222c37')
    rect(553,y,431,151,mesh)
  }
  for(const x of [524,1000]){
    rect(x,1034,3,968,'#111b22')
    rect(x+3,1034,2,968,'#435361')
    for(let y=1044;y<2000;y+=185)rect(x+5,y,6,5,'#717a84')
  }
  const warning=crop(0,1536,512,112)
  rect(0,1536,512,112,'#ffbf3e')
  c.save()
  c.beginPath()
  c.rect(0,1536,512,112)
  c.clip()
  c.fillStyle='#1c232c'
  for(let x=-128;x<512;x+=128){
    c.beginPath()
    c.moveTo(x,1648)
    c.lineTo(x+72,1536)
    c.lineTo(x+136,1536)
    c.lineTo(x+64,1648)
    c.fill()
  }
  c.restore()
  const fan=crop(0,1650,360,360)
  rect(0,1650,360,360,'#232a30')
  c.save()
  c.translate(180,1830)
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    c.fillStyle='#4d5965'
    c.beginPath()
    c.ellipse(0,85,31,75,.38,0,2*Math.PI)
    c.fill()
  }
  c.lineWidth=4
  for(let i=0;i<10;i++){
    c.strokeStyle='#15202a'
    c.beginPath()
    c.arc(0,0,38+i*14,0,2*Math.PI)
    c.stroke()
    c.rotate(Math.PI/5)
    rect(-2,0,4,164,'#1b2730')
  }
  c.restore()
  let count=0
  const signs=new Map<string,UV>()
  function sign(title:string,bg='#203240',fg='#fcfaf0') {
    const key=title+bg+fg
    const previous=signs.get(key)
    if(previous)return previous
    const x=1024+256*(count%4),y=1024+80*Math.floor(count/4)
    count++
    rect(x,y,256,80,bg)
    const size=Math.min(55,384/Math.max(2,title.length))
    letters(x+128,y+40+size*.35,title,size,fg,true)
    const area=crop(x,y,256,80)
    signs.set(key,area)
    return area
  }
  return {map:image(c),panels,flank,warning,vent,fan,sign}
}

// Grout and reflected fittings are shaded in metres, so the perspective and
// highlight positions agree with the rack room even on the lower render tier.
const floorFinish = `
  vec2 tile=vTile.xz;
  vec2 delta=abs(fract((tile-vec2(190.,-8.))/.6+.5)-.5);
  vec2 aa=clamp(fwidth(tile/.6),.002,.45);
  vec2 edge=(1.-smoothstep(vec2(.001),aa+.007,delta))*min(vec2(1.),.014/aa);
  float joint=max(edge.x,edge.y);
  outgoingLight*=vec3(.73,.782,.84)*(1.-joint*.62);
  vec3 viewRay=normalize(vTile-cameraPosition);
  float reach=4.08/max(.01,-viewRay.y);
  vec2 hit=tile+viewRay.xz*reach;
  vec2 grid=abs(mod(hit-vec2(198.,0.)+vec2(5.,2.4),vec2(10.,4.8))-vec2(5.,2.4));
  float lens=abs(grid.x-1.04);
  float clarity=smoothstep(.08,.39,-viewRay.y)*smoothstep(189.,194.,hit.x)*
    (1.-smoothstep(222.,226.,hit.x))*(1.-smoothstep(61.,65.,hit.y))*smoothstep(-8.,-4.,hit.y);
  float core=(1.-smoothstep(.035,.68,lens))*(1.-smoothstep(.81,1.66,grid.y));
  float glow=1.-smoothstep(0.,2.7,length(grid));
  outgoingLight+=(.70*core+.2*glow)*clarity*diffuseColor.rgb*
    vec3(.96,1.04,1.13)*(1.-.54*joint);
`

export function raisedFloor(){
  const c=canvas(1152,2304)
  c.setTransform(32,0,0,32,-190*32,8*32)
  const rect=(x:number,z:number,w:number,d:number,color:string|CanvasGradient)=>{
    c.fillStyle=color
    c.fillRect(x-w/2,z-d/2,w,d)
  }
  rect(208,28,36,72,'#8e969c')
  const colors=['#627c90','#667e93','#60798e','#617b90']
  let s=34982
  for(let x=0;x<60;x++)for(let z=0;z<120;z++){
    s=(s*16807)%2147483647
    rect(190.3+.6*x,-7.7+.6*z,.625,.625,colors[s%4])
  }
  const aisles=[198,208,218]
  for(const [i,x] of aisles.entries()){
    const lane=rackLights[i]
    for(const side of [-1,1]){
      const edge=x+side*2.25
      for(const [z,len] of [[5,8],[24,16],[48.5,21]]){
        rect(edge,z,.117,len,lane)
        rect(edge+.17*side,z,.052,len,'#f2d27b')
        for(let j=-len/2+.4;j<len/2;j+=.8){
          rect(edge+.335*side,z+j,.16,.38,'#79848b')
          for(let k=-4;k<=4;k++)rect(edge+.335*side,z+j+k*.037,.134,.023,'#4b5b62')
        }
      }
    }
    for(let z=-4.8;z<64;z+=4.8){
      const light=c.createRadialGradient(x,z,0,x,z,4.3)
      light.addColorStop(0,'#edfbff57')
      light.addColorStop(1,'#d4e8ff00')
      rect(x,z,8.6,8.6,light)
    }
  }
  for(const door of [195.075,200.925]){
    for(let i=1;i<=12;i++)rect(door,-1.12,i*.079+.15,2.25+i*.059,'#14273d12')
  }
  for(const [i,goal] of DATA_TASKS.entries()){
    const [x,,z]=i?DATA_TASKS[i-1].point:DATA_SPAWN
    const dx=goal.point[0]-x,dz=goal.point[2]-z
    c.save()
    c.translate(x,z)
    c.rotate(Math.atan2(-dx,dz))
    const distance=Math.hypot(dx,dz)
    for(let j=1.7;j<distance-.8;j+=3.8){
      c.fillStyle='#e0faffdf'
      for(const off of [0,.34]){
        c.beginPath()
        c.moveTo(-.39,j+off)
        c.lineTo(0,j+.25+off)
        c.lineTo(.39,j+off)
        c.lineTo(.39,j+.18+off)
        c.lineTo(0,j+.43+off)
        c.lineTo(-.39,j+.18+off)
        c.fill()
      }
    }
    c.restore()
  }
  for(const box of DATA_BOXES){
    if(box.kind==='floor'||box.kind==='low')continue
    const {x,z,w,d}=box
    for(let i=1;i<=10;i++){
      const blur=i*.014+i*i*.009
      rect(x,z,w+blur*2,d+blur*2,'rgba(4,14,29,'+.122/Math.sqrt(i)+')')
    }
    rect(x,z,w+.086,d+.086,'#0e1d2e60')
    if(box.label==='rackRow'){
      // Bake the coloured falloff of each under-rack light into the same
      // atlas as the cabinet shadows. Keep openings between banks unlit.
      for(const sign of [-1,1]){
        const edge=x+sign*w/2
        const spill=c.createLinearGradient(edge,0,edge+sign*.96,0)
        const hue=rackLights[x<203?0:x<213?1:2]
        spill.addColorStop(0,hue+'ce')
        spill.addColorStop(.18,hue+'69')
        spill.addColorStop(1,hue+'00')
        rect(edge+sign*.48,z,.96,d-.12,spill)
      }
    }
  }
  const material=new MeshLambertMaterial({map:image(c)})
  material.customProgramCacheKey=()=> 'raised-floor'
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vTile;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vTile=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    const shadows=ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity,',
      'directionalLightShadow.shadowIntensity*(1.-smoothstep(.33,.49,max(abs(vDirectionalShadowCoord[i].x-.5), abs(vDirectionalShadowCoord[i].y-.5)))),')
    shader.fragmentShader='varying vec3 vTile;\n'+shader.fragmentShader
      .replace('#include <lights_fragment_begin>',shadows)
      .replace('#include <opaque_fragment>',floorFinish+'\n#include <opaque_fragment>')
  }
  return material
}
