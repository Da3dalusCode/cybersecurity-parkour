import {MathUtils} from 'three'
import {ROBOT_HOME} from '../content/executiveLayout'
import type {RobotMode} from '../character/robot'

const {smoothstep,clamp}=MathUtils
export const SAM_CALL=3.33
export const SAM_LINE='Andrew! Please! Stop that robot!'
const hop=(d:number,r=1.96)=>1.17*Math.max(0,1-(d/r)**2)
const turn=(from:number,to:number,f:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*f

// Each restored interlock diverts the runaway prototype to the next one.
// The path is a pure function of the checkpoint and its age for CCTV playback.
export function robotAt(index:number,age:number,shutdown=false){
  if(index>=90&&index<=96)return chase(index-90,age)
  let [x,y,z]=ROBOT_HOME
  let yaw=Math.PI,speed=0
  const mode:RobotMode=shutdown?'off':index>10?'runaway':'idle'
  if(mode==='idle')return {x,y,z,yaw,speed,mode,air:0}
  const leg=index-11
  const length=[15,22.7,27.55,24.75][leg]
  const rate=8.62, ramp=.145
  const end=length/rate+ramp
  const t=shutdown?end:clamp(age,0,end)
  const remaining=end-t
  const d=t<ramp?rate*t*t/(2*ramp):remaining<ramp?length-rate*remaining*remaining/(2*ramp):rate*(t-ramp*.5)
  speed=rate*Math.min(1,t/ramp,remaining/ramp)
  const ahead=[Math.PI/2,0,-Math.PI/2,Math.PI][leg]
  const beginning=[Math.PI,Math.PI,Math.PI*.5,0][leg]
  yaw=turn(beginning,ahead,smoothstep(t,0,.21))
  yaw=turn(yaw,[Math.PI,Math.PI*.5,0,0][leg],1-smoothstep(remaining,0,.29))
  if(leg===0){
    x+=d
    z-=1.84*Math.sin(Math.PI*d/length)**2
    y=hop(x-76.18)+hop(x-80.1)
  }else if(leg===1){
    z+=d
    x=84+2.34*(smoothstep(z,22.76,24.96)-smoothstep(z,25.99,28.78))
    y=hop(z-13.24)+1.28*clamp((z-15.71)/3.54,0,1)
    yaw+=.73*(Math.sin(Math.PI*smoothstep(z,22.76,24.96))-Math.sin(Math.PI*smoothstep(z,25.99,28.78)))
  }else if(leg===2){
    x=84-d;z=33+1.55*smoothstep(d,15,26)
    y=1.28*clamp((x-70)/8,0,1)+hop(x-65.4,3.96)
  }else{
    x=55+1.45*(1-smoothstep(d,0,5))
    z=34.55-d
    y=hop(z-27.4)+hop(z-21.5)+hop(z-15.6)
  }
  const air=leg===1?hop(z-13.24):leg===2?hop(x-65.4,3.96):y
  return {x,y,z,yaw,speed,mode,air}
}

// Each turn ends beyond the corresponding control, leaving its front clear
// for the player. The return to the gallery lines up with the original relay.
const chasePoints=[[84,10.3],[84,-42.8],[82.4,-76],[54,-74.3],[55.7,-22],[69,-20.2],[69,10.3],[84,10.3]]
function chase(leg:number,age:number){
  const [x0,z0]=chasePoints[leg],[x1,z1]=chasePoints[leg+1]
  const dx=x1-x0,dz=z1-z0,length=Math.hypot(dx,dz)
  const t=clamp((age-.09)*7.75/length,0,1)
  let x=x0+t*dx,z=z0+t*dz
  const turnTo=Math.atan2(dx,dz)
  let y=0,air=0,yaw=turnTo
  const dodge=(along:number)=>{
    const d=along/4
    if(Math.abs(d)>1)return 0
    yaw-=Math.atan(2.64*d*(1-d*d))
    return 2.46*(1-d*d)**2
  }
  if(leg===0){
    x-=dodge(-z-25)
    air=hop(z+16,3.7)+hop(z+34)
  }else if(leg===1){
    x-=dodge(-z-67)
    air=hop(z+46)
    y=2.6*clamp((-z-49)/14,0,1)
  }else if(leg===2){
    y=2.6;air=hop(x-72,3.7)+hop(x-62)
  }else if(leg===3){
    x+=dodge(z+52)
    air=hop(z+60)+hop(z+43)+hop(z+29)
    y=2.6*(1-clamp((z+70)/4,0,1)**2)
  }else if(leg===4)air=hop(x-61.5)
  else if(leg===5)x+=dodge(z+13)
  else air=hop(x-76.18)+hop(x-80.1)
  const speed=7.75*smoothstep(t,0,.04)*(1-smoothstep(t,.96,1))
  return {x,y:y+air,z,yaw,speed,mode:'runaway' as const,air}
}
