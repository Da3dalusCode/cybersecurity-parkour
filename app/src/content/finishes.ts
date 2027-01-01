import {
  CanvasTexture, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'
import type { Finishes, UV } from './geometry'
import { BOXES, DAIS } from './layout'
import { PERFECT_FAR, PERFECT_NEAR } from '../game/rush'
import { wingArt } from './wingArt'

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
function texture(c: CanvasRenderingContext2D, repeat = false) {
  const t = new CanvasTexture(c.canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping
  return t
}
function randomSource(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223
    return (seed >>> 0) / 4294967296
  }
}

function oak() {
  const w=768, h=384, c=surface(w,h)
  const random=randomSource(89)
  const data=c.createImageData(w,h)
  const row=new Float32Array(h)
  for(let i=0;i<h;i++) row[i]=random()-.5
  // Thin medullary rays cross a slower wave in the veneer. The two
  // wavelengths wrap around the ends of a sheet.
  for(let j=0;j<h;j++){
    const v=j*Math.PI*2/h
    for(let i=0;i<w;i++) {
      const u=i*Math.PI*2/w
      const t=j+2.52*Math.sin(3*v+u)+.49*Math.sin(8*v+4*u)
      const y=(Math.floor(t)+h)%h, k=t-Math.floor(t)
      const pore=(1-k)*row[y]+k*row[(y+1)%h]
      const dark=Math.max(0,Math.sin(t*.3927+.25*Math.cos(v*16)))
      const tint=4*Math.sin(t*.14726)+20*pore-9*dark*dark+(random()-.5)*8
      const idx=(j*w+i)*4
      data.data[idx]=249+tint
      data.data[idx+1]=244+1.17*tint
      data.data[idx+2]=240+1.38*tint
      data.data[idx+3]=255
    }
  }
  c.putImageData(data,0,0)
  c.fillStyle='#98644d28'
  for(let i=0;i<1900;i++) c.fillRect(random()*w,random()*h,1.5+random()*11,.45+random()*.75)
  return texture(c,true)
}

// A single sample gives carpet pile (red) or stone aggregate (green).
// The surface map stores scale and colour separately across the whole level.
export function carpetWeave() {
  const c=surface(1024,1024)
  const pixels=c.createImageData(1024,1024)
  const random=randomSource(512)
  for (let row=0; row<8; row++) for (let col=0; col<8; col++) {
    const cross=(row+col)%2===0
    const base=128+(random()-.5)*21
    let broad=0
    for (let i=0; i<128; i++) {
      if (i%6===0) broad=(random()-.5)*41
      const yarn=base+broad+(random()-.5)*58
      let tuft=0
      for (let j=0; j<128; j++) {
        tuft=tuft*.68+(random()-.5)*33
        const shade=i===0 || j===0 ? -43 : i===1 || j===1 ? 13 : 0
        const sample=yarn+tuft+shade+(random()-.5)*85
        const idx=((row*128+(cross ? i : j))*1024+col*128+(cross ? j : i))*4
        pixels.data[idx]=sample
        pixels.data[idx+1]=128+(random()-.5)*160
        pixels.data[idx+3]=255
      }
    }
  }
  c.putImageData(pixels,0,0)
  const map=new CanvasTexture(c.canvas)
  map.wrapS=map.wrapT=RepeatWrapping
  map.anisotropy=4
  return map
}

function felt() {
  const c=surface(256,256)
  const data=c.createImageData(256,256)
  const random=randomSource(718)
  for(let i=0;i<data.data.length;i+=4){
    const x=(i/4)%256, y=Math.floor(i/1024)
    const weave=.5+.5*Math.sin((x+2*y)*Math.PI*.5)
    const fleck=216+14*weave+(random()-.5)*43
    data.data[i]=data.data[i+1]=data.data[i+2]=fleck
    data.data[i+3]=255
  }
  c.putImageData(data,0,0)
  return texture(c,true)
}

function southFloor(c:CanvasRenderingContext2D,random:()=>number) {
  // Honed quartz with sand-coloured grout and a woven waiting-room rug.
  c.fillStyle='#99897d'
  c.fillRect(-9,18,20,24)
  const stone=['#c5b6a5','#c7b8aa','#c4b6a7','#c9b9aa']
  for(let i=0;i<20;i++) for(let j=0;j<16;j++) {
    c.fillStyle=stone[Math.floor(random()*4)]
    c.fillRect(-9+i+.009,18+j+.009,.981,.981)
  }
  c.fillStyle='#787880'
  c.fillRect(11,18,10,24)
  c.fillStyle='#4e6061'
  c.fillRect(2.39,25.69,3.43,4.37)
  c.fillStyle='#788a88'
  c.fillRect(2.52,25.82,3.17,4.11)
  c.fillStyle='#b4a68e'
  c.fillRect(2.59,25.89,3.03,3.97)
  c.fillStyle='#586c70'
  c.fillRect(2.635,25.935,2.94,3.88)
  for(let i=0;i<38;i++) {
    c.fillStyle=i%3===0 ? '#718387' : '#607479'
    c.fillRect(2.639,25.95+i*.101,2.93,.071)
  }

  // The saw cuts and worn floor paint are part of the same floor atlas.
  c.save()
  c.beginPath()
  c.rect(-9,25.1,7.61,16.9)
  c.rect(-1.39,33.1,12.39,8.9)
  c.clip()
  c.fillStyle='#827f7b'
  c.fillRect(-9,25,20,17)
  const slab=['#b8b5af','#b7b4ae','#b3b1ab','#b8b5b0']
  for(let i=0;i<8;i++) for(let j=0;j<6;j++) {
    c.fillStyle=slab[Math.floor(random()*slab.length)]
    c.fillRect(-9+2.5*i,25+3*j,2.478,2.979)
  }
  c.strokeStyle='#dcab50'
  c.lineWidth=.085
  c.beginPath()
  c.moveTo(-8.045,25.1)
  c.lineTo(-8.045,36.945)
  c.lineTo(4.6,36.945)
  c.moveTo(-5.053,25.1)
  c.lineTo(-5.053,34.055)
  c.lineTo(4.6,34.055)
  c.stroke()
  for(let i=0;i<2;i++){
    const x=i===0 ? -8.031 : -5.361
    c.fillStyle='#514d46'
    c.fillRect(x,25.175,.29,.95)
    for(let k=0;k<3;k++) {
      c.fillStyle='#deaa4b'
      c.beginPath()
      const z=25.185+.291*k
      c.moveTo(x,z)
      c.lineTo(x+.29,z+.19)
      c.lineTo(x+.29,z+.335)
      c.lineTo(x,z+.145)
      c.fill()
    }
  }
  for(let i=0;i<24500;i++) {
    c.fillStyle=i%2===1 ? '#584f461c' : '#fffff329'
    c.fillRect(-9+random()*20,25+random()*17,.03+random()*.037,.041)
  }
  c.restore()
  c.fillStyle='#75767a'
  c.fillRect(4.6,33.1,6.4,4.8)
  for(let i=0;i<63;i++) {
    const x=4.65+i*.1
    c.fillStyle='#5f6165'
    c.fillRect(x,33.12,.025,4.76)
    c.fillStyle='#8e9091'
    c.fillRect(x+.024,33.12,.018,4.76)
  }
  for(const z of [33.236,37.7]) {
    c.fillStyle='#e0b455'
    c.fillRect(4.614,z,6.382,.07)
  }
}

// The gold ticks teach the timing for the opening sprint to the printer.
// Use the controller's window measured from the near edge of each desk.
function salesFloor(c:CanvasRenderingContext2D){
  c.fillStyle='#687981'
  c.fillRect(-5.25,-6,12.75,17.65)
  // Woven bays under each bank of desks. The fine outer braid curves
  // around the back of the starting mat, leaving its timing ticks intact.
  for(const b of BOXES) if(b.label==='desk'){
    c.beginPath()
    c.roundRect(-4.4,b.z-1.22,8.8,3.88,.59)
    c.fillStyle='#425f6c'
    c.fill()
    c.strokeStyle='#94a398'
    c.lineWidth=.055
    c.stroke()
  }
  for(const [i,color] of ['#193448','#9e6957','#d5935d','#223b50'].entries()){
    const width=1.34-i*.076
    c.beginPath()
    c.roundRect(-width,-5.99,2*width,18.37+width,width-.61)
    c.fillStyle=color
    c.fill()
  }
  c.beginPath()
  c.roundRect(-1.06,-5.98,2.12,19.43,.34)
  c.fillStyle='#2c5260'
  c.fill()
  c.strokeStyle='#345f69'
  c.lineWidth=.175
  for(let i=0;i<46;i++){
    const z=-5.59+i*.4
    c.beginPath()
    c.moveTo(-.62,z+.21)
    c.lineTo(0,z)
    c.lineTo(.62,z+.21)
    c.stroke()
  }
  for(const sign of [-1,1]){
    c.fillStyle='#66b2aa'
    c.fillRect(sign*.953-.052,-5.57,.104,18.56)
    c.fillStyle='#f2d6ad'
    c.fillRect(sign*.84-.024,-5.57,.048,18.56)
    for(const b of BOXES){
      if(b.label!=='desk')continue
      const edge=b.z+b.d/2
      c.fillStyle='#ffbe47'
      c.fillRect(sign*.832-.176,edge+PERFECT_NEAR,.352,PERFECT_FAR-PERFECT_NEAR)
      for(const [i,tint] of ['#f39355','#d65c3d'].entries()){
        c.fillStyle=tint
        c.fillRect(sign*.832-.176,edge+PERFECT_FAR+.09+.19*i,.352,.112)
      }
    }
  }
}

// Inlaid bands repeat the colours from the copy room print. These are
// painted into the existing floor map so they receive the same baked shadows.
function rugs(c:CanvasRenderingContext2D){
  function woven(x:number,z:number,w:number,d:number,tint:string,edge:string) {
    const bands:[number,string][]=[[0,'#243444'],[.06,edge],[.13,'#203448'],[.19,'#dfb473'],[.25,tint]]
    for(const [inset,color] of bands) {
      c.fillStyle=color
      c.beginPath()
      c.roundRect(x-w/2+inset,z-d/2+inset,w-inset*2,d-inset*2,.48-inset)
      c.fill()
    }
    for(const a of [-1,1]) for(const b of [-1,1]){
      c.save()
      c.translate(x+a*w/2,z+b*d/2)
      c.scale(-a,-b)
      if(d<2)c.scale(.68,.68)
      for(const [i,color] of ['#ddaf77',edge,'#f1d4a9'].entries()){
        c.beginPath()
        c.arc(.35,.35,.24+i*.123,0,Math.PI/2)
        c.strokeStyle=color
        c.lineWidth=.069
        c.stroke()
      }
      c.restore()
    }
  }
  woven(-6.52,12.72,4.32,5.81,'#295763','#7ac0ac')
  woven(16.5,9.02,6.36,10.57,'#34596a','#5fabb1')
  woven(17.06,-12.23,4.78,1.30,'#87493d','#db6c4e')

  // The first print job goes west to the studio and the second goes east
  // to the kitchen. Leave both continuations visible at the copier.
  c.lineCap='butt'
  for(const [i,width] of [2.64,2.51,2.35,2.17].entries()){
    for(const dir of [-1,1]){
      c.save()
      c.scale(dir,1)
      c.beginPath()
      c.moveTo(0,-5.98)
      c.lineTo(0,-9.56)
      c.arc(1.82,-9.56,1.82,Math.PI,1.5*Math.PI)
      c.lineTo(dir===1?6.6:9,-11.38)
      c.strokeStyle=['#223b50','#bd7454',dir===1?'#7eb5a5':'#eda84b','#365563'][i]
      c.lineWidth=width
      c.stroke()
      c.restore()
    }
  }
  c.fillStyle='#365563'
  c.fillRect(-1.79,-13.6,3.58,3.32)
}

// One UV layout for the ground, ramp and platform. Contact and bounce light
// are painted once from the physical footprints, not recomputed each frame.
function carpet() {
  const c = surface(1024, 2048)
  const random = randomSource(54)
  c.fillStyle = '#938c89'
  c.fillRect(0, 0, 1024, 2048)
  c.scale(1024 / 30, 2048 / 55.6)
  c.translate(9, 13.6)
  c.fillStyle = '#54405635'
  c.fillRect(11, 3, 10, 15)
  c.fillStyle = '#22364522'
  c.fillRect(8, 9.5, 3, 6)
  salesFloor(c)
  southFloor(c,random)
  // Vinyl in the kitchen, with fine grout and scattered flecks.
  c.fillStyle = '#efd4ae'
  c.fillRect(6.6, -13.6, 14.4, 7.6)
  for(let i=0;i<24;i++)for(let j=0;j<13;j++){
    c.fillStyle=(i+j)%2 ? '#ceb295' : '#efd4ae'
    c.fillRect(6.6+.6*i,-6-.6*(j+1),.6,.6)
    if(i>0 && j>0) {
      const x=6.6+.6*i,z=-6-.6*j
      c.fillStyle='#426763'
      c.beginPath()
      c.moveTo(x-.092,z)
      c.lineTo(x,z-.092)
      c.lineTo(x+.092,z)
      c.lineTo(x,z+.092)
      c.fill()
    }
  }
  c.fillStyle = '#56504724'
  for (let i = 0; i < 24; i++) c.fillRect(6.6 + .6*i, -13.6, .015, 7.6)
  for (let i = 0; i < 13; i++) c.fillRect(6.6, -6 - .6*i, 14.4, .015)
  for (let i = 0; i < 6500; i++) c.fillRect(6.6 + random()*14.4, -13.6 + random()*7.6, .02, .018)
  rugs(c)
  for (const x of [-9, 21]) {
    const sign = x < 0 ? 1 : -1
    const wash = c.createLinearGradient(x, 0, x + 7 * sign, 0)
    wash.addColorStop(0, '#fffbf032')
    wash.addColorStop(1, '#fff9dd00')
    c.fillStyle = wash
    c.fillRect(x < 0 ? x : x - 7, -13.6, 7, 55.6)
  }
  c.fillStyle = '#221c3213'
  for (const b of BOXES) {
    if (b.x>22 || b.kind === 'floor' || b.ramp || b.label==='tier' || b.y - b.h / 2 > 1.29) continue
    const times = b.kind === 'wall' ? 6 : b.kind==='desk' || b.label==='staff' ? 3 : 5
    for (let i = 1; i <= times; i++) {
      const spread = i * i * .012
      c.fillRect(b.x - b.w / 2 - spread, b.z - b.d / 2 - spread, b.w + spread*2, b.d + spread*2)
    }
  }
  return texture(c)
}

function ceiling() {
  const c = surface(512, 512)
  const random = randomSource(27)
  c.fillStyle = '#625856'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 64, y = j * 64
    c.fillStyle = '#aaa3a3'
    c.fillRect(x+1, y+1, 62, 62)
    c.fillStyle = '#948888'
    c.fillRect(x+2, y+2, 61, 61)
    c.fillStyle = '#7d7575'
    for (let k = 0; k < 80; k++) c.fillRect(x + 3 + 59 * random(), y + 3 + 59 * random(), .9, .7)
  }
  for (let i=0; i<2; i++) for (let j=0; j<2; j++) {
    const glow = c.createRadialGradient(128+i*256,128+j*256,0,128+i*256,128+j*256,125)
    glow.addColorStop(0,'#fff0de41')
    glow.addColorStop(1,'#fff9ed00')
    c.fillStyle = glow
    c.fillRect(256*i,256*j,256,256)
  }
  const t = texture(c, true)
  t.repeat.set(4.5, 5)
  return t
}

