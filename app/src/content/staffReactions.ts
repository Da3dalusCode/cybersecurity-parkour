import {MathUtils} from 'three'

export type Seat={x:number;y:number;z:number;facing:number;id:number}
export type Reaction={
  x:number;z:number;at:number;level:number
  tableSlide?:boolean
  witnesses?:Seat[]
  type:'vault'|'slide'|'jump'|'roll'|'yell'|'stumble'|'climb'|'wallrun'|'walljump'|'recover'
}

// Positive pitch looks down. Follow a slide along the floor or a vault
// above the workstation before following Andrew back out of the room.
const pitch:Record<Reaction['type'],number>={
  slide:.29,roll:.21,stumble:.22,recover:.04,yell:-.13,
  vault:-.28,climb:-.32,jump:-.25,wallrun:-.35,walljump:-.39,
}
const {clamp,lerp,smoothstep}=MathUtils
const limit=(yaw:number)=>clamp(yaw,-1.05,1.05)
function direction(seat:Seat,point:{x:number;z:number}) {
  const a=Math.atan2(point.x-seat.x,point.z-seat.z)-seat.facing
  return Math.atan2(Math.sin(a),Math.cos(a))
}

// Both seated rigs sample this sequence from the game clock. Allocate once
// per chair. A quick combination of tricks shouldn't restart the same flinch.
export function reactionTrack(seat:Seat,seats:readonly Seat[]=[]){
  const {id}=seat
  let neighbor=0,best=5.5
  for(const other of seats){
    if(other===seat)continue
    const d=Math.hypot(seat.x-other.x,seat.z-other.z)
    if(d>=best)continue
    const a=direction(seat,other)
    if(Math.abs(a)<1.94){best=d;neighbor=limit(a)}
  }
  const pose={focus:0,yaw:0,pitch:0,lean:0,tilt:0,blink:0,jolt:0,raise:0,spread:0,wave:0,side:1}
  let stamp=-Infinity,start=-Infinity,source=0,weight=0
  let lookAt=0,fromPitch=0,toPitch=0
  let gesture:'shield'|'shrug'|'wave'|'aside'='shield'
  return (turn:number,time:number,event?:Reaction,reduced=false)=>{
    if(!event||time<event.at||time-event.at>2.4){
      stamp=start=-Infinity
      return
    }
    if(stamp!==event.at){
      if(event.at<stamp)start=-Infinity
      stamp=event.at
      const seen=!event.witnesses||event.witnesses.some(s=>s.x===seat.x&&s.z===seat.z)
      const d=seen?Math.hypot(event.x-seat.x,event.z-seat.z):Infinity
      const level=clamp(event.level,1,3)
      const move=event.type
      const radius=event.tableSlide?7.2:4.86+.16*level+(move==='yell'?.88:0)
      if(d<radius){
        // A jump into a slide changes the eye line without snapping the
        // arms back down and restarting the same gesture.
        lookAt=event.at
        fromPitch=event.at-start>1.45?pitch[move]:pose.pitch
        toPitch=pitch[move]
      }
      if(d<radius&&event.at-start>1.45){
        // People at the far end see the slide coming down the table.
        start=event.at+.04+(event.tableSlide?.07:.018)*d+.033*(id*7%5)
        source=direction(seat,event)
        weight=(.74+.09*level)*(1-smoothstep(d,radius-1.7,radius))
        // A shared table should never move in unison. The notetaker keeps
        // her pencil, the chair opens both hands, another looks for a witness.
        pose.side=id===2?1:id===7?-1:Math.sign(source)||1
        const spill=move==='stumble'||move==='recover'||move==='roll'
        if(id===9||id===11&&move!=='yell')gesture='aside'
        else if(id===7||id===0)gesture='shield'
        else if(id===2||id===8||id===5)gesture='wave'
        else if(spill||id===6||move==='yell'&&id%3===1)gesture='shrug'
        else gesture=move==='yell'||move==='climb'?'wave':'shield'
      }
    }
    const t=time-start
    if(t<0||t>=2.05)return
    const motion=reduced?0:weight
    const attention=weight*smoothstep(t,.02,.24)*(1-smoothstep(t,1.23,2.05))
    pose.focus=attention*(reduced?.35:1)
    // Keep tracking over one shoulder when Andrew passes directly behind.
    const follow=Math.abs(turn)>2.38&&Math.abs(source)>1.5?Math.sign(source)*1.05:limit(turn)
    const aside=neighbor&&gesture==='aside'&&!reduced?smoothstep(t,.51,.93)*(1-smoothstep(t,1.38,1.84)):0
    pose.yaw=lerp(lerp(limit(source),follow,smoothstep(t,.18,.68)),neighbor,aside)
    if(gesture==='aside'&&!reduced)pose.yaw+=.13*Math.sin(18*t)*smoothstep(t,.41,.72)
    const aim=lerp(fromPitch,toPitch,smoothstep(time-lookAt,0,.18))
    pose.pitch=lerp(aim,-.05,smoothstep(time-lookAt,.61,1.27))
    pose.jolt=motion*smoothstep(t,0,.13)*(1-smoothstep(t,.17,.58))
    pose.blink=motion*smoothstep(t,.01,.06)*(1-smoothstep(t,.07,.15))
    pose.lean=.19*pose.jolt+(reduced?0:.06*attention)
    const both=gesture==='shrug',dismiss=gesture==='wave'
    pose.tilt=(both?.16:.09)*pose.side*attention*(reduced?0:1)
    const reach=gesture==='aside'?0:motion*smoothstep(t,.045,both?.39:.23)*(1-smoothstep(t,dismiss?1.05:both?.89:.43,1.39))
    pose.raise=reach*(both?.86:dismiss?1.14:1.26)
    pose.spread=both?.73*reach:0
    pose.wave=dismiss?.32*Math.sin((t-.28)*14)*smoothstep(t,.22,.35)*reach:0
    return pose
  }
}
