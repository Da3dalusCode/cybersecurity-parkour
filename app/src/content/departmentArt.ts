import {CanvasTexture,Group,MeshBasicMaterial,SRGBColorSpace} from 'three'
import {SetBuilder,type UV} from './geometry'
import type {Art} from './finishes'
import type {Shift} from '../game/shift'
import type {Box} from '../game/types'
import {studio,plant,lab,type Department} from './departments'
import {freightRack} from './dispatch'
import {keyboard,monitor} from './furniture'
import {conveyor,dockSigns,networkRack,shipment} from './warehouse'
import {stockRoom} from './stockRoom'

const pi=Math.PI,half=pi*.5,steel='#404b55',silver='#a5b2ba',ink='#222c39',yellow='#ffc24a'
const light='#fff9ea'

// One atlas per visited department, shared by hanging boards, workstations
// and the tall bay numbers. The signs use the same room names as the HUD.
function printShop(zone:Department,accent:string){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const material=new MeshBasicMaterial({map})
  const company=zone===plant?'FACILITIES':zone===lab?'XCELTEK   /   ROBOTICS':'XCELTEK   /   WAREHOUSE'
  const cards:UV[]=[]
  for(const [i,task] of zone.tasks.entries()){
    const x=i%2*512,y=Math.floor(i/2)*256
    c.save();c.translate(x,y)
    c.fillStyle=ink;c.fillRect(0,0,512,256)
    c.fillStyle=accent;c.fillRect(0,0,12,256)
    c.fillStyle=light
    c.font='bold 22px Arial';c.fillText(company,34,46,356)
    c.font='bold 46px Arial';c.fillText(task.room.toUpperCase(),32,129,448)
    c.fillStyle=accent;c.fillRect(33,158,446,3)
    c.font='bold 34px Arial';c.fillStyle='#e3eaea';c.fillText(task.title,34,215,438)
    c.fillStyle=accent;c.font='bold 39px Arial';c.fillText('0'+(i+1),428,52)
    c.restore()
    cards.push([(x+2)/1024,1-(y+254)/1024,508/1024,252/1024])
  }
  let previous=-1,lastBypass=0
  const mark=(count:number,bypass=0)=>{
    if(count===previous&&bypass===lastBypass)return
    for(let i=0;i<zone.tasks.length;i++){
      if(previous>=0&&(previous>i)===(count>i)&&bypass===lastBypass)continue
      const x=i%2*512,y=Math.floor(i/2)*256
      const task=zone.tasks[i]
      const skip=i<count&&i>=4&&i<bypass
      c.fillStyle=skip?'#472139':i<count?'#13564b':ink
      c.fillRect(x+12,y+162,500,94)
      c.fillStyle=skip?'#ffcbdd':i<count?'#b2ffde':'#e3eaea'
      c.font='bold 34px Arial'
      c.fillText(skip?'Bypassed':i<count?'✓  '+task.done:task.title,x+34,y+215,438)
    }
    previous=count;lastBypass=bypass
    map.needsUpdate=true
  }
  return {cards,material,mark}
}

function station(s:SetBuilder,screen:UV,accent:string){
  s.contact(0,0,0,2.2,1.1)
  s.block(0,.06,0,1.28,.12,.52,ink)
  s.block(0,.464,0,.77,.822,.43,steel)
  s.block(0,.5,.218,.58,.62,.025,'#96a5aa')
  for(let i=0;i<5;i++)s.block(0,.27+i*.043,.232,.43,.014,.008,steel)
  s.block(0,1.205,0,1.26,.69,.31,ink)
  s.label(0,1.215,.159,1.2,.59,screen)
  s.block(0,.87,.08,1.26,.072,.364,accent)
  for(let i=0;i<4;i++)s.can(i*.09-.49,.923,.206,.031,.03,i===0?'#93ffbe':silver,1,8,'light')
  s.can(.47,.927,.18,.069,.06,'#d6412a',.85,12)
}

