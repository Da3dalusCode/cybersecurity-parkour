import {CanvasTexture,MeshBasicMaterial,SRGBColorSpace,type Group} from 'three'
import {clock,noticeboard,whiteboard} from './architecture'
import type {Art} from './finishes'
import {keyboard,monitor,mug,officeChair,pencils,phone,plant,potted,stack,taskChair,vaultMat,worktop} from './furniture'
import {SetBuilder,type UV} from './geometry'
import {PRIVATE_BOXES,PRIVATE_DESKS,SAM_OFFICE,SUITE_X} from './privateLayout'

const pi=Math.PI,half=pi/2,H=SAM_OFFICE.h
const walnut='#945f44',espresso='#48322b',brass='#dbb26f',iron='#28373b',ivory='#f4e9d3'
const teal='#24545b',linen='#e5d7c4',lamp='#fff1cd'

// One small atlas holds the etched brass plaques and a pair of framed
// panoramic prints. Keep sharp lettering separate from the shared office art.
function gallery(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  const areas:Record<string,UV>={}
  function tile(name:string,x:number,y:number,w:number,h:number,paint:()=>void){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    paint();c.restore()
    areas[name]=[(x+3)/1024,1-(y+h-3)/1024,(w-6)/1024,(h-6)/1024]
  }
  for(const [i,name] of ['Sam','HR','Accounting','Lounge'].entries()){
    tile(name,i%2*512,768+Math.floor(i/2)*128,512,128,()=>{
      const gloss=c.createLinearGradient(0,0,512,80)
      gloss.addColorStop(0,'#192829');gloss.addColorStop(.52,'#30484a');gloss.addColorStop(1,'#172625')
      c.fillStyle=gloss;c.fillRect(0,0,512,128)
      c.fillStyle='#ffe3ae';c.textAlign='center';c.textBaseline='middle'
      if(name==='Sam'){
        c.font='bold 82px Georgia, serif';c.fillText('Sam',147,66)
        c.fillRect(265,24,2,80)
        c.font='bold 55px Arial';c.fillText('CEO',379,70)
      }else{
        c.font='bold 68px Arial';c.fillText(name==='HR'?'Human Resources':name,256,67,456)
      }
    })
  }
  const disc=(x:number,y:number,r:number,colour:string)=>{
    c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()
  }
  tile('ridge',0,0,1024,432,()=>{
    const sky=c.createLinearGradient(0,0,0,300)
    sky.addColorStop(0,'#51878d');sky.addColorStop(.57,'#edbb85');sky.addColorStop(1,'#ffdf99')
    c.fillStyle=sky;c.fillRect(0,0,1024,432)
    disc(713,158,86,'#fff0bc')
    for(const [i,tint] of ['#b97f67','#875a51','#4f6465','#284d50','#173339'].entries()){
      c.fillStyle=tint;c.beginPath();c.moveTo(0,432)
      for(let j=0;j<=256;j++){
        const t=j/256
        const y=170+58*i+47*Math.sin(t*8+i*1.6)+20*Math.sin(t*23+i*3.1)+7*Math.sin(t*56+i)+3*Math.cos(j*3)
        c.lineTo(j*4,y)
      }
      c.lineTo(1024,432);c.closePath();c.fill()
    }
    c.strokeStyle='#344741';c.lineWidth=3
    for(const [x,y] of [[408,137],[441,148],[455,125]]){
      c.beginPath();c.moveTo(x-10,y-4);c.lineTo(x,y);c.lineTo(x+11,y-6);c.stroke()
    }
  })
  tile('current',0,432,1024,336,()=>{
    c.fillStyle='#f1ddba';c.fillRect(0,0,1024,336)
    disc(252,224,190,'#c9774b');disc(750,122,218,'#22494e')
    disc(749,122,144,'#417577');disc(749,122,75,'#dda75a')
    c.strokeStyle='#f9cb82';c.lineWidth=4
    for(let i=0;i<16;i++){
      c.beginPath();c.moveTo(-5,72+i*9);c.bezierCurveTo(430,72+i*9,575,288-i*8,1030,288-i*8);c.stroke()
    }
  })
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return {areas,material:new MeshBasicMaterial({map})}
}

