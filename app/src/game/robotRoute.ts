import {MathUtils} from 'three'
import {ROBOT_HOME,PURSUIT,WEST} from '../content/executiveLayout'
import {STOPS} from './shift'
import type {RobotMode} from '../character/robot'

const {smoothstep,clamp,lerp}=MathUtils
export const SAM_CALL=3.33
export const SAM_LINE='Andrew! Please! Stop that robot!'
const hop=(d:number,r=2.1)=>1.17*Math.max(0,1-(d/r)**2)
const turn=(from:number,to:number,f:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*f
export type RobotPose={x:number;y:number;z:number;yaw:number;speed:number;mode:RobotMode;air:number}

// Distances on the chase line are shared by live play, resets and replay.
let finish=0
const lanes=PURSUIT.slice(1).map((id,i)=>{
  const [x,,z]=STOPS[PURSUIT[i]].point,[tx,,tz]=STOPS[id].point
  const start=finish,length=Math.hypot(tx-x,tz-z)
  finish+=length
  return {id,x,z,dx:(tx-x)/length,dz:(tz-z)/length,start,length,end:finish}
})
const corner=(d:number,r=2.2)=>Math.max(0,r-d)**2/(4*r)
const dodge=(d:number,r=4.7)=>2.34*Math.max(0,1-(d/r)**2)**2

// Go around the glass while Andrew can see the robot from inside.
// Ease each 90-degree bend within the width of the perimeter passage.
// Preserve the same speed at both ends as on the adjoining straights.
function roundLounge(d:number){
  const travel=2.2+(d-2.2)*(40-4.4)/(29-4.4)
  let x=47-travel,z=18
  for(const [bend,a,b] of [[4.5,1,1],[10,-1,-1],[31.9,1,-1],[37.4,-1,1]]){
    const t=travel-bend
    const offset=Math.max(0,t)+corner(Math.abs(t),1.18)
    x+=offset*a;z+=offset*b
  }
  return {x:WEST+x,y:0,z,air:0}
}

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
  let air=0,floor=0
  const u=x-WEST
  switch(id){
    case 11:
      x+=(ROBOT_HOME[0]-lane.x)*(1-smoothstep(d,0,4.3))
      air=hop(x-WEST-17)+hop(x-WEST-25)
      break
    case 90:x-=dodge(z-57);air=hop(z-49);break
    case 91:air=hop(u-27)+hop(u-19.2);break
    case 92:x-=dodge(z-36);break
    case 93:air=hop(u-15.9)+hop(u-24)+hop(u-33,3.85)+hop(u-53);break
    case 94:x+=dodge(z-14,4.1);air=hop(z-21);break
    case 95:air=hop(u-67,3.8);break
    case 96:x+=dodge(z-25);air=hop(z-15)+hop(z-36)+hop(z-46);break
    case 12:{
      // Land on the conference table and run its length between the guests.
      const edge=Math.abs(u-62)-4
      if(edge<0)floor=.78
      const rise=.78*(1-smoothstep(edge,-.75,1.6))
      air=Math.max(0,rise+.48*Math.max(0,1-(edge/1.85)**2)-floor)
      break
    }
    case 13:x-=dodge(z-37);air=hop(z-47);break
    case 97:if(d>2.2&&d<lane.length-2.2)return roundLounge(d);break
  }
  return {x,y:floor+air,z,air}
}

function pose(distance:number,speed:number,mode:RobotMode):RobotPose{
  const a=Math.max(0,distance-.02),b=Math.min(finish,distance+.02)
  const p=path(distance),from=path(a),to=path(b)
  const dx=to.x-from.x,dz=to.z-from.z
  let yaw=Math.atan2(dx,dz)
  if(distance<1.8)yaw=turn(-Math.PI/2,yaw,smoothstep(distance,0,1.8))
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
  get atFinish(){return this.distance===finish}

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
    // away from the player. It can round a corner before Andrew reaches the turn.
    const along=(runner.x-lane.x)*lane.dx+(runner.z-lane.z)*lane.dz
    const progress=lane.start+clamp(along,0,lane.length)
    const lead=this.distance-progress
    // Let Andrew gain on it through the glass. The extra distance around
    // the sofas would otherwise put it out of sight before the second vault.
    const detour=index===97?smoothstep(along,0,10)*(1-smoothstep(along,18,26)):0
    const target=clamp((7.8-1.65*detour-lead)*4.4,this.current.air>0?5.5:0,11.5)
    // Leave the group quickly, ease off if Andrew slows, and complete every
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
