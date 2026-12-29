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
  for(let i=0;i<3;i++){
    art('scan'+i,512*i,0,512,128,i===1?'#12478b':'#a63c16',()=>{
      const col=i===1?'#87e5ff':'#ffe2ac'
      text('0'+(i+1),29,90,74,col)
      text(i===1?'SLIDE':'JUMP',166,92,76,'#ffffff')
      c.lineWidth=13;c.strokeStyle=col
      const dir=i===1?1:-1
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
      text(['03  /  03','14 ms','99.99%'][j],709,y+88,48,mint)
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
  c.fillStyle='#364557';c.fillRect(251,-6,38,50)
  for(let x=251;x<289;x++)for(let z=-6;z<44;z++){
    c.fillStyle=['#4d6070','#485c6c','#455867','#4b5d70'][Math.abs(x*503+z*947+x*z*3)%4]
    c.fillRect(x,z,.996,.996)
    c.fillStyle='#14253315'
    for(let k=0;k<16;k++){
      if((x+z)%2)c.fillRect(x+k/16,z,.032,1)
      else c.fillRect(x,z+k/16,1,.032)
    }
  }
  function pool(x:number,z:number,r:number,tint:string){
    const g=c.createRadialGradient(x,z,0,x,z,r)
    g.addColorStop(0,tint);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r)
  }
  for(const x of [251,289])for(let z=-4;z<44;z+=4)pool(x,z,8,'#d9ecff80')
  for(const x of [259,281])for(let z=2;z<40;z+=8)pool(x,z,4.8,'#91cbff40')
  // Sun coming through the bays on the west side. Keep the scanner lanes clear.
  const light=c.createLinearGradient(251,0,261,0)
  light.addColorStop(0,'#ffefd775');light.addColorStop(1,'#ffefd700')
  c.fillStyle=light
  for(let z=-8;z<44;z+=2.5){
    c.beginPath();c.moveTo(251,z);c.lineTo(261,z+4.7)
    c.lineTo(261,z+6.96);c.lineTo(251,z+2.26);c.fill()
  }
  for(const z of [3,6,9,12,15])pool(264,z,2.6,'#e694445e')
  c.fillStyle='#597a78';c.fillRect(264,1,12,14)
  c.strokeStyle='#d7ba7f';c.lineWidth=.05;c.strokeRect(264.5,1.5,11,13)
  for(const x of [265,272])for(const z of [4,12])pool(x,z,5.8,'#ffbe7657')
  for(const b of CYTEK_BOXES){
    if(b.kind==='floor')continue
    c.shadowColor='#070e22df';c.shadowBlur=b.label==='glass'?4:16
    c.fillStyle='#07122573';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  c.shadowBlur=0
  for(const gate of GATES){
    c.save();c.translate(gate.x,gate.z);c.rotate(-gate.angle)
    const slide=gate.move==='slide'
    pool(0,0,3,slide?'#2793ffc2':'#ff8436ae')
    c.fillStyle=slide?'#75dfff':'#ffb057'
    for(const side of [-1,1]){
      c.fillRect(side*1.83,-6,.074,8)
      for(let k=1;k<5;k++){
        c.beginPath();c.moveTo(1.5*side,-k-.7);c.lineTo(.92*side,-k)
        c.lineTo(.92*side,-k-.37);c.lineTo(1.5*side,-k-1.07);c.fill()
      }
    }
    c.restore()
  }
  return map
}
