import { CanvasTexture, MeshLambertMaterial, SRGBColorSpace } from 'three'
import type { UV, Finishes } from './geometry'
import type { Art } from './finishes'
import { ROOF_BOXES } from './roofLayout'
import { fadeShadows } from './lighting'

export const tau = Math.PI*2
export function sequence(seed:number) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export function canvas(w:number,h:number) {
  const surface=document.createElement('canvas')
  surface.width=w
  surface.height=h
  return surface.getContext('2d')!
}
export function tex(c:CanvasRenderingContext2D) {
  const texture=new CanvasTexture(c.canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=4
  return texture
}

const colors={navy:'#20384a',salmon:'#e36b45',pine:'#215c56',gold:'#e5a147',paper:'#fff7e6'}
function signage(){
  const c=canvas(1024,2048)
  const { navy,salmon,pine,gold,paper }=colors
  const data=[
    ['XCELTEK','OFFICE PARK   /   ROOF',navy,gold],
    ['SKY TERRACE','TEAM LUNCH     /     12:30',pine,'#a8d7bd'],
    ['SERVICE DECK','FACILITIES     /     HVAC  02',salmon,paper],
    ['WIND SENSOR','WEATHER STATION     •     04',navy,'#b3d4e1'],
    ['CHILLER    02','COOLING PLANT     •     WEST',navy,gold],
    ['SOLAR    01','GENERATION     /     kWh',pine,'#a7dab2'],
    ['ELEVATORS','1 LOBBY    2 EXECUTIVE    3 ROOF    4 SERVERS    5 CYTEK',navy,paper],
    ['SUMMIT','RESEARCH PARK',navy,gold],
    ['A / C   RESET','OFFICE      •      MAIN  LOOP','#294747','#b7eac4'],
    [],
    ['CAUTION','LOW PIPE     /     KEEP CLEAR',salmon,paper],
    [],
    ['A / C','OFFICE    •    NORTH',navy,paper],
    [],
    ['0 8  4 6 2','TOTAL     /     kWh','#294747','#a1f6c8'],
    [],
    ['NORTH ROOF','SERVICE WALK     •     WATER TANKS',navy,'#87dcca'],
    ['ELEVATORS','GARDEN WALK     •     SOUTH ROOF',pine,gold],
    ['RAINWATER','COLLECTION     /     NON-POTABLE',pine,'#9edaba'],
    ['76 %   FULL','RESERVE     /     08 850 L','#244049','#9fecc8'],
    ['UPLINK    03','NETWORK     /     SIGNAL CHECK',navy,gold],
    ['ANTENNAS','RADIO     /     NORTH DECK',navy,'#88d5ea'],
    ['BEACON','WEST TOWER     /     LAMP TEST','#af432f',paper],
    ['GLASSHOUSE','ROOF GARDEN     /     EST. 2018',pine,'#d9e7b4'],
    ['ROOF VENTS','GLASSHOUSE     /     VENTILATION',pine,'#a3dfbe'],
    ['IRRIGATION','GARDEN     /     ZONE 01',pine,gold],
    ['LOW TRAY','CABLES     /     KEEP CLEAR','#ad4a2b',paper],
    ['GARDEN','STAIRS  ›     /     LOWER ROOF',pine,'#ccdc9b'],
    ['BASIL','HERB BEDS     /     01',pine,'#c5e5a5'],
    ['SAGE','HERB BEDS     /     02',pine,'#c5e5a5'],
    ['WATER LEVEL','STORAGE     /     02',navy,gold],
    ['SIGNAL   98%','ANTENNA     /     ACTIVE','#294747','#9de4be'],
  ]
  const labels:UV[]=[]
  for(let i=0;i<data.length;i++){
    const [large,small,bg,accent]=data[i]
    if(!large)continue
    const x=(i%2)*512,y=Math.floor(i/2)*128
    c.save()
    c.translate(x,y)
    c.fillStyle=bg;c.fillRect(0,0,512,128)
    c.fillStyle=accent;c.fillRect(12,13,7,102)
    c.fillStyle=paper;c.font='bold 56px Arial'
    c.fillText(large,41,67,450)
    c.fillStyle=accent;c.font='bold 23px Arial'
    c.fillText(small,44,105,446)
    c.restore()
    labels[i]=[(x+2)/1024,1-(y+126)/2048,508/1024,124/2048]
  }
  // Use the spare half column for a sandwich board in the dining area.
  c.save()
  c.translate(768,512)
  c.fillStyle='#25504c';c.fillRect(-248,2,496,508)
  c.strokeStyle='#9fc3aa';c.lineWidth=3
  c.strokeRect(-179,14,358,484)
  c.textAlign='center'
  c.fillStyle='#f4d889';c.font='bold 31px Arial'
  c.fillText('X C E L T E K',0,60)
  c.font='bold italic 48px Georgia'
  c.fillStyle=paper;c.fillText('Sky Terrace',0,117,328)
  c.save();c.translate(0,198);c.rotate(-.08)
  c.fillStyle='#f7b550'
  c.beginPath();c.roundRect(-94,-43,188,96,7);c.fill()
  c.fillStyle='#dd6549';c.fillRect(-96,-1,192,27)
  c.fillStyle='#8ebb65';c.fillRect(-102,-27,204,19)
  c.fillStyle='#ffdd95'
  c.beginPath();c.roundRect(-100,-68,200,53,[52,52,9,9]);c.fill()
  c.fillStyle=paper
  for(let j=0;j<8;j++)c.fillRect(-60+j*16,-44+4*(j%2),8,3)
  c.restore()
  c.fillStyle='#f4d889';c.font='bold 43px Arial';c.fillText('TEAM LUNCH',0,318,319)
  c.fillStyle=paper;c.font='italic 48px Georgia';c.fillText('12:30 pm',0,383)
  c.font='bold 28px Arial';c.fillText('RESERVE HERE',0,458)
  c.restore()
  labels[9]=[579/1024,1033/2048,378/1024,494/2048]
  return {map:tex(c),labels}
}

function hardscape(deck:boolean) {
  // One drawing for the paving and inlaid wayfinding. The shadow under each
  // object is derived from the same footprint that stops the controller.
  const side=deck?1024:2048
  const c=canvas(side,side)
  const random=sequence(4381)
  c.save()
  c.scale(side/45,side/48)
  c.translate(-110,10)
  function rect(x:number,z:number,w:number,d:number,color:string){
    c.fillStyle=color;c.fillRect(x,z,w,d)
  }
  function hatch(x:number,z:number,w:number,d:number,tone:string){
    c.save()
    c.beginPath();c.rect(x,z,w,d);c.clip()
    c.lineWidth=.108;c.strokeStyle=tone
    for(let n=-d;n<w;n+=.358){
      c.beginPath();c.moveTo(x+n,z);c.lineTo(x+n+d,z+d);c.stroke()
    }
    c.restore()
  }
  rect(110,-10,45,48,deck?'#575858':'#8e8d87')
  const dx=deck?1.5:1.15,dz=deck?.94:1.15
  for(let x=110;x<155;x+=dx)for(let z=-10;z<38;z+=dz){
    const k=random()
    const fill=deck?(k<.5?'#989891':'#999896'):(k<.5?'#d6cec2':'#d3cbbf')
    rect(x+.007,z+.007,dx-.014,dz-.014,fill)
    rect(x+.01,z+.011,dx-.01,.018,'#f9f7ee75')
    rect(x+.005,z+.01,.01,dz-.02,'#f8f5e363')
    if(deck)for(const a of [.047,dx-.047])for(const b of [.048,dz-.048]){
      rect(x+a,z+b,.042,.042,'#6b6b68')
    }
    if(k<.22)rect(x+.024,z+.023,dx-.045,dz-.051,'#7a695410')
  }
  if(!deck){
    const teak=(x0:number,z0:number,w:number,d:number)=>{
      rect(x0,z0,w,d,'#876345')
      for(let j=0;j<w;j+=.18) {
        const length=3+random()
        for(let z=z0;z<z0+d;){
          const step=Math.min(z===z0?length*random()+.21:length,z0+d-z)
          const f=.63*random()
          rect(x0+j,z+.01,.162,step-.018,f<.19?'#c98e60':f<.44?'#ca9871':'#dfac7c')
          rect(x0+j,z+.01,.018,step-.018,'#ffeec859')
          for(let i=0;i<6;i++)rect(x0+j+.146*random(),z+step*random()*.2,.009,step*.7,'#6441271d')
          z+=step
        }
      }
      for(const x of [x0,x0+w])rect(x-.047,z0,.095,d,'#665445')
      for(const z of [z0,z0+d])rect(x0,z-.047,w,.095,'#665445')
    }
    teak(113.41,-.47,9.18,10.88)
    teak(123.53,7.86,9,11.18)
    for(const z of [18.06,-.66]){
      rect(113.41,z,9.18,.113,'#c18e40')
      rect(113.41,z+.16,9.18,.024,'#f7eecb')
    }
    // Tint the sheltered areas so the shade remains legible on low settings.
    for(const [x,z] of [[118,4.96],[128.05,13.4]]){
      const shade=c.createRadialGradient(x,z,.95,x,z,6.69)
      shade.addColorStop(0,'#1f263726');shade.addColorStop(.7,'#22334921');shade.addColorStop(1,'#22374400')
      c.fillStyle=shade;c.fillRect(x-7,z-7,14,14)
    }
    for(const x of [143.51,148.56]){
      rect(x,-.49,.122,20.6,'#fcf4da')
      for(let i=0;i<37;i++)rect(x+.2,i*.53,.039,.18,'#826341')
    }
    for(const z of [10.47,16.9]){
      rect(144.01,z,3.98,.36,'#726b53')
      hatch(144.01,z,3.98,.36,'#ffd16a')
    }
    // Drained gravel bands along the long parapet.
    for(const x of [110,154.57]){
      rect(x,-10,.43,48,'#969690')
      for(let i=0;i<3800;i++)rect(x+random()*.4,48*random()-10,.052,.04,i%2?'#bcc1b6':'#747874')
    }
    for(const z of [-9.71,19.65]){
      rect(110,z,45,.17,'#60635d')
      for(let i=0;i<452;i++)rect(110+.1*i,z,.042,.17,'#abad9a')
    }
  }else{
    for(const z of [29.45,34.05])rect(116,z,30.75,.125,'#f6c356')
    rect(143.36,27.2,.13,3.09,'#f6c356')
    rect(148.58,27.2,.13,5,'#f6c356')
    for(const x of [126.4,130.78,138.83,143]){
      rect(x,30.2,.43,3.07,'#575852')
      hatch(x,30.2,.43,3.07,'#f4bc44')
    }
  }
  for(const b of ROOF_BOXES){
    if(b.z<-10.2||b.label==='floor'||Math.abs(b.y-b.h*.5-(deck?1.44:0))>.03)continue
    if(!deck&&['landing','bridge','serviceDeck'].includes(b.label!))continue
    const x=b.x-b.w*.5,z=b.z-b.d*.5
    for(let j=1;j<=6;j++){
      const k=.013*j*j
      c.fillStyle=j<3?'#2e222c2f':'#2d233510'
      c.beginPath();c.roundRect(x-k,z-k,b.w+2*k,b.d+2*k,k);c.fill()
    }
  }
  c.restore()
  const pixels=c.getImageData(0,0,side,side)
  for(let i=0;i<pixels.data.length;i+=4) {
    const n=(random()-.5)*(deck?19:16)
    pixels.data[i]+=n;pixels.data[i+1]+=n;pixels.data[i+2]+=n
  }
  c.putImageData(pixels,0,0)
  return tex(c)
}

export function roofFinishes(art:Art) {
  const sign=signage()
  // Indoor materials contain a volume defined only inside the main floor.
  const surface=new MeshLambertMaterial({vertexColors:true})
  const mats:Finishes={
    ...art.materials,
    body:surface,trim:surface,
    oak:new MeshLambertMaterial({vertexColors:true,map:(art.materials.oak as MeshLambertMaterial).map}),
    fabric:new MeshLambertMaterial({vertexColors:true,map:(art.materials.fabric as MeshLambertMaterial).map}),
    signage:new MeshLambertMaterial({map:sign.map}),
    print:art.materials.print,
  }
  const paving=new MeshLambertMaterial({map:hardscape(false),vertexColors:true})
  const deck=new MeshLambertMaterial({map:hardscape(true),vertexColors:true})
  for (const material of [surface,mats.oak,mats.fabric,mats.signage,paving,deck])fadeShadows(material)
  return { mats, signs:sign.labels, paving,deck }
}

export type RoofPaint=ReturnType<typeof roofFinishes>
