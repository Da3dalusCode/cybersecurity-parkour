import {CanvasTexture,Color,MeshBasicMaterial,SRGBColorSpace,type Group} from 'three'
import type {Shift} from '../game/shift'
import type {Art} from './finishes'
import {SetBuilder,type UV} from './geometry'

const half=Math.PI/2
const ink='#0a1826',navy='#182c40',steel='#40566c',alloy='#91a9b6',frost='#d4e4e8'
const cyan='#91fff4',gold='#ffb859'

// The lower half is a second, secured state. Moving the UV origin switches
// the drum, rack lights and text together without uploading another texture.
function instrumentSheet(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  function type(s:string,x:number,y:number,size:number,color:string){
    c.font='bold '+size+'px Arial'
    c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y)
  }
  for(const safe of [false,true]){
    c.save();c.translate(0,safe?512:0)
    const hue=safe?'#36ffce':'#ff8739',pale=safe?'#cafff8':'#fff4bd'
    c.fillStyle=ink;c.fillRect(0,0,1024,512)
    const halo=c.createRadialGradient(320,233,15,320,233,322)
    halo.addColorStop(0,safe?'#0b7376':'#953e23')
    halo.addColorStop(.57,safe?'#083f51':'#4e2224')
    halo.addColorStop(1,'#07182b')
    c.fillStyle=halo;c.fillRect(0,0,640,512)
    c.fillStyle='#aae5ff13'
    for(let i=0;i<640;i+=20)c.fillRect(i,0,1,512)
    for(let i=0;i<512;i+=20)c.fillRect(0,i,640,1)
    // Calibrated dials with an open or closed padlock inside the shield.
    c.save();c.translate(320,218)
    for(let i=0;i<72;i++){
      c.rotate(Math.PI/36)
      c.fillStyle=i%6?hue:pale;c.fillRect(-1,149,i%6?2:5,i%6?6:13)
    }
    c.strokeStyle=hue;c.lineWidth=6;c.shadowColor=hue;c.shadowBlur=10
    for(let i=0;i<4;i++){
      c.beginPath();c.arc(0,0,134,.12,half-.12);c.stroke();c.rotate(half)
    }
    c.beginPath();c.moveTo(-82,-62);c.lineTo(0,-95);c.lineTo(82,-62)
    c.bezierCurveTo(82,13,76,61,0,100)
    c.bezierCurveTo(-76,61,-82,13,-82,-62)
    c.fillStyle='#0a192c';c.fill();c.stroke()
    c.strokeStyle=pale;c.fillStyle=pale;c.lineWidth=10
    c.beginPath();c.arc(safe?0:18,-25,24,Math.PI,safe?Math.PI*2:-.33)
    if(safe)c.lineTo(24,-4)
    c.moveTo(safe?-24:-6,-25);c.lineTo(safe?-24:-6,-4);c.stroke()
    c.fillRect(-37,-9,74,54);c.shadowBlur=0;c.fillStyle=ink
    c.beginPath();c.arc(0,12,8,0,2*Math.PI);c.fill();c.fillRect(-4,12,8,18)
    c.restore()
    type(safe?'CONTAINED':'ALERT',320,449,safe?64:78,pale)
    for(const s of [-1,1]){
      c.save();c.translate(320,0);c.scale(s,1)
      for(let k=0;k<18;k++){
        const x=174+8*k,y=105+Math.sin(k*3.22)*24
        c.fillStyle=k%4?'#31617c':hue
        c.fillRect(x,y,4,23);c.fillRect(x,384-y*.6,4,15+15*Math.cos(k*1.2))
      }
      c.beginPath()
      for(let i=0;i<=136;i++){
        const peak=54*Math.pow(Math.cos(i*.077),12)
        c.lineTo(180+i,216+Math.sin(i*.29)*(5+(safe?.08:1)*peak))
      }
      c.lineWidth=4;c.strokeStyle=hue;c.stroke()
      for(const y of [20,480])for(let k=0;k<20;k++){
        c.fillStyle=k%5?hue:pale;c.fillRect(7+15*k,y,11,6)
      }
      c.restore()
    }
    // Two rack types, ventilated drawer fronts, handles and port LEDs.
    for(let i=0;i<2;i++){
      c.save();c.translate(644+190*i,4)
      for(let j=0;j<14;j++){
        const y=j*28
        c.fillStyle=j%3?'#293c4f':'#344f69';c.fillRect(0,y,184,26)
        c.fillStyle='#101d30';c.fillRect(10,y+3,164,21)
        c.fillStyle='#203349'
        for(let k=0;k<15;k++)c.fillRect(14+7*k,y+6,4,15)
        c.fillStyle='#79929b';c.fillRect(3,y+4,4,17);c.fillRect(177,y+4,4,17)
        c.fillStyle=cyan;c.fillRect(125,y+7,8,5)
        c.fillStyle=(i+j)%3?hue:'#4da4d9';c.fillRect(141,y+7,22,5)
        c.fillStyle='#466074';c.fillRect(125,y+16,38,4)
      }
      c.restore()
    }
    c.fillStyle='#102738';c.fillRect(644,407,376,101)
    type('WEST SCANNER',832,474,42,'#ffeed8')
    c.restore()
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return map
}

