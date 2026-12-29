import {MeshBasicMaterial} from 'three'
import type {UV} from './geometry'
import {sheet} from './cytekArt'
import {CYTEK_BOXES} from './cytekLayout'

const ink='#143441',pine='#185d57',linen='#fff9ed',teal='#88cfc3',gold='#f3bf6a',rust='#974931'

// The east wing's room directories, operational displays, archive drawer
// labels and invoice copies all use one texture and one signage material.
export function eastArt(){
  const {map,c}=sheet(2048,1024)
  const uv:Record<string,UV>={}
  function rect(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function label(title:string,x:number,y:number,size:number,color:string,max=2048,weight=700){
    c.font=weight+' '+size+'px Arial';c.fillStyle=color;c.fillText(title,x,y,max)
  }
  function tile(id:string,x:number,y:number,w:number,h:number,bg:string,paint:()=>void){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    rect(0,0,w,h,bg)
    paint();c.restore()
    uv[id]=[(x+2)/2048,1-(y+h-2)/1024,(w-4)/2048,(h-4)/1024]
  }
  const signs=[
    ['Finance','ACCOUNTS PAYABLE',pine],['Records','INVOICE REGISTER',rust],['Invoice archive','ORIGINALS',rust],
    ['Purchasing','VENDOR SERVICES',pine],['Security','RESPONSE TEAM',ink],['Incident response','SECURITY OPERATIONS',ink],
    ['Print room','WEST WING',ink],['East wing','FINANCE    /    RECORDS',pine],['Juniper','MEETING ROOM',pine],
    ['Staff atrium','GARDEN LOUNGE',pine],['Invoice files','ARCHIVE    /    A–Z',rust],['Mail room','INTERNAL DELIVERY',rust]
  ]
  signs.forEach(([room,note,color],i)=>tile('sign'+i,(i%4)*512,Math.floor(i/4)*120,512,120,color,()=>{
    rect(20,20,6,80,gold)
    label(room,44,67,55,linen,450)
    label(note,46,99,18,i===1||i===2||i>9?'#f4d2b3':teal)
  }))
  for(const contained of [false,true])tile(contained?'resolved':'review',contained?704:0,360,704,472,ink,()=>{
    c.scale(704/1024,1)
    rect(0,0,1024,75,'#0c2733')
    label('CYTEK',32,53,42,linen)
    label('SECURITY OPERATIONS',264,50,25,teal)
    label('IR-041',843,50,27,linen)
    label(contained?'Incident contained':'Invoice under review',40,151,49,linen)
    label(contained?'Confirmed phishing':'Suspected phishing',42,196,25,'#a8c7d6',434,400)
    const events=contained?['Finance flagged the message','Purchasing confirmed the fake','Security removed every copy']:
      ['Finance flagged the message','Compare the invoices','Send both copies to Security']
    for(const [i,item] of events.entries()){
      const y=244+i*74
      if(i<2)rect(57,y,4,74,'#457c7e')
      c.beginPath();c.arc(59,y,13,0,Math.PI*2);c.fillStyle=contained||!i?teal:'#457c7e';c.fill()
      label(item,98,y+10,30,linen,468,500)
    }
    c.lineWidth=26;c.strokeStyle=contained?teal:gold;c.beginPath();c.arc(798,244,121,0,Math.PI*2);c.stroke()
    label(contained?'12 / 12':'12',contained?713:763,265,59,linen)
    label(contained?'EMAILS REMOVED':'EMAILS FLAGGED',674,432,27,gold)
  })
  tile('mural',1408,360,640,472,'#f2dfc6',()=>{
    c.scale(640/1024,1)
    c.fillStyle='#e59b69';c.beginPath();c.arc(680,168,127,0,Math.PI*2);c.fill()
    for(const [i,color] of ['#bfb79b','#829d92','#3f716e','#204949'].entries()){
      c.beginPath();c.moveTo(0,472)
      for(let j=0;j<=64;j++){
        c.lineTo(j*16,174+i*73+87*Math.sin(j*.072+i*.4)+26*Math.cos(j*.25+i))
      }
      c.lineTo(1024,472);c.fillStyle=color;c.fill()
    }
    for(let j=0;j<25;j++){
      const x=j*37-13,y=312+54*Math.sin(j*.3)+11*Math.cos(j*3)
      rect(x,y,33,200,'#264952')
      for(let k=0;k<7;k++)rect(x+4,y+7+k*12,21,4,k%3?'#46706e':'#dca66f')
    }
    for(let j=0;j<10;j++){
      const x=120+j*72,y=70+Math.sin(j*.4)*32
      c.lineWidth=3;c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y+6);c.lineTo(x+16,y-1);c.stroke()
    }
  })
  for(const [i,code] of ['A–F','G–L','M–R','S–Z'].entries()){
    tile('index'+i,i*272,832,272,96,linen,()=>{
      rect(0,0,19,96,rust)
      label(code,38,72,67,ink)
      label('05',202,68,34,rust)
    })
    tile('drawer'+i,i*272,928,272,96,linen,()=>{
      label('ACCOUNTS',16,37,25,pine)
      label(['Q1  /  01','Q2  /  02','Q3  /  03','Q4  /  04'][i],15,82,41,ink)
      rect(234,0,38,96,[rust,'#b58631',pine,ink][i])
    })
  }
  for(const [i,copy] of ['FLAGGED','ORIGINAL'].entries()){
    tile('invoice'+i,1088+144*i,832,144,192,linen,()=>{
      const color=i?pine:rust
      rect(0,0,144,32,color)
      label('INVOICE',12,23,18,linen)
      label('No. 4826',13,62,23,ink)
      for(let j=0;j<6;j++){
        rect(12,76+11*j,j===5?60:80,4,'#b7c4c3')
        rect(103,76+11*j,25,4,'#668080')
      }
      c.translate(71,161);c.rotate(-.083)
      c.lineWidth=2;c.strokeStyle=color;c.strokeRect(-57,-14,114,28)
      label(copy,-48,7,19,color,98)
    })
  }
  tile('notice',1376,832,672,192,linen,()=>{
    rect(0,0,13,192,gold)
    label('CYTEK    /    OPERATIONS',42,55,28,ink)
    label('Staff directory',40,125,63,pine)
    label('FINANCE      RECORDS      PURCHASING      SECURITY',42,171,20,ink)
  })
  return {uv,material:new MeshBasicMaterial({map})}
}

