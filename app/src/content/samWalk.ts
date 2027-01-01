import {CurvePath, Group, LineCurve3, MathUtils, QuadraticBezierCurve3, Quaternion, Vector3} from 'three'
import {SAM_POSITION, SAM_START, SAM_WELCOME} from './executiveLayout'
import type {Art} from './finishes'
import {SetBuilder} from './geometry'
import {sides,type SamPattern} from './samMesh'

const {clamp,lerp,smoothstep}=MathUtils
const pi=Math.PI, stride=.94, speed=1.5, start=3, ease=.44
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const path=new CurvePath<Vector3>()
const entry=new Vector3(...SAM_START), office=new Vector3(...SAM_POSITION)
const crossing=new Vector3(entry.x,0,21), hall=new Vector3(office.x+4.5,0,17.1)
const door=new Vector3(hall.x,0,office.z+1.5), threshold=new Vector3(office.x+3,0,office.z)
path.add(new LineCurve3(entry,crossing))
path.add(new QuadraticBezierCurve3(crossing,new Vector3(entry.x,0,18.7),hall))
path.add(new LineCurve3(hall,door))
path.add(new QuadraticBezierCurve3(door,new Vector3(hall.x,0,office.z),threshold))
path.add(new LineCurve3(threshold,office))
const length=path.getLength(), end=start+length/speed+ease

// The same time in a live run, a replay or a scrub places Sam in the same
// doorway. Walk by arc length and look ahead a little before each corner.
function route(t:number,point:Vector3,delta:Vector3){
  if(t<=start){
    point.copy(entry)
    return lerp(-.15,-pi,smoothstep(t,1.45,start))
  }
  if(t>=end){
    point.copy(office)
    return lerp(-pi/2,pi/2,smoothstep(t,end,end+1.65))
  }
  const a=t-start,b=end-t
  const d=a<ease?speed*a*a/(2*ease):b<ease?length-speed*b*b/(2*ease):speed*(a-ease/2)
  path.getPoint(Math.min(1,(d+.55)/length),delta)
  path.getPoint(Math.max(0,(d-.55)/length),point)
  delta.sub(point)
  path.getPoint(d/length,point)
  return Math.atan2(delta.x,delta.z)
}

export function walkToOffice(root:Group,pattern:SamPattern,art:Art){
  const b=pattern.joints,delta=new Vector3(),axis=new Vector3(),bend=new Vector3()
  const inverse=new Quaternion(),lower=new Quaternion(),swing=new Quaternion()
  const lateral=new Vector3(1,0,0)
  const legs=sides.map(s=>{
    const hip=b['hip'+s],knee=b['knee'+s],ankle=b['ankle'+s]
    const a=knee.position.length(),c=ankle.position.length()
    const thigh=knee.position.clone().normalize(),shin=ankle.position.clone().normalize()
    const foot=new Vector3(),next=new Vector3()
    const blob=new SetBuilder()
    blob.contact(0,0,.064,.26,.43)
    const shadow=blob.finish('Sam shoe shadow',art.materials)
    root.add(shadow)

    // Each footprint is fixed in world space during the support phase.
    // Lateral placement is relative to the heading at that footprint,
    // so the inside shoe cuts a shorter arc around the office door.
    function plant(t:number,p:Vector3){
      const yaw=route(t,p,delta)
      const walking=smoothstep(t,start,start+.35)*(1-smoothstep(t,end-.35,end))
      // Account for the length of the shoe in front of the ankle. At
      // heel strike this also keeps the knee just short of full extension.
      const x=s*lerp(.15,.093,walking),z=lerp(s>0?.04:-.05,-.031,walking)
      p.x+=Math.cos(yaw)*x+Math.sin(yaw)*z
      p.z+=Math.cos(yaw)*z-Math.sin(yaw)*x
      return yaw
    }
    function pose(t:number,weight:number){
      const cycle=(t-start)/stride+(s<0?.5:0)+.27
      const phase=cycle-Math.floor(cycle),middle=t+(.27-phase)*stride
      const flight=Math.max(0,(phase-.54)/.46)
      const from=plant(middle,foot),to=plant(middle+stride,next)
      const blend=smoothstep(flight,0,1)
      const yaw=wrap(from+wrap(to-from)*blend-root.rotation.y)
      // Push off the toe, swing through, then roll down from the heel.
      const pitch=weight*(.38*smoothstep(phase,.42,.58)*(1-smoothstep(phase,.58,.83))
        -.13*(1-smoothstep(Math.min(phase,1-phase),0,.12)))
      foot.lerp(next,blend).sub(root.position).applyQuaternion(inverse.copy(root.quaternion).invert())
      // The outer foot must arc around the planted foot in tight turns.
      const lift=weight*Math.sin(pi*flight)
      foot.x=lerp(foot.x,s*.117,lift*lift)
      foot.y=.09*Math.cos(pitch)+Math.sin(pitch)*(pitch>0?.21:-.075)+.081*lift
      shadow.rotation.y=yaw
      shadow.position.set(foot.x,0,foot.z)
      shadow.scale.setScalar(1-3.2*(foot.y-.09))

      // Solve the knee in the forward plane using the actual suit's bone
      // lengths. Compensate at the ankle to keep the sole level on contact.
      axis.copy(foot).sub(b.seat.position).sub(hip.position)
      const distance=clamp(axis.length(),.01,a+c)
      axis.normalize()
      const along=(distance*distance+a*a-c*c)/(2*distance)
      bend.set(s*.1,0,1)
      bend.addScaledVector(axis,-axis.dot(bend)).setLength(Math.sqrt(Math.max(0,a*a-along*along)))
      delta.copy(axis).multiplyScalar(along).add(bend)
      hip.quaternion.setFromUnitVectors(thigh,delta.normalize())
      delta.copy(axis).multiplyScalar(distance-along).sub(bend)
      lower.setFromUnitVectors(shin,delta.normalize())
      knee.quaternion.copy(hip.quaternion).invert().multiply(lower)
      ankle.rotation.set(pitch,yaw,0,'YXZ')
      ankle.quaternion.premultiply(lower.invert())
    }
    return pose
  })
  return (age:number)=>{
    const t=clamp(age,0,end+3)
    root.rotation.y=route(t,root.position,delta)
    const weight=smoothstep(t,1,1.9)*(1-smoothstep(t,end+1.15,end+2))
    const walk=smoothstep(t,start-.23,start+.44)*(1-smoothstep(t,end-.44,end+.23))
    const phase=(t-start)*2*pi/stride
    b.seat.position.set(.022*weight*Math.cos(phase),.92-weight*(.014+walk*(.041-.027*Math.cos(2*phase))),0)
    for(const pose of legs)pose(t,weight)
    const swingAngle=.26*walk*Math.sin(phase)
    for(const s of sides){
      swing.setFromAxisAngle(lateral,-s*swingAngle)
      b['shoulder'+s].quaternion.premultiply(swing)
      b['biceps'+s].quaternion.premultiply(swing)
      b['cap'+s].quaternion.premultiply(swing.setFromAxisAngle(lateral,-.4*s*swingAngle))
    }
    // Free roam has no chase. Sam greets the visitor beside his desk.
    if(age===Infinity){
      root.position.set(...SAM_WELCOME)
      root.rotation.y=.48
    }
    return swingAngle
  }
}