function caseBox(s:SetBuilder,w:number,d:number,h:number,colour:string){
  s.contact(0,0,0,w+.63,d+.57)
  s.block(0,h/2,0,w-.04,h-.027,d-.05,colour)
  for(const side of [-1,1]){
    const face=s.at(0,0,side*(d/2-.02),side>0?0:pi)
    for(const y of [.05,h-.057,h*.74])face.block(0,y,0,w,.07,.04,silver)
    for(const x of [-w*.5+.05,w*.5-.05])face.block(x,h/2,0,.08,h,.047,silver)
    for(const dx of [-1,1]){
      face.block(dx*w*.29,h*.7,.013,.14,.183,.032,ink)
      face.block(dx*w*.29,h*.7,.031,.074,.121,.018,silver)
      face.block(dx*w*.12,h*.42,.013,.24,.109,.017,ink)
      face.block(dx*w*.12,h*.43,.027,.191,.027,.018,silver)
    }
    s.block(side*(w*.5-.02),h-.05,0,.04,.071,d,silver)
  }
}
function blower(s:SetBuilder,rotors:SetBuilder){
  s.block(0,1.6,0,3.28,3.2,7.15,'#697f8a')
  for(const side of [-1,1]){
    const face=s.at(side*1.627,0,0,side*half)
    for(const dx of [-2.25,0,2.25]){
      const fan=face.at(dx,1.78,.026)
      fan.block(0,0,0,2.17,2.53,.084,'#8498a4')
      fan.at(0,0,.049,0,half).can(0,0,0,.923,.033,ink,1,18)
      rotors.at(side*1.627,0,0,side*half).print(dx,1.78,.103,1.81,1.81,[0,0,1,1])
      fan.at(0,0,.079,0,half).can(0,0,0,.171,.065,silver,1,8)
      for(let i=-6;i<=6;i++)fan.block(0,i*.144,.11,1.935,.022,.029,steel)
      fan.block(0,-1.106,.053,1.75,.041,.017,'#76d8db','light')
    }
    s.block(1.04*side,3.28,0,.28,.18,7.12,side===1?'#b55038':'#3082a6')
  }
}
function arm(s:SetBuilder,scale:number){
  s.contact(0,0,0,scale*5,4.6)
  s.can(0,.18,0,scale*1.16,.32,steel,1,12)
  s.can(0,.59,0,scale*.96,.51,'#dca133',.68,12)
  const orange='#ec922e'
  for(const side of [-1,1]){
    s.rod([0,.75,side*.23],[-.7*scale,2.44,side*.23],.324,orange)
    s.rod([-.7*scale,2.44,side*.23],[.85*scale,2.88,side*.23],.282,orange)
  }
  for(const [x,y] of [[0,.87],[-.7,2.44],[.85,2.88]]){
    const joint=s.at(x*scale,y,0,0,half)
    joint.can(0,0,0,.305,.823,steel,1,12)
    joint.can(0,0,0,.203,.843,silver,1,12)
  }
  s.rod([.85*scale,2.88,0],[1.434*scale,2.08,0],.227,orange)
  s.block(1.434*scale,2.02,0,.21,.316,.424,steel)
  for(const dz of [-.17,.17])s.block(1.434*scale,1.75,dz,.143,.273,.066,ink)
  s.wire([[0,1,.4],[-.8*scale,2.9,.44],[.93*scale,3.33,.41],[1.43*scale,2.13,.15]],.045,ink)
}

