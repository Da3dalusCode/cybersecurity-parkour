import { Group, MathUtils, Vector3 } from 'three'
import { SetBuilder } from './geometry'
import type { Art } from './finishes'
import { SamPattern, sides } from './samMesh'
import { sculptSam } from './samFace'
import { dressSam } from './samSuit'
import { gesture } from './samGesture'

const X=67.35,Z=38.5
const clamp=(v:number)=>MathUtils.clamp(v,0,1)
const smooth=(v:number)=>MathUtils.smoothstep(v,0,1)
const pulse=(t:number,start:number,attack:number,release:number)=>
  t<start?smooth((t-start+attack)/attack):smooth((start+release-t)/release)

// Two syllables, sustained plea, audible breath, then the last four stresses.
function plea(t:number) {
  if(t<0||t>3.3)return 0
  return Math.max(pulse(t,.126,.106,.16),.9*pulse(t,.369,.137,.19),
    .85*pulse(t,.98,.13,.24),.69*pulse(t,1.174,.18,.149),
    .34*pulse(t,1.78,.22,.22),pulse(t,2.253,.103,.145),
    .81*pulse(t,2.47,.107,.135),.98*pulse(t,2.711,.136,.15),
    pulse(t,2.992,.166,.168))
}

/** Keep Sam calling for help for as long as the robot is loose. */
export function createSam(room:Group,art:Art) {
  const pattern=new SamPattern()
  sculptSam(pattern)
  dressSam(pattern)
  const root=pattern.finish()
  const shadow=new SetBuilder()
  for (const s of sides) shadow.contact(.16*s,0,.064+(s>0?.04:-.05),.26,.43)
  root.add(shadow.finish('Sam shoe shadows',art.materials))
  root.name='Sam'
  root.position.set(X,0,Z)
  root.rotation.y=Math.PI
  room.add(root)
  const b=pattern.joints
  const right=gesture(pattern,-1),left=gesture(pattern,1)
  let prior=false,elapsed=0,release=0,follow=0,yaw=0,pitch=0,glance=0,alarm=0
  function animate(time:number,dt:number,bossAlarm:boolean,player:Vector3,pleaTime?:number) {
    if(bossAlarm!==prior){
      if(bossAlarm)elapsed=0
      release=0
      prior=bossAlarm
    }
    const step=MathUtils.clamp(dt,0,.085)
    elapsed=pleaTime??(elapsed+step)
    if(!bossAlarm)release+=step
    // Alarm is already in progress on first approach. Lower the arms in
    // relief once the robot stops, instead of leaving them stuck overhead.
    if(bossAlarm)alarm=1
    else if(alarm>0)alarm=1-smooth(release/.52)
    const dx=X-player.x,dz=Z-player.z,range=Math.hypot(dx,dz)
    const turn=Math.atan2(dx,dz)
    const target=smooth((15-range)*.2)*smooth((2.38-Math.abs(turn))/.94)
    const eye=1-Math.exp(-step*10.9)
    const ease=1-Math.exp(-step*5.67)
    follow+=(target-follow)*ease
    const look=follow*MathUtils.clamp(turn,-1.17,1.17)-.052*(1-follow)
    yaw+=(look-yaw)*ease
    const slope=Math.atan2(player.y+.024,Math.max(range,1.3))
    pitch+=(MathUtils.lerp(.055,-MathUtils.clamp(slope,-.31,.34),follow)-pitch)*ease
    glance+=(MathUtils.clamp((turn-yaw)*1.72,-1.15,1.15)*follow-glance)*eye
    const t=elapsed
    const inCall=bossAlarm&&t>=0&&t<=3.3
    const speak=inCall?plea(t):0
    const startle=alarm*Math.max(pulse(t,.15,.15,.48),pulse(t,2.22,.17,.3))
    const inhale=Math.sin(time*2.46)
    const breath=.009*inhale
    const address=alarm*(1-smooth((t-3.18)/.54))
    const glanceAside=alarm*pulse(t,2.81,.35,.63)
    const lean=alarm*(pulse(t,1.14,.43,.61)+pulse(t,2.36,.36,.61))
    const scan=(1-follow)*Math.sin(time*2.6)
    const shake=alarm*(.014*Math.sin(t*14.8)+.011*Math.sin(t*6.12))
    const turnBody=.14*yaw-.13*glanceAside+.072*alarm*pulse(t,.28,.35,.51)
    b.chest.rotation.set(.018+breath+.044*alarm+.079*lean-.041*startle,
      turnBody+.44*shake,-.052*alarm*Math.sin(t*3.73),'YXZ')
    b.head.rotation.set(pitch+breath+.073*(1-alarm)*pulse(release,.49,.28,.53)-.104*address-.084*lean-.032*startle-.041*speak,
      yaw-turnBody-.094*address-.29*glanceAside+.019*Math.sin(time*1.8)+shake,
      -.012+.045*follow+.067*alarm*Math.cos(t*3.46),'YXZ')
    b.jaw.rotation.x=.245*speak+.028*alarm+(inCall?0:alarm*(.051+.031*Math.sin(time*12.1)))
    pattern.aim.value.set(glance+.214*scan*(1-address)-.42*glanceAside-.075*address,
      .113*follow-.025+.083*address+.039*inhale)
    const blink=Math.max(startle,clamp(Math.abs((time+.21)%3.64-2.98)*11.9))
    for(const s of sides){
      b['lid'+s].scale.y=.042+(.58+.098*follow+.294*alarm+.069*startle-.115*lean)*blink
      const brow=b['brow'+s]
      brow.position.y=.151+.008*alarm+.004*startle+.003*speak+.003*s*alarm
      brow.rotation.z=s*(.034-.31*alarm-.063*speak-.051*lean)
    }
    right(t,alarm,startle+.43*lean)
    left(t,alarm,lean+.3*startle)
  }
  animate(0,0,false,new Vector3(X,0,Z-14))
  return animate
}