function plaque(m:SetBuilder,uv:UV,w:number){
  m.bevel(0,0,0,w+.036,w/4+.036,.037,.009,brass)
  m.label(0,0,.02,w,w/4,uv)
}
function picture(m:SetBuilder,uv:UV,w:number,h:number){
  m.block(0,0,0,w+.36,h+.36,.096,espresso,'oak')
  m.block(0,0,.05,w+.29,h+.29,.019,brass)
  m.block(0,0,.061,w+.25,h+.25,.015,ivory)
  m.label(0,0,.07,w,h,uv)
}
function sconce(m:SetBuilder){
  m.block(0,0,0,.19,1.1,.055,espresso,'oak')
  m.can(0,0,.096,.059,.91,lamp,1,12,'light')
  for(const side of [-1,1])m.can(0,side*.47,.096,.072,.067,brass,1,12)
}
function wall(m:SetBuilder,w:number,executive:boolean){
  m.block(0,H/2,0,w,H,.18,executive?linen:'#e4e0d6','trim')
  for(const side of [-1,1]){
    const a=m.at(0,0,side*.09,side===1?0:pi)
    a.block(0,.075,.019,w,.15,.044,espresso,'oak')
    a.block(0,H-.092,.023,w,.184,.062,walnut,'oak')
    a.block(0,H-.208,.02,w,.043,.045,lamp,'light')
    if(executive){
      const n=Math.ceil(w/1.12)
      for(let i=0;i<n;i++)a.block(w*((i+.5)/n-.5),.623,.012,w/n-.012,.962,.03,walnut,'oak')
      a.block(0,1.114,.025,w,.051,.05,brass)
    }else a.block(0,.188,.013,w,.044,.032,'#b79867')
  }
}
function glass(m:SetBuilder,w:number){
  const n=Math.ceil(w/2.4)
  m.plane(0,2.38,0,w,4.56,'#7ca8b7','glass')
  for(let i=0;i<=n;i++){
    const post=m.at(w*(i/n-.5),0,0)
    post.block(0,H/2,0,.067,H,.115,iron,'trim')
    post.block(0,.26,0,.084,.52,.139,brass)
  }
  for(const y of [.082,3.68,H-.08])m.block(0,y,0,w,.132,.134,iron,'trim')
  for(const y of [1.08,1.42])m.block(0,y,0,w,.024,.025,'#eceadf','trim')
  for(let i=0;i<n*8;i++){
    const p=m.at(w*((i+.5)/(n*8)-.5),1.25,.003,0,0,pi/4)
    p.plane(0,0,0,.12,.12,ivory,'glass')
  }
}

// A straight timber casing and a recessed walnut leaf, seen from both sides.
// Local +Z is the public side, with the hinge on the left of the opening.
function doorway(m:SetBuilder,w:number,reverse=false){
  m.block(0,(2.64+H)/2,0,w,H-2.64,.18,reverse?linen:'#e4e0d6','trim')
  for(const side of [-1,1]){
    m.block(side*(w/2+.044),1.343,0,.134,2.686,.275,espresso,'oak')
    m.block(side*(w/2+.044),1.343,.142,.027,2.686,.014,brass)
  }
  m.block(0,2.684,0,w+.22,.116,.276,espresso,'oak')
  m.block(0,2.685,.141,w+.154,.021,.017,brass)
  m.block(0,H-.092,0,w,.184,.281,walnut,'oak')
  const span=reverse?1.58:1.5
  const leaf=m.at((reverse?1:-1)*(w/2-.04),0,-.09-span/2,half)
  leaf.block(0,1.32,0,span,2.58,.08,walnut,'oak')
  for(const side of [-1,1]){
    const face=leaf.at(0,0,.04*side,side>0?0:pi)
    for(const [y,h] of [[.48,.65],[1.707,1.54]]){
      face.block(0,y,.005,span-.26,h,.018,espresso,'oak')
      face.block(0,y,.015,span-.32,h-.06,.016,'#875339','oak')
    }
    const handle=face.at(side*(span/2-.142),1.03,.03)
    handle.block(0,0,0,.082,.276,.018,brass)
    handle.at(0,0,.031,0,half).can(0,0,0,.023,.055,brass)
    handle.block(-side*.06,0,.056,.152,.032,.032,brass)
  }
}

