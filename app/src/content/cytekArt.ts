import {CanvasTexture,MeshBasicMaterial,SRGBColorSpace} from 'three'
import {CYTEK_BOXES} from './cytekLayout'
import type {UV} from './geometry'

export function sheet(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return {map,c:canvas.getContext('2d')!}
}

// One atlas for the windows, room signs, working displays and client documents.
export function cytekArt(){
  const {map,c}=sheet(2048,2048)
  const uv:Record<string,UV>={}
  const ink='#153540',pine='#14695f',mint='#9ddacf',paper='#fffaf1',ochre='#e4ab52'
  function art(id:string,x:number,y:number,w:number,h:number,bg:string,draw:()=>void){
    c.save();c.translate(x,y)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    draw();c.restore()
    uv[id]=[(x+2)/2048,1-(y+h-2)/2048,(w-4)/2048,(h-4)/2048]
  }
  function text(s:string,x:number,y:number,size:number,colour:string,bold=true){
    c.font=(bold?'bold ':'')+size+'px Arial';c.fillStyle=colour;c.fillText(s,x,y)
  }
  function rect(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function line(xs:number[],color:string,width:number){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath()
    for(let i=0;i<xs.length;i+=2)c.lineTo(xs[i],xs[i+1])
    c.stroke()
  }
  art('review',0,0,1024,576,paper,()=>{
    rect(0,0,1024,75,ink)
    text('CYTEK',36,51,36,paper)
    text('CASE   /   IR-041',226,48,23,mint)
    line([770,37,781,48,801,25],mint,6)
    text('CONTAINED',820,49,25,paper)
    text('Incident response report',42,164,60,ink)
    text('Phishing incident',45,239,42,pine)
    text('A fake invoice reached the finance team.',46,290,29,ink,false)
    text('An employee flagged it before anyone paid.',46,332,29,ink,false)
    // Invoice and a sealed envelope, legible even from across the room.
    rect(740,216,193,111,'#a4d0c6')
    rect(763,174,147,114,ink)
    rect(768,179,137,104,'#eaf4ed')
    for(let i=0;i<3;i++)rect(785,196+15*i,i===2?58:93,6,pine)
    c.beginPath();c.moveTo(740,217);c.lineTo(836,279);c.lineTo(933,217)
    c.lineTo(933,327);c.lineTo(740,327);c.fillStyle=pine;c.fill()
    line([740,327,814,266,836,279,858,266,933,327],mint,4)
    c.beginPath();c.arc(922,318,43,0,Math.PI*2);c.fillStyle=ochre;c.fill()
    text('!',912,341,59,ink)
    rect(45,385,932,3,'#d3dcd5')
    for(const [i,caption] of ['Emails received','Emails removed','Payments made'].entries()){
      const x=47+i*319
      if(i)rect(x-33,414,2,114,'#d3dcd5')
      text(i===2?'0':'12',x,479,72,i?pine:ink)
      text(caption,x,521,28,ink)
    }
    rect(0,561,1024,15,ochre)
  })
  art('network',1024,0,1024,576,'#0b2737',()=>{
    rect(0,0,1024,81,ink)
    text('CYTEK',34,57,40,paper)
    text('SECURITY OPERATIONS',245,54,28,mint)
    text('24 HOURS',823,52,24,paper)
    for(const [i,metric] of ['Endpoints','Network uptime','Open tickets','Avg. response'].entries()){
      const x=i*245+27
      rect(x,111,231,117,'#194456')
      text(metric,x+17,150,23,'#cee4eb',false)
      text(['1,294','99.99%','18','9 min'][i],x+17,205,43,i===2?ochre:mint)
    }
    text('Network traffic',34,279,26,paper)
    for(let j=0;j<5;j++)rect(33,315+j*49,604,1.5,'#416479')
    for(let j=0;j<2;j++){
      const points=[]
      for(let i=0;i<152;i++)points.push(33+4*i,472-j*46-Math.sin(i*.17+j)*13-(18+32*j)*Math.sin(i*5)**4-57*Math.sin(i*.027)**6)
      line(points,j?mint:'#709fd2',3)
    }
    for(let i=0;i<5;i++)text(['00','06','12','18','24'][i],36+145*i,545,20,'#bccee1')
    text('Service health',696,279,26,paper)
    for(let j=0;j<5;j++){
      const y=332+48*j
      text(['Backups','Identity','Monitoring','Email','VPN'][j],696,y,21,paper,false)
      for(let i=0;i<15;i++)rect(841+10*i,y-19,7,22,i===11&&j===3?ochre:mint)
    }
  })
  const rooms=['Reception','Print room','Client meeting','Break room','Fadi Basma','Staff library','Operations','Client services']
  for(const [i,name] of rooms.entries())art('room'+i,i%4*512,576+Math.floor(i/4)*128,512,128,ink,()=>{
    rect(23,24,7,80,ochre)
    const size=name.length>13?52:58
    text(name,52,66,size,paper)
    text(['WELCOME','COPY & SCAN','BOARDROOM A','STAFF KITCHEN','PRESIDENT','MEZZANINE','CYTEK','OFFICE 5B'][i],55,103,20,mint)
  })
  art('brand',0,832,1024,256,ink,()=>{
    for(let i=0;i<3;i++)line([160+i*22,46+i*26,80+i*22,128,160+i*22,210-i*26],i===0?ochre:mint,18)
    text('CYTEK',262,202,205,paper)
  })
  art('report',1024,832,192,256,paper,()=>{
    rect(0,0,192,34,ink);text('CYTEK',13,24,19,paper)
    text('IR-041',134,22,12,mint)
    text('Incident response',12,63,18,ink)
    text('report',12,84,18,ink)
    rect(12,97,168,4,ochre)
    text('Phishing incident',12,123,15,pine)
    text('Fake invoice sent to Finance',12,141,12,ink,false)
    text('12 emails removed',12,165,13,ink)
    text('0 payments made',12,184,13,ink)
    rect(12,222,164,1,ink)
    text('Client signature',12,237,10,pine)
  })
  art('tea',1216,832,224,256,'#134d45',()=>{
    rect(8,8,208,240,'#f6d193')
    rect(12,12,200,232,'#134d45')
    for(const s of [-1,1]){
      c.beginPath();c.ellipse(112+s*25,60,32,13,s*.64,0,2*Math.PI)
      c.fillStyle=s>0?'#f6d193':mint;c.fill()
    }
    c.textAlign='center'
    text('TEA',112,151,82,paper)
    text('EARL GREY',112,196,31,'#f6d193')
    text('BLACK TEA',112,224,15,paper)
  })
  art('directory',1440,832,608,256,'#f3eae0',()=>{
    c.scale(608/832,1)
    text('05',36,163,133,pine)
    rect(229,34,3,183,ochre)
    text('Cytek',272,79,43,ink)
    text('Client services   /   Operations',274,139,32,ink,false)
    text('Office of the President',274,197,32,ink,false)
  })
  art('landscape',0,1088,2048,320,'#f1dbc4',()=>{
    c.fillStyle='#f8b169';c.beginPath();c.arc(1443,151,99,0,Math.PI*2);c.fill()
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(0,320)
      for(let j=0;j<205;j++)c.lineTo(j*10,114+48*i+Math.cos(j*.015+i)*42+Math.sin(j*.044-i)*55+Math.cos(j*.071+i)*19)
      c.lineTo(2048,320);c.fillStyle=['#d69b79','#8eaeaa','#48776e','#264e52'][i];c.fill()
    }
  })
  art('city',0,1408,2048,640,'#a5c5de',()=>{
    const g=c.createLinearGradient(0,0,0,640)
    g.addColorStop(0,'#8cbade');g.addColorStop(.52,'#fff3dd');g.addColorStop(1,'#f1dcbb')
    c.fillStyle=g;c.fillRect(0,0,2048,640)
    for(let row=0;row<3;row++)for(let i=0;i<22;i++){
      const x=i*104-49*row,y=287+row*89+Math.sin(i*7.4+row*5)*80+42*Math.cos(i*4)
      rect(x,y,104,400,['#cdd6da','#abbfcb','#879da9'][row])
      rect(x+11,y-13,39,14,'#c8d4da');rect(x+72,y,32,390,'#274a652b')
      for(let j=0;j<22;j++){
        rect(x+2,y+7+j*16,66,10,'#e1f6ff68')
        rect(x+76,y+7+j*16,26,10,'#203d553d')
        if((i+j)%6===0)rect(x+14,y+7+j*16,19,10,'#ffeec4ab')
      }
      for(let j=1;j<5;j++)rect(x+j*14,y,2,380,'#47657933')
    }
  })
  return {uv,display:new MeshBasicMaterial({map})}
}

