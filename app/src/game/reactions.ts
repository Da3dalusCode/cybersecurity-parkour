import {EXEC_SEATS,WEST} from '../content/executiveLayout'
import {FRONT_SEATS} from '../content/frontLayout'
import {OFFICE_SEATS} from '../content/officeSeats'
import {CYTEK_SEATS,onTable} from '../content/cytekLayout'
import {floorAt,WORLD} from '../content/building'
import type {Reaction,Seat} from '../content/staffReactions'
import type {MoveEvent} from './types'

export type Remark={at:number;speaker:string;line:string}
type Position={x:number;y:number;z:number}

const staff=[...OFFICE_SEATS,...FRONT_SEATS]
const walls=WORLD.filter(b=>b.kind==='wall'&&b.y+b.h/2>1.2&&b.y-b.h/2<1.5)
function visible(p:Position,s:Seat){
  // Clip the sightline against each partition at seated eye height.
  for(const b of walls){
    if(Math.abs(b.x-p.x)>b.w/2+9||Math.abs(b.z-p.z)>b.d/2+9)continue
    const dx=s.x-p.x||1e-8,dz=s.z-p.z||1e-8
    const mx=(b.x-p.x)/dx,mz=(b.z-p.z)/dz,rx=b.w/2/Math.abs(dx),rz=b.d/2/Math.abs(dz)
    if(Math.max(0,mx-rx,mz-rz)<=Math.min(1,mx+rx,mz+rz))return false
  }
  return true
}
function witnesses(p:Position,radius:number,travel?:Position){
  // At sprint speed the people beside the takeoff are already behind the
  // camera by the time they flinch. Include the desks beside the landing.
  const fx=travel?.x??0,fz=travel?.z??0
  const lead=Math.min(.54,3.8/Math.max(.01,Math.hypot(fx,fz)))
  const seen:{seat:Seat;score:number}[]=[]
  const floor=floorAt(p.x)
  for(const s of floor===2?EXEC_SEATS:floor===5?CYTEK_SEATS:staff){
    const dx=s.x-p.x,dz=s.z-p.z
    const here=Math.hypot(dx,dz),ahead=Math.hypot(dx-lead*fx,dz-lead*fz)
    if(Math.min(here,ahead)>=radius||Math.abs(p.y-s.y)>=2||!visible(p,s))continue
    seen.push({seat:s,score:ahead})
  }
  return seen.sort((a,b)=>a.score-b.score).map(o=>o.seat)
}

function room(seat:Seat){
  if(seat.x< -9)return 'Demo studio'
  if(floorAt(seat.x)===2){
    const x=seat.x-WEST,z=seat.z
    if(x<50&&z<10)return x<35?'HR':'Accounting'
    if(x<27&&z>47)return 'Commons'
    if(x<43)return 'Support'
    if(z>49)return 'Meeting room'
    return z<23&&x<67?'Training':'Sales'
  }
  if(seat.x>289)return seat.z<6?'Records':seat.z>30?'Security':'Finance'
  if(seat.x>240){
    if(seat.z<8)return 'Reception'
    if(seat.z>28&&seat.z<34)return 'Client meeting'
    return seat.x>280?'Break room':'Analyst'
  }
  if(seat.z>20)return 'IT staging'
  if(seat.id===10)return 'Kitchen'
  return seat.id>=6&&seat.id<=9?'Conference room':'Coworker'
}

const remarks={
  office:['Andrew, there’s an aisle.','Did he just jump over a desk?','He’s coming back!'],
  support:['No, that’s in our office.','Let me put you on a brief hold.','The software’s working fine.'],
  accounts:['That was my calculator.','How many chairs was that?','Andrew, I just sorted those.'],
  hr:['I’m counting that as a near miss.','Andrew, we talked about this.','That’s two incident reports.'],
  staging:['That one was ready to ship.','Watch the patch cables!','We just imaged those!'],
  reception:['Yes, he works here.','No, that’s our CTO.','Let me transfer you to HR.'],
  studio:['Did we get that on video?','We can cut around that.','That’s going in the demo.'],
  invoice:['That’s one way to escalate.','It was marked urgent.','Please use the ticket queue.'],
  analyst:['Was that Andrew again?','I’m on a call.','Reopening the ticket.'],
  desk:['Andrew! My coffee!','You could’ve just asked me to move.','I’m moving desks.'],
  vault:['He just cleared my monitor!','Did he just vault my desk?!','Feet off the keyboard!'],
  phone:['Sorry, our CTO just flew by.','No, that was on my end.','Hang on. He’s doing it again.'],
  dive:['He went headfirst!','Was that a dive?!','I give that a nine.'],
  slide:['Is this on the agenda?','I’ll mark you present.','That’s going in the minutes.'],
  meeting:['We booked this room.','Can we mute Andrew?','Let’s take five.'],
  break:['I just wiped that.','Watch the mugs!','I’ll eat in my car.'],
  yell:['Indoor voice, Andrew.','Yes, we heard you.','You’re still on speaker.'],
  fall:['Are you okay?','The same foot?','I’m calling someone.'],
  roll:['He’s rolling down the aisle!','Watch the chair wheels!','Ten out of ten.'],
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
  trigger(type:MoveEvent['type']|'yell',p:Position,at:number,velocity?:Position,rollStyle?:MoveEvent['rollStyle']){
    if(type==='step'||type==='land'||type==='impact')return
    const tableSlide=type==='slide'&&onTable(p)
    const moving=!tableSlide&&type!=='yell'&&type!=='recover'&&type!=='stumble'
    const seen=witnesses(p,tableSlide?7.2:type==='yell'?5.05:4.65,moving?velocity:undefined)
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
      type==='roll'?rollStyle==='dive'?'dive':'roll':type==='wallrun'||type==='walljump'?'wall':
      type==='vault'&&speaker==='Coworker'?seat.id===2?'phone':'vault':
      speaker==='Support'?'support':speaker==='Accounting'?'accounts':speaker==='HR'?'hr':
      speaker==='IT staging'?'staging':speaker==='Meeting room'?'meeting':floorAt(seat.x)===2?'office':
      speaker==='Demo studio'?'studio':seat.x>289?'invoice':
      speaker==='Reception'?'reception':speaker==='Analyst'?'analyst':
      speaker==='Kitchen'||speaker==='Break room'?'break':speaker==='Coworker'?'desk':'meeting'
    const lines=remarks[group]
    const index=this.counts.get(group)??(this.take+(group==='slide'||group==='desk'?level-1:0))
    this.counts.set(group,index+1)
    this.remark={at:at+.08,speaker,line:lines[index%lines.length]}
  }
}
