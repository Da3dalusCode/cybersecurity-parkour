import {BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,Mesh,MeshBasicMaterial,type Group} from 'three'
import type {Engine} from '../game/engine'
import {SetBuilder} from './geometry'
import {ANNEX,ROOF_ROUTE} from './roofAnnexLayout'
import {stationFacing} from './roofCommunications'
import {sequence,type RoofPaint} from './roofFinishes'

function louvres(room:Group,paint:RoofPaint,side:number){
  const m=new SetBuilder()
  for(let j=-2;j<=2;j++){
    const a=m.at(-.69*side,0,j*3.77)
    a.block(0,0,0,1.376,.05,3.69,'#356859')
    a.block(0,.032,0,1.24,.039,3.53,'#74a898','trim')
  }
  const vent=m.finish('Glasshouse roof vents',paint.mats)
  vent.position.set(116+1.338*side,4.77,-44.5)
  room.add(vent)
  return vent
}

// All spray heads share one dynamic mesh. Sample short ballistic arcs from
// the same elapsed time in play and replay, without a particle life cycle.
function sprinklers(m:SetBuilder,room:Group){
  const jets:{x:number;y:number;z:number;dx:number;dz:number;height:number;phase:number}[]=[]
  const rand=sequence(421)
  for(const bed of ANNEX){
    if(bed.label!=='herbs'&&bed.label!=='flowers')continue
    const along=bed.d>bed.w
    const x=bed.x-(along?0:1.62),z=bed.z-(along?2:0)
    m.can(x,.68,z,.038,.83,'#435854',1,7)
    m.can(x,1.094,z,.08,.082,'#c99858',1,7)
    for(let k=-1;k<=1;k++){
      const distance=(along?3.84:3.16)-Math.abs(k)*.55
      jets.push({x,y:1.132,z,dx:along?k*.43:distance,dz:along?distance:k*.68,height:1.13+rand()*.4,phase:rand()})
    }
  }
  for(let j=0;j<4;j++){
    const x=148.162,z=-23.38+j*3.44
    m.can(x,1.126,z,.025,.528,'#435854',1,7)
    m.can(x,1.404,z,.048,.065,'#c99858',1,7)
    for(let k=0;k<3;k++)jets.push({x,y:1.44,z,dx:k*.317,dz:2.59-.15*k,height:.91+rand()*.36,phase:rand()})
  }
  const drops=18
  const data=new Float32Array(jets.length*drops*9)
  const geometry=new BufferGeometry()
  const position=new BufferAttribute(data,3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',position)
  const material=new MeshBasicMaterial({color:'#ccf4ff',transparent:true,opacity:.77,depthWrite:false,side:DoubleSide})
  material.forceSinglePass=true
  const spray=new Mesh(geometry,material)
  spray.name='Garden sprinklers'
  room.add(spray)
  function draw(time:number){
    let i=0
    for(const jet of jets){
      const {x,z,dx,dz,height,phase}=jet
      for(let j=0;j<drops;j++){
        const t=(j/drops+time*.93+phase)%1
        const u=x+t*dx,v=z+t*dz,h=jet.y+4*height*t*(1-t)-.387*t
        const reach=.025-.014*t
        data[i++]=u-.011;data[i++]=h;data[i++]=v-.011
        data[i++]=u+.014;data[i++]=h-.014;data[i++]=v+.013
        data[i++]=u+dx*reach
        data[i++]=h+(4*height*(1-2*t)-.387)*reach
        data[i++]=v+dz*reach
      }
    }
    position.needsUpdate=true
  }
  draw(0)
  return (active:boolean,t:number,reduced:boolean)=>{
    spray.visible=active
    if(active&&!reduced)draw(t)
  }
}

export function roofActivity(m:SetBuilder,paint:RoofPaint,room:Group){
  const panel=m.at(148.33,3.38,-57.29)
  panel.block(0,0,0,2.65,.72,.091,'#213743')
  panel.label(0,0,.05,2.52,.63,paint.signs[21])
  const indicators=new SetBuilder()
  for(const label of ['gauge','uplink','fanSwitch','irrigation']){
    const b=ANNEX.find(a=>a.label===label)!
    indicators.at(b.x,b.y+b.h/2,b.z,stationFacing(label))
      .plane(0,.071,-.138,1.583,.044,'#76ffd2','light')
  }
  const status=indicators.finish('Inspection lights',paint.mats)
  const lamps=(status.children[0] as Mesh).geometry
  const lens=new SetBuilder()
  lens.can(0,0,0,.269,.342,'#ffefc9',1,16,'light')
  const flash=lens.finish('Beacon lens',paint.mats)
  flash.position.set(113.69,6.75,-76.5)
  room.add(flash,status)
  const east=louvres(room,paint,1),west=louvres(room,paint,-1)
  const water=sprinklers(m,room)
  const wind=room.userData.update
  const greenhouse=ROOF_ROUTE.indexOf(63)
  room.userData.update=(time:number,game?:Engine,reduced=false,replay=false)=>{
    wind(reduced?0:time)
    const run=game?.shift
    const sample=replay?game?.tape.current:undefined
    const id=sample?.room??run?.taskIndex
    const free=!run||run.roam
    const stage=free||id===19?65:id!
    const clock=sample?.time??run?.elapsed??time
    const elapsed=free?1:clock-(run?.splits[greenhouse]??clock)
    const progress=stage>63?(reduced?1:Math.max(0,Math.min(1,elapsed*1.38))):0
    east.rotation.z=-.316-progress*.87
    west.rotation.z=.316+progress*.87
    lamps.setDrawRange(0,6*(stage>64?4:stage>63?3:stage>61?2:stage>60?1:0))
    flash.visible=stage>62
    flash.scale.y=reduced?1:.024+.96*Math.pow(.5+.5*Math.sin(2.5*time),4)
    const z=game?.avatar.root.position.z??-30
    water(stage>64&&z>-67&&z<-5,clock,reduced)
  }
  room.userData.update(0)
}
