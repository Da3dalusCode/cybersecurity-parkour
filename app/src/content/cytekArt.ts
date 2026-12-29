import {CanvasTexture,MeshBasicMaterial,SRGBColorSpace} from 'three'
import {CYTEK_BOXES,GATES} from './cytekLayout'
import type {UV} from './geometry'

function sheet(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return {map,c:canvas.getContext('2d')!}
}

// A shared display atlas keeps all the screens, overhead signs and the view
// of the neighbouring towers in one draw call.
export function cytekArt(){
  const {map,c}=sheet(2048,1024)
  const uv:Record<string,UV>={}
  const mint='#6ef5dc',sky='#8db7e1',ink='#0d2135',amber='#ff9542'
  function art(id:string,x:number,y:number,w:number,h:number,bg:string,draw:()=>void){
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    draw();c.restore()
    uv[id]=[(x+2)/2048,1-(y+h-2)/1024,(w-4)/2048,(h-4)/1024]
  }
  function text(s:string,x:number,y:number,size:number,colour:string){
    c.font='bold '+size+'px Arial';c.fillStyle=colour;c.fillText(s,x,y)
  }
  for(let i=0;i<GATES.length;i++){
    const slide=GATES[i].move==='slide'
    art('scan'+i,384*i,0,384,128,slide?'#12478b':'#a63c16',()=>{
      c.scale(.75,1)
      const col=slide?'#87e5ff':'#ffe2ac'
      text('0'+(i+1),29,90,74,col)
      text(slide?'SLIDE':'JUMP',166,92,76,'#ffffff')
      c.lineWidth=13;c.strokeStyle=col
      const dir=slide?1:-1
      c.beginPath()
      for(const y of [47,80]){
        c.moveTo(418,y-dir*10);c.lineTo(449,y+dir*10);c.lineTo(480,y-dir*10)
      }
      c.stroke()
    })
  }
  art('office',1536,0,512,128,'#143c46',()=>{
    text('FADI BASMA',24,65,61,'#fff5e4')
    text('PRESIDENT   /   XCELTEK',26,102,24,mint)
  })
  for(let i=0;i<2;i++)art('dash'+i,i*1024,128,1024,512,ink,()=>{
    c.fillStyle='#173249';c.fillRect(0,0,1024,82)
    text('CYTEK',29,58,43,mint)
    text(i?'SENSOR TELEMETRY':'OPERATIONS   /   NETWORK',238,54,28,'#f6f5ed')
    text('●   LIVE',858,52,26,mint)
    for(let j=0;j<25;j++){
      c.fillStyle='#19344c';c.fillRect(35+j*26,118,1.7,352)
      if(j<14)c.fillRect(35,118+j*27,624,1.7)
    }
    if(i){
      for(let line=0;line<4;line++){
        c.beginPath()
        for(let k=0;k<147;k++){
          const y=167+line*82+Math.sin(k*.18)*11+Math.sin(9.4*k+line)*4
          c.lineTo(36+k*4.18,y+Math.sin(k*2)*42*Math.pow(Math.cos(k*.058+line*6),16))
        }
        c.lineWidth=3;c.strokeStyle=[mint,sky,amber,mint][line];c.stroke()
      }
    }else{
      for(let j=0;j<41;j++){
        const x=345+Math.cos(j*.97)*(90+j*4.7),y=299+Math.sin(j*2.41)*(53+j*3)
        c.beginPath();c.moveTo(x,y);c.lineTo(345,299)
        c.lineWidth=2;c.strokeStyle='#4b7a9e';c.stroke()
        c.fillStyle=j%8?mint:amber
        c.beginPath();c.arc(x,y,4+j%5,0,Math.PI*2);c.fill()
      }
      c.fillStyle='#ffffff';c.beginPath();c.arc(345,299,15,0,Math.PI*2);c.fill()
    }
    for(let j=0;j<3;j++){
      const y=115+j*125
      c.fillStyle='#15334a';c.fillRect(690,y,300,110)
      text(['SENSORS','LATENCY','UPTIME'][j],711,y+36,19,sky)
      text(['04  /  04','14 ms','99.99%'][j],709,y+88,48,mint)
      for(let k=0;k<8;k++){
        const h=12+((k*38+j*5)%29)
        c.fillStyle=k===7?mint:'#388b8b';c.fillRect(907+k*9,y+88-h,6,h)
      }
    }
  })
  art('city',0,640,2048,384,'#a5c5de',()=>{
    const g=c.createLinearGradient(0,0,0,384)
    g.addColorStop(0,'#6b9bc3');g.addColorStop(.62,'#ffebce');g.addColorStop(1,'#f7cda6')
    c.fillStyle=g;c.fillRect(0,0,2048,384)
    for(let row=0;row<3;row++)for(let i=0;i<24;i++){
      const x=i*90-43*row,y=175+row*48+Math.sin(i*7.4+row*5)*69+37*Math.cos(i*4)
      c.fillStyle=['#b9b9bd','#94a7b6','#688498'][row]
      c.fillRect(x,y,92,300)
      c.fillRect(x+11,y-11,23,16)
      c.fillStyle='#274a652b';c.fillRect(x+64,y,29,305)
      for(let j=0;j<20;j++){
        c.fillStyle='#e1f6ff48';c.fillRect(x+1,y+7+j*12,61,7)
        c.fillStyle='#203d553d';c.fillRect(x+66,y+7+j*12,26,7)
        if((i+j)%6===0){c.fillStyle='#ffeec4ab';c.fillRect(x+14,y+7+j*12,19,7)}
      }
    }
  })
  return {uv,display:new MeshBasicMaterial({map})}
}

