import {furnish} from './departmentArt'
import {lab} from './departments'
import {
  CanvasTexture,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,PlaneGeometry,
  RepeatWrapping,SRGBColorSpace
} from 'three'
import {SetBuilder} from './geometry'
import {EXEC_BOXES} from './executiveLayout'
import {enclosedLift} from './elevator'
import {EXEC_LIFT} from './liftLayout'
import {lightExecutiveFloor} from './lighting'
import {keyboard,monitor,mug,phone,potted,softSeat,stack,worktop,pencils,vaultMat} from './furniture'
import type {Art} from './finishes'

const pi=Math.PI, half=pi*.5
const walnut='#926048', dark='#402e29', brass='#e1bc7b', trim='#3a3c42', green='#234849'

function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,repeat=false){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d')!)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  if(repeat)map.wrapS=map.wrapT=RepeatWrapping
  return map
}

function surface(room:Group,mat:MeshLambertMaterial|MeshBasicMaterial,x:number,y:number,z:number,w:number,h:number,yaw=0,floor=false){
  const geo=new PlaneGeometry(w,h)
  if(floor){
    geo.rotateX(-half)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/3,uv.getY(i)*h/3)
  }
  const p=new Mesh(geo,mat)
  p.rotation.y=yaw;p.position.set(x,y,z)
  p.receiveShadow=true
  room.add(p)
  return p
}

function sign(room:Group,x:number,y:number,z:number,w:number,title:string,subtitle:string,yaw=pi,ratio=4) {
  const h=w/ratio
  const map=texture(1024,256,c=>{
    const g=c.createLinearGradient(160,15,720,250)
    g.addColorStop(0,green);g.addColorStop(1,'#182e31')
    c.fillStyle=g;c.fillRect(0,0,1024,256)
    c.strokeStyle='#c6aa74';c.lineWidth=4;c.strokeRect(9,9,1006,238)
    c.textAlign='center';c.fillStyle='#ffe4ab'
    c.font='bold 100px Georgia, serif';c.fillText(title,512,subtitle?131:163,926)
    c.fillStyle='#eee8db';c.font='bold 42px Arial';c.fillText(subtitle,512,206,932)
  })
  return surface(room,new MeshBasicMaterial({map}),x,y,z,w,h,yaw)
}

function executiveDesk(m:SetBuilder,art:Art,room:Group){
  m.contact(0,0,0,4.6,2.6)
  for(const side of [-1,1]){
    const drawer=m.at(side*1.075,0,0)
    drawer.block(0,.385,0,.764,.769,1.07,walnut,'oak')
    drawer.block(0,.055,0,.804,.082,1.091,dark,'oak')
    drawer.block(0,.105,0,.782,.014,1.08,brass)
    for(const y of [.214,.433,.652]){
      drawer.bevel(0,y,.538,.71,.197,.026,.009,'#89513d','oak')
      drawer.block(0,y,.565,.187,.018,.032,brass)
    }
  }
  m.block(0,.477,-.436,1.49,.626,.073,dark,'oak')
  for(let i=-8;i<=8;i++)m.block(i*.081,.473,-.477,.062,.544,.033,'#845341','oak')
  m.bevel(0,.798,0,3.05,.064,1.17,.021,'#906047','oak')
  m.block(0,.757,0,3.013,.009,1.152,brass)
  m.bevel(0,.833,0,1.08,.006,.68,.003,green,'fabric')
  keyboard(m.at(0,.837,.14),art)
  monitor(m.at(-1.01,.831,-.022,.44),art,1)
  phone(m.at(1.203,.831,.165,-.58))
  mug(m.at(.469,.838,.191),'#ece7de')
  pencils(m.at(-.58,.831,-.205))
  stack(m.at(.913,.83,-.26,-.08),art,.143)
  m.bevel(0,.908,-.435,.624,.148,.045,.012,brass)
  sign(room,65.4,.908,37.539,.59,'Sam','')
  m.can(1.257,.852,-.23,.092,.036,brass,1.08,20)
  m.can(1.257,1.1,-.23,.014,.504,brass)
  m.can(1.257,1.41,-.23,.201,.235,'#ffe5b2',.63,22,'light')
}