// The copy-room wall uses two free panels in the print atlas. The swoosh on
// the left ends at a folded paper plane. On the right it wraps the real clock.
function copyMural(c:CanvasRenderingContext2D,clock:boolean){
  const ink='#143e4f', coral='#e8583b', gold='#ffbb57', white='#fff5d8', mint='#66cabe'
  const bands=[mint,white,gold,coral]
  function face(color:string,...points:number[]){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.fillStyle=color
    c.fill()
  }
  const wash=c.createLinearGradient(0,0,0,384)
  wash.addColorStop(0,'#112a3b')
  wash.addColorStop(.29,ink)
  wash.addColorStop(1,'#102639')
  c.fillStyle=wash
  c.fillRect(0,0,512,384)
  // Tinted sunrays behind the folded plane and a few offset ink flecks.
  if(!clock) for(let i=0;i<15;i++){
    const a=2*Math.PI*i/15
    face('#76bdc51d',242,117,242+490*Math.cos(a),117+490*Math.sin(a),
      242+490*Math.cos(a+.15),117+490*Math.sin(a+.15))
  }
  for(const [x,y,r] of clock ? [[150,74,14],[192,103,7],[457,323,11]] : [[77,48,16],[426,94,12],[347,176,6]]) {
    face(white,x,y-r,x+r*.23,y-r*.23,x+r,y,x+r*.23,y+r*.23,x,y+r,x-r*.23,y+r*.23,x-r,y,x-r*.23,y-r*.23)
  }
  for(const [i,color] of bands.entries()){
    c.strokeStyle=color
    c.lineWidth=22
    c.beginPath()
    if(clock){
      c.moveTo(111-i*22,-5)
      c.arc(152,173,41+i*22,Math.PI,Math.PI*.5,true)
      c.lineTo(518,214+i*22)
    }else{
      c.moveTo(-6,164+i*22)
      c.lineTo(110,164+i*22)
      c.bezierCurveTo(197,164+i*22,220,250+i*22,319,250+i*22)
      c.bezierCurveTo(420+i*25,250+i*22,445+i*23,138,519+i*23,138)
    }
    c.stroke()
  }
  if(clock){
    c.font='900 76px Arial Black, Arial'
    for(const [i,col] of [coral,white].entries()){
      c.fillStyle=col
      c.fillText('COPY',252-4*i,126-5*i,236)
      c.fillText('ROOM',252-4*i,192-5*i,236)
    }
  }else{
    face('#153341',95,123,385,48,311,214,234,173,199,188,197,140)
    face(white,95,115,388,41,197,133)
    face('#8caebb',197,133,388,41,200,181)
    face('#437181',200,181,219,143,253,157)
    face(white,219,143,388,41,311,206)
    for(let i=0;i<3;i++)face(gold,47+i*31,81,58+i*31,94,68+i*31,94,57+i*31,81)
  }
}