// Bake carpet tiles, pools of light, edge shadows and route markings once.
// Coordinates are in floor metres to keep the artwork aligned to collision.
export function cytekCarpet(){
  const {map,c}=sheet(1216,1600)
  c.scale(32,32);c.translate(-251,6)
  const mint='#81e6d9'
  c.fillStyle='#273748';c.fillRect(251,-6,38,50)
  for(let x=251;x<289;x++)for(let z=-6;z<44;z++){
    const tiles=z<10?['#577184','#526b80','#526679','#566d7e']:['#415469','#46596a','#40536a','#44556d']
    c.fillStyle=tiles[Math.abs(x*503+z*947+x*z*3)%4]
    c.fillRect(x,z,.983,.983)
    c.fillStyle='#14253315'
    for(let k=0;k<12;k++){
      if((x+z)%2)c.fillRect(x+k/12,z,.032,1)
      else c.fillRect(x,z+k/12,1,.032)
    }
  }
  function pool(x:number,z:number,r:number,tint:string){
    const g=c.createRadialGradient(x,z,0,x,z,r)
    g.addColorStop(0,tint);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r)
  }
  function path(colour:string,width:number,...points:number[]){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke()}
    else{c.closePath();c.fillStyle=colour;c.fill()}
  }
  // Separate the tiled operations bays from the darker inlaid runways.
  for(const x of [253.7,286.3]){
    for(let z=12;z<=36;z+=6){
      c.fillStyle='#14293bbe';c.fillRect(x-1.82,z-2.5,3.64,5)
      c.strokeStyle='#79a5b1';c.lineWidth=.047;c.strokeRect(x-1.77,z-2.45,3.54,4.9)
      c.fillStyle=mint;c.fillRect(x-.8,z-2.5,1.6,.1)
    }
  }
  for(const x of [251,289])for(let z=-4;z<44;z+=4)pool(x,z,8,'#d9ecff80')
  // Sun coming through the bays on the west side. Keep the scanner lanes clear.
  const light=c.createLinearGradient(251,0,263,0)
  light.addColorStop(0,'#ffefd7a6');light.addColorStop(1,'#ffefd700')
  c.fillStyle=light
  for(let z=-8;z<44;z+=2.5){
    c.beginPath();c.moveTo(251,z);c.lineTo(263,z+5.7)
    c.lineTo(263,z+7.92);c.lineTo(251,z+2.22);c.fill()
  }
  // Walnut reception and the president's rug keep the warmer daylight.
  for(const z of [3,6,9,12,15])pool(264,z,2.6,'#e694445e')
  c.fillStyle='#597a78';c.fillRect(264,1,12,14)
  c.strokeStyle='#d7ba7f';c.lineWidth=.05;c.strokeRect(264.5,1.5,11,13)
  for(const x of [265,272])for(const z of [4,12])pool(x,z,5.8,'#ffbe7657')
  for(const s of [-1,1]){
    path('#334e5d',.22,259+s*2.06,-4.6,259+s*2.06,10.28,259+s*2.43,10.65,259+s*2.43,12.7)
    path(mint,.065,259+s*2.06,-4.6,259+s*2.06,10.28,259+s*2.43,10.65,259+s*2.43,12.7)
  }
  pool(259,4,5.6,'#ffd69c4a')
  // A chamfered exclusion zone around the drum. The visible footprint of
  // the pedestal stops at the inner edge of the illuminated perimeter.
  c.save();c.translate(270,22.2)
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2)
    path('#102835',0,-5.24,3.94,-3.94,5.24,3.94,5.24,5.24,3.94,0,0)
    path('#719eaa',.064,-4.96,4.06,-3.96,5.06,3.96,5.06,4.96,4.06)
    for(let k=-10;k<=10;k++){
      const x=k*.34
      path(k%6?'#577685':mint,.142,x-.11,4.42,x+.11,4.81)
    }
    pool(0,3.77,3.95,'#30ebdf86')
    path(mint,.093,-3.85,4.21,3.85,4.21)
  }
  c.restore()
  // The amber west lane turns into the blue crosswalk. A separate red
  // strip catches the player leaving the raised deck on the east side.
  path('#162735cc',0,256.42,12.2,261.58,12.2,261.58,28.6,275.6,28.6,
    275.6,33.4,258.3,33.4,256.42,31.52)
  path('#334e68',4,259,12.2,259,30.1,259.9,31,275.55,31)
  path('#ffd583',.098,256.65,12.2,256.65,29.73)
  path('#ffd583',.098,261.35,12.2,261.35,28.74)
  path('#98ddff',.1,256.65,29.73,256.65,31.42,258.41,33.18,275.55,33.18)
  path('#98ddff',.1,261.35,28.78,275.55,28.78)
  for(let i=-3;i<=3;i++){
    const z=20+i*2.32
    c.fillStyle='#0b1b324a';c.fillRect(256.38,z-.2,5.24,.4)
    for(const x of [256.75,261.25])pool(x,z,1.45,'#ffbb5250')
  }
  path('#98ddff',.14,258.59,29.65,258.59,30.95,259.23,31.59,261.14,31.59)
  path('#98ddff',.17,260.46,30.98,261.16,31.59,260.46,32.20)
  path('#10293da6',4.9,281,24,281,8,276.1,8)
  path('#653945b0',4.04,281,24,281,10.54)
  path('#ff9a69',.14,278.76,24,278.76,10.26)
  path('#ff9a69',.14,283.24,24,283.24,10.26)
  path('#98ddff',.15,281,10.12,281,8.54,280.46,8,279.16,8)
  path('#98ddff',.17,279.8,7.4,279.1,8,279.8,8.6)
  for(let z=10.9;z<24;z+=.78){
    for(const s of [-1,1])path('#ff957c',.093,281+s*2.02,z,281+s*2.22,z+.2)
  }
  for(const [i,gate] of GATES.entries()){
    c.save();c.translate(gate.x,gate.z);c.rotate(-gate.angle)
    const slide=gate.move==='slide',door=i===3
    const stripe=slide?'#80e7ff':'#ffb143'
    const distance=door?3.81:i===2?24-gate.z:6
    const spread=door?1.55:1.84
    pool(0,0,3.65,slide?'#268fffaa':'#ff7d36b0')
    for(const side of [-1,1]){
      c.fillStyle=stripe
      c.fillRect(side*spread-.05,-distance,.1,distance+(door?.27:2))
      for(let k=2.35;k<distance-.5;k+=.86){
        const end=side*(spread-.19)
        path(stripe,0,end,-k-.54,end-side*.54,-k,end-side*.54,-k-.29,end,-k-.83)
      }
    }
    // Put the takeoff cue far enough back to clear the beam at a sprint.
    // On the east side the player first needs to land from the control deck.
    const cue=i===2?1.82:2.18
    path(stripe,.155,-spread,-cue,spread,-cue)
    path('#f5ffff',.054,-spread,-cue-.205,spread,-cue-.205)
    if(!door){
      c.translate(0,-3.8);c.rotate(Math.PI)
      c.fillStyle='#d9eff4ba';c.textAlign='center';c.font='bold 1.35px Arial'
      c.fillText('0'+(i+1),0,.53)
    }
    c.restore()
  }
  for(const x of [259,281])for(let z=2;z<40;z+=8)pool(x,z,4.8,'#91cbff29')
  // Contact shadows stay visible on the painted lanes in Performance mode.
  for(const b of CYTEK_BOXES){
    if(b.label==='floor'||b.y-b.h*.5>.25)continue
    c.shadowColor='#070e22df';c.shadowBlur=b.label==='glass'?4:16
    c.fillStyle='#07122573';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  return map
}