// The high back and arms stay inside the same 1.12 m envelope as the vault.
// A folded throw carries the office's hand-plant stripes across both faces.
function sofa(m:SetBuilder,route:boolean){
  const cloth=route?'#417b78':'#ac603c',base=route?'#284e50':'#753c2d'
  m.contact(0,.022,0,5.5,2)
  m.block(0,.119,0,3.93,.17,1,espresso,'oak')
  m.block(0,.181,0,3.96,.038,1.022,brass)
  m.bevel(0,.284,0,4.08,.22,1.074,.073,base,'fabric')
  m.bevel(0,.555,-.415,4.03,.67,.286,.071,cloth,'fabric')
  for(const i of [-1,0,1]){
    const seat=m.at(i*1.22,0,0)
    seat.bevel(0,.429,.123,1.209,.205,.838,.071,cloth,'fabric')
    seat.block(0,.432,.543,1.074,.008,.005,base)
    const back=seat.at(0,.677,-.232,0,-.14)
    back.bevel(0,0,0,1.2,.398,.177,.075,cloth,'fabric')
    for(const x of [-.31,.31])back.orb(x,.026,.09,.038,.038,.012,base)
  }
  for(const side of [-1,1]){
    m.bevel(side*1.925,.476,.085,.222,.448,.936,.061,cloth,'fabric')
    const pillow=m.at(side*1.53,.712,.024,side*-.21,-.21,side*-.19)
    pillow.bevel(0,0,0,.475,.458,.198,.092,side>0?'#ecb861':'#f2d8b8','fabric')
    pillow.orb(0,0,.098,.034,.034,.012,base)
  }
  if(route){
    vaultMat(m.at(0,.889,-.42),.284)
    for(const side of [-1,1])for(const [i,c] of ['#f06444','#ffba56','#faf0bb'].entries()){
      const x=side*(.5625-.055*i)
      m.block(x,.6,-.56,.055,.55,.006,c,'fabric')
      m.block(x,.54,.204,.055,.011,.69,c,'fabric')
      m.block(x,.448,.544,.055,.18,.009,c,'fabric')
    }
  }
}

function lowTable(m:SetBuilder,art:Art,w:number,d:number){
  m.contact(0,.02,0,w*1.36,d*1.54)
  for(const x of [-.76,.76]){
    m.can(x,.214,0,.253,.411,espresso,1,16,'oak')
    m.can(x,.055,0,.264,.052,brass,1,16)
  }
  m.bevel(0,.404,0,w-.04,.036,d-.04,.015,brass)
  m.bevel(0,.433,0,w,.036,d,.015,'#e7d9c1')
  plant(m.at(.67,.452,.069))
  stack(m.at(-.73,.452,.054,.19),art,.063)
  m.can(.21,.47,-.115,.218,.035,walnut,1.07,20,'oak')
  mug(m.at(.24,.49,-.098),teal)
}
function rug(m:SetBuilder,w:number,d:number,colour:string){
  m.at(0,.013,0,0,-half).plane(0,0,0,w,d,colour,'fabric')
  for(const side of [-1,1]){
    const edge=m.at(0,.016,0,0,-half)
    for(const inset of [.092,.168]){
      edge.plane(side*(w/2-inset),0,0,.022,d-inset*2,'#d5ad74','fabric')
      edge.plane(0,side*(d/2-inset),0,w-inset*2,.022,'#d5ad74','fabric')
    }
    for(const corner of [-1,1]){
      edge.at(side*(w/2-.37),corner*(d/2-.37),.001,0,0,pi/4).plane(0,0,0,.176,.176,'#e4bc80','fabric')
    }
  }
}
function bossDesk(m:SetBuilder,art:Art,uv:UV){
  m.contact(0,.021,0,5.68,2.96)
  for(const side of [-1,1]){
    const drawer=m.at(side*1.421,0,0)
    drawer.block(0,.385,0,.92,.769,1.14,walnut,'oak')
    drawer.block(0,.055,0,.94,.082,1.154,espresso,'oak')
    drawer.block(0,.105,0,.931,.014,1.15,brass)
    for(const y of [.214,.433,.652]){
      drawer.bevel(0,y,.571,.86,.197,.026,.009,'#89513d','oak')
      drawer.block(0,y,.6,.187,.018,.032,brass)
    }
  }
  m.block(0,.477,-.541,2,.626,.082,espresso,'oak')
  for(let i=-10;i<=10;i++)m.block(i*.089,.473,-.588,.067,.544,.033,'#a97554','oak')
  m.bevel(0,.798,0,4.24,.064,1.3,.021,walnut,'oak')
  m.block(0,.757,0,4.192,.017,1.264,brass)
  plaque(m.at(0,.939,-.543,pi),uv,.694)
  m.bevel(0,.833,.061,1.36,.006,.79,.003,teal,'fabric')
  keyboard(m.at(0,.837,.199),art)
  monitor(m.at(-1.19,.831,-.09,.437),art,1)
  phone(m.at(1.587,.831,.164,-.474))
  mug(m.at(.519,.838,.191),'#ece7de')
  pencils(m.at(-.644,.837,-.211))
  stack(m.at(1.155,.831,-.286,-.08),art,.113)
  const light=m.at(1.772,.831,-.274)
  light.can(0,.021,0,.106,.042,brass,1.08,16)
  light.can(0,.289,0,.014,.57,brass)
  light.can(0,.588,0,.218,.211,lamp,.63,20,'light')
  light.can(0,.49,0,.222,.022,brass,1,20)
}
function library(m:SetBuilder){
  m.block(0,1.91,0,6.8,3.82,.72,espresso,'oak')
  const cloth=['#477270','#c18c59','#354e5e','#773e37','#d2bc95','#332b35']
  for(let i=0;i<5;i++){
    const bay=m.at((i-2)*1.335,0,.321)
    bay.block(0,2.216,.042,1.277,2.81,.02,'#2d2421','oak')
    bay.block(0,.454,.047,1.285,.84,.052,walnut,'oak')
    bay.block(0,.707,.085,.283,.023,.04,brass)
    for(let j=0;j<4;j++){
      const shelf=bay.at(0,.861+j*.689,.032)
      shelf.block(0,0,0,1.32,.068,.093,walnut,'oak')
      shelf.block(0,.651,.03,1.21,.012,.015,lamp,'light')
      if((i+2*j)%4===0){
        shelf.loft([[.036,.131,.03],[.251,.165,.044],[.37,.068,.022],[.47,.062,.018]],i%2?brass:'#92b4aa',14)
      }else{
        for(let k=0;k<8;k++){
          const book=shelf.at((k-3.5)*.133,0,.035)
          const height=.289+.034*((i*11+j*3+k*7)%8)
          book.block(0,.036+height/2,0,.121,height,.053,cloth[(i+2*j+k)%6],'fabric')
          book.block(0,height-.072,.029,.091,.017,.004,brass)
        }
      }
    }
  }
}

