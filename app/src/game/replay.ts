import { MathUtils, PerspectiveCamera, Quaternion, Vector3, type Object3D } from 'three'
import { TASKS } from '../content/layout'
import {STOPS} from './shift'
import {replayRobot,type RobotPose} from './robotRoute'
import {clearance} from './camera'
import type {DoorState} from './roulette'
import {ceilingAt} from '../content/building'
import type { Andrew } from '../character/model'
import type {Reaction} from '../content/staffReactions'
import type {Remark} from './reactions'
import type { Action, Point } from './types'

// 30 poses per second, 180 s rolling tape. Capture the actual post-IK,
// post-impact pose so a replay never has to resimulate contacts.
const RATE=30, MAX=RATE*180
type Sample = {
  pose: Float32Array
  action: Action
  clock: number
  reaction?: Reaction
  remark?: Remark
  room: number
  shout: number
  cup: boolean
  time: number
  stamp: number
  stopped: boolean
  robot?:RobotPose
  performance: boolean
  doors:DoorState
}
export class Tape {
  private frames: Sample[]=[]
  private first=0
  private next=0
  time=0
  current?:Sample
  robot?:RobotPose
  constructor(private avatar: Andrew){}
  get duration(){return Math.max(0,(this.frames.length-1)/RATE)}
  get firstTime(){return this.frames.length?this.sample(0).time:0}
  private sample(i:number){return this.frames[(this.first+i)%MAX]}
  // The rolling tape can drop the start of a run. Time penalties also
  // advance the race clock without adding any footage.
  fromRaceClock(seconds:number){
    let low=0,high=this.frames.length-1
    while(low<high){
      const mid=(low+high)>>1
      if(this.sample(mid).time<seconds)low=mid+1
      else high=mid
    }
    return low/RATE
  }
  record(t:number, room:number, shout:number, prop:Object3D,stamp:number,stopped:boolean,performance:boolean,
         action:Action,clock:number,reaction?:Reaction,remark?:Remark,robot?:RobotPose,doors:DoorState='closed') {
    if(t+1e-6<this.next)return
    this.next=t+1/RATE
    const {root,skeleton,bones}=this.avatar
    let s:Sample
    if(this.frames.length===MAX){
      s=this.frames[this.first]
      this.first=(this.first+1)%MAX
    }else{
      s={action,clock,pose:new Float32Array(14+skeleton.bones.length*4),room,shout,cup:prop.visible,time:t,stamp,stopped,performance,doors}
      this.frames.push(s)
    }
    s.time=t;s.room=room;s.shout=shout;s.cup=prop.visible
    s.stamp=stamp;s.stopped=stopped
    s.robot=robot
    s.doors=doors
    s.performance=performance
    s.action=action;s.clock=clock;s.reaction=reaction;s.remark=remark
    root.position.toArray(s.pose)
    root.quaternion.toArray(s.pose,3)
    bones.hips.position.toArray(s.pose,7)
    prop.quaternion.toArray(s.pose,s.pose.length-4)
    skeleton.bones.forEach((bone,i)=>bone.quaternion.toArray(s.pose,10+4*i))
  }
  private q=new Quaternion()
  play(t:number){
    const slot=Math.min(t,this.duration)*RATE, index=Math.floor(slot)
    const a=this.sample(index),b=this.sample(Math.min(this.frames.length-1,index+1))
    // Backspace may move the runner to another room between samples.
    const f=Math.hypot(b.pose[0]-a.pose[0],b.pose[1]-a.pose[1],b.pose[2]-a.pose[2])>1?0:slot-index
    this.robot=a.robot&&b.robot?replayRobot(a.robot,b.robot,f):a.robot
    const {root,bones,skeleton}=this.avatar
    const blend=(i:number)=>MathUtils.lerp(a.pose[i],b.pose[i],f)
    root.position.set(blend(0),blend(1),blend(2))
    root.quaternion.fromArray(a.pose,3).slerp(this.q.fromArray(b.pose,3),f)
    bones.hips.position.set(blend(7),blend(8),blend(9))
    skeleton.bones.forEach((bone,i)=>{
      const offset=10+4*i
      bone.quaternion.fromArray(a.pose,offset).slerp(this.q.fromArray(b.pose,offset),f)
    })
    root.updateMatrixWorld()
    this.time=t
    this.current=a
    return a
  }
}

const views: [Point,Point,string][]=[
  [[-2.16,1.92,5.37],[0,1,7.8],'Front office'],
  [[3.84,3.75,-5.4],[0,1,1.5],'Support'],
  [[1.14,3.63,-13.29],[.25,1,-11.7],'Copy room'],
  [TASKS[1].camera,[12.1,1.45,-11.6],'Break room'],
  [[20.7,3.9,2.6],[15.5,.85,-1.3],'Receiving'],
  [[16.86,3.76,13.73],[16.5,1.35,6.4],'Conference room'],
  [[.43,.96,13.88],[6,.95,12.5],'Reception'],
]
const lookAt = new Vector3(), center=new Vector3()
export function securityView(cam:PerspectiveCamera,p:Vector3,roomId=0,doors:DoorState='closed') {
  if(roomId===3&&p.x< -3.86&&p.z>10){
    cam.position.fromArray(TASKS[3].camera)
    cam.lookAt(-6.5,1.05,12.61)
    cam.fov=52/Math.min(1,Math.max(.61,cam.aspect))
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    return 'CAM 08  /  CTO office'
  }
  if(roomId>=4){
    const task=STOPS[roomId]
    lookAt.copy(p);lookAt.y+=.98
    cam.position.fromArray(task.camera)
    const aim=center.subVectors(cam.position,lookAt)
    const length=aim.length()
    // Switch to a nearer overhead camera on the same bearing if a wall
    // or furniture obstructs the fixed camera.
    if(clearance(lookAt,aim,doors)<length-.02){
      aim.y=0;aim.normalize().multiplyScalar(4.75)
      aim.y=Math.min(3.45,ceilingAt(p.x,p.z)-.25-lookAt.y)
      let cap=clearance(lookAt,aim,doors)
      if(cap<2.5){
        aim.set(.84,Math.min(3.6,ceilingAt(p.x,p.z)-.25-lookAt.y),.71)
        cap=clearance(lookAt,aim,doors)
      }
      cam.position.copy(lookAt).addScaledVector(aim,cap)
    }
    cam.lookAt(lookAt)
    cam.fov=MathUtils.clamp(2*Math.atan(2.16/Math.min(1,cam.aspect/.93)/cam.position.distanceTo(lookAt))*180/Math.PI,12,93)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return 'CAM '+String(roomId+4).padStart(2,'0')+'  /  '+task.room
  }
  const i=p.z<-5.88 ? (p.x<6.55?2:3) :
    p.x>7.5 && p.z<3 ? 4 : p.x>=11 && p.z>=3 ? 5 :
    p.z>9.8 && p.x>1 ? 6 : p.z>6.08?0:1
  const [pos,focus,room]=views[i]
  cam.position.fromArray(pos)
  // A restrained digital crop follows the action within each fixed camera's field.
  lookAt.set(p.x,.95+p.y*(i===0?.57:.91),p.z).lerp(center.fromArray(focus),i===0?.045:.11)
  cam.lookAt(lookAt)
  const range=cam.position.distanceTo(lookAt)
  const vertical=(i===0?2.68:3.95)/Math.min(1,cam.aspect/.93)
  cam.fov=MathUtils.clamp(2*Math.atan(vertical/(2*range))*180/Math.PI,i===0?22:30,93)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  return 'CAM 0'+(i+1)+'  /  '+room
}
