import {MeshBasicMaterial,type Group} from 'three'
import {SetBuilder,type UV} from './geometry'
import type {Art} from './finishes'
import type {Shift} from '../game/shift'
import {GATES} from './cytekLayout'

const ink='#0e1b2b',slate='#38516a',pale='#a3b6c5',aqua='#67e6df',hazard='#ffb234'
const half=Math.PI*.5

export function addLockdown(m:SetBuilder,screens:SetBuilder,uv:Record<string,UV>,room:Group,art:Art){
  // A raised control booth, with the stair on one side and an open
  // launch edge on the other. Keep the console behind the checkpoint.
  const booth=m.at(282.52,1.4,31,-half)
  booth.block(0,.39,0,2.76,.78,.69,ink)
  booth.bevel(0,.78,.04,2.8,.08,.81,.025,slate)
  booth.block(0,1.14,-.22,2.77,.69,.16,ink)
  for(const s of [-1,1]){
    booth.block(s*1.21,.37,.347,.068,.64,.02,aqua,'light')
    booth.block(s*.64,.851,.16,.93,.067,.38,pale)
    booth.at(s*.64,.89,.16,0,-half).print(0,0,0,.86,.31,art.map.keyboard)
    screens.at(282.52,1.4,31,-half).label(s*.684,1.14,-.13,1.31,.61,uv[s>0?'dash1':'dash0'])
  }
  const deck=m.at(281,1.4,24,Math.PI)
  deck.block(0,-.72,0,3.96,1.35,.085,ink)
  for(let j=0;j<13;j++){
    deck.at(-1.8+j*.3,-.104,.046,0,0,.41).block(0,0,0,.146,.194,.012,hazard,'light')
  }
  deck.block(0,.008,-.22,3.68,.014,.148,hazard,'light')
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-1.3-i*1.1
      deck.rod([0,.012,z],[s*.8,.012,z-.47],.092,aqua,'light')
    }
    deck.block(1.66*s,.007,-2.61,.048,.013,4.93,aqua,'light')
  }
  // Shutter slats telescope down their guide rails. They clear the follow
  // camera once the last scan succeeds and stay retracted in free roam.
  const door=GATES[3],frame=m.at(door.x,0,door.z,half)
  const slats=new SetBuilder(),lamps=new SetBuilder()
  frame.block(0,3.46,.04,4.66,.86,.71,ink)
  frame.block(0,3.88,.055,4.81,.08,.74,pale)
  for(let j=0;j<10;j++){
    slats.block(0,-.14-j*.294,0,3.88,.288,.145,j%2?'#394f63':'#4e6577')
    slats.block(0,-.221-j*.294,.081,3.82,.032,.021,ink)
  }
  slats.block(0,-2.92,.02,3.94,.19,.24,ink)
  slats.block(0,-2.839,.151,3.88,.069,.025,'#95daff','light')
  for(let i=-8;i<=8;i++){
    slats.at(i*.216,-2.678,.093,0,0,-.5).block(0,0,0,.125,.23,.022,hazard)
  }
  const shutter=slats.finish('Containment shutter',art.materials)
  shutter.position.set(door.x,3,door.z)
  shutter.rotation.y=half
  room.add(shutter)

  for(const s of [-1,1]){
    frame.block(s*2.13,1.58,0,.4,3.16,.62,slate)
    frame.block(s*1.97,1.58,.32,.12,3.16,.085,pale)
    const strip=lamps.at(door.x,0,door.z,half)
    for(let j=0;j<9;j++)strip.block(2.18*s,.24+j*.321,.323,.087,.213,.011,'#ffffff','light')
    strip.block(s*1.83,3.48,.409,.61,.15,.018,'#ffffff','light')
  }
  // A single pulsed material drives every emergency beacon in the east wing.
  for(let j=0;j<9;j++){
    const z=7.65+2.5*j
    m.block(281,4.93,z,6.47,.22,.27,ink)
    for(const s of [-1,1]){
      const x=281+2.86*s
      m.block(x,5.17,z,.13,.62,.155,slate)
      m.block(x,4.75,z,.54,.18,.45,pale)
      lamps.can(x,4.57,z,.156,.23,'#ffffff',1.2,12,'light')
      lamps.block(x-s*1.31,4.8,z,1.69,.044,.15,'#ffffff','light')
    }
  }
  // These lit arrows point toward the last turn, visible from the launch edge.
  for(let j=0;j<5;j++)for(const s of [-1,1]){
    const x=282.42-j*.69
    m.rod([x,1.99,4.95],[x+.46,1.99+s*.57,4.95],.235,ink)
    lamps.rod([x,1.99,5.062],[x+.46,1.99+s*.57,5.062],.118,'#ffffff','light')
  }
  m.block(281,2,4.79,4.32,1.65,.29,slate)
  for(const x of [279.35,282.65])m.block(x,.73,4.74,.16,1.46,.17,slate)
  const beacon=new MeshBasicMaterial()
  room.add(lamps.finish('East corridor · beacon strip',{...art.materials,light:beacon}))
  return (run:Shift,replay:boolean,reduced:boolean,t:number)=>{
    const armed=run.escape&&!replay
    const alarm=!!run.gateError&&!replay
    const height=run.gateError==='late'?0:Math.max(1.03,Math.min(3,run.remaining*.33))
    shutter.visible=armed
    shutter.scale.y=Math.max(.001,1-height/3)
    beacon.color.set(alarm?'#ff3953':armed?'#ff672e':aqua)
    if(!reduced&&(alarm||armed))beacon.color.multiplyScalar(.72+.28*Math.cos(7*t))
  }
}