// Keep the entire suspended gantry above 4.2 m for jump and camera clearance.
function gantry(m:SetBuilder,panels:SetBuilder){
  const lane=m.at(259,0,20)
  for(const s of [-1,1]){
    const x=2.64*s
    lane.block(x,4.66,0,.34,.55,14.4,navy,'trim')
    lane.block(x,4.385,0,.39,.062,14.45,steel,'trim')
    lane.block(x,4.34,0,.135,.038,14.35,gold,'light')
    lane.block(1.51*s,5.14,0,.21,.22,14.4,ink,'trim')
    lane.block(1.51*s,5.016,0,.139,.038,14.32,'#e8f9ff','light')
  }
  for(let i=-3;i<=3;i++){
    const arch=lane.at(0,0,i*2.32)
    arch.block(0,5.12,0,3.89,.29,.28,navy,'trim')
    arch.block(0,4.964,0,3.43,.04,.15,steel,'trim')
    for(const s of [-1,1]){
      const side=arch.at(0,0,0,s===1?0:Math.PI)
      side.block(2.67,5.03,0,.22,1.5,.22,steel,'trim')
      side.block(2.68,4.54,0,.53,.53,.51,alloy,'trim')
      side.block(2.68,4.54,0,.55,.27,.52,ink,'trim')
      side.rod([1.65,5.11,0],[2.56,4.46,0],.33,steel,'trim')
      side.rod([1.69,4.86,0],[2.43,4.32,0],.079,i?frost:gold,'light')
    }
  }
  const entry=lane.at(0,0,-2.55,Math.PI)
  entry.block(0,4.73,0,3.21,.92,.17,ink,'trim')
  entry.block(0,4.284,0,3.15,.038,.19,gold,'light')
  panels.at(259,0,17.45,Math.PI).label(0,4.742,.09,3.09,.806,[646/1024,518/1024,372/1024,96/1024])
}

