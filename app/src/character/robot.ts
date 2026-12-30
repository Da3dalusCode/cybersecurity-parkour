import { Euler, Group, MathUtils, Quaternion, Skeleton, Vector3 } from 'three'
import { makeWorld } from '../game/controllerWorld'
import type { Box } from '../game/types'
import { machineParts } from './robotShell'

export type RobotMode='idle'|'runaway'|'off'
const {clamp,damp,lerp,smoothstep}=MathUtils
const tau=Math.PI*2
const length=.41
const cycle=(t:number)=>t-Math.floor(t)

/** +Z forward, metres, feet at root height. Feed the robot's actual
 * horizontal speed and the height of a jump relative to the floor. */
export function createRobot(surfaces:readonly Box[]=[]){
  const root=new Group()
  root.name='Sam’s animatronic'
  const tiers=surfaces.filter(b=>b.kind==='floor'||b.kind==='stair'||b.kind==='ramp')
  const ground=tiers.length?makeWorld(tiers).ground:undefined
  const {body,sides,bones,mesh,beacon}=machineParts()
  const {hips,waist,chest,neck,head}=body
  root.add(hips,mesh)
  root.updateMatrixWorld(true)
  const skeleton=new Skeleton(bones)
  mesh.bind(skeleton)
  const legs=sides.map(side=>({...side,pivot:new Vector3(),target:new Vector3(),
    footRotation:new Quaternion(),toePitch:0,wave:0}))
  const q=new Quaternion(),angles=new Euler(),direction=new Vector3(),inverse=new Quaternion()
  let phase=0, gait=0, pace=0, panic=0, lastSpeed=0, brake=0, slowing=0, shutdown=0
  let inFlight=false,lead=1

  function update(time:number,dt:number,speed:number,mode:RobotMode,air=0){
    const t=time
    dt=clamp(dt,0,.20)
    const stop=mode==='off'
    const fault=mode==='runaway'
    speed=stop?0:clamp(speed,0,15)
    shutdown=clamp(shutdown+dt*(stop?.95:-1.67),0,1)
    const fold=smoothstep(shutdown,.04,.92)
    const drop=smoothstep(shutdown,0,.65)
    slowing=clamp(slowing*Math.exp(-dt*9)+Math.max(0,lastSpeed-speed)*.245,0,1)
    brake=damp(brake,stop?0:slowing,14,dt)
    lastSpeed=speed
    panic=damp(panic,fault?1:0,8,dt)
    pace=damp(pace,smoothstep(speed,1.28,5.2),13,dt)
    const activity=clamp(speed/1.24,0,1)
    gait=damp(gait,activity,speed>.1?19:9,dt)
    const walk=gait*(1-drop), sprint=walk*pace
    const stride=lerp(1.14,2.74,pace)
    const stance=.62/stride
    const vault=smoothstep(air,0,1.17)*(1-drop)
    // Slow movement shortens the steps without sliding the stance foot.
    phase=cycle(phase+dt*speed/(stride*Math.max(.04,gait,activity))*(1-vault))
    const swing=tau*(phase-stance*.5)
    // Keep the same knee leading for the entire jump, even over a long desk.
    if(!inFlight&&vault>0)lead=Math.sin(swing)>0?1:-1
    inFlight=vault>0
    const bob=Math.cos(2*swing), shift=Math.cos(swing)
    const glitch=panic*(1-drop)
    const tremor=Math.sin(t*22.8)*Math.cos(t*12)
    const twist=Math.sin(t*3.28)*.27+Math.sin(t*10.4)*.13
    const breath=Math.sin(t*2.27)*(1-drop)
    // The drive unit rocks into each heel strike. Body height is capped below
    // by the length of the support leg, so the shoes stay in the floor plane.
    const cycleHeight=lerp(lerp(.868+.028*bob,.835-.036*bob,pace),.846,vault)
    const height=lerp(lerp(.902+.002*breath,cycleHeight,walk),.4695,fold)
    const sway=lerp(-shift*.025*walk-.01*(1-walk)*Math.sin(t*.94),.028,fold)
    hips.position.set(sway,height,lerp(-.043*brake,-.067,fold))
    hips.rotation.set(-.064*fold,-.117*Math.sin(swing)*walk+.053*fold,-shift*.048*walk-.055*fold,'YXZ')
    inverse.copy(hips.quaternion).invert()
    const fx=Math.sin(root.rotation.y),fz=Math.cos(root.rotation.y)
    const floor=root.position.y-air

    for(const leg of legs){
      const {s,pivot,target,hip,footRotation}=leg
      const k=cycle(phase+(s<0?0:.5))
      const u=clamp((k-stance)/(1-stance),0,1)
      const arc=Math.sin(Math.PI*u), rise=arc*arc
      const lift=rise*(.108+.218*pace)*(1+.55*Math.cos(Math.PI*u))
      // Match the horizontal velocity at heel strike and toe-off.
      const travel=k<stance?stride*(stance*.5-k):-.31*Math.cos(u*Math.PI)
        -(stride-.62)/tau*Math.sin(u*tau)*(1-.41*arc)
      const down=s===1
      const front=s===lead
      const step=lerp(travel,front?.224:-.393,vault)
      const z=lerp(lerp(-s*.028,step,walk)+s*.138*brake,down?-.415:.338,fold)
      const x=lerp(s*(.124-walk*.036+glitch*.01+brake*.036+.062*vault),s*(down?.162:.12),fold)
      const pitchCycle=walk*rise*(.31+pace*.72+(.31+.37*pace)*Math.cos(Math.PI*u))
      const pitch=lerp(lerp(pitchCycle,front?.31:.94,vault),down?1.23:0,fold)
      leg.toePitch=-Math.max(0,pitch)*lerp(.75,1,fold)
      const sin=Math.sin(pitch),cos=Math.cos(pitch)-1
      const heelLift=Math.max(0,.108*sin+.09*cos,-.075*sin+.09*cos,
        .1027*sin+.0686*cos+.096*Math.sin(pitch+leg.toePitch))
      let y=.09+lerp(walk*lift,front?.28:.196,vault)+heelLift
      let grade=0
      if(ground){
        // The route follows the average stair incline. Sample both ends of
        // each shoe separately so the actual treads can support the sole.
        const px=root.position.x+fz*x+fx*z,pz=root.position.z-fx*x+fz*z
        const toe=ground(px+fx*.20,pz+fz*.20,floor+.52,.008)-floor
        const heel=ground(px-fx*.08,pz-fz*.08,floor+.52,.008)-floor
        const step=Math.abs(toe-heel)>.09
        const base=ground(px,pz,floor+.52)-floor
        if(!step)grade=Math.atan2(heel-toe,.28)
        // A foot already beyond a ledge must not drag the pelvis down
        // to the next floor before the rest of the body leaves the deck.
        const high=Math.max(-.16,step?Math.max(toe,heel):Math.max(base,lerp(heel,toe,.08/.28))+.02*Math.abs(grade))
        y=Math.max(.09+heelLift+high,y+high*(1-.88*rise))
      }
      leg.wave=-Math.sin(tau*(k-stance*.5))
      footRotation.setFromEuler(angles.set(pitch+grade,s*(.1+.074*fold),0,'YXZ'))
      target.set(x,y,z)
      pivot.copy(hip.position).applyQuaternion(hips.quaternion)
      // Only a planted sole may lower the pelvis. Lift the other ankle
      // over its reach limit, or the swinging leg would tug down the trunk.
      const dx=x-pivot.x-hips.position.x,dz=z-pivot.z-hips.position.z
      const minFlex=.225+(.177+1.75*arc*Math.sqrt(arc))*sprint*(1-vault)
      const reachable=Math.sqrt(Math.max(0,(2*length*Math.cos(minFlex*.5))**2-dx*dx-dz*dz))
      if((k<stance||walk<.04)&&!inFlight)hips.position.y=Math.min(hips.position.y,reachable+y-pivot.y)
      else{
        // Smoothly come off the extension limit without snapping the knee.
        const limit=hips.position.y+pivot.y-reachable
        const margin=.072*arc*walk+.00001
        target.y=Math.max(y,limit)+Math.max(0,margin-Math.abs(y-limit))**2/(4*margin)
      }
    }

    for(const leg of legs){
      const {hip,knee,ankle,toe,footRotation,target,pivot,wave,s}=leg
      direction.subVectors(target,hips.position).sub(pivot)
      const flex=2*Math.acos(clamp(direction.length()/(2*length),0,1))
      const azimuth=Math.atan2(direction.x,-direction.y)
      const inclination=Math.atan2(-direction.z,Math.hypot(direction.x,direction.y))-.5*flex
      q.setFromEuler(angles.set(inclination,0,azimuth,'ZXY'))
      hip.quaternion.multiplyQuaternions(inverse,q)
      knee.rotation.x=flex
      ankle.quaternion.copy(q).multiply(knee.quaternion).invert().multiply(footRotation)
      toe.rotation.x=leg.toePitch

      // Shoulder drive opposes the lead leg. During a fault the two arms
      // interrupt their normal pendulum on different beats.
      const {collar,shoulder,elbow,wrist,fingers}=leg
      const flail=glitch*smoothstep(Math.sin(t*4.1+s*1.6),-.84,.94)
      const lift=1-drop
      collar.rotation.set(.018*breath,s*.068*wave*walk,s*(.05*sprint+.14*flail-.12*drop))
      shoulder.rotation.set(
        lerp(.071+walk*(.24+wave*(.44+.47*pace))-.34*flail-.53*brake-.52*fold,s===lead?.55:-.42,vault),
        s*(.1-.13*walk+.24*flail),s*lerp(.155+.14*walk+.97*flail+.39*glitch+.37*brake+.116*drop,
          1.14+.38*flail,vault),'ZXY')
      elbow.rotation.x=lerp(-.172-.56*walk-.54*sprint-.45*flail-.24*glitch*tremor+.114*fold,-.33,vault)
      wrist.rotation.set(-.065-.08*walk+.34*flail*wave,s*(.19+.35*glitch*Math.sin(6*t)),s*(.06+glitch*.27*tremor))
      const curl=lerp(.16+.025*breath,.58-.46*glitch,walk)+.09*fold
      for(let i=0;i<fingers.length;i++){
        const [a,b,c]=fingers[i]
        if(i===4){
          a.rotation.set(-.78-.28*glitch,s*.2,-s*.45)
          b.rotation.z=-s*(.24+curl*.69)
          c.rotation.z=-s*.33
        }else{
          const bend=clamp(curl+.028*i+.087*glitch*lift*Math.sin(9.1*t+i*1.3),.013,.82)
          a.rotation.set((i-1.5)*(.06+glitch*.085),0,-s*bend)
          b.rotation.z=-s*bend*1.27
          c.rotation.z=-s*bend*.74
        }
      }
    }

    waist.rotation.set(.022+.075*walk+.112*sprint+.31*fold-.13*brake+.08*vault,-hips.rotation.y*.79,-.05*fold)
    chest.rotation.set(.02+.116*sprint+.26*fold+.022*glitch*tremor+.012*breath,
      .118*walk*Math.sin(swing)+glitch*twist*.53,
      .036*shift*walk+glitch*(.091*Math.sin(3.55*t)+.034*tremor)+.044*drop-.165*vault*lead,'YXZ')
    neck.rotation.set(-.11*sprint+.12*drop,.091*glitch*tremor,0)
    head.rotation.set(-.028-.169*sprint+.028*breath+.156*glitch*Math.sin(6.55*t)+.39*drop,
      (1-drop)*(.46*(1-walk)*Math.sin(1.06*t)+glitch*(twist+.12*tremor)),
      .048*(1-drop)*Math.cos(1.18*t)+glitch*.18*Math.sin(4.85*t)+.16*drop,'YXZ')
    beacon.value=(1-drop)*(.77+.057*breath+glitch*(.37+.44*Math.sin(14.6*t)))
  }

  update(0,0,0,'idle')
  function dispose(){
    root.removeFromParent()
    skeleton.dispose()
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return {root,update,dispose,mesh,skeleton}
}