function services(b:SetBuilder,d:Department,accent:string){
  const {x0,x1,z0,z1,height:h}=d
  const w=x1-x0,depth=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2
  const floor=d===lab?'#afbbc0':d===plant?'#7b909f':'#91989a'
  b.block(cx,-.101,cz,w,.2,depth,floor,'trim')
  b.block(cx,h+.05,cz,w,.1,depth,d===plant?'#334353':'#71757a','trim')
  for(let x=x0+.09;x<x1;x+=3){
    b.block(x,.001,cz,.013,.002,depth,'#77787b','trim')
    b.block(x,h-.18,cz,.18,.32,depth,steel,'trim')
  }
  for(let z=z0+.09;z<z1;z+=3){
    b.block(cx,.001,z,w,.002,.014,'#6e7679','trim')
    if(z+3>z1)continue
    b.block(cx,h-.24,z,w,.23,.157,silver,'trim')
  }
  for(let x=x0+3;x<x1-1;x+=6){
    const strip=b.at(x,h-.39,cz)
    strip.block(0,0,0,.72,.09,depth,'#46535f','trim')
    for(let i=3;i<depth-1.8;i+=6){
      strip.block(0,-.059,i-depth*.5,.52,.03,3.39,d===studio?'#ffe7c6':'#dfedff','light')
    }
  }
  const lanes=d===studio?[-28,-15,-1.5,12.65]:d===lab?[54,69,84]:[198,218]
  for(const x of lanes){
    for(const side of [-1,1]){
      const track=b.at(x+side*2.05,.004,cz)
      track.block(0,0,0,.078,.003,depth,accent,'trim')
      if(d===plant){
        const line=b.at(x+side*2.6,h-.62,cz,0,half)
        line.can(0,0,0,.192,depth,side>0?'#477995':'#b55945',1,8,'trim')
        for(let i=-depth/2+.5;i<depth/2;i+=3)line.can(0,i,0,.222,.089,silver,1,8,'trim')
      }
    }
  }
}

function panel(b:SetBuilder,box:Box,d:Department,accent:string){
  const {w,h,d:depth}=box
  const side=depth>w, width=side?depth:w
  const wall=b.at(0,0,0,side?half:0)
  const thick=Math.min(w,depth)
  const stripe=box.label==='wallLine'
  const skin=d===lab?'#e5ded3':d===plant?'#acb7c0':'#b9c6ca'
  wall.block(0,h*.5,0,width,h,thick,stripe?steel:skin,'trim')
  wall.block(0,.624,0,width,1.25,thick+.022,steel,'trim')
  wall.block(0,1.26,0,width,.085,thick+.03,accent,'trim')
  wall.block(0,.13,0,width,.26,thick+.05,ink,'trim')
  if(stripe){
    for(let i=-width*.5+.56;i<width*.5-.22;i+=.8)
      wall.at(i,1.81,0,0,0,-.42).block(0,0,0,.19,.51,thick+.06,accent,'trim')
  }else for(let i=-width/2+.32;i<width/2-.32;i+=4){
    const upright=wall.at(i,0,0)
    upright.block(0,h*.5,0,.11,h,thick+.079,silver,'trim')
    if(i+3.6>width/2)continue
    upright.block(2,h-.94,0,3.77,1.21,thick+.03,ink,'trim')
    for(const dx of [1.12,2.88])upright.block(dx,h-.94,0,1.72,1.05,thick+.048,d===plant?'#7391a8':'#bad9e3','light')
  }
}