function board(m:SetBuilder,zone:number){
  m.contact(0,0,0,1.21,1.52)
  m.bevel(0,.753,0,.571,1.506,.28,.043,'#474d51')
  m.bevel(0,1.16,.062,.727,1.012,.297,.04,'#d7d6c9')
  m.block(0,1.16,.215,.648,.93,.02,'#282f35')
  m.block(0,1.294,.242,.581,.381,.052,'#414951')
  m.bevel(0,1.213,.33,.352,.161,.167,.026,'#a63b27')
  m.bevel(0,1.205,.407,.272,.078,.024,.01,'#e75d38')
  for(const x of [-.239,.239]){
    m.block(x,.881,.238,.036,.26,.028,brass)
    m.block(x,.881,.255,.018,.2,.011,'#392c20')
  }
  for(let j=0;j<3;j++)m.block((j-1)*.095,.856,.239,.072,.064,.018,j<zone?'#ffc360':'#6d746a','light')
  for(const x of [-.265,.265])for(const y of [.759,1.569])m.at(x,y,.247,0,half).can(0,0,0,.014,.011,'#b0b7bb')
}

function glazing(m:SetBuilder,w:number,h:number){
  m.block(0,h/2,0,w,h,.045,'#8caebb','glass')
  for(const y of [.12,h-.07])m.block(0,y,0,w,.13,.145,trim,'trim')
  const n=Math.ceil(w/2.33)
  for(let i=0;i<=n;i++)m.block(w*(i/n-.5),h/2,0,.054,h,.128,trim,'trim')
  for(const y of [1.15,1.229])m.block(0,y,0,w,.032,.048,'#e4edf1','glass')
  m.block(0,1.408,0,w,.248,.048,'#e4edf1','glass')
}

