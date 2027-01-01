import {Vector3,type Object3D} from 'three'
import type {Andrew} from '../character/model'

// Physics, IK, scoring and recordings use the same 60 Hz ticks. Show the
// interval between the last two completed poses at display refresh. Restore
// the exact tick before running more IK, even on frames with no physics step.
export class RenderPose {
  private points
  private rotations
  private ready=false
  private blended=false

  constructor({root,bones,skeleton}:Andrew,cup:Object3D){
    this.points=[root.position,bones.hips.position].map(value=>({
      value,from:new Vector3(),to:new Vector3()
    }))
    this.rotations=[root,cup,...skeleton.bones].map(({quaternion:value})=>({
      value,from:value.clone(),to:value.clone()
    }))
  }
  restore(){
    if(!this.blended)return
    for(const p of this.points)p.value.copy(p.to)
    for(const q of this.rotations)q.value.copy(q.to)
    this.blended=false
  }
  reset(){
    this.restore()
    this.ready=false
  }
  beforeStep(){
    for(const p of this.points)p.from.copy(p.value)
    for(const q of this.rotations)q.from.copy(q.value)
  }
  afterStep(){
    for(const p of this.points)p.to.copy(p.value)
    for(const q of this.rotations)q.to.copy(q.value)
    this.ready=true
  }
  draw(fraction:number){
    if(!this.ready)return
    const a=Math.max(0,Math.min(fraction,1))
    for(const p of this.points)p.value.lerpVectors(p.from,p.to,a)
    for(const q of this.rotations)q.value.slerpQuaternions(q.from,q.to,a)
    this.blended=true
  }
}