export function furnish(room:Group,art:Art,d:Department){
  const accent=d===plant?'#6bdbd0':d===lab?'#ff9756':yellow
  const {cards,material,mark}=printShop(d,accent)
  const print={...art.materials,signage:material}
  const s=new SetBuilder(),labels=new SetBuilder()
  services(s,d,accent)
  const rotors=new SetBuilder()
  const shutter=d===studio?loadingBay(room,s,art):undefined
  const stock=d===studio?stockRoom(room,s,art):undefined
  if(d===studio){
    dockSigns(s,art)
  }
  const machines:Group[]=[]
  // The warehouse spans multiple aisles. Separate their heavy geometry so
  // a view down one aisle doesn't draw every rack across the entire floor.
  // Pool labels and light strips to avoid a draw call per shelf.
  const columns=d===studio?4:1
  const zones=Array.from({length:3*columns},()=>d===studio?s.part({shareDetails:true}):new SetBuilder())
  for(const box of d.boxes){
    const {x,z,w,h,d:depth,label}=box,base=box.y-h*.5
    const row=Math.min(2,Math.max(0,Math.floor((z-d.z0)*3/(d.z1-d.z0))))
    const col=Math.min(columns-1,Math.max(0,Math.floor((x-d.x0)*columns/(d.x1-d.x0))))
    const a=zones[row*columns+col].at(x,base,z)
    if(label?.startsWith('terminal')){
      const i=Number(label.slice(8)),task=d.tasks[i]
      const [tx,,tz]=task.point
      const yaw=Math.atan2(tx-x,tz-z)
      station(labels.at(x,base,z,yaw),cards[i],accent)
      const prev=d.tasks[i-1]?.point
      const approach=prev?Math.atan2(prev[0]-tx,prev[2]-tz):d===lab?0:pi
      const level=d.height-.98
      // Keep the workstations above the controls, clear of the camera on
      // elevated walkways and on the turn back through the doors.
      const sign=labels.at(x,level,z,base>1?yaw:approach)
      const width=base>1?1.86:3.05
      sign.block(0,0,0,width,width/2,.12,ink,'trim')
      for(const dir of [0,pi])sign.at(0,0,0,dir).label(0,0,.063,width-.05,width/2-.04,cards[i])
      for(const side of [-1,1])sign.block(side*width*.32,.69,0,.026,.64,.026,silver,'trim')
      continue
    }
    switch(label){
      case 'panel': case 'partition': case 'wallLine':
        panel(a,box,d,accent);break
      case 'rostrum':case 'tread':
        a.block(0,(h-.06)/2,0,w,h-.06,depth,steel,'trim')
        a.block(0,h-.05,0,w+.008,.1,depth+.006,'#818989','trim')
        if(label==='rostrum'){
          const lines=Math.ceil(w/2)
          for(let i=1;i<lines;i++)a.block(w*(i/lines-.5),h+.002,0,.014,.002,depth,steel,'trim')
          for(let i=2;i<depth;i+=2)a.block(0,h+.002,i-depth*.5,w,.002,.015,steel,'trim')
          for(const side of [-1,1])a.block(side*(w*.5-.092),h+.003,0,.157,.004,depth-.14,accent,'trim')
        }
        for(const side of [-1,1])a.block(0,h-.035,side*depth/2,w,.071,.028,accent,'trim')
        break
      case 'handrail':{
        const rail=a.at(0,0,0,w>depth?0:half)
        const span=Math.max(w,depth),count=Math.ceil(span/1.84)
        for(let i=0;i<=count;i++){
          const offset=span*(i/count-.5)
          rail.block(offset,.5,0,.062,1,.062,steel)
          rail.block(offset,.09,0,.12,.18,.123,accent)
        }
        for(const y of [.44,.97])rail.block(0,y,0,span,.061,.076,y>.9?yellow:silver)
        break
      }
      case 'incline':{
        const slope=box.ramp==='z'?1:-1
        const ramp=a.at(0,h/2-.059,0,0,-slope*Math.atan(h/depth))
        const length=Math.hypot(h,depth)
        ramp.block(0,0,0,w,.12,length,'#6f777b','trim')
        for(const side of [-1,1]){
          ramp.block(side*(w/2-.12),.062,0,.19,.01,length,accent,'trim')
          a.fold([w/2*side,0,-slope*depth/2],[w/2*side,h,slope*depth/2],[w/2*side,0,slope*depth/2],steel)
        }
        for(let j=.33;j<length;j+=.62)ramp.block(0,.061,j-length/2,w-.56,.01,.05,steel,'trim')
        break
      }
      case 'case': case 'cargo':{
        const sideways=depth>w
        const panel=a.at(0,0,0,sideways?half:0)
        if(d===studio){
          shipment(panel,art,Math.max(w,depth),Math.min(w,depth),h,Math.abs(Math.round(x+z)))
          if(label==='case'&&base>1&&z===48){
            const slip=panel.at(-1.04,.49,-depth/2-.018,Math.PI,0,-.106)
            slip.label(0,0,0,.42,.28,art.signs.rackNote)
          }
          break
        }
        const top=d===lab?'#547681':'#485a67'
        if(d===plant&&label==='case'){
          // The service aisle uses wheeled, rack-mounted backup batteries.
          panel.contact(0,0,0,3.22,1.24)
          panel.block(0,.445,0,2.82,.79,.89,steel)
          for(const j of [-1,1]){
            for(const dx of [-1.14,1.14])panel.block(dx,.084,j*.324,.106,.165,.161,ink)
            const face=panel.at(0,.462,j*.446,j>0?0:pi)
            for(const dx of [-.9,0,.9])for(const dy of [-.16,.16]){
              face.block(dx,dy,0,.856,.296,.032,ink)
              for(let k=-4;k<=4;k++)face.block(dx+k*.06,dy,.021,.022,.215,.011,'#62707f')
              face.block(dx+.337,dy+.05,.025,.05,.05,.015,'#80eb89','light')
            }
          }
        }else if(label==='cargo')for(const j of [-1,1])caseBox(panel.at(j*.7,0,0),1.39,2.25,h,top)
        else caseBox(panel,2.82,.9,h,top)
        break
      }
      case 'bench':case 'under':{
        const top=label==='bench',across=top?w>depth:depth>w
        const b=a.at(0,0,0,across?half:0)
        const wide=top?2.25:3.55,long=top?3.6:.84
        b.contact(0,top?0:-1.065,0,wide+.4,long+.53)
        if(d===studio){
          if(top)conveyor(b.at(0,0,0,half),long,wide,h,true)
          else conveyor(b,wide,long,h)
          break
        }
        if(d===plant&&!top){
          const pipe=b.at(0,.08,0,0,0,half)
          for(const j of [-1,0,1]){
            const z=j*.267
            pipe.can(0,0,z,.081,3.55,j<0?'#468bb2':j===0?silver:'#a85a45',1,10)
            for(const y of [-1.54,-.8,.8,1.54])pipe.can(0,y,z,.098,.067,steel,1,10)
          }
          break
        }
        b.bevel(0,h-.051,0,wide,.102,long,.024,d===plant?'#8397ad':'#c99565',top?'oak':'body')
        b.block(0,h-.121,0,wide-.023,.043,long-.012,accent)
        if(top){
          for(const j of [-1,1]){
            b.block(0,.317,1.31*j,1.92,.631,.1,steel)
            b.block(0,.061,1.31*j,2.01,.121,.62,ink)
          }
        }else{
          for(const j of [-1,1])for(const side of [-1,1]){
            const edge=b.at(j*1.48,h-.056,side*.42,side===1?0:pi)
            for(let i=-1;i<=1;i++)edge.at(i*.102,0,0,0,0,.45).block(0,0,0,.054,.099,.01,ink)
          }
        }
        break
      }
      case 'support':a.block(0,h/2,0,w,h,depth,steel);break
      case 'stock':freightRack(a,box,art);break
      case 'switchRack':networkRack(a,art);break
      case 'blower':blower(a,rotors.at(x,base,z));break
      case 'robotArm':{
        const cell=new SetBuilder()
        arm(cell,w>3?1:.68)
        const machine=cell.finish('Assembly arm',art.materials)
        machine.position.set(x,base,z)
        machines.push(machine);room.add(machine)
        break
      }
      case 'workcell':{
        a.contact(0,0,0,w+.48,depth+.42)
        a.block(0,.435,0,w,.87,depth,steel)
        a.block(0,.891,0,w+.02,.062,depth+.03,'#b7bdc4')
        a.block(0,1.454,0,.09,1.06,depth,'#667987')
        for(const side of [-1,1])for(const off of [-1.6,1.6]){
          const bench=a.at(.33*side,.93,off,side*half)
          monitor(bench,art,side>0?1:2)
          keyboard(bench.at(0,0,.272),art)
          bench.block(0,1,0,2.66,.069,.42,steel)
          bench.block(0,.961,0,2.4,.015,.26,light,'light')
        }
        break
      }
    }
  }
  const name=d===studio?'Warehouse':d===lab?'Prototype lab':'Plant'
  room.add(s.finish(name+' envelope',art.materials),labels.finish(name+' controls',print))
  zones.forEach((b,i)=>room.add(b.finish(name+' bay '+i,art.materials)))
  const fans=d===plant?turbines(room,rotors,art):undefined
  const first=d===studio?80:d===lab?90:100
  let raised=0,angle=0
  room.userData.department=(run:Shift,id:number,time:number,dt:number,reduced:boolean,elapsed=run.elapsed)=>{
    stock?.(run,time,reduced,elapsed)
    const active=id>=first&&id<first+d.tasks.length
    const route=run.config.route as readonly number[]
    const at=route.indexOf(first)
    const count=run.roam||at<0?0:active?id-first:route.indexOf(id)>at?d.tasks.length:0
    const bypass=d===studio?(run.wager==='express'?7:run.wager==='jackpot'?8:0):0
    mark(count,bypass)
    if(shutter){
      const target=count>=6&&!bypass?1:0
      raised=reduced||!dt?target:Math.min(target,raised+dt*.92)
      shutter.scale.y=1-.975*raised
      shutter.position.y=2.5+raised*2.876
    }
    if(fans){
      if(!reduced)angle=(angle+dt*(count>=2?3.6:.61))%(2*pi)
      fans.rotation=reduced?0:angle
    }
    for(const [i,machine] of machines.entries()){
      machine.rotation.y=reduced||count>=4?0:Math.sin(time*1.7+i*2.2)*.69
    }
  }
}