function coffeePrint(c:CanvasRenderingContext2D){
  const ivory='#ffedc7',ink='#173949'
  const circle=(x:number,y:number,r:number,col:string)=>{
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fillStyle=col
    c.fill()
  }
  const bands=['#61bfb0',ivory,'#ffbb55','#ef623e']
  for(const [i,col] of bands.entries()){
    c.strokeStyle=col
    c.lineWidth=9
    c.beginPath()
    c.moveTo(-2,139+i*9)
    c.lineTo(112,139+i*9)
    c.arc(112,115,24+i*9,Math.PI*.5,0,true)
    c.stroke()
  }
  c.fillStyle=ivory
  c.font='900 32px Arial Black, Arial'
  c.fillText('COFFEE',12,86,107)
  c.fillText('BREAK',12,115,100)
  circle(188,83,62,'#ef623e')
  circle(188,83,51,'#ffbb55')
  circle(213,91,15,ivory)
  circle(213,91,9,'#ef763c')
  c.fillStyle=ink
  c.beginPath()
  c.ellipse(184,121,47,6,0,0,2*Math.PI)
  c.fill()
  c.fillStyle=ivory
  c.beginPath()
  c.roundRect(150,76,64,43,[1,1,28,28])
  c.fill()
  c.beginPath()
  c.ellipse(182,76,31,5,0,0,2*Math.PI)
  c.fillStyle=ink
  c.fill()
  c.strokeStyle=ivory
  c.lineWidth=4
  c.lineCap='round'
  for(const x of [170,182,194]){
    c.beginPath()
    c.moveTo(x,64)
    c.bezierCurveTo(x+8,56,x-8,51,x,43)
    c.stroke()
  }
}

