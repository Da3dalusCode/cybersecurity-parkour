import {Box3, MathUtils, PerspectiveCamera, Ray, Vector3} from 'three'
import {WORLD as BOXES,ceilingAt,floorAt} from '../content/building'
import {look,turning} from './input'
import type {Box,MotionFrame,Point} from './types'

// Angle around +Y, increasing clockwise from north when viewed from above.
export function heading(p: {x:number;z:number},goal:Point) {
  return Math.atan2(goal[0]-p.x,p.z-goal[2])
}
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
// A low tracking shot can also run into a neighbouring desk below waist height.
const stops=BOXES.filter(b=>!b.ramp && (b.kind==='desk'||b.y+b.h/2>.85) && b.label!=='ceiling')
  .map(b=>new Box3().setFromCenterAndSize(new Vector3(b.x,b.y,b.z),new Vector3(b.w+.24,b.h+.26,b.d+.24)))
// Floors are separate ranges along X. Include straddling walls in both lists
// and fall back to the full list if the sight line crosses a boundary.
const byFloor=Array.from({length:6},(_,i)=>stops.filter(b=>floorAt(b.min.x)<=i&&floorAt(b.max.x)>=i))
const ray=new Ray(), hit=new Vector3()
const homeZoom=2.86, homePitch=.365
const benches=BOXES.filter(b=>b.kind==='low')
export function clearance(from:Vector3,offset:Vector3) {
  const length=offset.length()
  const floor=floorAt(from.x)
  const nearby=floorAt(from.x+offset.x)===floor?byFloor[floor]:stops
  ray.set(from,offset.normalize())
  let cap=length
  for(const box of nearby){
    if(box.containsPoint(from))continue
    if(ray.intersectBox(box,hit))cap=Math.min(cap,from.distanceTo(hit)-.055)
  }
  return Math.max(.14,cap)
}
export class Chase {
  yaw=0
  private aim=0
  pitch=homePitch
  distance=homeZoom
  private elevation=0
  private armLength=homeZoom
  private lift=0
  private speed=0
  private focus=new Vector3()
  private arm=new Vector3()
  private high=new Vector3()
  private ready=false
  private passage?:Box
  private turning=false
  private turnFrom=0
  private turnTime=0
  private nudge=0
  private carry=0
  shake=0
  reset(angle:number,sideView=false) {
    this.ready=false;this.aim=this.yaw=angle;this.pitch=homePitch
    this.distance=sideView?3.05:homeZoom
    this.turning=false;this.shake=0;this.lift=0;this.speed=0
    this.passage=undefined
    this.nudge=this.carry=0
  }
  // Only a press of G or a tap on a turn control starts this pan. Its destination
  // is a snapshot so a new objective can never redirect the camera.
  recenter(angle:number) {
    this.nudge=this.carry=0
    this.aim=angle
    this.turnFrom=this.yaw
    this.turning=true
    this.turnTime=0
  }
  get inputYaw(){return this.turning?this.aim:wrap(this.yaw+this.carry)}
  advance(dt:number,reduced:boolean) {
    const key=turning()
    // A one-pixel mouse wobble must not cancel a requested pan.
    this.nudge=this.turning?this.nudge+look.x:look.x
    const takeOver=this.turning&&(key!==0||Math.abs(this.nudge)>.014)
    if(takeOver){
      // Forward was pointing down the next aisle. Hand it back gradually
      // while the view itself responds to deliberate aiming immediately.
      this.carry=wrap(this.aim-this.yaw)
      this.turning=false
    }
    if(!this.turning){
      this.yaw=wrap(this.yaw+key*dt*2.65+this.nudge)
      this.nudge=0
      const step=dt*8
      this.carry-=MathUtils.clamp(this.carry,-step,step)
    }
    if(this.turning){
      this.turnTime+=dt
      const u=Math.min(1,this.turnTime/(reduced?.14:.47))
      this.yaw=this.turnFrom+wrap(this.aim-this.turnFrom)*u*u*(3-2*u)
      if(u===1){ this.yaw=this.aim;this.turning=false }
    }
    this.pitch=MathUtils.clamp(this.pitch+look.y,-.27,1.11)
    this.distance=MathUtils.clamp(this.distance+look.zoom,1.5,5.7)
    look.x=look.y=look.zoom=0
  }
  apply(cam:PerspectiveCamera,f:MotionFrame,dt:number,reduced:boolean) {
    const {position:p,velocity:v}=f
    const ceiling=ceilingAt(p.x,p.z)
    const speed=Math.min(1,Math.hypot(v.x,v.z)/6.8)
    this.speed=MathUtils.damp(this.speed,speed,5,dt)
    const c=Math.cos(this.yaw), s=Math.sin(this.yaw)
    const run=reduced?0:this.speed
    const distance=this.distance+run*.19
    const horizontal=distance*Math.cos(this.pitch)
    const duck=f.action==='slide'||f.action==='roll'||f.action==='recover'
    const target=p.y+(duck?.64:1.12)
    this.elevation=this.ready?MathUtils.damp(this.elevation,target,14,dt):target
    // Keep a low shot until the camera, not just the runner, has cleared the
    // far edge. In particular, a slide jump can start with the bench still
    // between the two. Use a compact boom so even a wide zoom gets through.
    let under=0,base=0,trail=horizontal,shiftX=0,shiftZ=0
    let passage:Box|undefined
    for(const b of benches) {
      const along=b.w<b.d
      const across=along?p.z-b.z:p.x-b.x
      const width=(along?b.d:b.w)/2
      if(Math.abs(across)>width+.8)continue
      const long=along?p.x-b.x:p.z-b.z
      if(Math.abs(long)>10)continue
      const floor=b.y-b.h/2-1.06
      const active=this.passage===b||duck&&p.y-floor<.28
      if(!active&&b.label?.startsWith('cto'))continue
      // Slide the shot away from the supports when looking across the lane.
      // Pulling the camera straight in would put it inside Andrew's back.
      const lateral=along?c:-s
      const edge=width-.44
      const room=edge-across*Math.sign(lateral)
      const short=Math.min(horizontal,1.88,Math.max(.65,(room+.85)/Math.max(.01,Math.abs(lateral))))
      const behind=(along?-s:c)*short
      const gap=Math.abs(long+behind/2)-Math.abs(behind)/2-(along?b.w:b.d)/2
      const ease=Math.max(3,1.5*(horizontal-short))
      // Anticipate a run at the bar, but keep the low view at its lip even
      // after a collision. A late slide can start from a dead stop.
      const approach=Math.max(1-MathUtils.smoothstep(Math.abs(long),1.05,1.45),
        MathUtils.smoothstep(Math.abs(along?v.x:v.z),2,5))
      const k=(1-MathUtils.smoothstep(gap,.25,.25+ease))*
        (1-MathUtils.smoothstep(Math.abs(across),width-.18,width+.8))*
        (active?1:(1-MathUtils.smoothstep(p.y-floor,.28,.85))*approach)
      if(k>under){
        under=k;base=floor;trail=MathUtils.lerp(horizontal,short,k)
        const side=across+lateral*short
        const shift=(MathUtils.clamp(side,-edge,edge)-side)*k
        shiftX=along?0:shift
        shiftZ=along?shift:0
        passage=active?b:undefined
      }
    }
    this.passage=passage
    const lookY=MathUtils.lerp(this.elevation,base+.57,under)
    // Keep the optical axis parallel to the movement line during a slide or zoom.
    this.focus.set(p.x+shiftX,Math.min(ceiling-.3,lookY),p.z+shiftZ)
    const height=MathUtils.clamp(this.focus.y+distance*Math.sin(this.pitch),.28,ceiling-.19)
    const rise=p.x<15&&p.z<16?MathUtils.smoothstep(p.x-s*horizontal,8.35,11)*.63:0
    const y=MathUtils.lerp(height,base+.45+rise,under)
    const dx=-s*trail, dz=c*trail
    this.arm.set(dx,y-this.focus.y,dz)
    const cap0=clearance(this.focus,this.arm)
    let lift=0
    const atScreen=p.x>12 && p.x<21 && p.z>9 && p.z<13.93 && c>.1
    if(cap0<2.08 && under<.2 && !atScreen) {
      // Keep the same horizontal bearing when rising above furniture.
      for(const level of [.48,1.05,1.72,2.25]){
        const targetY=Math.min(ceiling-.2,y+level)
        this.high.set(dx,targetY-this.focus.y,dz)
        const full=this.high.length()
        if(clearance(this.focus,this.high)>=full-.01){lift=targetY-y;break}
      }
    }
    this.lift=this.ready?MathUtils.damp(this.lift,lift,lift>this.lift?24:6,dt):lift
    this.arm.set(dx,Math.min(ceiling-.19,y+this.lift)-this.focus.y,dz)
    let cap=clearance(this.focus,this.arm)
    // Ease in ahead of the screen at the far end of the meeting table.
    if (atScreen && this.arm.z>0) {
      cap=Math.min(cap,(13.71-this.focus.z)/this.arm.z)
      cap=Math.max(.26,cap)
    }
    this.armLength=this.ready?Math.min(cap,MathUtils.damp(this.armLength,cap,13,dt)):cap
    let length=this.armLength
    if(length<1.8&&under<.65){
      // A wall can push the camera all the way into Andrew's back. Rise
      // just above him as the boom retracts, preserving aim and clearance.
      const close=(1-MathUtils.smoothstep(length,.6,1.8))*(1-MathUtils.smoothstep(under,0,.65))
      const eye=Math.min(ceiling-.3,p.y+(duck?.94:2.03))
      const rise=(eye-this.focus.y)*close
      if(rise>0){
        this.focus.y+=Math.min(rise,clearance(this.focus,this.high.set(0,rise,0)))
        length=Math.min(length,clearance(this.focus,this.high.copy(this.arm).multiplyScalar(length)))
      }
    }
    cam.position.copy(this.focus).addScaledVector(this.arm,length)
    // Aim up with the runner on exit, without lifting the collision ray into
    // the underside of the tabletop.
    this.focus.y+=under*MathUtils.clamp(this.elevation-base-.64,0,.88)
    this.shake=Math.max(0,this.shake-dt*1.1)
    if(!reduced)this.focus.y+=this.shake*.16*Math.sin(this.shake*37)
    cam.lookAt(this.focus)
    const fov=52+Math.max(0,1.16-cam.aspect)*24+run*3.8+under*11
        +Math.max(0,2.23-this.armLength)*13
    cam.fov=this.ready?MathUtils.damp(cam.fov,fov,7,dt):fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.ready=true
  }
}