function turbines(room:Group,b:SetBuilder,art:Art){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')!
  c.translate(128,128)
  c.fillStyle='#687f90'
  for(let i=0;i<8;i++){
    c.rotate(pi/4)
    c.beginPath();c.moveTo(0,0);c.lineTo(95,-47)
    c.quadraticCurveTo(126,-36,113,-8);c.lineTo(15,11);c.fill()
  }
  const map=new CanvasTexture(canvas)
  map.center.set(.5,.5);map.colorSpace=SRGBColorSpace
  const installed=new MeshBasicMaterial({map,alphaTest:.3})
  room.add(b.finish('Return air impellers',{...art.materials,print:installed}))
  return map
}

function loadingBay(room:Group,b:SetBuilder,art:Art){
  // The rolling door stacks inside its header. Behind it is the back of a
  // parked truck, safely outside the traversable dock.
  const bay=b.at(-33.88,2.5,99,half)
  bay.block(0,1.47,0,6.6,3.12,.12,ink,'trim')
  for(const side of [-1,1]){
    const door=bay.at(side*1.375,.04,.08)
    door.block(0,1.37,0,2.67,2.67,.04,'#afbdc3','trim')
    for(let j=0;j<12;j++)door.block(0,.17+j*.21,.023,2.65,.026,.018,'#8d9eab','trim')
    for(const dx of [-1.07,1.07]){
      door.block(dx,1.37,.075,.062,2.62,.094,steel,'trim')
      door.block(dx,.79,.138,.334,.069,.056,silver,'trim')
    }
    bay.block(side*2.86,1.37,.148,.16,2.88,.17,yellow,'trim')
    bay.block(side*3.15,.41,.154,.169,.193,.063,'#ff5f40','light')
    door.label(0,1.856,.046,1.569,.383,art.signs[side<0?'cytek':'KEEP CLEAR'])
    for(const y of [.356,1.362,2.381]){
      door.block(side*1.204,y,.081,.263,.117,.069,silver)
      door.block(side*1.321,y,.106,.052,.184,.069,steel)
    }
    const bumper=bay.at(side*1.42,.15,.116)
    bumper.block(0,0,0,2.79,.234,.119,steel)
    for(let i=-4;i<=4;i++)bumper.block(i*.294,0,.063,.242,.094,.006,i%2?'#de492b':light,'light')
  }
  const cover=new SetBuilder()
  for(let i=0;i<16;i++){
    cover.block(0,.093+i*.184,0,5.56,.181,.073,'#41556a','trim')
    cover.block(0,.171+i*.184,.047,5.52,.016,.017,'#9caeba','trim')
  }
  cover.block(0,.081,.044,5.56,.129,.098,yellow,'trim')
  const shutter=cover.finish('Bay four shutter',art.materials)
  shutter.position.set(-33.59,2.5,99)
  shutter.rotation.y=half
  room.add(shutter)
  return shutter
}