// All signs, screen faces, charts and skyline views share one small print atlas.
function artwork() {
  const c = surface(2048, 2048)
  const random = randomSource(84)
  const map: Record<string, UV> = {}
  let row = 0
  function tile(key: string, w: number, h: number, x: number, y: number, bg: string, paint: () => void) {
    c.save()
    c.translate(x, y)
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    paint()
    c.restore()
    map[key] = [(x+2)/2048, 1-(y+h-2)/2048, (w-4)/2048, (h-4)/2048]
  }
  function text(str: string, x: number, y: number, size: number, colour: string, weight = 700) {
    c.fillStyle = colour
    c.font = weight + ' ' + size + 'px Arial, sans-serif'
    c.fillText(str, x, y)
  }
  const ink = '#22394b', red = '#ac482a', green = '#30645a'
  for (const [label, bg] of [['COPY ROOM', ink], ['BREAK ROOM', green], ['CONFERENCE', red], ['RECEIVING', ink],
    ['Xceltek', '#243c62'], ['EXIT', '#b93430'], ['SUPPORT', ink], ['FRONT OFFICE', green]]) {
    tile(label, 512, 128, (row % 4) * 512, Math.floor(row / 4) * 128, bg, () => {
      c.textAlign = 'center'
      text(label, 256, 87, label.length <= 7 ? 72 : 57, '#fffcf2')
    })
    row++
  }
  tile('window', 2048, 512, 0, 256, '#d3e6f3', () => {
    const sky = c.createLinearGradient(0, 0, 0, 370)
    sky.addColorStop(0, '#81b8ed')
    sky.addColorStop(1, '#edf6ff')
    c.fillStyle = sky
    c.fillRect(0, 0, 2048, 512)
    for (let i = 0; i < 28; i++) {
      const x = 84*i - 16, y = Math.floor(random() * 125 + 205)
      c.fillStyle = random() < .5 ? '#a2b5c5' : '#bcc7cb'
      c.fillRect(x, y, 135, 512 - y)
      c.fillStyle = '#dce4e6'
      c.fillRect(x, y, 135, 6)
      for (let j = 0; j < 5; j++) {
        c.fillStyle = '#829bae'
        c.fillRect(x, y + 15 + j*34, 126, 19)
        c.fillStyle = '#ebebdc'
        for (let k = 0; k < 5; k++) c.fillRect(x + 27*k, y + 15 + j*34, 5, 19)
      }
    }
    for (let i = 0; i < 110; i++) {
      c.fillStyle = ['#819871','#95ac80','#a4b081','#b2bb93'][i%4]
      c.beginPath()
      c.arc(random()*2048, 433 + random()*103, 22 + random()*72, 0, 2*Math.PI)
      c.fill()
    }
  })
  for (let i = 0; i < 4; i++) {
    tile('screen'+i, 512, 320, i*512, 768, '#e8e9e6', () => {
      if(i===2 || i===3) {
        c.fillStyle='#122939'
        c.fillRect(0,0,512,320)
        text(i===2?'Service desk':'Monthly report',16,34,24,'#fff3cd')
        text('Xceltek',414,32,21,'#6ee5c1')
        for(const [j,label] of (i===2?['Open','Pending','Resolved']:['Jun','Jul','Aug']).entries()){
          c.fillStyle='#234254'
          c.fillRect(15+j*165,53,152,95)
          text(label,28+j*165,80,19,'#cdeced')
          text((i===2?['21','13','204']:['86%','91%','98%'])[j],26+j*165,132,48,
            ['#fa8463','#ffd079','#64e2c1'][j])
        }
        for(let j=0;j<30;j++){
          const h=49+29*Math.sin(j*.73)+18*Math.cos(j*2.17)+j*1.69
          c.fillStyle='#4fbcb0'
          c.fillRect(18+j*16,295-h,12,h)
          c.fillStyle='#ffd079'
          c.fillRect(18+j*16,280-h,12,11)
        }
        return
      }
      c.fillStyle = [ink, green][i]
      c.fillRect(0, 0, 512, 40)
      text(['Inbox','Schedule'][i], 16, 27, 21, '#ffffff')
      c.fillStyle = '#c1cbd2'
      c.fillRect(0, 40, 119, 280)
      for (let j = 0; j < 11; j++) {
        c.fillStyle = '#8797a1'
        c.fillRect(16, 58 + j*20, 34 + random()*58, 6)
        c.fillStyle = j === i ? '#aac5d9' : '#f8fafb'
        c.fillRect(128, 50 + j*24, 378, 21)
        c.fillStyle = '#939ea5'
        c.fillRect(139, 57 + j*24, 68 + random()*101, 6)
        c.fillStyle = j%3 === 0 ? '#bd8153' : '#609786'
        c.fillRect(368, 57 + j*24, 55 + random()*55, 6)
      }
    })
  }
  tile('meeting', 1024, 576, 0, 1088, '#f2efe6', () => {
    c.fillStyle = '#25455a'
    c.fillRect(0,0,1024,121)
    text('IT OPERATIONS     /     WEEKLY REVIEW', 54, 77, 39, '#ffffff')
    text('Time spent', 58, 234, 55, ink)
    text('in meetings', 58, 301, 55, ink)
    text('Q1  –  Q4', 60, 383, 34, '#63727b', 400)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = j === 3 ? '#ce6332' : '#558680'
      c.fillRect(497+j*120, 405-j*76, 87, 88+j*76)
      text('Q'+(j+1), 516+j*120, 537, 30, ink)
    }
  })
  for (let i = 0; i < 4; i++) {
    const tint = [red, green, ink, '#775746'][i]
    tile('poster'+i, 256, 384, 1024+i*256, 1088, '#fcf6dc', () => {
      c.fillStyle = tint
      c.fillRect(0,0,256,24)
      text(['THINK','REMINDER','PLEASE','TEAMWORK'][i], 15, 77, 36, tint)
      const lines = [['BEFORE','YOU','CLICK.'],['LOCK','YOUR','SCREEN.'],['LABEL','YOUR','LUNCH.'],['ONE','TEAM.','ONE POT.']][i]
      lines.forEach((line, j) => text(line, 15, 155 + 55*j, 45, ink))
      c.fillStyle = tint
      c.fillRect(15,301,225,4)
      text('Xceltek', 15, 350, 23, tint)
    })
  }
  tile('paperPlane',512,384,0,1664,ink,()=>copyMural(c,false))
  tile('press',512,384,512,1664,ink,()=>copyMural(c,true))
  tile('coffeeMural',256,192,1792,1472,'#194758',()=>coffeePrint(c))
  tile('sheet', 256, 336, 1024, 1472, '#fffdf9', () => {
    text('MEMO', 16, 40, 24, ink)
    c.fillStyle = '#849197'
    for (let i=0; i<17; i++) c.fillRect(16, 60 + i*15, 124 + 94*random(), 4)
  })
  tile('keyboard', 512, 176, 1280, 1472, '#232527', () => {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 18; j++) {
      c.fillStyle = '#54555b'
      c.fillRect(6+j*28, 7+i*28, 25, 24)
      c.fillStyle = '#c7cbc9'
      c.fillRect(12+j*28, 12+i*28, 5, 6)
    }
    c.fillStyle = '#64666a'
    c.fillRect(94, 147, 174, 24)
  })
  for (const [i,label] of ['PAPER', 'CANS', 'PLASTIC', 'A4'].entries()) {
    tile(label, 192, 104, 1280+i*192, 1664, '#fffffa', () => {
      c.textAlign = 'center'
      text(label, 96, 64, 31, ink)
    })
  }
  tile('postcard',320,192,1024,1820,'#b4ccd8',()=>{
    const sky=c.createLinearGradient(0,0,0,136)
    sky.addColorStop(0,'#92b4c4')
    sky.addColorStop(1,'#f7d2aa')
    c.fillStyle=sky
    c.fillRect(0,0,320,192)
    c.fillStyle='#ffe4ae'
    c.beginPath()
    c.arc(219,68,29,0,Math.PI*2)
    c.fill()
    for(let i=0;i<3;i++){
      c.fillStyle=['#9d9e9b','#788287','#556c6a'][i]
      c.beginPath()
      c.moveTo(0,192)
      for(let x=0;x<=320;x+=10) c.lineTo(x,87+i*25+17*Math.sin(x*.027+i)+random()*12)
      c.lineTo(320,192)
      c.fill()
    }
    c.fillStyle='#94a3a0'
    c.fillRect(0,160,320,32)
    for(let j=0;j<48;j++) {
      c.fillStyle=j%2 ? '#9faead' : '#cbbfa6'
      c.fillRect(random()*320,161+random()*31,13+random()*45,2)
    }
  })
  tile('calendar',384,212,1344,1820,'#e6e3db',()=>{
    c.fillStyle='#637986'
    c.fillRect(0,0,384,29)
    text('TEAM CALENDAR',12,20,17,'#fff5ee')
    for(let i=0;i<7;i++) for(let j=0;j<5;j++){
      c.fillStyle=i>4 ? '#d9d6cc' : '#f8f4ed'
      c.fillRect(7+i*53,36+j*34,51,32)
      c.fillStyle='#788487'
      c.fillRect(10+i*53,39+j*34,9,4)
      if(i<=4 && random()<.55) {
        c.fillStyle=j%2 ? '#dd9f6f' : '#92b6b6'
        c.fillRect(10+i*53,52+j*34,44,8)
      }
    }
  })
  tile('brew',194,68,1728,1820,'#20322d',()=>{
    text('09:17',12,48,41,'#a7dcaf')
    text('BREW',130,37,16,'#9fccae')
    c.fillStyle='#9fccae'
    c.fillRect(130,42,47,3)
  })
  tile('countdown',120,68,1926,1820,'#253937',()=>{
    text('0:17',12,49,43,'#91e2ad')
  })
  tile('leftovers',170,150,1728,1894,'#ffe59d',()=>{
    text('PLEASE DATE',10,33,19,ink)
    text('LEFTOVERS',10,60,19,ink)
    c.fillStyle='#9b734a'
    c.fillRect(9,76,139,3)
    text('Yes, even',10,104,18,ink,400)
    text('the yogurt.',10,126,18,ink,400)
  })
  tile('nameplate',144,50,1902,1894,'#303234',()=>{
    c.textAlign='center'
    text('ANDREW GOLE',72,22,16,'#f2dfb4')
    text('CTO',72,38,12,'#d9b978')
  })
  tile('mail',144,56,1902,1948,'#f7efde',()=>{
    c.textAlign='center'
    text('INTEROFFICE',72,23,15,ink)
    text('MAIL',72,44,18,ink)
  })
  tile('WAREHOUSE',144,36,1902,2008,'#315958',()=>{
    c.textAlign='center'
    text('WAREHOUSE',72,25,17,'#fff9ef')
  })
  return { map, atlas: texture(c) }
}