// Daylight, corner occlusion, runner rugs and the atrium's parquet inlay are
// baked onto one floor plane. No additional real-time lights are needed.
export function eastFloor(){
  const {map,c}=sheet(1440,1200)
  c.scale(24,24);c.translate(-289,6)
  function rect(x:number,z:number,w:number,d:number,tint:string){
    c.fillStyle=tint;c.fillRect(x,z,w,d)
  }
  rect(289,-6,60,50,'#a29d95')
  for(let x=289;x<349;x++)for(let z=-6;z<44;z++){
    const stripe=(x*503+z*241+x*z+19)%4
    const shades=z>=22&&x<319?['#82979b','#8d9da1','#8e9f9e','#869c9c']:
      z<2&&x>302?['#ccb49f','#d2bbaa','#d6bdad','#d9c5ae']:
      ['#c7c6bf','#c3c1b7','#cccdc6','#c1bdb1']
    rect(x,z,.996,.996,shades[stripe])
    for(let i=0;i<9;i++){
      if((x+z)%2)rect(x+i/9,z,.036,1,'#4141360d')
      else rect(x,z+i/9,1,.036,'#4141360d')
    }
  }
  function parquet(x:number,z:number,w:number,d:number){
    c.save();c.beginPath();c.rect(x,z,w,d);c.clip()
    rect(x,z,w,d,'#996e55')
    for(let row=0;row<d*5;row++)for(let j=-1;j<w*.5;j++){
      rect(x+2*j+(row%3)*.65,z+row*.2,1.996,.194,
        ['#d0a279','#e1b28c','#dcaf8a','#ddba99','#bf946c'][Math.abs(3*row+j*row+j)%5])
    }
    c.restore()
  }
  parquet(289,15.1,22.6,6.93)
  parquet(311.6,8.3,26.4,13.34)
  parquet(324.66,28.42,13.34,7.45)
  parquet(319.1,35.87,29.9,8.13)
  for(const [i,r] of [5.14,5.02,4.96,4.84].entries()){
    c.fillStyle=['#6c8174','#e2c59a','#5c7769','#87a293'][i]
    c.beginPath();c.arc(324.83,14.45,r,0,2*Math.PI);c.fill()
  }
  for(const dir of [-1,1]){
    const edge=19+25*dir
    c.save();c.translate(289,edge);c.scale(1,-dir);c.transform(1,0,-.31,1,0,0)
    const sun=c.createLinearGradient(0,0,0,10)
    sun.addColorStop(0,'#fff5c592');sun.addColorStop(1,'#fff8d900')
    c.fillStyle=sun
    for(let j=0;j<19;j++){
      c.fillRect(j*10/3,0,3.17,4.51)
      c.fillRect(j*10/3,4.8,3.17,5.17)
    }
    c.restore()
  }
  const sky=c.createRadialGradient(324.83,14.45,1,324.83,14.45,8)
  sky.addColorStop(0,'#ffefb68a');sky.addColorStop(1,'#fff6cc00')
  c.fillStyle=sky;c.fillRect(316,6,18,18)
  for(const b of CYTEK_BOXES){
    if(b.label==='floor'||b.x<289||b.y-b.h/2>.24)continue
    for(let j=1;j<=5;j++){
      const k=.021*j*j
      rect(b.x-b.w/2-k,b.z-b.d/2-k,b.w+2*k,b.d+2*k,'#3025180e')
    }
  }
  return map
}