function files(m:SetBuilder){
  m.block(0,.52,0,4.31,1.024,.607,iron)
  m.block(0,1.019,0,4.32,.062,.68,walnut,'oak')
  for(let i=-1;i<=1;i++)for(const y of [.212,.517,.822]){
    const drawer=m.at(i*1.419,y,.312)
    drawer.block(0,0,0,1.39,.293,.043,'#c9c2b5')
    drawer.block(0,.045,.048,.223,.024,.052,iron)
    drawer.block(-.396,.008,.025,.181,.072,.008,'#fff8da')
    drawer.block(-.393,.014,.031,.113,.012,.006,'#695f57')
  }
  plant(m.at(-1.7,1.05,0))
}

function pendant(m:SetBuilder,width:number){
  for(const side of [-1,1])m.block(side*width*.39,4.31,0,.014,.99,.014,iron)
  m.block(0,3.82,0,width,.112,.171,brass)
  m.block(0,3.756,0,width-.061,.04,.157,lamp,'light')
}

function cornerOffice(s:SetBuilder,art:Art,uv:Record<string,UV>){
  // Window light picks out the alternating walnut floorboards and the
  // fine double border of the wool carpet.
  const floor=s.at(6,.007,6.96,0,-half)
  for(let i=0;i<34;i++){
    floor.plane(0,(i-16.5)*.407,0,11.82,.406,['#a87754','#b68660','#b2835b','#ae795c'][i%4],'oak')
  }
  rug(s.at(6,0,3.84),8.04,6.23,'#335c61')
  rug(s.at(5,0,10.81),6.38,3.93,'#cda479')
  bossDesk(s.at(6,0,3,pi),art,uv.Sam)
  officeChair(s.at(6,0,1.62),'#683e2a',true)
  s.contact(6,.014,1.62,1.45,1.36)
  s.bevel(6,1.173,1.3,.502,.224,.157,.064,'#693e2b','fabric')
  for(const side of [-1,1]){
    const chair=s.at(6+side*1.32,0,4.72,pi+side*.19)
    officeChair(chair,teal,false)
    chair.contact(0,.014,0,1.42,1.32)
  }
  library(s.at(11.48,0,4.18,-half))
  sofa(s.at(5,0,11.6,pi),false)
  lowTable(s.at(5,0,9.7),art,2.8,1.16)
  const back=s.at(6,0,13.906,pi)
  back.block(0,2.879,0,11.74,3.435,.102,'#345758','fabric')
  for(const side of [-1,1]){
    sconce(back.at(3.62*side,2.26,.067))
    for(let i=0;i<12;i++)back.block((4.25+i*.14)*side,2.88,.073,.092,3.44,.104,walnut,'oak')
  }
  picture(back.at(.76,2.603,.122),uv.ridge,4.83,2.02)
  for(const side of [-1,1]){
    s.block(6+side*4.68,4.695,7,.37,.245,11.89,espresso,'oak')
    s.block(6+side*4.68,4.567,7,.052,.021,11.63,lamp,'light')
    s.block(6,4.695,7+side*5.84,9.01,.245,.217,espresso,'oak')
  }
  pendant(s.at(6,0,3),3.46)
  pendant(s.at(5,0,10.25),2.44)
}