// Floor finishes, daylight and contact shadows share one texture. Align the
// shadow of every fixture with the collision inventory, including chair legs.
export function cytekCarpet(){
  const {map,c}=sheet(1216,1600)
  c.scale(32,32);c.translate(-251,6)
  function fill(x:number,z:number,w:number,d:number,color:string){
    c.fillStyle=color;c.fillRect(x,z,w,d)
  }
  fill(251,-6,38,50,'#a19e96')
  for(let x=251;x<289;x++)for(let z=-6;z<44;z++){
    const tones=z>15&&z<26&&x>=264&&x<276?['#95a8aa','#a5b5b5','#acb9b9']:['#c7c6bd','#bbbdb7','#c2c4be']
    fill(x,z,.997,.997,tones[Math.abs(x*503+z*947+x*z*3)%3])
    for(let k=0;k<14;k++){
      if((x+z)%2)fill(x+k/14,z,.03,1,'#3434370c')
      else fill(x,z+k/14,1,.03,'#3434370c')
    }
  }
  function boards(x:number,z:number,w:number,d:number){
    c.save();c.beginPath();c.rect(x,z,w,d);c.clip()
    fill(x,z,w,d,'#a07451')
    for(let j=0;j<d*5;j++)for(let i=-1;i<=w/2;i++){
      const tone=['#d2ac84','#d8b592','#deb792','#dbb087','#dcb58e'][Math.abs(i*37+j*73+i*j)%5]
      fill(x+2*i+j%3*.65,z+j*.2,1.996,.196,tone)
    }
    c.restore()
  }
  boards(251,-6,38,7)
  boards(251,1,13,10.4);boards(276,1,13,18.84)
  boards(269.35,26.1,19.65,10.1)
  function rug(x:number,z:number,w:number,d:number,tone:string){
    fill(x,z,w,d,tone)
    for(let j=0;j<d*20;j++)fill(x,z+j*.05,w,.019,'#fff9db14')
    c.strokeStyle='#f1dcc398';c.lineWidth=.026;c.strokeRect(x+.16,z+.16,w-.32,d-.32)
  }
  rug(251.4,.35,5.07,6.45,'#859c94')
  rug(269.87,27.22,9.08,7.6,'#819999')
  rug(266,5.14,7.88,5.86,'#99aaa0')
  rug(284.18,0,4.13,4.19,'#a97c63')
  rug(277.53,39.24,9.94,4.05,'#819a96')
  c.save();c.transform(1,.33,0,1,0,-82.8)
  for(let j=0;j<19;j++)for(const [offset,width] of [[0,2.19],[2.29,.84]]){
    const gradient=c.createLinearGradient(251,0,261,0)
    gradient.addColorStop(0,'#ffefa997');gradient.addColorStop(1,'#fffada00')
    c.fillStyle=gradient;c.fillRect(251,-9+j*3.333+offset,10,width)
  }
  c.restore()
  for(const b of CYTEK_BOXES){
    if(b.label==='floor'||b.x>289||b.y-b.h/2>.3)continue
    const depth=b.kind==='wall'?1:.78
    for(let i=1;i<=5;i++){
      const k=.022*i*i*depth
      fill(b.x-b.w/2-k,b.z-b.d/2-k,b.w+2*k,b.d+2*k,'#3929190d')
    }
  }
  return map
}