export function createFinishes() {
  const { map, atlas } = artwork()
  const signs=wingArt()
  const blob = surface(128, 128)
  const gradient = blob.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0, '#170f2494')
  gradient.addColorStop(.5, '#1e163253')
  gradient.addColorStop(1, '#271a3800')
  blob.fillStyle = gradient
  blob.fillRect(0,0,128,128)
  const materials = {
    body: new MeshLambertMaterial({ vertexColors: true }),
    trim: new MeshLambertMaterial({ vertexColors: true }),
    oak: new MeshLambertMaterial({ vertexColors: true, map: oak() }),
    fabric: new MeshLambertMaterial({ vertexColors: true, map: felt() }),
    light: new MeshBasicMaterial({ vertexColors: true }),
    glass: new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .17, depthWrite: false, side: DoubleSide }),
    print: new MeshBasicMaterial({ map: atlas }),
    signage: new MeshBasicMaterial({ map: signs.texture }),
    contact: new MeshBasicMaterial({ map: texture(blob), transparent: true, depthWrite: false }),
  } satisfies Finishes
  return { map, signs:signs.map, materials, floor: new MeshLambertMaterial({ map: carpet() }), ceiling: new MeshBasicMaterial({ map: ceiling() }) }
}
export type Art = ReturnType<typeof createFinishes>