function workingOffices(s:SetBuilder,art:Art){
  for(const {x,z,id,room} of PRIVATE_DESKS){
    const desk=s.at(x,0,z,pi)
    rug(s.at(x,0,3.49),6.14,5.43,room==='HR'?'#7b9190':'#677d8c')
    worktop(desk,4.24,1.3,.78,1,id)
    desk.contact(0,.021,0,5.8,2.17)
    monitor(desk.at(0,.78,-.16),art,id)
    keyboard(desk.at(0,.78,.31),art)
    mug(desk.at(.51,.78,.127),room==='HR'?teal:'#b45139')
    stack(desk.at(-1.33,.78,-.172,.12),art,.103)
    phone(desk.at(1.328,.78,.09,-.21))
    pencils(desk.at(-.712,.78,-.231))
    taskChair(s.at(x,0,z-1.17),id)
    s.contact(x,.014,z-1.17,1.49,1.27)
    for(const side of [-1,1]){
      const chair=s.at(x+side*1.1,0,z+1.62,pi+side*.21)
      officeChair(chair,'#85513c',false)
      chair.contact(0,.014,0,1.42,1.32)
    }
    files(s.at(x-8.48,0,4.1,half))
    const board=s.at(x-8.858,2.185,4.1,half)
    if(room==='HR')noticeboard(board,art,2.84)
    else whiteboard(board,art)
    clock(s.at(x+.54,2.63,9.875,pi))
    const farWall=s.at(room==='HR'?34.876:49.876,0,5.04,-half)
    farWall.block(0,2.433,0,6.47,3.89,.056,room==='HR'?'#608783':'#4e667b','fabric')
    for(const side of [-1,1]){
      sconce(farWall.at(side*2.54,2.22,.048))
      farWall.block(side*3.16,2.43,.044,.037,3.89,.045,brass)
    }
    farWall.block(0,2.27,.064,3.61,2.327,.064,espresso,'oak')
    farWall.block(0,2.27,.102,3.54,2.258,.032,ivory)
    farWall.print(0,2.27,.127,3.21,1.908,art.map.postcard)
    pendant(s.at(x,0,3.34),3.78)
    pendant(s.at(x-4.4,0,6.31,half),3.78)
  }
}

function lounge(s:SetBuilder,art:Art,uv:Record<string,UV>){
  rug(s.at(31.5,0,17.46),13.49,7.92,'#aa8161')
  sofa(s.at(27,0,18,half),true)
  sofa(s.at(36,0,18,-half),true)
  lowTable(s.at(31.65,0,20.35),art,2.7,1.1)
  // Slatted island above the sofas, leaving both glass doorways open
  // above eye level for the moving camera.
  s.block(31.5,4.733,17,17,.134,8.34,iron,'trim')
  for(let i=0;i<49;i++){
    s.block(31.5+(i-24)*.34,4.583,17,.139,.181,8.34,walnut,'oak')
  }
  for(const side of [-1,1]){
    const x=31.5+side*9.5
    s.block(x,4.247,18,.14,1.2,4,iron,'trim')
    s.block(x,3.643,18,.15,.041,4,brass)
    plaque(s.at(x+side*.089,3.942,18,side*half),uv.Lounge,1.55)
    pendant(s.at(31.5+side*5.64,0,17,half),4.96)
  }
  for(const [x,z,y] of [[30.12,16.92,3.67],[31.5,15.91,3.89],[32.87,16.94,3.49]]){
    s.can(x,(4.66+y)/2,z,.018,4.66-y,iron)
    s.can(x,y+.146,z,.462,.254,brass,.55,24)
    s.can(x,y+.016,z,.436,.045,lamp,1,24,'light')
  }
}