export function createExecutive(art:Art){
  const room=new Group()
  room.name='02 · Executive floor'
  const shell=new SetBuilder(), furniture=new SetBuilder()
  let seed=3871
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const carpet=texture(512,512,c=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.save();c.translate(i*64+32,j*64+32)
      c.fillStyle=['#7d868b','#81898d','#7b8387','#7c8488'][(i+j*3)%4]
      c.fillRect(-32,-32,64,64)
      if((i+j)%2)c.rotate(half)
      for(let k=-32;k<32;k++){
        c.fillStyle=rand()<.5?'#f0e3d915':'#222b3b22';c.fillRect(k,-32,1,64)
      }
      c.restore()
    }
    const p=c.getImageData(0,0,512,512)
    for(let i=0;i<p.data.length;i+=4){
      const n=27*(rand()-.5);p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n
    }
    c.putImageData(p,0,0)
  },true)
  const rug=new MeshLambertMaterial({map:carpet,color:'#e1dde2'})
  lightExecutiveFloor(rug,EXEC_BOXES)
  surface(room,rug,69,0,17.5,42,47,0,true)
  surface(room,rug,84,1.28,30.15,12,21.7,0,true)
  // Window bays wrap the two long elevations. A second row of buildings
  // sits well beyond the glazing, giving genuine parallax as Andrew runs.
  for(const dir of [-1,1]){
    const wall=shell.at(69+dir*21,0,17.5,-dir*half)
    glazing(wall,47,6.17)
    wall.block(0,.36,0,47,.72,.13,'#c7bdb2','trim')
    wall.block(0,.725,.029,47,.064,.33,'#926e56','oak')
    for(let i=-9;i<=9;i++){
      const section=wall.at(i*2.4,0,.12)
      const end=1.2+(i%5===0?1.4:0)
      for(let k=0;k<end;k+=.116)section.at(0,5.94-k,0,0,.43).block(0,0,0,2.38,.092,.027,'#ceced0','trim')
      section.block(0,5.94-end,0,2.39,.048,.057,'#9d9da4','trim')
    }
    for(let i=-6;i<=6;i++){
      const h=rand()*11+1
      const building=wall.at(i*6.2,0,-7-rand()*11)
      building.block(0,h-7,0,6,14,4,'#bdc6cf','trim')
      for(let y=h-1.3;y>-3;y-=2.2)building.block(0,y,2.04,5.85,1.31,.05,'#728ba1','trim')
    }
  }
  // Two open portals connect the gallery with the fabrication floor.
  for(const [x,w] of [[57.5,19],[76.5,11],[88,4]]){
    shell.block(x,3.125,-6.09,w,6.25,.18,'#e6ddd2','trim')
    shell.block(x,.76,-5.97,w,1.52,.06,walnut,'oak')
    shell.block(x,1.53,-5.956,w,.04,.072,brass,'trim')
  }
  for(const x of [69,84]){
    shell.block(x,-.1,-6.09,4,.2,.18,trim,'trim')
    shell.block(x,5.15,-6,4,2.2,.3,green,'trim')
    for(const s of [-1,1])shell.block(x+1.96*s,2,-6,.08,4,.32,brass,'trim')
  }
  sign(room,84,4.97,-5.84,3.62,'Fabrication','PROTOTYPE LAB',0)
  sign(room,69,4.97,-5.84,3.62,'Design office','ENGINEERING',0)
  for(const z of [41]){
    const wall=shell.at(69,0,z,z<0?0:pi)
    wall.block(0,3.125,-.07,42,6.25,.14,'#e6ddd2','trim')
    for(let j=-7;j<=7;j++)wall.block(j*2.86,.76,.022,2.842,1.52,.045,walnut,'oak')
    wall.block(0,.065,.038,42,.13,.07,dark,'trim')
    wall.block(0,1.529,.037,42,.032,.071,brass,'trim')
  }
  enclosedLift(shell,art,EXEC_LIFT,2,green,brass)
  shell.block(69,6.26,17.5,42,.092,47,'#dbd5ce','trim')
  for(let i=-6;i<=6;i++){
    const col=shell.at(69+i*3.25,0,17.5)
    col.block(-1.61,6.195,0,.031,.06,47,'#a4a2a0','trim')
    if(i%2)continue
    for(let j=-5;j<=5;j++){
      const lamp=col.at(0,6.1,j*4.14)
      lamp.block(0,0,0,2.23,.16,1.036,'#afb1b2','trim')
      lamp.block(0,-.09,0,2.066,.021,.93,'#fff9f4','light')
    }
  }
  for(let j=-11;j<=11;j++)shell.block(69,6.187,17.5+j*2.07,42,.044,.037,'#aca6a2','trim')
  for(const x of [50,59.55,78.45,88]){
    shell.block(x,5.65,17.5,.61,.94,47,'#e2d9cd','trim')
    shell.block(x,5.19,17.5,.391,.045,47,'#bd9869','trim')
  }
  // A suspended slatted oak canopy draws the eye through the glass office.
  for(let i=-28;i<=28;i++)shell.block(69+i*.34,4.64,9.25,.224,.215,8.74,'#895c40','oak')
  for(const x of [64,69,74])for(const z of [7,11.3]){
    const lamp=shell.at(x,0,z)
    lamp.can(0,4.22,0,.014,.899,trim)
    lamp.can(0,3.79,0,.466,.29,brass,.91,24)
    lamp.can(0,3.64,0,.432,.03,'#fff3d0',1,24,'light')
  }
  sign(room,69,3.42,4.912,3.98,'Executive suite','02    /    XCELTEK')
  shell.block(69,3.44,5,4.22,1.14,.122,brass,'trim')
  sign(room,65.5,2.43,13.531,3.73,'Demo floor','DESIGN   /   ENGINEERING')
  sign(room,73.3,2.39,13.53,3.4,'Robotics','PROTOTYPE  /  01')
  sign(room,67.325,3.07,35.55,2.21,'Sam','')
  shell.block(65.47,3.57,38.32,8.88,.11,5.48,walnut,'oak')
  for(const x of [63.42,67.54]){
    shell.block(x,3.497,38.23,1.82,.052,.88,'#fff2df','light')
  }
  // Framed landscape behind Sam on the video call.
  const frame=shell.at(67.62,1.99,40.89,pi)
  frame.bevel(0,0,0,2.4,1.32,.08,.028,dark,'oak')
  frame.block(0,0,.046,2.28,1.2,.016,'#f5e9d7')
  frame.block(0,0,.06,2.08,1,.02,'#8db3ba')
  frame.at(.52,.18,.078,0,half).can(0,0,0,.19,.012,'#ffd596',1,32)
  for(let i=0;i<3;i++)for(let j=0;j<16;j++){
    const x=(j-7.5)*.13
    const h=.54-i*.14+.085*Math.sin(x*4+i*1.82)
    frame.block(x,(h-1)/2,.09+.01*i,.131,h,.014,['#698288','#486669','#28494b'][i])
  }
  let station=0
  for (const b of EXEC_BOXES){
    const {x,y,z,w,h,d}=b
    const floor=y-h/2
    const m=furniture.at(x,floor,z)
    switch(b.label){
      case 'lintel':m.block(0,h/2,0,w,h,d,dark,'oak');break
      case 'shelves':
        m.block(0,h/2,.2,w,h,.06,dark,'oak')
        for(let i=0;i<=4;i++)m.block((i-2)*1.06,h/2,0,.058,h,d,walnut,'oak')
        for(let j=0;j<=5;j++){
          m.block(0,.04+j*.48,0,w,.064,d,walnut,'oak')
          if(j<5)for(let i=0;i<4;i++)for(let k=0;k<8;k++){
            if((i+j)%3===1&&k>2)break
            const book=.26+rand()*.122
            m.block(i*1.06+k*.109-2.01,.075+j*.48+book/2,-.026,.102,book,.336,
              [green,'#a66b50','#ddd2b4','#34445a','#7a3940'][Math.floor(rand()*5)])
          }
        }
        break
      case 'partition': glazing(shell.at(x,0,z,d>w?half:0),Math.max(w,d),h);break
      case 'woodWall':
        shell.block(x,y,z,w,h,d,green,'trim')
        for(let i=-28;i<=28;i++)shell.block(x+i*.118,y,z-.121,.079,h,.055,i%4?walnut:'#ac7551','oak')
        break
      case 'plant': potted(m.at(0,0,0,x*.75));break
      case 'column':
        shell.bevel(x,y,z,w,h,d,.093,'#d3cec6','trim')
        for(const height of [.1,1.24])shell.block(x,height+floor,z,.65,.061,.65,brass,'trim')
        break
      case 'sofa':softSeat(m.at(0,0,0,z>30?pi:0));break
      case 'boss':executiveDesk(m,art,room);break
      case 'show':case 'long':case 'exhibit':case 'lounge':{
        const side=d>w, width=side?d:w, depth=side?w:d
        const table=m.at(0,0,0,side?half:0)
        worktop(table,width,depth,h,1,2)
        if(b.label==='show')vaultMat(table.at(0,h,0),depth)
        table.block(0,h-.12,depth*.48,width-.22,.067,.02,brass)
        table.contact(0,0,0,width*1.38,depth*1.85)
        stack(table.at(width*.5-.26,h,0,.15),art,.044)
        if(b.label==='exhibit'){
          monitor(table.at(-.94,h,-.33,.28),art,3)
          keyboard(table.at(-.91,h,.17),art)
          phone(table.at(.44,h,.11,-.29))
          mug(table.at(.84,h,-.22),'#c3ad91')
        }
        break
      }
      case 'step':
        m.block(0,h/2,0,w,h,d,'#96775f','oak')
        m.block(0,h-.017,-d*.48,w,.034,.045,brass)
        break
      case 'deck':
        m.block(0,.633,0,w,1.265,d,walnut,'oak');break
      case 'ramp':{
        const slant=Math.atan(h/w)
        m.at(0,h*.5-.047,0,0,0,slant).block(0,0,0,Math.hypot(h,w),.1,d,'#9c9186','fabric')
        break
      }
      case 'bar':case 'barLeg':
        m.bevel(0,h/2,0,w,h,d,.024,b.label==='bar'?walnut:trim)
        if(b.label==='bar'){
          m.block(0,.07,-.452,3.20,.071,.025,'#f2b245')
          pencils(m.at(1.25,h,0))
          monitor(m.at(-1.17,h,0),art,2)
        }
        break
      case 'pod':
        m.contact(0,0,0,w*1.34,d*1.77)
        m.bevel(0,h/2,0,w,h,d,.061,'#607b7c','fabric')
        m.bevel(0,h-.06,0,w+.007,.12,d+.007,.054,'#89a9a8','fabric')
        m.block(0,.051,0,w-.068,.1,d-.068,dark,'oak')
        break
      case 'fuse':{
        const yaw=[-half,pi,half,0][station]
        board(m.at(0,0,0,yaw),++station)
        sign(room,x+Math.sin(yaw)*.18,floor+1.852,z+Math.cos(yaw)*.18,1.59,
          ['Motor power','Relay','Override','Voice control'][station-1],'CONTROL   /   0'+station,yaw)
        m.block(0,1.69,0,.09,.34,.09,trim)
        break
      }
    }
  }
  room.add(shell.finish('Atrium',art.materials),furniture.finish('Executive furniture',art.materials))
  furnish(room,art,lab)
  return room
}