export function addCytekLab(m:SetBuilder,screens:SetBuilder,uv:Record<string,UV>,room:Group,art:Art){
  const core=m.at(270,0,22.2),panels=new SetBuilder(),lights=new SetBuilder()
  gantry(m,panels)
  const labels=panels.at(270,0,22.2),dash=screens.at(270,0,22.2)
  // A steel plinth and chamfered collars carry the illuminated drum.
  core.block(0,.14,0,7.98,.28,7.98,ink)
  core.block(0,.31,0,7.86,.08,7.86,steel,'trim')
  core.can(0,.5,0,3.49,.33,navy,.91,40)
  core.can(0,.735,0,3.16,.14,alloy,.96,40,'trim')
  core.can(0,2.5,0,2.66,3.46,ink,1,40)
  core.can(0,4.388,0,3.03,.19,alloy,1.045,40,'trim')
  core.can(0,4.72,0,3.16,.48,navy,1.11,40)
  core.can(0,5.13,0,3.5,.34,ink,1,40,'trim')
  const segments=12,step=half/segments,radius=2.71
  for(let i=0;i<4;i++){
    const a=half*i,face=core.at(0,0,0,a)
    const signage=labels.at(0,0,0,a)
    for(let j=0;j<segments;j++){
      const angle=(j+.5)*step-half*.5
      signage.at(0,0,0,angle).label(0,2.54,radius,2*radius*Math.tan(step/2)+.001,3.09,
        [(2+j*636/segments)/1024,516/1024,636/segments/1024,504/1024])
    }
    // Four corner cabinets frame a clear view through each face.
    face.block(3.18,2.59,3.18,1.49,4.52,1.49,navy)
    face.block(3.18,4.97,3.18,1.54,.68,1.54,steel,'trim')
    for(const s of [-1,1]){
      const rack=face.at(3.18*s,0,3.923)
      rack.block(0,2.09,0,1.28,3.45,.073,ink,'trim')
      signage.label(3.18*s,1.869,3.965,1.105,2.596,[(s>0?836:646)/1024,632/1024,180/1024,386/1024])
      dash.at(0,0,0,a).label(3.18*s,3.498,3.966,1.09,.54,uv[s>0?'dash0':'dash1'])
      rack.block(0,4.23,0,1.31,.57,.09,steel,'trim')
      for(let k=0;k<6;k++)rack.block(0,4.046+k*.074,.05,1.1,.047,.02,ink,'trim')
      rack.block(0,4.63,0,1.36,.059,.108,cyan,'light')
      rack.block(-s*.682,2.5,0,.081,4.3,.093,alloy,'trim')
      face.block(2.35*s,2.52,3.28,.25,3.98,.36,steel,'trim')
      face.block(2.35*s,2.52,3.47,.062,3.73,.044,frost,'light')
      for(const h of [.53,4.53]){
        const dir=h<2?1:-1
        face.rod([1.56*s,h,3.33],[2.34*s,h+.78*dir,3.33],.29,navy,'trim')
        face.rod([1.59*s,h,3.49],[2.34*s,h+.75*dir,3.49],.065,alloy,'trim')
      }
    }
    face.block(0,.435,3.775,4.89,.21,.31,navy,'trim')
    face.block(0,.448,3.941,4.58,.046,.025,cyan,'light')
    face.block(0,4.92,3.48,5.02,.77,.78,ink,'trim')
    face.block(0,4.571,3.49,5,.057,.81,alloy,'trim')
    face.label(0,4.937,3.88,2.32,.677,art.signs.cytek)
    for(const s of [-1,1])for(let k=0;k<4;k++)
      face.at(s*(1.55+.2*k),4.93,3.884,0,0,-.39*s).block(0,0,0,.117,.44,.034,steel,'trim')
  }
  for(const y of [.87,4.195]){
    core.can(0,y,0,3.04,.2,ink,1,48,'trim')
    lights.can(0,y,0,3.068,.084,'#ffffff',1,48,'light')
    for(let i=0;i<36;i++){
      const ring=lights.at(0,y,0,Math.PI*i/18)
      ring.block(0,y<2?.157:-.157,2.89,i%6?.098:.36,.064,.081,i%6?'#acbcbf':'#ffffff','light')
    }
  }
  const map=instrumentSheet()
  const display=new MeshBasicMaterial({map})
  const glow=new MeshBasicMaterial({vertexColors:true})
  const rotor=lights.finish('Cytek · tracer rings',{...art.materials,light:glow})
  rotor.position.set(270,0,22.2)
  room.add(rotor,panels.finish('Cytek · containment displays',{...art.materials,signage:display}))
  const alert=new Color('#ff8e42'),safe=new Color('#4fffe3')
  return (run:Shift,reduced:boolean)=>{
    const t=reduced?0:run.elapsed
    map.offset.y=run.contained?-.5:0
    glow.color.copy(run.contained?safe:alert).multiplyScalar(1+.21*Math.sin(t*3))
    rotor.rotation.y=t*(run.contained?.19:.64)
  }
}
