import {Quaternion, type Bone, type Group} from 'three'
import type {Shift} from './shift'
import {CAP,joints,STRIDE,SIZE,routeKey,hasTrackShape,validateTrack,type GhostTrack} from './ghostFormat'

// The CCTV replay is a rolling, full-detail tape. The race needs the start
// as well as the finish. Keep only the silhouette, at 15 poses per second,
// and halve the sample rate on long runs rather than dropping the start.
type Rig={root:Group;bones:Record<string,Bone>}
type Track={ticks:number;stride:number;data:Uint8Array}

function encode(route:string,{ticks,stride,data}:Track):GhostTrack{
  // Under 175 KB per shift and mode, separate from progression and scores.
  let binary=''
  for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192))
  return {route,ticks,stride,poses:btoa(binary)}
}
const key=(id:number,overtime:boolean)=>'xceltek.ghost.v1.'+id+(overtime?'.ot':'')
function load(id:number,overtime:boolean):GhostTrack|undefined{
  try {
    const record=JSON.parse(localStorage.getItem(key(id,overtime))??'null')
    if(hasTrackShape(record,id))return record
  }catch{return}
}
export function personalGhostTime(id:number,overtime:boolean):number|undefined{
  const best=load(id,overtime)
  return best&&best.ticks/60
}

function writeRotation(data:Uint8Array,i:number,q:Quaternion){
  data[i]=128+Math.round(127*q.x)
  data[i+1]=128+Math.round(127*q.y)
  data[i+2]=128+Math.round(127*q.z)
  data[i+3]=128+Math.round(127*q.w)
}
function readRotation(q:Quaternion,data:Uint8Array,i:number){
  return q.set(data[i]-128,data[i+1]-128,data[i+2]-128,data[i+3]-128).normalize()
}
function write(data:Uint8Array,i:number,{root,bones}:Rig,resets:number){
  // World coordinates in 1/64 m, including the far side of Cytek at x=349.
  const world=new DataView(data.buffer,i,6)
  world.setInt16(0,Math.round(root.position.x*64))
  world.setInt16(2,Math.round(root.position.y*64))
  world.setInt16(4,Math.round(root.position.z*64))
  const hips=bones.hips.position
  data[i+6]=Math.round(hips.x*128)+128
  data[i+7]=Math.round(hips.y*128)+64
  data[i+8]=Math.round(hips.z*128)+128
  data[i+9]=resets
  writeRotation(data,i+10,root.quaternion)
  for(let k=0;k<joints.length;k++)writeRotation(data,i+14+k*4,bones[joints[k]].quaternion)
}

export class GhostRun{
  private prior?:Track
  private completed?:GhostTrack
  readonly rival:boolean=false
  private data?:Uint8Array
  private stride=STRIDE
  private count=0
  private next=new Quaternion()
  constructor(private shift:Shift,lab:boolean,opponent?:GhostTrack|null){
    if(lab||shift.roam)return
    // Undefined chooses the personal best. Explicit solo or an invalid
    // opponent must not silently put another player's time under their name.
    const selected=opponent===undefined?load(shift.id,shift.overtime):
      opponent&&validateTrack(opponent,shift.id,Math.round(opponent.ticks*1000/60))?opponent:undefined
    if(selected){
      const {ticks,stride,poses}=selected
      this.prior={ticks,stride,data:Uint8Array.from(atob(poses),c=>c.charCodeAt(0))}
      this.rival=!!opponent
    }
    this.data=new Uint8Array((CAP+1)*SIZE)
  }
  get time(){return this.prior&&this.prior.ticks/60}
  get shared(){return this.completed}

  // Called on simulation ticks, never render frames. Close-ups, pause and the
  // migration planner spend no shift time. Recovery and resets still count.
  record(rig:Rig){
    const {shift:s,data}=this
    if(!data||!s.started||s.outcome==='timeout')return
    const ticks=Math.round(s.elapsed*60)
    if(!s.outcome&&ticks!==1+this.count*this.stride)return
    if(this.count===CAP&&!s.outcome){
      for(let k=1;k<CAP/2;k++)data.copyWithin(k*SIZE,2*k*SIZE,(2*k+1)*SIZE)
      this.count=CAP/2
      this.stride*=2
    }
    write(data,this.count++*SIZE,rig,s.resets)
    if(s.outcome==='success'){
      // The run offered for sharing is always the one just completed.
      // Keep the browser's personal record independent of the chosen rival.
      this.completed=encode(routeKey(s.id),{ticks,stride:this.stride,data:data.subarray(0,this.count*SIZE)})
      this.data=undefined
      const best=load(s.id,s.overtime)
      if(!best||ticks<best.ticks){
        try{localStorage.setItem(key(s.id,s.overtime),JSON.stringify(this.completed))}
        catch { /* Storage unavailable. The completed run is still shareable. */ }
      }
    }
  }

  play({root,bones}:Rig){
    const track=this.prior,tick=Math.round(this.shift.elapsed*60)-1
    if(!track||tick<0||tick>=track.ticks)return false
    const {data,stride,ticks}=track
    const index=Math.floor(tick/stride),a=index*SIZE,b=Math.min(a+SIZE,data.length-SIZE)
    // Snap across a recorded checkpoint reset, never cut through a wall.
    const span=Math.min(stride,ticks-1-index*stride)
    const t=span?(tick-index*stride)/span:0
    const f=data[a+9]===data[b+9]?t:Math.floor(t)
    const world=new DataView(data.buffer)
    const coordinate=(i:number)=>(world.getInt16(a+i)*(1-f)+world.getInt16(b+i)*f)/64
    const hip=(i:number,zero:number)=>(data[a+i]*(1-f)+data[b+i]*f-zero)/128
    const blend=(q:Quaternion,i:number)=>readRotation(q,data,a+i).slerp(readRotation(this.next,data,b+i),f)
    root.position.set(coordinate(0),coordinate(2),coordinate(4))
    bones.hips.position.set(hip(6,128),hip(7,64),hip(8,128))
    blend(root.quaternion,10)
    for(let k=0;k<joints.length;k++)blend(bones[joints[k]].quaternion,14+k*4)
    return true
  }
}
