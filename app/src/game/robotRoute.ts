import {MathUtils} from 'three'
import {ROBOT_HOME} from '../content/executiveLayout'
import {PURSUIT} from '../content/departments'
import {STOPS} from './shift'
import type {RobotMode} from '../character/robot'

const {smoothstep,clamp,lerp}=MathUtils
export const SAM_CALL=3.33
export const SAM_LINE='Andrew! Please! Stop that robot!'
const hop=(d:number,r=2.1)=>1.17*Math.max(0,1-(d/r)**2)
const turn=(from:number,to:number,f:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*f
export type RobotPose={x:number;y:number;z:number;yaw:number;speed:number;mode:RobotMode;air:number}

// One continuous running line. A switch advances Andrew's objective, never
// the prototype's position. Both journeys through the gallery use the same
// gaps between the display tables, columns and coffee cart.
let finish=0
const lanes=PURSUIT.slice(1).map((id,i)=>{
  const [x,,z]=STOPS[PURSUIT[i]].point,[tx,,tz]=STOPS[id].point
  const start=finish,length=Math.hypot(tx-x,tz-z)
  finish+=length
  return {id,x,z,dx:(tx-x)/length,dz:(tz-z)/length,start,length,end:finish}
})
const corner=(d:number)=>Math.max(0,2.2-d)**2/(4*2.2)
const dodge=(d:number,r=4.7)=>2.34*Math.max(0,1-(d/r)**2)**2

function path(distance:number){
  const index=lanes.findIndex(l=>distance<=l.end)
  const lane=lanes[index],before=lanes[index-1],after=lanes[index+1]
  const {id,dx,dz}=lane,d=distance-lane.start
  let x=lane.x+dx*d,z=lane.z+dz*d
  // Quadratic arcs trim each right angle symmetrically, keeping both
  // position and tangent continuous when the next stretch begins.
  if(before){
    x+=corner(d)*(dx-before.dx)
    z+=corner(d)*(dz-before.dz)
  }
  if(after){
    x+=corner(lane.end-distance)*(after.dx-dx)
    z+=corner(lane.end-distance)*(after.dz-dz)
  }
  let floor=0,air=0
  switch(id){
    case 11:case 96:
      if(id===11)z+=(ROBOT_HOME[2]-lane.z)*(1-smoothstep(d,0,5))
      air=hop(x-76.18,1.96)+hop(x-80.1,1.96)
      break
    case 90:
      x-=dodge(z+25)
      air=hop(z+16,3.8)+hop(z+34)
      break
    case 91:
      x-=dodge(z+67)
      floor=2.6*clamp((-z-49)/14,0,1)
      air=hop(z+46)
      break
    case 92:
      floor=2.6
      air=hop(x-72,3.8)+hop(x-62)
      break
    case 93:
      x+=dodge(z+52)
      if(z<=-70)floor=2.6
      else air=2.6*Math.max(0,1-((z+70)/3.9)**2)+hop(z+60)+hop(z+43)+hop(z+29)
      break
    case 94:air=hop(x-61.5);break
    case 95:x-=dodge(z+13);break
    case 12:
      x+=dodge(z-25.38,3.85)
      air=hop(z-13.24)
      floor=1.28*clamp((z-15.71)/3.54,0,1)
      break
    case 13:
      floor=1.28*clamp((x-70)/8,0,1)
      air=hop(x-65.4,4.15)
      break
    case 14:air=hop(z-27.4)+hop(z-21.5)+hop(z-15.6);break
  }
  return {x,y:floor+air,z,air}
}

function pose(distance:number,speed:number,mode:RobotMode):RobotPose{
  const a=Math.max(0,distance-.02),b=Math.min(finish,distance+.02)
  const p=path(distance),from=path(a),to=path(b)
  const dx=to.x-from.x,dz=to.z-from.z
  let yaw=Math.atan2(dx,dz)
  if(distance<1.8)yaw=turn(Math.PI,yaw,smoothstep(distance,0,1.8))
  if(finish-distance<3.45)yaw=turn(Math.PI,0,1-smoothstep(finish-distance,0,3.45))
  return {...p,yaw,speed:speed*Math.hypot(dx,dz)/(b-a),mode}
}

// Sample one leg in isolation for the animation and terrain checks.
export function robotAt(index:number,age:number,shutdown=false):RobotPose{
  if(shutdown)return pose(finish,0,'off')
  const lane=lanes.find(l=>l.id===index)
  if(!lane)return pose(0,0,'idle')
  const distance=clamp(age*8.62,0,lane.length)
  return pose(lane.start+distance,distance===lane.length?0:8.62,'runaway')
}

export class RobotChase{
  private distance=0
  private speed=0
  private current=robotAt(10,0)
  get atRelay(){return this.distance===finish}

  reset(index:number){
    const lane=lanes.find(l=>l.id===index)
    this.distance=lane?lane.start+3.4:0
    if(lane&&path(this.distance).air>0)this.distance=lane.start+2.8
    this.speed=0
    return this.current=pose(this.distance,0,lane?'runaway':'idle')
  }

  advance(index:number,runner:{x:number;z:number},dt:number,shutdown:boolean){
    const lane=lanes.find(l=>l.id===index)
    if(!lane)return this.current
    if(shutdown)return this.current=pose(finish,0,'off')
    // Project along the aisle, so strafing and detours don't race the bot
    // away from the player. It can round a corner before the switch trips.
    const along=(runner.x-lane.x)*lane.dx+(runner.z-lane.z)*lane.dz
    const progress=lane.start+clamp(along,0,lane.length)
    const lead=this.distance-progress
    const target=clamp((7.8-lead)*4.4,this.current.air>0?5.5:0,11.5)
    // Leave the dock quickly, ease off if Andrew slows, and complete every
    // leap. Only the shutdown spot is a hard stop on the chase line.
    if(this.current.mode==='idle')this.speed=8.6
    this.speed+=clamp(target-this.speed,-34*dt,38*dt)
    this.speed=Math.min(this.speed,Math.sqrt(2*36*(finish-this.distance)))
    this.distance=Math.min(finish,this.distance+this.speed*dt)
    if(this.distance===finish)this.speed=0
    return this.current=pose(this.distance,this.speed,'runaway')
  }
}

export function replayRobot(a:RobotPose,b:RobotPose,t:number):RobotPose{
  if(Math.hypot(a.x-b.x,a.z-b.z)>1)return a // checkpoint reset
  return {mode:a.mode,x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),
    air:lerp(a.air,b.air,t),speed:lerp(a.speed,b.speed,t),yaw:turn(a.yaw,b.yaw,t)}
}
