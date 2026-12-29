import {FRONT_SEATS} from '../content/frontLayout'
import {OFFICE_SEATS} from '../content/officeSeats'
import {CYTEK_SEATS,onTable} from '../content/cytekLayout'
import {WORLD} from '../content/building'
import type {Reaction,Seat} from '../content/staffReactions'
import type {MoveEvent} from './types'

export type Remark={at:number;speaker:string;line:string}
type Position={x:number;y:number;z:number}

const staff=[...OFFICE_SEATS,...FRONT_SEATS]
const walls=WORLD.filter(b=>b.kind==='wall'&&b.y+b.h/2>1.2&&b.y-b.h/2<1.5)
function visible(p:Position,s:Seat){
  // Clip the sightline against each partition at seated eye height.
  for(const b of walls){
    if(Math.abs(b.x-p.x)>b.w/2+7||Math.abs(b.z-p.z)>b.d/2+7)continue
    const dx=s.x-p.x||1e-8,dz=s.z-p.z||1e-8
    const mx=(b.x-p.x)/dx,mz=(b.z-p.z)/dz,rx=b.w/2/Math.abs(dx),rz=b.d/2/Math.abs(dz)
    if(Math.max(0,mx-rx,mz-rz)<=Math.min(1,mx+rx,mz+rz))return false
  }
  return true
}
function witnesses(p:Position,radius:number){
  const seen:Seat[]=[]
  let nearest=Infinity
  for(const s of p.x>240?CYTEK_SEATS:staff){
    const d=Math.hypot(p.x-s.x,p.z-s.z)
    if(d>=radius||Math.abs(p.y-s.y)>=2||!visible(p,s))continue
    if(d<nearest){nearest=d;seen.unshift(s)}
    else seen.push(s)
  }
  return seen
}

function room(seat:Seat){
  if(seat.x< -9)return 'Demo studio'
  if(seat.x>289)return seat.z<6?'Records':seat.z>30?'Security':'Finance'
  if(seat.x>240){
    if(seat.z<8)return 'Reception'
    if(seat.z>28&&seat.z<34)return 'Client meeting'
    return seat.x>280?'Break room':'Analyst'
  }
  if(seat.z>20)return 'Training room'
  if(seat.id===10)return 'Kitchen'
  return seat.id>=6&&seat.id<=9?'Conference room':'Coworker'
}

const remarks={
  reception:['Yes, he works here.','No, that’s our CTO.','Let me transfer you to HR.'],
  studio:['Did we get that on video?','We can cut around that.','That’s going in the demo.'],
  invoice:['That’s one way to escalate.','It was marked urgent.','Please use the ticket queue.'],
  analyst:['Was that Andrew again?','I’m on a call.','Reopening the ticket.'],
  desk:['Morning, Andrew.','That was my lunch.','I’m moving desks.'],
  slide:['Is this on the agenda?','I’ll mark you present.','That’s going in the minutes.'],
  meeting:['We booked this room.','Can we mute Andrew?','Let’s take five.'],
  break:['I just wiped that.','Watch the mugs!','I’ll eat in my car.'],
  yell:['Indoor voice, Andrew.','Yes, we heard you.','You’re still on speaker.'],
  fall:['Are you okay?','The same foot?','I’m calling someone.'],
  roll:['Nice save.','We do have stairs.','Ten out of ten.'],
  wall:['New shortcut?','Mind the paint!','We just painted that.']
}
export class Reactions {
  latest?:Reaction
  private remark?:Remark
  private counts=new Map<keyof typeof remarks,number>()
  private disturbances=0
  private last=-Infinity
  private take=0
  reset(newRun=false){
    this.latest=this.remark=undefined
    this.last=-Infinity
    this.disturbances=0
    if(newRun){this.counts.clear();this.take++}
  }
  remarkAt(time:number){
    const r=this.remark
    return r&&time>=r.at&&time<r.at+2.05?r:undefined
  }
  trigger(type:MoveEvent['type']|'yell',p:Position,at:number){
    if(type==='step'||type==='land'||type==='impact')return
    const tableSlide=type==='slide'&&onTable(p)
    const seen=witnesses(p,tableSlide?7.2:type==='yell'?5.05:4.15)
    const seat=seen[0]
    if(!seat)return
    if(at-this.last>9)this.disturbances=0
    if(at-this.last>.45)this.disturbances++
    this.last=at
    const level=Math.min(3,this.disturbances)
    this.latest={x:p.x,z:p.z,at,type,level,tableSlide,witnesses:seen}

    // A jump into the meeting is usually followed by a much better punchline.
    const speaker=room(seat)
    if(speaker==='Client meeting'&&type==='jump')return
    if(this.remark&&at-this.remark.at<(tableSlide?1.35:2.55))return
    const group=tableSlide?'slide':type==='yell'?'yell':type==='recover'||type==='stumble'?'fall':
      type==='roll'?'roll':type==='wallrun'||type==='walljump'?'wall':
      speaker==='Demo studio'?'studio':seat.x>289?'invoice':
      speaker==='Reception'?'reception':speaker==='Analyst'?'analyst':
      speaker==='Kitchen'||speaker==='Break room'?'break':speaker==='Coworker'?'desk':'meeting'
    const lines=remarks[group]
    const index=this.counts.get(group)??(this.take+(group==='slide'||group==='desk'?level-1:0))
    this.counts.set(group,index+1)
    this.remark={at:at+.08,speaker,line:lines[index%lines.length]}
  }
}