function corridor(s:SetBuilder,art:Art,uv:Record<string,UV>){
  doorway(s.at(12,0,10,half),1.7,true)
  plaque(s.at(12.128,1.61,11.57,half),uv.Sam,.964)
  for(const z of [1.23,7.93,13.14])sconce(s.at(12.124,2.15,z,half))
  picture(s.at(16.5,2.275,.129),uv.current,5.21,1.72)
  picture(s.at(12.158,2.399,4.46,half),uv.ridge,3.82,1.59)
  // A quiet relief on the wall opposite Sam, visible on the last turn.
  const relief=s.at(20.893,2.324,5.12,-half)
  relief.block(0,0,0,7.36,3.4,.043,teal,'fabric')
  for(let i=-15;i<=15;i++){
    const h=.76+.76*Math.sin(i*.344+.48)+.41*Math.sin(i*1.13)
    const slat=relief.at(i*.211,h*.32,.06)
    slat.block(0,0,0,.143,1.58,.059,walnut,'oak')
    slat.block(0,-.58,.031,.143,.063,.01,brass)
  }
  for(const side of [-1,1])sconce(relief.at(side*4.124,0,.036))
  for(const [i,x] of [24.8,39.8].entries()){
    doorway(s.at(x,0,10),1.6)
    plaque(s.at(x+1.83,1.675,10.111),uv[PRIVATE_DESKS[i].room],1.41)
    sconce(s.at(x-1.68,2.18,10.112))
  }
  const cabinet=s.at(5,0,15.04)
  cabinet.contact(0,0,0,10,1.8)
  cabinet.block(0,.434,0,7.93,.834,.872,espresso,'oak')
  cabinet.block(0,.884,0,8,.072,.94,'#d2c5a9')
  for(let i=0;i<10;i++){
    const door=cabinet.at((i-4.5)*.789,.46,.452)
    door.block(0,0,0,.776,.746,.028,walnut,'oak')
    door.block(i%2?-.303:.303,.146,.029,.032,.189,.036,brass)
  }
  for(const side of [-1,1]){
    sconce(s.at(5+side*3.67,2.3,14.138))
    plant(cabinet.at(side*3.18,.92,0))
  }
  picture(s.at(5,2.386,14.158),uv.current,5.62,1.83)
  stack(cabinet.at(-1.78,.92,0,-.163),art,.108)
  for(const x of [4.8,16.5])pendant(s.at(x,0,18),3.8)
  // Vertical fins and fabric bays soften the noise in the private hall.
  for(const [x,z,yaw] of [[5.4,23.894,pi],[26.1,25.105,0],[37.26,25.105,0]]){
    const a=s.at(x,0,z,yaw)
    a.block(0,2.312,.013,9.1,3.84,.065,'#38545d','fabric')
    for(let i=-12;i<=12;i++)a.block(i*.35,2.312,.072,.13,3.84,.118,walnut,'oak')
    for(const side of [-1,1])sconce(a.at(side*4.18,2.27,.147))
  }
}

export function furnishPrivateSuite(room:Group,art:Art){
  const {areas,material}=gallery()
  const shell=new SetBuilder().at(SUITE_X,0,0)
  const materials={...art.materials,signage:material}
  const office=shell.part({shareDetails:true})
  const staff=shell.part({shareDetails:true})
  const loungeSet=shell.part({shareDetails:true})
  for(const {label,x,z,w,d} of PRIVATE_BOXES){
    const px=x-SUITE_X
    if(label==='plant'){
      const zone=px<12&&z<14?office:px>=21&&z<10?staff:px>=22?loungeSet:shell
      potted(zone.at(px,0,z))
      continue
    }
    const m=shell.at(px,0,z,d>w?half:0),length=Math.max(d,w)
    if(label==='loungeGlass')glass(m,length)
    else if(label==='officeWall'||label==='suiteWall')wall(m,length,label==='officeWall')
  }
  cornerOffice(office,art,areas)
  workingOffices(staff,art)
  lounge(loungeSet,art,areas)
  corridor(shell,art,areas)
  room.add(shell.finish('Private hall',materials),office.finish('Sam’s office',materials),
    staff.finish('HR and Accounting',materials),loungeSet.finish('Glass lounge',materials))
}
