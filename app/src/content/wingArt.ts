import { CanvasTexture, SRGBColorSpace } from 'three'
import type { UV } from './geometry'

// A single atlas for the staging deck, shipping documents and architectural
// signs. Texture boundaries have a small inset to keep mipmaps clean.
export function wingArt() {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=2048
  const c=canvas.getContext('2d')!
  const map: Record<string,UV>={}
  const ink='#263746', paper='#fffdf3', teal='#295757', coral='#bd6043'
  function tile(key:string,x:number,y:number,w:number,h:number,bg:string,draw:()=>void) {
    c.save()
    c.translate(x,y)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    c.fillStyle=bg
    c.fillRect(0,0,w,h)
    draw()
    c.restore()
    map[key]=[(x+1.75)/1024,1-(y+h-1.75)/2048,(w-3.5)/1024,(h-3.5)/2048]
  }
  function text(str:string,x:number,y:number,size:number,color=ink,weight=700){
    c.fillStyle=color
    c.font=weight+' '+size+'px Arial, sans-serif'
    c.fillText(str,x,y)
  }
  function circle(x:number,y:number,r:number,color:string) {
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  tile('course',0,0,512,288,'#112331',()=>{
    text('XCELTEK    /    IT STAGING',23,36,19,'#82e8e2')
    text('CYTEK',23,92,46,paper)
    text('24 PCs',355,90,35,'#ffc460')
    for(let i=0;i<24;i++){
      const x=24+i%8*59,y=120+Math.floor(i/8)*48
      c.fillStyle='#2b4955';c.fillRect(x,y,50,39)
      c.fillStyle='#5df5c0';c.fillRect(x+5,y+30,40,4)
      text(String(i+1).padStart(2,'0'),x+12,y+23,18,paper)
    }
  })
  tile('welcome',512,0,512,144,teal,()=>{
    c.textAlign='center'
    text('Xceltek',256,84,76,paper)
    text('W A R E H O U S E    /    D I S P A T C H',256,123,18,'#b6d3c9')
  })
  tile('console',512,144,256,144,ink,()=>{
    text('SWITCH   /   LAN 1',12,23,14,paper)
    circle(229,19,6,'#6ef2c2')
    for(let j=0;j<2;j++){
      const y=34+j*51
      c.fillStyle='#0d1822';c.fillRect(10,y,236,46)
      for(let i=0;i<12;i++){
        const x=15+i*19
        c.fillStyle='#416173';c.fillRect(x,y+5,15,21)
        c.fillStyle=i<10?'#6ef2c2':'#ffb147'
        c.fillRect(x+2,y+15,11,8)
        text(String(12*j+i+1).padStart(2,'0'),x+1,y+39,11,paper)
      }
    }
  })
  function pass(title:string){
    c.fillStyle=teal;c.fillRect(0,0,110,33)
    text('Xceltek',15,25,21,paper)
    c.fillStyle=coral;c.fillRect(0,51,110,45)
    text(title,8,81,23,paper)
    text('Nº 064',25,123,18)
  }
  tile('badge',768,144,110,144,paper,()=>pass('VISITOR'))
  tile('barcode',878,144,146,144,paper,()=>{
    text('SHIP TO',11,23,17)
    text('Cytek',11,44,20)
    text('IT Delivery',11,61,15,ink,400)
    c.fillStyle='#15191e'
    for(let i=0;i<39;i++) c.fillRect(11+i*3.2,73,i%3 ? 1.2 : 2.9,42)
    text('XL-32  105  764',11,134,15)
  })
  const labels=[
    'WAREHOUSE','IT STAGING','NETWORK TEST','SHIPPING',
    '←  WAREHOUSE','WAREHOUSE  →','←  SHIPPING','STAGING  →',
    'DOCK PASSES','DISPATCH','MANIFEST','RECEIVING',
    'RECYCLING','PACKING SLIPS','SCAN HERE','IMAGING',
    'ONLINE','SWITCHES','CLIENT PCs','ELEVATOR  →',
    'RACK  01','RACK  02','RACK  03','LOADING  BAY',
    'KEEP CLEAR','FRAGILE','THIS WAY UP','STAFF ONLY',
    'MAIL  ROOM','SUPPLIES','STAIR  02','RACK ASSEMBLY',
    'RACK TEST','SHIPPING  →','←  STAGING','FIRE EXIT  →',
  ]
  labels.forEach((label,i)=>{
    const shipping=[3,6,9,10,11,12,13,14,20,21,22,23,28,29,33].includes(i)
    const color=label==='ONLINE' ? '#13704d' : label==='FRAGILE' ? '#ae3f2c' : shipping ? '#b94b1b' : i>=24&&i<=27 ? '#f7c867' : i%3===1 ? teal : ink
    tile(label,(i%4)*256,288+Math.floor(i/4)*64,256,64,color,()=>{
      c.textAlign='center'
      const light=color==='#f7c867' ? '#312c25' : paper
      c.fillStyle=light;c.font='800 35px Barlow, Arial';c.fillText(label,128,44,238)
    })
  })
  tile('shippingForm',0,864,158,160,paper,()=>{
    text('MANIFEST',8,21,17)
    c.fillStyle=teal;c.fillRect(8,28,142,9)
    for(let i=0;i<10;i++){
      c.fillStyle='#c5cac7';c.fillRect(8,43+i*11,141,1)
      c.fillStyle='#7c8584';c.fillRect(13,47+i*11,39+(i*13)%31,3)
      c.fillRect(122,47+i*11,19,3)
    }
  })
  tile('bay',158,864,160,160,'#b66446',()=>{
    c.textAlign='center'
    text('BAY',80,38,27,paper)
    text('04',80,134,110,paper)
  })
  tile('up',318,864,160,160,'#b88963',()=>{
    c.strokeStyle='#5e473b';c.lineWidth=11
    c.strokeRect(13,13,134,134)
    for(const x of [52,108]){
      c.beginPath();c.moveTo(x,122);c.lineTo(x,44)
      c.moveTo(x-19,65);c.lineTo(x,41);c.lineTo(x+19,65);c.stroke()
    }
  })
  tile('poster',478,864,125,160,'#f6eeca',()=>{
    c.fillStyle=coral;c.fillRect(0,0,125,27)
    text('REMINDER',13,19,16,paper)
    text('CLEAN',10,62,26)
    text('UP',10,91,26)
    text('AFTER',10,119,25)
    text('YOURSELF',10,143,18)
  })
  tile('timetable',603,864,421,160,ink,()=>{
    text('OUTBOUND    /    DOCK 04',15,34,24,paper)
    for(const [i,topic] of ['08:00    24 desktop PCs','09:30    08 network switches','11:00    04 patch panels'].entries()){
      c.fillStyle=i===1 ? teal : '#3b4954';c.fillRect(10,45+i*36,401,32)
      text(topic,19,69+i*36,20,paper,500)
    }
  })
  const floors=['LOBBY','EXECUTIVE','ROOF','SERVERS','CYTEK']
  for(let i=0;i<floors.length;i++){
    tile('directory'+(i+1),i%3*224,1024+Math.floor(i/3)*256,224,256,ink,()=>{
      text('ELEVATOR',17,31,26,paper)
      c.fillStyle='#899498';c.fillRect(16,43,190,2)
      for(let j=0;j<floors.length;j++){
        const n=floors.length-1-j
        if(n===i){c.fillStyle=teal;c.fillRect(0,49+41*j,224,40)}
        text(String(n+1),18,78+41*j,26,n===i?'#f4c283':paper)
        text(floors[n],59,77+41*j,22,paper)
      }
    })
    tile('floor'+(i+1),672+i%3*112,i<3?1024:1280,112,83,'#232b2e',()=>{
      text(i===0?'▲':i===4?'▼':'◆',12,56,31,'#efa257')
      text(String(i+1),61,64,59,'#ffcd82')
    })
  }
  tile('lift',672,1108,336,84,ink,()=>{
    c.textAlign='center';text('ELEVATOR',168,58,45,paper)
  })
  tile('lifts',672,1192,336,84,teal,()=>{
    c.textAlign='center';text('←  ELEVATOR',168,58,41,paper)
  })
  tile('cytek',448,1366,576,170,'#112835',()=>{
    c.textAlign='center'
    text('CYTEK',288,109,123,'#b0ffeb',800)
    text('S E C U R I T Y   /   O P E R A T I O N S',288,151,21,paper)
  })
  tile('fadi',448,1280,224,86,'#172330',()=>{
    c.textAlign='center'
    c.strokeStyle='#dcb879';c.lineWidth=3;c.strokeRect(6,6,212,74)
    text('FADI BASMA',112,39,27,'#ffe1a2')
    text('PRESIDENT',112,65,17,paper)
  })
  tile('shield',896,1280,128,86,'#112835',()=>{
    c.textAlign='center'
    text('05',64,65,64,'#82f6e7')
  })
  tile('casino',0,1536,768,256,'#1e1022',()=>{
    c.textAlign='center'
    c.strokeStyle='#f1ae60';c.lineWidth=4;c.strokeRect(14,14,740,228)
    c.shadowBlur=15;c.shadowColor='#ef185b'
    c.fillStyle='#ff5391';c.font='900 136px Barlow, Arial'
    c.fillText('CASINO',384,154,486)
    text('♦',86,161,102,'#fbd68e')
    text('♦',682,161,102,'#fbd68e')
    c.shadowBlur=0
    text('S T A F F      O N L Y',384,208,29,'#fff0c4')
  })
  tile('diamond',768,1536,256,256,'#221325',()=>{
    c.textAlign='center'
    c.strokeStyle='#ffad57';c.lineWidth=7;c.strokeRect(12,12,232,232)
    c.shadowBlur=20;c.shadowColor='#ef185b'
    text('♦',128,204,225,'#ff5b9e')
  })
  tile('dockPass',950,1792,74,96,paper,()=>{c.scale(2/3,2/3);pass('DOCK 4')})
  tile('ports',0,1792,948,96,'#354956',()=>{
    c.scale(948/1024,1)
    for(let i=0;i<24;i++){
      const x=i*41+20
      c.fillStyle='#8fa3ae';c.fillRect(x,12,38,59)
      c.fillStyle='#091825';c.fillRect(x+4,16,30,23);c.fillRect(x+4,44,30,23)
      c.fillStyle=i%5?'#5dffa2':'#ffc352';c.fillRect(x+3,77,19,7)
    }
  })
  for(const [i,name] of ['DESKTOP PC','PATCH PANEL','SWITCH  48','CYTEK   /   IT'].entries()){
    tile(name,i*256,1888,256,160,'#e2c49e',()=>{
      c.fillStyle=ink;c.fillRect(10,9,236,40)
      c.textAlign='center';text(name,128,38,25,paper)
      c.textAlign='left';text('Xceltek',11,78,21)
      text('IT    /    042',11,98,15)
      for(let n=0;n<33;n++){
        c.fillStyle='#332b27';c.fillRect(11+n*3,110,n%3?1:3,33)
      }
      c.strokeStyle='#362f2b';c.lineWidth=5
      c.strokeRect(142,68,86,67)
      c.fillStyle='#362f2b'
      if(!i){
        c.fillRect(151,77,31,49);c.fillRect(195,77,14,49)
        c.fillStyle=paper;c.fillRect(158,83,14,3)
      }else for(const y of [77,103])for(let k=0;k<7;k++)c.fillRect(149+k*11,y,7,18)
    })
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=4
  return {map,texture}
}
